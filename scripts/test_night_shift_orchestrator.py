import json
import shutil
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch

from night_shift import orchestrator
from night_shift.auditors import DomainResult
from night_shift.models import Finding, FileRef

REPO_ROOT = Path(__file__).resolve().parent.parent
REAL_CUSTOM_CSS = REPO_ROOT / "src" / "assets" / "custom.css"


class SlowAuditor:
    id = "slow"
    domain = "engineering"
    description = "dorme para testar timeout"

    def run(self, context):
        time.sleep(5)
        return DomainResult(self.domain, "ok", findings=[])


class ExplodingAuditor:
    id = "explode"
    domain = "engineering"
    description = "falha"

    def run(self, context):
        raise RuntimeError("falha simulada")


class FixedFindingAuditor:
    id = "fixed"
    domain = "engineering"
    description = "um finding fixo"

    def run(self, context):
        return DomainResult(
            self.domain,
            "ok",
            findings=[
                Finding(
                    domain=self.domain,
                    rule="demo",
                    title="Problema de demonstração",
                    description="descrição",
                    evidence="evidência",
                    files=[FileRef("fixture.txt")],
                    severity="low",
                    confidence="confirmed",
                    impact="maintainability",
                    effort="trivial",
                    agent="atlas-explorer",
                )
            ],
        )


class OrchestratorTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        (self.root / "src" / "assets").mkdir(parents=True)
        (self.root / "src" / "pages").mkdir(parents=True)
        shutil.copy(REAL_CUSTOM_CSS, self.root / "src" / "assets" / "custom.css")
        (self.root / "src" / "pages" / "soap.astro").write_text(
            "<style>.soap-block h4 { color: var(--sl-color-white); }</style>", encoding="utf-8"
        )
        self.out = self.root / ".atlas-autonomous" / "reports" / "night-shift"

    def tearDown(self):
        self.tmp.cleanup()

    def run_main(self, *extra):
        return orchestrator.main(
            ["--repo-root", str(self.root), "--output-dir", str(self.out), "--quiet", *extra]
        )

    def reports(self):
        return sorted((self.out).glob("report-*.json"))

    def test_end_to_end_creates_report_and_registry(self):
        self.assertEqual(self.run_main("--run-id", "R1"), 0)
        self.assertTrue((self.out / "registry.json").is_file())
        self.assertEqual(len(self.reports()), 1)
        payload = json.loads(self.reports()[0].read_text(encoding="utf-8"))
        self.assertEqual(payload["run"]["run_id"], "R1")
        self.assertEqual(payload["run"]["mode"], "read_only")
        self.assertIn("readability_contrast", payload["run"]["domains_succeeded"])
        self.assertTrue(payload["findings"])

    def test_second_run_is_recurring(self):
        self.run_main("--run-id", "R1")
        self.run_main("--run-id", "R2")
        payload = json.loads((self.out / "report-R2.json").read_text(encoding="utf-8"))
        self.assertGreater(payload["summary"]["comparison"]["recurring"], 0)
        self.assertEqual(payload["summary"]["comparison"]["new"], 0)

    def test_corrupt_registry_fails_closed_without_overwrite(self):
        self.out.mkdir(parents=True)
        registry = self.out / "registry.json"
        registry.write_text("{corrompido", encoding="utf-8")
        before = registry.read_bytes()
        self.assertEqual(self.run_main("--run-id", "R1"), 2)
        self.assertEqual(registry.read_bytes(), before)
        self.assertEqual(self.reports(), [])

    def test_output_dir_outside_repo_blocked(self):
        outside = Path(self.tmp.name).parent / "fora-do-repo"
        code = orchestrator.main(
            ["--repo-root", str(self.root), "--output-dir", str(outside), "--quiet"]
        )
        self.assertEqual(code, 2)
        self.assertFalse(outside.exists())

    def test_registry_outside_allowed_roots_blocked(self):
        code = orchestrator.main(
            [
                "--repo-root", str(self.root),
                "--output-dir", str(self.out),
                "--registry", str(self.root / "registry.json"),
                "--quiet",
            ]
        )
        self.assertEqual(code, 2)

    def test_unknown_domain_blocked(self):
        self.assertEqual(self.run_main("--domains", "nao-existe"), 2)

    def test_max_findings_truncates(self):
        self.assertEqual(self.run_main("--run-id", "R1", "--max-findings", "1"), 0)
        payload = json.loads((self.out / "report-R1.json").read_text(encoding="utf-8"))
        self.assertEqual(len(payload["findings"]), 1)
        self.assertGreater(payload["run"]["truncated_findings"], 0)

    def test_auditor_timeout_marks_domain_failed(self):
        with patch.object(orchestrator, "build_auditors", return_value=[SlowAuditor()]):
            code = self.run_main("--run-id", "R1", "--auditor-timeout-seconds", "0.2")
        self.assertEqual(code, 0)
        payload = json.loads((self.out / "report-R1.json").read_text(encoding="utf-8"))
        self.assertIn("engineering", payload["run"]["domains_failed"])

    def test_auditor_exception_marks_domain_failed(self):
        with patch.object(orchestrator, "build_auditors", return_value=[ExplodingAuditor()]):
            code = self.run_main("--run-id", "R1")
        self.assertEqual(code, 0)
        payload = json.loads((self.out / "report-R1.json").read_text(encoding="utf-8"))
        self.assertIn("engineering", payload["run"]["domains_failed"])
        self.assertEqual(payload["domains"][0]["status"], "failed")

    def test_failed_domain_does_not_mark_previous_finding_fixed(self):
        with patch.object(orchestrator, "build_auditors", return_value=[FixedFindingAuditor()]):
            self.run_main("--run-id", "R1")
        with patch.object(orchestrator, "build_auditors", return_value=[ExplodingAuditor()]):
            self.run_main("--run-id", "R2")
        registry = json.loads((self.out / "registry.json").read_text(encoding="utf-8"))
        entry = next(iter(registry["findings"].values()))
        self.assertEqual(entry["status"], "open")

    def test_no_writes_outside_output_dir(self):
        before = {
            path: path.read_bytes()
            for path in self.root.rglob("*")
            if path.is_file() and self.out not in path.parents
        }
        self.run_main("--run-id", "R1")
        after = {
            path: path.read_bytes()
            for path in self.root.rglob("*")
            if path.is_file() and self.out not in path.parents
        }
        self.assertEqual(before, after)

    def test_negative_limits_blocked(self):
        self.assertEqual(self.run_main("--timeout-seconds", "-1"), 2)


if __name__ == "__main__":
    unittest.main()

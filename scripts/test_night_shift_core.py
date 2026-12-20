import json
import tempfile
import unittest
from pathlib import Path

from night_shift.classify import (
    ClassificationError,
    priority_label,
    priority_score,
    validate_classification,
)
from night_shift.models import FileRef, Finding, RunMetadata
from night_shift.registry import (
    RegistryError,
    assign_identity,
    dedupe_findings,
    empty_registry,
    load_registry,
    save_registry_atomic,
    upsert_run,
    validate_registry,
)


def make_finding(**overrides):
    data = dict(
        domain="readability_contrast",
        rule="contrast-component-pair",
        title="Contraste insuficiente: SOAP",
        description="texto branco sobre superfície clara",
        evidence="idg.astro:1856",
        files=[FileRef("src/pages/calculadora/idg.astro", 1856)],
        severity="high",
        confidence="confirmed",
        impact="accessibility",
        effort="small",
        agent="atlas-developer",
    )
    data.update(overrides)
    return Finding(**data)


def make_run(run_id, succeeded, failed=()):
    return RunMetadata(
        run_id=run_id,
        started_at="2026-12-20T00:00:00Z",
        finished_at="2026-12-20T00:01:00Z",
        repo_root="/repo",
        git_sha="abc",
        branch="main",
        domains_run=list(succeeded) + list(failed),
        domains_succeeded=list(succeeded),
        domains_failed=list(failed),
    )


class IdentityAndDedupTests(unittest.TestCase):
    def test_identity_is_stable_when_line_changes(self):
        first = assign_identity(make_finding(files=[FileRef("a.astro", 10)]))
        second = assign_identity(make_finding(files=[FileRef("a.astro", 99)]))
        self.assertEqual(first.id, second.id)
        self.assertEqual(first.fingerprint, second.fingerprint)
        self.assertTrue(first.id.startswith("NS-CON-"))

    def test_identity_differs_by_file(self):
        first = assign_identity(make_finding(files=[FileRef("a.astro")]))
        second = assign_identity(make_finding(files=[FileRef("b.astro")]))
        self.assertNotEqual(first.id, second.id)

    def test_identity_differs_by_title(self):
        first = assign_identity(make_finding(title="Problema A"))
        second = assign_identity(make_finding(title="Problema B"))
        self.assertNotEqual(first.id, second.id)

    def test_dedup_keeps_higher_priority(self):
        low = make_finding(severity="low")
        high = make_finding(severity="critical")
        result = dedupe_findings([low, high])
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0].severity, "critical")


class ClassificationTests(unittest.TestCase):
    def test_invalid_severity_rejected(self):
        with self.assertRaises(ClassificationError):
            validate_classification("urgent", "confirmed", "accessibility", "small", "confirmed")

    def test_priority_grows_with_severity(self):
        low = priority_score("low", "accessibility", "confirmed", "small")
        high = priority_score("high", "accessibility", "confirmed", "small")
        self.assertGreater(high, low)

    def test_priority_falls_with_effort(self):
        small = priority_score("high", "accessibility", "confirmed", "small")
        large = priority_score("high", "accessibility", "confirmed", "large")
        self.assertGreater(small, large)

    def test_priority_labels(self):
        self.assertEqual(priority_label(500), "P0")
        self.assertEqual(priority_label(300), "P1")
        self.assertEqual(priority_label(200), "P2")
        self.assertEqual(priority_label(100), "P3")
        self.assertEqual(priority_label(1), "P4")


class RegistryPersistenceTests(unittest.TestCase):
    def test_roundtrip(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "registry.json"
            registry = empty_registry()
            finding = assign_identity(make_finding())
            upsert_run(registry, [finding], make_run("R1", ["readability_contrast"]), "2026-12-20T00:00:00Z")
            save_registry_atomic(path, registry)
            loaded = load_registry(path)
            self.assertEqual(loaded, registry)

    def test_missing_registry_starts_empty(self):
        with tempfile.TemporaryDirectory() as tmp:
            self.assertEqual(load_registry(Path(tmp) / "absent.json"), empty_registry())

    def test_corrupt_registry_fails_closed(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "registry.json"
            path.write_text("{not json", encoding="utf-8")
            with self.assertRaises(RegistryError):
                load_registry(path)

    def test_unknown_schema_rejected(self):
        with self.assertRaises(RegistryError):
            validate_registry({"schema_version": 99, "updated_at": None, "findings": {}})

    def test_invalid_entry_rejected(self):
        with self.assertRaises(RegistryError):
            validate_registry({
                "schema_version": 1,
                "updated_at": None,
                "findings": {"NS-X": {"id": "NS-X"}},
            })


class ComparisonTests(unittest.TestCase):
    def setUp(self):
        self.finding = assign_identity(make_finding())
        self.registry = empty_registry()

    def step(self, findings, run_id, succeeded=("readability_contrast",), failed=()):
        return upsert_run(self.registry, findings, make_run(run_id, succeeded, failed), "2026-12-20T00:00:00Z")

    def test_new_then_recurring(self):
        self.assertEqual(self.step([self.finding], "R1")["new"], [self.finding.id])
        self.assertEqual(self.step([self.finding], "R2")["recurring"], [self.finding.id])

    def test_fixed_then_regression(self):
        self.step([self.finding], "R1")
        self.assertEqual(self.step([], "R2")["fixed"], [self.finding.id])
        self.assertEqual(self.step([self.finding], "R3")["regressions"], [self.finding.id])

    def test_not_marked_fixed_when_domain_failed(self):
        self.step([self.finding], "R1")
        comparison = self.step([], "R2", succeeded=(), failed=("readability_contrast",))
        self.assertEqual(comparison["fixed"], [])
        entry = self.registry["findings"][self.finding.id]
        self.assertEqual(entry["status"], "open")

    def test_false_positive_is_suppressed_not_reopened(self):
        self.step([self.finding], "R1")
        self.registry["findings"][self.finding.id]["status"] = "false_positive"
        comparison = self.step([self.finding], "R2")
        self.assertEqual(comparison["suppressed"], [self.finding.id])
        self.assertEqual(self.registry["findings"][self.finding.id]["status"], "false_positive")

    def test_occurrences_and_history_accumulate(self):
        self.step([self.finding], "R1")
        self.step([self.finding], "R2")
        entry = self.registry["findings"][self.finding.id]
        self.assertEqual(entry["occurrences"], 2)
        self.assertEqual([event["event"] for event in entry["history"]], ["discovered", "recurring"])


if __name__ == "__main__":
    unittest.main()

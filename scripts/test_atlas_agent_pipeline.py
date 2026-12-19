import json
import tempfile
import unittest
import subprocess
from pathlib import Path

from atlas_agent_pipeline import (
    extract_json, load_discovery_report, validate_fix_scope,
    validate_changed_paths, validate_added_lines, validate_patch_target, apply_proposed_patch,
    PipelineBlocked, run_git, read_candidate_paths,
)


class AgentPipelineGuardTests(unittest.TestCase):
    def test_extracts_exact_json_schema_from_agent_output(self):
        result = extract_json('preface\n{"verdict":"approve","blockers":[],"important_findings":[],"suggestions":[]}\nend',
                              {"verdict", "blockers", "important_findings", "suggestions"})
        self.assertEqual(result["verdict"], "approve")

    def test_rejects_agent_json_with_extra_keys(self):
        with self.assertRaises(PipelineBlocked):
            extract_json('{"verdict":"approve","extra":1}', {"verdict"})

    def test_no_finding_report_is_valid_and_short_circuits(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / "report.json"
            path.write_text(json.dumps({"status":"no_finding","problem":None,"files":[],"evidence":None,"improvement":None,"risk":None,"validation":None}))
            self.assertEqual(load_discovery_report(path)["status"], "no_finding")

    def test_finding_requires_exactly_one_file(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / "report.json"
            path.write_text(json.dumps({"status":"finding","problem":"x","files":["a","b"],"evidence":"x","improvement":"x","risk":"low","validation":"x"}))
            with self.assertRaises(PipelineBlocked):
                load_discovery_report(path)

    def test_fix_scope_requires_explicit_low_risk_allowlist(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            target=root/"src/components/CustomTitle.astro"
            target.parent.mkdir(parents=True)
            target.write_text("safe")
            fix=root/"auto-fix.json"
            fix.write_text(json.dumps({"version":1,"max_files":1,"files":[{"path":"src/components/CustomTitle.astro","category":"generic_presentation","risk":"low","rationale":"Only editorial presentation."}]}))
            report={"files":["src/components/CustomTitle.astro"]}
            candidates=["src/components/CustomTitle.astro"]
            discovery=[{"path":"src/components/CustomTitle.astro","risk":"low","category":"generic_presentation"}]
            self.assertEqual(validate_fix_scope(report,candidates,discovery,fix,root),"src/components/CustomTitle.astro")

    def test_fix_scope_rejects_medium_risk(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            target=root/"src/components/CustomTitle.astro"
            target.parent.mkdir(parents=True)
            target.write_text("safe")
            fix=root/"auto-fix.json"
            fix.write_text(json.dumps({"version":1,"max_files":1,"files":[{"path":"src/components/CustomTitle.astro","category":"generic_presentation","risk":"medium","rationale":"Not low risk."}]}))
            with self.assertRaises(PipelineBlocked):
                validate_fix_scope({"files":["src/components/CustomTitle.astro"]},["src/components/CustomTitle.astro"],[{"path":"src/components/CustomTitle.astro","risk":"low","category":"generic_presentation"}],fix,root)

    def test_changed_paths_must_equal_the_single_target(self):
        validate_changed_paths(["src/components/CustomTitle.astro"],"src/components/CustomTitle.astro")
        with self.assertRaises(PipelineBlocked):
            validate_changed_paths(["src/components/CustomTitle.astro",".github/workflows/evil.yml"],"src/components/CustomTitle.astro")

    def test_patch_must_target_exactly_one_approved_file(self):
        good = "diff --git a/src/components/CustomTitle.astro b/src/components/CustomTitle.astro\n--- a/src/components/CustomTitle.astro\n+++ b/src/components/CustomTitle.astro\n@@ -1 +1 @@\n-old\n+new\n"
        validate_patch_target(good, "src/components/CustomTitle.astro")
        bad = good + "diff --git a/README.md b/README.md\n--- a/README.md\n+++ b/README.md\n@@ -1 +1 @@\n-old\n+new\n"
        with self.assertRaises(PipelineBlocked):
            validate_patch_target(bad, "src/components/CustomTitle.astro")

    def test_patch_rejects_file_mode_changes_and_preamble(self):
        valid = "diff --git a/src/components/CustomTitle.astro b/src/components/CustomTitle.astro\n--- a/src/components/CustomTitle.astro\n+++ b/src/components/CustomTitle.astro\n@@ -1 +1 @@\n-old\n+new\n"
        with self.assertRaises(PipelineBlocked):
            validate_patch_target("Agent says:\n" + valid, "src/components/CustomTitle.astro")
        with self.assertRaises(PipelineBlocked):
            validate_patch_target(valid.replace("--- a/", "new file mode 100644\n--- a/"), "src/components/CustomTitle.astro")

    def test_host_patch_applier_only_applies_checked_git_patch(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            subprocess.run(["git", "init", "-q"], cwd=root, check=True)
            target = root / "src/components/CustomTitle.astro"
            target.parent.mkdir(parents=True)
            target.write_text("old\n", encoding="utf-8")
            subprocess.run(["git", "add", "."], cwd=root, check=True)
            subprocess.run(["git", "-c", "user.email=t@example.invalid", "-c", "user.name=Test", "commit", "-qm", "initial"], cwd=root, check=True)
            patch = "diff --git a/src/components/CustomTitle.astro b/src/components/CustomTitle.astro\n--- a/src/components/CustomTitle.astro\n+++ b/src/components/CustomTitle.astro\n@@ -1 +1 @@\n-old\n+new\n"
            apply_proposed_patch(root, patch)
            self.assertEqual(target.read_text(encoding="utf-8"), "new\n")

    def test_security_guard_rejects_unsafe_additions(self):
        with self.assertRaises(PipelineBlocked):
            validate_added_lines('+ <div set:html={untrusted}>')

    def test_security_guard_accepts_safe_small_diff(self):
        self.assertEqual(validate_added_lines('+ const formatted = new Intl.DateTimeFormat("pt-BR");\n- old line'),2)

    def test_security_guard_limits_diff_size(self):
        with self.assertRaises(PipelineBlocked):
            validate_added_lines("\n".join(["+ line"]*81))

    def test_candidate_file_rejects_path_traversal(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / "candidates.txt"
            path.write_text("../secret.txt\n")
            with self.assertRaises(PipelineBlocked):
                read_candidate_paths(path)

    def test_git_status_preserves_porcelain_leading_column(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            subprocess.run(["git", "init", "-q"], cwd=root, check=True)
            subprocess.run(["git", "config", "user.email", "test@example.invalid"], cwd=root, check=True)
            subprocess.run(["git", "config", "user.name", "Test"], cwd=root, check=True)
            (root / "example.txt").write_text("before\n")
            subprocess.run(["git", "add", "example.txt"], cwd=root, check=True)
            subprocess.run(["git", "commit", "-qm", "initial"], cwd=root, check=True)
            (root / "example.txt").write_text("after\n")
            self.assertEqual(run_git(root, "status", "--porcelain", "--untracked-files=all"), " M example.txt")


if __name__ == "__main__":
    unittest.main()

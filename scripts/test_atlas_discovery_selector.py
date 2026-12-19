import json
import tempfile
import unittest
from pathlib import Path

from atlas_discovery_selector import load_allowlist, validate_candidates, is_safe_relative_path


class DiscoveryAllowlistTests(unittest.TestCase):
    def write_config(self, root, entries=None, max_files=5):
        config = {
            "version": 1,
            "max_files": max_files,
            "files": entries if entries is not None else [{
                "path": "src/components/CustomTitle.astro",
                "category": "generic_presentation",
                "risk": "low",
                "rationale": "Generic metadata presentation component.",
            }],
        }
        path = root / "allowlist.json"
        path.write_text(json.dumps(config), encoding="utf-8")
        return path

    def make_repo_file(self, root, path="src/components/CustomTitle.astro"):
        target = root / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text("const safe = true;\n", encoding="utf-8")
        return target

    def test_exact_allowlisted_real_file_is_selected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            config = self.write_config(root)
            self.make_repo_file(root)
            entries = load_allowlist(config)
            self.assertEqual(validate_candidates(entries, root), ["src/components/CustomTitle.astro"])

    def test_every_allowlisted_file_is_selected_without_recent_git_changes(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            config = self.write_config(root)
            self.make_repo_file(root)
            self.assertEqual(
                validate_candidates(load_allowlist(config), root),
                ["src/components/CustomTitle.astro"],
            )

    def test_path_traversal_absolute_and_windows_paths_are_rejected(self):
        for path in (
            "../src/components/CustomTitle.astro",
            ".",
            "/src/components/CustomTitle.astro",
            r"src\components\CustomTitle.astro",
            "src/../content/secret.md",
        ):
            with self.subTest(path=path):
                self.assertFalse(is_safe_relative_path(path))

    def test_clinical_and_workflow_paths_are_not_in_exact_allowlist(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            config = self.write_config(root)
            allowed_paths = {entry["path"] for entry in load_allowlist(config)}
            for path in (
                "src/lib/idg/engine/safety.ts",
                "src/lib/calc-engine/calculadoras/sofa-2.ts",
                "src/content/docs/clinica/sepse.md",
                ".github/workflows/deploy.yml",
                "package.json",
            ):
                with self.subTest(path=path):
                    self.assertNotIn(path, allowed_paths)

    def test_symlink_in_approved_path_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            outside = root / "outside"
            outside.mkdir()
            (outside / "CustomTitle.astro").write_text("safe", encoding="utf-8")
            (root / "src").symlink_to(outside, target_is_directory=True)
            config = self.write_config(root)
            with self.assertRaises(ValueError):
                validate_candidates(load_allowlist(config), root)

    def test_missing_approved_file_fails_closed(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            config = self.write_config(root)
            with self.assertRaises(ValueError):
                validate_candidates(load_allowlist(config), root)

    def test_duplicate_entries_are_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            entry = {
                "path": "src/components/CustomTitle.astro",
                "category": "generic_presentation",
                "risk": "low",
                "rationale": "Generic metadata presentation component.",
            }
            config = self.write_config(root, [entry, entry], max_files=2)
            with self.assertRaises(ValueError):
                load_allowlist(config)

    def test_unknown_top_level_or_entry_keys_are_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            config = self.write_config(root)
            data = json.loads(config.read_text(encoding="utf-8"))
            data["extra"] = True
            config.write_text(json.dumps(data), encoding="utf-8")
            with self.assertRaises(ValueError):
                load_allowlist(config)

    def test_allowlist_limit_is_enforced(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            config = self.write_config(root, max_files=6)
            with self.assertRaises(ValueError):
                load_allowlist(config)


if __name__ == "__main__":
    unittest.main()

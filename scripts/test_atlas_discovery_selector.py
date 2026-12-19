import unittest
from atlas_discovery_selector import ALLOWED_FILES, is_allowed_path, select_candidates

class CandidateAllowlistTests(unittest.TestCase):
    def test_exact_synthetic_fixtures_are_allowed(self):
        for path in ALLOWED_FILES:
            with self.subTest(path=path):
                self.assertTrue(is_allowed_path(path))

    def test_application_clinical_and_unknown_paths_are_rejected(self):
        paths = [
            "src/pages/index.astro",
            "src/content/docs/clinica/sepse.mdx",
            "src/components/clinical-widget.js",
            "scripts/atlas-autonomous-local.sh",
            ".github/workflows/atlas-nightly-discovery.yml",
            "docs/medical-guide.js",
            "scripts/discovery-fixtures/renamed.js",
        ]
        for path in paths:
            with self.subTest(path=path):
                self.assertFalse(is_allowed_path(path))

    def test_traversal_absolute_and_windows_paths_are_rejected(self):
        paths = [
            "../scripts/discovery-fixtures/elapsed-duration.js",
            "scripts/discovery-fixtures/../../src/secret.js",
            "/scripts/discovery-fixtures/elapsed-duration.js",
            r"scripts\discovery-fixtures\elapsed-duration.js",
        ]
        for path in paths:
            with self.subTest(path=path):
                self.assertFalse(is_allowed_path(path))

    def test_selection_deduplicates_and_caps_candidates(self):
        paths = [
            "src/pages/index.astro",
            "scripts/discovery-fixtures/elapsed-duration.js",
            "scripts/discovery-fixtures/elapsed-duration.js",
            "scripts/discovery-fixtures/ratio.js",
            "scripts/discovery-fixtures/label-rendering.js",
            "scripts/discovery-fixtures/safe-format.js",
        ]
        selected = select_candidates(paths)
        self.assertEqual(len(selected), 4)
        self.assertEqual(len(selected), len(set(selected)))
        self.assertEqual(set(selected), set(ALLOWED_FILES))

    def test_non_positive_limit_returns_empty(self):
        self.assertEqual(select_candidates(list(ALLOWED_FILES), 0), [])
        self.assertEqual(select_candidates(list(ALLOWED_FILES), -1), [])

if __name__ == "__main__":
    unittest.main()

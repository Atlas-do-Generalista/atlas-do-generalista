import shutil
import tempfile
import unittest
from pathlib import Path

from night_shift.auditors import (
    AuditContext,
    ContrastAuditor,
    EmojiAuditor,
    HardcodedColorsAuditor,
    MotionAuditor,
)
from night_shift.color import (
    composite,
    contrast_ratio,
    mix,
    parse_color,
    parse_token_blocks,
    resolve_vars,
    theme_tokens,
)

REPO_ROOT = Path(__file__).resolve().parent.parent
REAL_CUSTOM_CSS = REPO_ROOT / "src" / "assets" / "custom.css"


class ColorMathTests(unittest.TestCase):
    def test_hex_short_and_long(self):
        self.assertEqual(parse_color("#fff").to_hex(), "#ffffff")
        self.assertEqual(parse_color("#0f6b63").to_hex(), "#0f6b63")
        self.assertAlmostEqual(parse_color("#0f6b6380").a, 128 / 255, places=2)

    def test_rgb_and_hsl(self):
        self.assertEqual(parse_color("rgb(15, 107, 99)").to_hex(), "#0f6b63")
        self.assertEqual(parse_color("hsl(0, 0%, 100%)").to_hex(), "#ffffff")

    def test_black_white_contrast_is_21(self):
        ratio = contrast_ratio(parse_color("#000"), parse_color("#fff"))
        self.assertAlmostEqual(ratio, 21.0, places=2)

    def test_known_gray_contrast(self):
        ratio = contrast_ratio(parse_color("#777777"), parse_color("#ffffff"))
        self.assertGreater(ratio, 4.4)
        self.assertLess(ratio, 4.6)

    def test_color_mix_with_transparent_keeps_rgb_sets_alpha(self):
        mixed = parse_color("color-mix(in srgb, #b42318 12%, transparent)")
        self.assertAlmostEqual(mixed.a, 0.12, places=3)
        self.assertEqual(round(mixed.r), 0xB4)

    def test_composite_over_background(self):
        fg = parse_color("rgba(0,0,0,0.5)")
        bg = parse_color("#ffffff")
        self.assertEqual(composite(fg, bg).to_hex(), "#808080")

    def test_mix_weights(self):
        result = mix(parse_color("#000000"), parse_color("#ffffff"), 0.5)
        self.assertAlmostEqual(result.r, 127.5, places=1)


class TokenParsingTests(unittest.TestCase):
    def test_light_and_dark_are_separated(self):
        """Regressão: :root[data-theme='dark'] NÃO pode contaminar :root."""
        blocks = parse_token_blocks(REAL_CUSTOM_CSS.read_text(encoding="utf-8"))
        light = theme_tokens(blocks, "light")
        dark = theme_tokens(blocks, "dark")
        self.assertEqual(light["--atlas-bg"], "#f7f4ee")
        self.assertEqual(dark["--atlas-bg"], "#161513")
        self.assertNotEqual(light["--atlas-text"], dark["--atlas-text"])

    def test_resolve_vars_with_fallback(self):
        tokens = {"--a": "#000000", "--b": "var(--a)"}
        self.assertEqual(resolve_vars("var(--b)", tokens), "#000000")
        self.assertEqual(resolve_vars("var(--missing, #ff0000)", tokens), "#ff0000")


class AuditFixtureTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        (self.root / "src" / "assets").mkdir(parents=True)
        (self.root / "src" / "pages").mkdir(parents=True)
        shutil.copy(REAL_CUSTOM_CSS, self.root / "src" / "assets" / "custom.css")

    def tearDown(self):
        self.tmp.cleanup()

    def context(self):
        return AuditContext(self.root)

    def test_contrast_detects_inverted_surface_token(self):
        (self.root / "src" / "pages" / "soap.astro").write_text(
            "<style>\n.soap-block h4 { color: var(--sl-color-white); }\n</style>\n",
            encoding="utf-8",
        )
        result = ContrastAuditor().run(self.context())
        self.assertEqual(result.status, "ok")
        titles = [finding.title for finding in result.findings]
        self.assertTrue(any("SOAP" in title and "--sl-color-white" in title for title in titles), titles)

    def test_contrast_reports_unverifiable_when_tokens_missing(self):
        (self.root / "src" / "assets" / "custom.css").write_text(":root { --atlas-bg: #ffffff; }\n", encoding="utf-8")
        result = ContrastAuditor().run(self.context())
        self.assertEqual(result.status, "ok")
        self.assertTrue(any(f.confidence == "unverifiable" for f in result.findings))

    def test_hardcoded_color_detected(self):
        (self.root / "src" / "pages" / "x.astro").write_text(
            "<style>.a { color: #ff00aa; }</style>", encoding="utf-8"
        )
        result = HardcodedColorsAuditor().run(self.context())
        self.assertTrue(any("#ff00aa" in finding.title for finding in result.findings))

    def test_emoji_detected(self):
        (self.root / "src" / "pages" / "x.astro").write_text("<span>🚨 alerta</span>", encoding="utf-8")
        result = EmojiAuditor().run(self.context())
        self.assertEqual(len(result.findings), 1)

    def test_motion_patterns_detected(self):
        (self.root / "src" / "pages" / "x.astro").write_text(
            "<style>.a { transition: all 0.2s ease; } .b:hover { transform: translateY(-2px); }</style>",
            encoding="utf-8",
        )
        result = MotionAuditor().run(self.context())
        rules = {finding.rule for finding in result.findings}
        self.assertIn("motion-transition-all", rules)
        self.assertIn("motion-hover-translate", rules)

    def test_auditors_read_only(self):
        before = {path: path.read_bytes() for path in self.root.rglob("*") if path.is_file()}
        ContrastAuditor().run(self.context())
        HardcodedColorsAuditor().run(self.context())
        EmojiAuditor().run(self.context())
        MotionAuditor().run(self.context())
        after = {path: path.read_bytes() for path in self.root.rglob("*") if path.is_file()}
        self.assertEqual(before, after)

    def test_context_rejects_path_escape(self):
        with self.assertRaises(Exception):
            self.context().read_text("../outside.txt")


if __name__ == "__main__":
    unittest.main()

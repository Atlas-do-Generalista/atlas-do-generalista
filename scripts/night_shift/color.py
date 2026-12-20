"""Utilidades de cor e contraste WCAG (stdlib apenas)."""
from __future__ import annotations

import colorsys
import re
from dataclasses import dataclass

NAMED = {
    "white": (255, 255, 255, 1.0),
    "black": (0, 0, 0, 1.0),
    "transparent": (0, 0, 0, 0.0),
    "red": (255, 0, 0, 1.0),
}


@dataclass(frozen=True)
class RGBA:
    r: float
    g: float
    b: float
    a: float = 1.0

    def clamped(self) -> "RGBA":
        return RGBA(
            min(255, max(0, self.r)),
            min(255, max(0, self.g)),
            min(255, max(0, self.b)),
            min(1, max(0, self.a)),
        )

    def to_hex(self) -> str:
        r, g, b, a = self.clamped().r, self.g, self.b, self.a
        if a >= 0.999:
            return f"#{round(r):02x}{round(g):02x}{round(b):02x}"
        return f"#{round(r):02x}{round(g):02x}{round(b):02x}{round(a * 255):02x}"


def _num(raw: str) -> float:
    raw = raw.strip()
    if raw.endswith("%"):
        return float(raw[:-1]) * 255 / 100
    return float(raw)


def _alpha(raw: str | None) -> float:
    if raw is None:
        return 1.0
    raw = raw.strip()
    if raw.endswith("%"):
        return float(raw[:-1]) / 100
    return float(raw)


def _hsl_to_rgb(h: float, s: float, l: float) -> tuple[float, float, float]:
    r, g, b = colorsys.hls_to_rgb((h % 360) / 360, l, s)
    return r * 255, g * 255, b * 255


_HEX = re.compile(r"^#([0-9a-fA-F]{3,8})$")
_RGB = re.compile(r"^rgba?\((.*)\)$", re.IGNORECASE)
_HSL = re.compile(r"^hsla?\((.*)\)$", re.IGNORECASE)
_MIX = re.compile(r"^color-mix\(\s*in\s+srgb\s*,(.*)\)$", re.IGNORECASE | re.DOTALL)


def parse_color(value: str) -> RGBA | None:
    value = value.strip()
    if not value:
        return None
    lowered = value.lower()
    if lowered in NAMED:
        r, g, b, a = NAMED[lowered]
        return RGBA(r, g, b, a)
    match = _HEX.match(value)
    if match:
        raw = match.group(1)
        if len(raw) in {3, 4}:
            raw = "".join(ch * 2 for ch in raw)
        r = int(raw[0:2], 16)
        g = int(raw[2:4], 16)
        b = int(raw[4:6], 16)
        a = int(raw[6:8], 16) / 255 if len(raw) == 8 else 1.0
        return RGBA(r, g, b, a)
    match = _RGB.match(value)
    if match:
        parts = [part for part in re.split(r"[,\s/]+", match.group(1).strip()) if part]
        if len(parts) < 3:
            return None
        return RGBA(_num(parts[0]), _num(parts[1]), _num(parts[2]), _alpha(parts[3] if len(parts) > 3 else None))
    match = _HSL.match(value)
    if match:
        parts = [part for part in re.split(r"[,\s/]+", match.group(1).strip()) if part]
        if len(parts) < 3:
            return None
        h = float(parts[0].replace("deg", ""))
        s = float(parts[1].rstrip("%")) / 100
        l = float(parts[2].rstrip("%")) / 100
        r, g, b = _hsl_to_rgb(h, s, l)
        return RGBA(r, g, b, _alpha(parts[3] if len(parts) > 3 else None))
    match = _MIX.match(value)
    if match:
        inner = match.group(1)
        pieces = _split_top_level(inner)
        if len(pieces) != 2:
            return None
        first_color, first_weight = _parse_weighted(pieces[0])
        second_color, second_weight = _parse_weighted(pieces[1])
        if first_color is None or second_color is None:
            return None
        if first_weight is None and second_weight is None:
            first_weight, second_weight = 0.5, 0.5
        elif first_weight is None:
            first_weight = 1 - second_weight  # type: ignore[operator]
        elif second_weight is None:
            second_weight = 1 - first_weight
        total = first_weight + second_weight
        if total <= 0:
            return None
        return mix(first_color, second_color, first_weight / total)
    return None


def _parse_weighted(value: str) -> tuple[RGBA | None, float | None]:
    value = value.strip()
    match = re.match(r"^(.*?)(?:\s+([0-9.]+)%)?$", value)
    if not match:
        return None, None
    color_text, weight_text = match.group(1), match.group(2)
    color = parse_color(color_text)
    if color is None:
        return None, None
    return color, (float(weight_text) / 100 if weight_text is not None else None)


def _split_top_level(value: str) -> list[str]:
    parts: list[str] = []
    depth = 0
    current: list[str] = []
    for char in value:
        if char == "(":
            depth += 1
        elif char == ")":
            depth -= 1
        if char == "," and depth == 0:
            parts.append("".join(current))
            current = []
        else:
            current.append(char)
    if current:
        parts.append("".join(current))
    return parts


def mix(a: RGBA, b: RGBA, weight_a: float) -> RGBA:
    """Mistura em sRGB com alfa pré-multiplicado (semântica CSS color-mix)."""
    weight_a = min(1.0, max(0.0, weight_a))
    weight_b = 1.0 - weight_a
    out_a = a.a * weight_a + b.a * weight_b
    if out_a <= 0:
        return RGBA(0, 0, 0, 0)
    r = (a.r * a.a * weight_a + b.r * b.a * weight_b) / out_a
    g = (a.g * a.a * weight_a + b.g * b.a * weight_b) / out_a
    blue = (a.b * a.a * weight_a + b.b * b.a * weight_b) / out_a
    return RGBA(r, g, blue, out_a)


def composite(fg: RGBA, bg: RGBA) -> RGBA:
    """Compõe fg sobre bg (ambos podem ter alfa)."""
    out_a = fg.a + bg.a * (1 - fg.a)
    if out_a <= 0:
        return RGBA(0, 0, 0, 0)
    r = (fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / out_a
    g = (fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / out_a
    b = (fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / out_a
    return RGBA(r, g, b, out_a)


def relative_luminance(color: RGBA) -> float:
    def channel(value: float) -> float:
        c = value / 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b)


def contrast_ratio(a: RGBA, b: RGBA) -> float:
    la = relative_luminance(a)
    lb = relative_luminance(b)
    lighter, darker = max(la, lb), min(la, lb)
    return (lighter + 0.05) / (darker + 0.05)


def resolve_vars(value: str, tokens: dict[str, str], depth: int = 0) -> str:
    """Resolve var(--token[, fallback]) recursivamente (limite de profundidade)."""
    if depth > 10 or "var(" not in value:
        return value
    pattern = re.compile(r"var\(\s*(--[A-Za-z0-9_-]+)\s*(?:,([^()]*(?:\([^()]*\)[^()]*)*))?\)")
    match = pattern.search(value)
    if not match:
        return value
    name, fallback = match.group(1), (match.group(2) or "").strip()
    replacement = tokens.get(name)
    if replacement is None:
        replacement = fallback
    if not replacement:
        return value
    replaced = value[: match.start()] + replacement + value[match.end() :]
    return resolve_vars(replaced, tokens, depth + 1)


def parse_token_blocks(css: str) -> dict[str, dict[str, str]]:
    """Extrai declarações de blocos :root e :root[data-theme='dark']."""
    blocks: dict[str, dict[str, str]] = {}
    selectors = {
        "light": re.compile(r":root(?!\[)\s*\{"),
        "dark": re.compile(r":root\[data-theme=['\"]dark['\"]\]\s*\{"),
    }
    for key, pattern in selectors.items():
        for match in pattern.finditer(css):
            brace = css.find("{", match.start())
            depth = 0
            end = brace
            for position in range(brace, len(css)):
                if css[position] == "{":
                    depth += 1
                elif css[position] == "}":
                    depth -= 1
                    if depth == 0:
                        end = position
                        break
            body = css[brace + 1 : end]
            tokens = blocks.setdefault(key, {})
            for decl in re.findall(r"(--[A-Za-z0-9_-]+)\s*:\s*([^;]+);", body):
                tokens[decl[0]] = decl[1].strip()
    return blocks


def theme_tokens(blocks: dict[str, dict[str, str]], theme: str) -> dict[str, str]:
    base = dict(blocks.get("light", {}))
    if theme == "dark":
        base.update(blocks.get("dark", {}))
    return base

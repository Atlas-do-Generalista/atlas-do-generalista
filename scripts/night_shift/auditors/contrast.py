"""Auditoria de legibilidade e contraste (somente leitura)."""
from __future__ import annotations

import re

from ..color import (
    composite,
    contrast_ratio,
    parse_color,
    parse_token_blocks,
    resolve_vars,
    theme_tokens,
)
from ..models import FileRef, Finding
from .base import AuditContext, DomainResult

TOKENS_FILE = "src/assets/custom.css"
UI_PATTERNS = ("src/pages/**/*.astro", "src/components/**/*.astro", "src/assets/*.css")

# Pares semânticos que devem atender WCAG AA (4.5:1 para texto normal).
TOKEN_PAIRS: tuple[tuple[str, str, float, str], ...] = (
    ("--atlas-text", "--atlas-bg", 4.5, "Texto principal sobre fundo da página"),
    ("--atlas-text", "--atlas-surface", 4.5, "Texto principal sobre superfície"),
    ("--atlas-text-secondary", "--atlas-surface", 4.5, "Texto secundário sobre superfície"),
    ("--atlas-text-muted", "--atlas-surface", 4.5, "Texto mudo/metadados sobre superfície"),
    ("--atlas-accent", "--atlas-bg", 4.5, "Accent como texto sobre fundo"),
    ("--atlas-accent-contrast", "--atlas-accent", 4.5, "Texto sobre botão de accent"),
    ("--atlas-critical", "--atlas-critical-soft", 4.5, "Alerta crítico"),
    ("--atlas-warning", "--atlas-warning-soft", 4.5, "Alerta de atenção"),
    ("--atlas-positive", "--atlas-positive-soft", 4.5, "Alerta positivo"),
)

INVERTED_TEXT_TOKENS = ("--sl-color-white", "--sl-color-gray-1")

# Valores do Starlight para --sl-color-white, que se INVERTE entre temas
# (node_modules/@astrojs/starlight/style/props.css). Documentados aqui porque
# o Night Shift não lê node_modules.
STARLIGHT_DEFAULTS = {
    "light": {"--sl-color-white": "#ffffff"},
    "dark": {"--sl-color-white": "hsl(224, 10%, 10%)"},
}


def _resolve_color(value: str, tokens: dict[str, str]):
    resolved = resolve_vars(value, tokens)
    return parse_color(resolved), resolved


def _component_of(selector: str) -> str:
    selector = selector.lower()
    if "soap" in selector:
        return "SOAP"
    if "cognitive" in selector or "cf-" in selector:
        return "alerta cognitivo"
    if any(word in selector for word in ("alert", "warning", "danger", "critic", "badge")):
        return "alerta clínico"
    return "geral"


def _selector_before(lines: list[str], index: int) -> str:
    for position in range(index, -1, -1):
        line = lines[position]
        if "{" in line:
            match = re.search(r"([^{}]+)\{[^{}]*$", line)
            if match:
                return match.group(1).strip()
            return line.split("{")[0].strip()
    return "desconhecido"


class ContrastAuditor:
    id = "contrast"
    domain = "readability_contrast"
    description = "Contraste WCAG de tokens, temas claro/escuro e uso indevido de tokens de superfície como texto."

    def run(self, context: AuditContext) -> DomainResult:
        if not context.exists(TOKENS_FILE):
            return DomainResult(self.domain, "failed", note=f"Arquivo de tokens ausente: {TOKENS_FILE}")

        blocks = parse_token_blocks(context.read_text(TOKENS_FILE))
        if not blocks.get("light"):
            return DomainResult(self.domain, "failed", note="Nenhum token :root encontrado; contraste não verificável.")

        findings: list[Finding] = []
        for theme in ("light", "dark"):
            tokens = theme_tokens(blocks, theme)
            for name, value in STARLIGHT_DEFAULTS[theme].items():
                tokens.setdefault(name, value)
            findings.extend(self._audit_token_pairs(tokens, theme))
            findings.extend(self._audit_known_components(tokens, theme))
        findings.extend(self._audit_inverted_text_usage(context))
        return DomainResult(self.domain, "ok", findings=findings)

    def _audit_token_pairs(self, tokens: dict[str, str], theme: str) -> list[Finding]:
        findings: list[Finding] = []
        for text_token, bg_token, minimum, label in TOKEN_PAIRS:
            text, _ = _resolve_color(f"var({text_token})", tokens)
            background, _ = _resolve_color(f"var({bg_token})", tokens)
            if text is None or background is None:
                findings.append(self._unverifiable_pair(text_token, bg_token, label, theme))
                continue
            effective_bg = composite(background, parse_color("#ffffff") if theme == "light" else parse_color("#000000"))  # type: ignore[arg-type]
            effective_text = composite(text, effective_bg)
            ratio = contrast_ratio(effective_text, effective_bg)
            if ratio < minimum:
                findings.append(
                    Finding(
                        domain=self.domain,
                        rule="contrast-token-pair",
                        title=f"Contraste insuficiente: {label} (tema {theme})",
                        description=f"{text_token} sobre {bg_token} = {ratio:.2f}:1 (mínimo {minimum}:1).",
                        evidence=f"{text_token}={text.to_hex()} ; {bg_token}={effective_bg.to_hex()} ; razão={ratio:.2f}",
                        files=[FileRef(TOKENS_FILE)],
                        severity="high" if "Alerta" in label else "medium",
                        confidence="confirmed",
                        impact="accessibility",
                        effort="small",
                        agent="atlas-developer",
                        reproduction=f"Calcular contraste de {text_token} sobre {bg_token} no tema {theme}.",
                        acceptance=[
                            f"Razão >= {minimum}:1 no tema {theme}.",
                            "Teste automatizado cobre o par.",
                        ],
                        theme=theme,
                        text_color=text.to_hex(),
                        background_color=effective_bg.to_hex(),
                        contrast_ratio=round(ratio, 2),
                        wcag="1.4.3 Contraste (mínimo)",
                        root_cause="Combinação de tokens sem verificação de contraste.",
                    )
                )
        return findings

    def _unverifiable_pair(self, text_token: str, bg_token: str, label: str, theme: str) -> Finding:
        return Finding(
            domain=self.domain,
            rule="contrast-unverifiable",
            title=f"Contraste não verificável: {label} (tema {theme})",
            description=f"Não foi possível resolver {text_token} ou {bg_token} para uma cor final.",
            evidence=f"{text_token} / {bg_token}",
            files=[FileRef(TOKENS_FILE)],
            severity="medium",
            confidence="unverifiable",
            impact="accessibility",
            effort="small",
            agent="atlas-developer",
            reproduction="Inspecionar os tokens no CSS computado do navegador.",
            acceptance=["Resolver o token ou documentar a exceção normativa."],
            theme=theme,
            wcag="1.4.3",
            root_cause="Token com valor composto não resolvido estaticamente.",
        )

    def _audit_known_components(self, tokens: dict[str, str], theme: str) -> list[Finding]:
        """Pares reais de componentes relatados (SOAP e alerta cognitivo)."""
        findings: list[Finding] = []
        surface, _ = _resolve_color("var(--atlas-surface)", tokens)
        white, _ = _resolve_color("var(--sl-color-white)", tokens)
        gray1, _ = _resolve_color("var(--sl-color-gray-1)", tokens)
        warning, _ = _resolve_color("var(--atlas-warning)", tokens)
        if surface is None or white is None or gray1 is None or warning is None:
            return findings
        surface = composite(surface, parse_color("#ffffff") if theme == "light" else parse_color("#000000"))  # type: ignore[arg-type]

        casos = [
            ("SOAP: cabeçalho e letra da seção", white, surface, "1.4.3"),
            ("Alerta de segurança cognitiva: parágrafo", gray1, composite(parse_color("color-mix(in srgb, {} 12%, transparent)".format(warning.to_hex())), surface), "1.4.3"),  # type: ignore[arg-type]
        ]
        for label, text, background, wcag in casos:
            effective_text = composite(text, background)
            ratio = contrast_ratio(effective_text, background)
            if ratio >= 4.5:
                continue
            findings.append(
                Finding(
                    domain=self.domain,
                    rule="contrast-component-pair",
                    title=f"Contraste insuficiente: {label} (tema {theme})",
                    description=f"Texto {effective_text.to_hex()} sobre fundo {background.to_hex()} = {ratio:.2f}:1.",
                    evidence=f"{label}: texto={effective_text.to_hex()} fundo={background.to_hex()} razão={ratio:.2f}",
                    files=[FileRef("src/pages/calculadora/idg.astro")],
                    severity="high" if "cognitiva" in label.lower() else "medium",
                    confidence="confirmed",
                    impact="accessibility",
                    effort="small",
                    agent="atlas-developer",
                    reproduction="Abrir a página IDG no tema indicado e inspecionar o componente.",
                    acceptance=["Razão >= 4.5:1 no tema.", "Teste de regressão de contraste."],
                    page="IDG",
                    component=label,
                    theme=theme,
                    text_color=effective_text.to_hex(),
                    background_color=background.to_hex(),
                    contrast_ratio=round(ratio, 2),
                    wcag=wcag,
                    root_cause="Token de superfície/texto invertido entre temas.",
                )
            )
        return findings

    def _audit_inverted_text_usage(self, context: AuditContext) -> list[Finding]:
        """Detecta tokens de superfície usados como cor de texto (causa-raiz dos Casos A/B/C)."""
        grouped: dict[tuple[str, str, str], list[int]] = {}
        for file in context.iter_files(UI_PATTERNS):
            rel = file.relative_to(context.repo_root).as_posix()
            lines = file.read_text(encoding="utf-8", errors="replace").splitlines()
            for index, line in enumerate(lines):
                match = re.search(r"color:\s*(var\((--sl-color-(?:white|gray-1))\))", line)
                if not match:
                    continue
                token = match.group(2)
                component = _component_of(_selector_before(lines, index))
                grouped.setdefault((rel, token, component), []).append(index + 1)

        findings: list[Finding] = []
        for (rel, token, component), line_numbers in sorted(grouped.items()):
            lines_desc = ", ".join(str(number) for number in line_numbers[:4])
            suffix = "…" if len(line_numbers) > 4 else ""
            if token == "--sl-color-white":
                root_cause = (
                    "O Starlight inverte --sl-color-white entre temas: branco no claro e quase preto no escuro. "
                    "Usá-lo como texto produz branco sobre superfície clara no tema claro e escuro sobre fundo escuro no escuro."
                )
            else:
                root_cause = (
                    "--sl-color-gray-1 é um token de SUPERFÍCIE, não de texto. No tema claro é quase branco e no escuro é quase preto, "
                    "invertendo a legibilidade do conteúdo."
                )
            findings.append(
                Finding(
                    domain=self.domain,
                    rule="inverted-surface-token-as-text",
                    title=f"Token de superfície usado como texto: {token} em {component} ({rel})",
                    description=(
                        f"{len(line_numbers)} uso(s) de {token} como cor de texto em '{component}'. "
                        "Esse token não representa a cor de texto e se inverte entre temas."
                    ),
                    evidence=f"{rel}: linhas {lines_desc}{suffix}",
                    files=[FileRef(rel, line_numbers[0])],
                    severity="high" if component != "geral" else "medium",
                    confidence="confirmed",
                    impact="accessibility",
                    effort="small",
                    agent="atlas-developer",
                    reproduction="Abrir a página nos temas claro e escuro e inspecionar a cor computada do elemento.",
                    acceptance=[
                        "Substituir por --sl-color-text ou token semântico de texto.",
                        "Adicionar teste de contraste do componente.",
                    ],
                    page=rel.split("/")[-1],
                    component=component,
                    theme="light+dark",
                    wcag="1.4.3 Contraste (mínimo)",
                    root_cause=root_cause,
                    regression_extent="Afeta todos os componentes que reutilizam o mesmo seletor/token.",
                )
            )
        return findings

"""Detecta padrões de movimento genérico ou sem propósito."""
from __future__ import annotations

import re

from ..models import FileRef, Finding
from .base import AuditContext, DomainResult

PATTERNS = ("src/pages/**/*.astro", "src/components/**/*.astro", "src/assets/*.css")
RULES = (
    ("transition-all", re.compile(r"transition:\s*all\b"), "Transição genérica em todas as propriedades; anima layout e custa desempenho."),
    ("hover-translate", re.compile(r"translateY\("), "Deslocamento no hover; mover o card não é feedback apropriado."),
    ("looping-animation", re.compile(r"animate-(?:pulse|ping|bounce|spin)\b"), "Animação em loop sem estado vivo que a justifique."),
    ("keyframes", re.compile(r"@keyframes\b"), "Keyframes declarados; verificar se o movimento explica algo."),
)


class MotionAuditor:
    id = "motion"
    domain = "design_system"
    description = "Movimento genérico, em loop ou animando propriedades de layout."

    def run(self, context: AuditContext) -> DomainResult:
        grouped: dict[tuple[str, str], tuple[int, str]] = {}
        for file in context.iter_files(PATTERNS):
            rel = file.relative_to(context.repo_root).as_posix()
            for index, line in enumerate(file.read_text(encoding="utf-8", errors="replace").splitlines()):
                for rule, pattern, _ in RULES:
                    if pattern.search(line):
                        grouped.setdefault((rel, rule), (index + 1, line.strip()))
        findings = []
        for (rel, rule), (line_number, snippet) in sorted(grouped.items()):
            descricao = next(description for name, _, description in RULES if name == rule)
            findings.append(
                Finding(
                    domain=self.domain,
                    rule=f"motion-{rule}",
                    title=f"Movimento inadequado ({rule}) em {rel}",
                    description=descricao,
                    evidence=f"{rel}:{line_number} `{snippet[:120]}`",
                    files=[FileRef(rel, line_number)],
                    severity="low",
                    confidence="confirmed",
                    impact="performance",
                    effort="small",
                    agent="atlas-developer",
                    reproduction="Inspecionar a declaração de movimento no arquivo.",
                    acceptance=["Usar transição nomeada de cor/fundo/borda/opacidade/transform com uma única curva."],
                    root_cause="Padrão de animação copiado de template.",
                )
            )
        return DomainResult(self.domain, "ok", findings=findings)

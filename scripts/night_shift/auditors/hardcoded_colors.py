"""Detecta cores hardcoded fora do sistema de tokens."""
from __future__ import annotations

import re

from ..models import FileRef, Finding
from .base import AuditContext, DomainResult

PATTERNS = ("src/pages/**/*.astro", "src/components/**/*.astro")
COLOR = re.compile(r"(#[0-9a-fA-F]{3,8}\b|\brgba?\([^)]*\)|\bhsla?\([^)]*\))")
# Branco/preto puros e sombras neutras usados como texto sobre fundo sólido são aceitos.
ALLOWED = {"#fff", "#ffffff", "#000", "#000000"}
NEUTRAL_SHADOW = re.compile(r"^rgba?\(\s*0\s*,\s*0\s*,\s*0\b")


def _is_allowed(color: str) -> bool:
    return color in ALLOWED or bool(NEUTRAL_SHADOW.match(color))


class HardcodedColorsAuditor:
    id = "hardcoded_colors"
    domain = "design_system"
    description = "Cores hardcoded fora dos tokens semânticos do design system."

    def run(self, context: AuditContext) -> DomainResult:
        grouped: dict[tuple[str, str], list[int]] = {}
        for file in context.iter_files(PATTERNS):
            rel = file.relative_to(context.repo_root).as_posix()
            for index, line in enumerate(file.read_text(encoding="utf-8", errors="replace").splitlines()):
                if line.strip().startswith("--"):
                    continue
                for match in COLOR.finditer(line):
                    color = match.group(1).lower().replace(" ", "")
                    if _is_allowed(color):
                        continue
                    grouped.setdefault((rel, color), []).append(index + 1)

        findings = []
        for (rel, color), line_numbers in sorted(grouped.items()):
            findings.append(
                Finding(
                    domain=self.domain,
                    rule="hardcoded-color",
                    title=f"Cor hardcoded fora do design system: {color} em {rel}",
                    description=(
                        f"{len(line_numbers)} ocorrência(s) da cor {color} sem passar por token semântico. "
                        "Cores literais não acompanham a troca de tema e podem falhar contraste."
                    ),
                    evidence=f"{rel}: linhas {', '.join(map(str, line_numbers[:5]))}",
                    files=[FileRef(rel, line_numbers[0])],
                    severity="low",
                    confidence="confirmed",
                    impact="maintainability",
                    effort="small",
                    agent="atlas-developer",
                    reproduction="Buscar a cor literal no arquivo e comparar com os tokens de src/assets/custom.css.",
                    acceptance=[
                        "Substituir por token semântico (--atlas-*).",
                        "Se a cor for legítima, documentar a exceção.",
                    ],
                    theme="light+dark",
                    root_cause="Valor literal em vez de variável de design system.",
                )
            )
        return DomainResult(self.domain, "ok", findings=findings)

"""Detecta emoji decorativo na interface (guard de regressão)."""
from __future__ import annotations

import re

from ..models import FileRef, Finding
from .base import AuditContext, DomainResult

PATTERNS = ("src/pages/**/*.astro", "src/components/**/*.astro", "astro.config.mjs")
EMOJI = re.compile(
    "[\U0001F000-\U0001FAFF\u2600-\u26FF\u2700-\u27BF\u2B00-\u2BFF]"
)
# Símbolos tipográficos sem apresentação de emoji por padrão.
EMOJI_EXCLUDED = {"\u2713", "\u2714", "\u2717", "\u2718", "\u2605", "\u2606", "\u2192", "\u2190"}


class EmojiAuditor:
    id = "emoji"
    domain = "design_system"
    description = "Emoji usado como ícone ou decoração na interface."

    def run(self, context: AuditContext) -> DomainResult:
        findings = []
        for file in context.iter_files(PATTERNS):
            rel = file.relative_to(context.repo_root).as_posix()
            lines = file.read_text(encoding="utf-8", errors="replace").splitlines()
            hits = [
                (index + 1, match.group(0))
                for index, line in enumerate(lines)
                for match in EMOJI.finditer(line)
                if match.group(0) not in EMOJI_EXCLUDED
            ]
            if not hits:
                continue
            unique = sorted({char for _, char in hits})
            findings.append(
                Finding(
                    domain=self.domain,
                    rule="ui-emoji",
                    title=f"Emoji na interface: {rel}",
                    description=f"{len(hits)} emoji(s) encontrados ({' '.join(unique)}). A interface deve usar um único conjunto de ícones de linha.",
                    evidence=f"{rel}: linhas {', '.join(str(number) for number, _ in hits[:6])}",
                    files=[FileRef(rel, hits[0][0])],
                    severity="low",
                    confidence="confirmed",
                    impact="usability",
                    effort="small",
                    agent="atlas-developer",
                    reproduction="Abrir o arquivo e localizar os caracteres emoji.",
                    acceptance=["Substituir por ícone de linha do conjunto único ou remover."],
                    root_cause="Emoji usado no lugar de ícone vetorial.",
                )
            )
        return DomainResult(self.domain, "ok", findings=findings)

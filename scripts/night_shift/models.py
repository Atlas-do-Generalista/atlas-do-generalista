"""Modelos de dados do Atlas Night Shift Foundation.

Somente stdlib. Nenhum dado de paciente: os findings descrevem código,
tokens e componentes.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

DOMAINS = (
    "engineering",
    "calculators",
    "idg",
    "evidence",
    "medical_content",
    "ux_accessibility",
    "pediatrics_obstetrics",
    "security_privacy",
    "design_system",
    "readability_contrast",
    "forms_components",
)

SEVERITIES = ("critical", "high", "medium", "low", "info")
CONFIDENCES = ("confirmed", "likely", "suspected", "unverifiable")
IMPACTS = (
    "clinical_safety",
    "data_integrity",
    "security",
    "accessibility",
    "usability",
    "maintainability",
    "performance",
)
EFFORTS = ("trivial", "small", "medium", "large")
CLASSIFICATIONS = ("confirmed", "hypothesis", "false_positive", "improvement", "resolved")
STATUSES = ("open", "fixed", "false_positive", "resolved", "improvement")

DOMAIN_PREFIX = {
    "engineering": "ENG",
    "calculators": "CALC",
    "idg": "IDG",
    "evidence": "EVD",
    "medical_content": "MED",
    "ux_accessibility": "UXA",
    "pediatrics_obstetrics": "PED",
    "security_privacy": "SEC",
    "design_system": "DS",
    "readability_contrast": "CON",
    "forms_components": "FRM",
}


def normalize_text(value: str) -> str:
    """Normaliza texto para identidade estável (sem variar com espaços/caixa)."""
    return " ".join(value.lower().split())


@dataclass
class FileRef:
    path: str
    line: int | None = None

    def to_dict(self) -> dict[str, Any]:
        return {"path": self.path, "line": self.line}


@dataclass
class Finding:
    """Um achado estruturado do Night Shift."""

    domain: str
    rule: str
    title: str
    description: str
    evidence: str
    files: list[FileRef]
    severity: str
    confidence: str
    impact: str
    effort: str
    agent: str
    classification: str = "confirmed"
    reproduction: str = ""
    acceptance: list[str] = field(default_factory=list)
    page: str | None = None
    component: str | None = None
    theme: str | None = None
    viewport: str | None = None
    state: str | None = None
    text_color: str | None = None
    background_color: str | None = None
    contrast_ratio: float | None = None
    wcag: str | None = None
    root_cause: str | None = None
    regression_extent: str | None = None
    id: str = ""
    fingerprint: str = ""

    def identity_source(self) -> str:
        paths = "|".join(sorted({ref.path for ref in self.files}))
        return "|".join(
            [
                self.domain,
                self.rule,
                paths,
                normalize_text(self.title),
            ]
        )

    def to_dict(self) -> dict[str, Any]:
        data = {
            "id": self.id,
            "fingerprint": self.fingerprint,
            "domain": self.domain,
            "rule": self.rule,
            "title": self.title,
            "description": self.description,
            "evidence": self.evidence,
            "files": [ref.to_dict() for ref in self.files],
            "severity": self.severity,
            "confidence": self.confidence,
            "impact": self.impact,
            "effort": self.effort,
            "agent": self.agent,
            "classification": self.classification,
            "reproduction": self.reproduction,
            "acceptance": list(self.acceptance),
            "page": self.page,
            "component": self.component,
            "theme": self.theme,
            "viewport": self.viewport,
            "state": self.state,
            "text_color": self.text_color,
            "background_color": self.background_color,
            "contrast_ratio": self.contrast_ratio,
            "wcag": self.wcag,
            "root_cause": self.root_cause,
            "regression_extent": self.regression_extent,
        }
        return data


@dataclass
class RunMetadata:
    run_id: str
    started_at: str
    finished_at: str | None
    repo_root: str
    git_sha: str | None
    branch: str | None
    mode: str = "read_only"
    domains_run: list[str] = field(default_factory=list)
    domains_succeeded: list[str] = field(default_factory=list)
    domains_failed: list[str] = field(default_factory=list)
    domains_pending: list[str] = field(default_factory=list)
    truncated_findings: int = 0
    limits: dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> dict[str, Any]:
        return {
            "run_id": self.run_id,
            "started_at": self.started_at,
            "finished_at": self.finished_at,
            "repo_root": self.repo_root,
            "git_sha": self.git_sha,
            "branch": self.branch,
            "mode": self.mode,
            "domains_run": list(self.domains_run),
            "domains_succeeded": list(self.domains_succeeded),
            "domains_failed": list(self.domains_failed),
            "domains_pending": list(self.domains_pending),
            "truncated_findings": self.truncated_findings,
            "limits": dict(self.limits),
        }

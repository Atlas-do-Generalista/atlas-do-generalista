"""Classificação e priorização de findings do Night Shift."""
from __future__ import annotations

from .models import CLASSIFICATIONS, CONFIDENCES, EFFORTS, IMPACTS, SEVERITIES

SEVERITY_WEIGHT = {"critical": 5, "high": 4, "medium": 3, "low": 2, "info": 1}
IMPACT_WEIGHT = {
    "clinical_safety": 5,
    "security": 5,
    "data_integrity": 4,
    "accessibility": 4,
    "usability": 3,
    "maintainability": 2,
    "performance": 2,
}
CONFIDENCE_WEIGHT = {"confirmed": 4, "likely": 3, "suspected": 2, "unverifiable": 1}
EFFORT_WEIGHT = {"trivial": 1, "small": 2, "medium": 3, "large": 4}


class ClassificationError(ValueError):
    """Valor fora do domínio de classificação."""


def _require(value: str, allowed: tuple[str, ...], field: str) -> str:
    if value not in allowed:
        raise ClassificationError(f"{field} inválido: {value!r}. Permitido: {', '.join(allowed)}.")
    return value


def validate_classification(
    severity: str,
    confidence: str,
    impact: str,
    effort: str,
    classification: str,
) -> None:
    _require(severity, SEVERITIES, "severity")
    _require(confidence, CONFIDENCES, "confidence")
    _require(impact, IMPACTS, "impact")
    _require(effort, EFFORTS, "effort")
    _require(classification, CLASSIFICATIONS, "classification")


def priority_score(
    severity: str,
    impact: str,
    confidence: str,
    effort: str,
) -> int:
    """Prioridade determinística (inteiro). Maior = mais urgente.

    severity × impact × confidence ÷ effort, multiplicado por 10 para manter
    resolução inteira. Nunca usa ponto flutuante.
    """
    _require(severity, SEVERITIES, "severity")
    _require(impact, IMPACTS, "impact")
    _require(confidence, CONFIDENCES, "confidence")
    _require(effort, EFFORTS, "effort")
    numerador = (
        SEVERITY_WEIGHT[severity]
        * IMPACT_WEIGHT[impact]
        * CONFIDENCE_WEIGHT[confidence]
        * 10
    )
    return numerador // EFFORT_WEIGHT[effort]


def priority_label(score: int) -> str:
    if score >= 500:
        return "P0"
    if score >= 300:
        return "P1"
    if score >= 200:
        return "P2"
    if score >= 100:
        return "P3"
    return "P4"


def sort_key(finding) -> tuple[int, str]:
    """Ordena por prioridade decrescente e depois por ID (determinístico)."""
    return (-priority_score(finding.severity, finding.impact, finding.confidence, finding.effort), finding.id)

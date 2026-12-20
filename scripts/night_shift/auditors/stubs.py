"""Auditores ainda não implementados: status explícito, nunca 'sem findings'."""
from __future__ import annotations

from ..models import Finding
from .base import AuditContext, DomainResult


class StubAuditor:
    """Contrato reservado. Retorna not_implemented, não ok."""

    def __init__(self, domain: str, description: str) -> None:
        self.id = f"stub-{domain}"
        self.domain = domain
        self.description = description

    def run(self, context: AuditContext) -> DomainResult:  # noqa: ARG002
        return DomainResult(
            self.domain,
            "not_implemented",
            note="Contrato definido; investigação profunda será implementada em sprint futura.",
        )


def stub_auditors(contracts) -> list[StubAuditor]:
    return [
        StubAuditor(contract["domain"], contract["title"])
        for contract in contracts
        if contract["status"] != "implemented"
    ]

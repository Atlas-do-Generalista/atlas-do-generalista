"""Contrato base dos auditores somente leitura do Night Shift."""
from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterable, Protocol

from ..models import Finding


class UnsafePathError(ValueError):
    """Caminho fora da raiz do repositório ou via symlink."""


@dataclass
class AuditContext:
    repo_root: Path

    def __post_init__(self) -> None:
        self.repo_root = self.repo_root.resolve(strict=True)
        if not self.repo_root.is_dir():
            raise UnsafePathError(f"Raiz inválida: {self.repo_root}")

    def resolve(self, relative: str | Path) -> Path:
        candidate = (self.repo_root / relative).resolve(strict=False)
        if not candidate.is_relative_to(self.repo_root):
            raise UnsafePathError(f"Caminho escapa da raiz: {relative}")
        return candidate

    def read_text(self, relative: str | Path) -> str:
        path = self.resolve(relative)
        if not path.is_file():
            raise FileNotFoundError(f"Arquivo inexistente: {relative}")
        return path.read_text(encoding="utf-8", errors="replace")

    def exists(self, relative: str | Path) -> bool:
        return self.resolve(relative).is_file()

    def iter_files(self, patterns: Iterable[str]) -> list[Path]:
        found: set[Path] = set()
        for pattern in patterns:
            for path in self.repo_root.glob(pattern):
                if not path.is_file() or path.is_symlink():
                    continue
                rel = path.relative_to(self.repo_root)
                if any(part in {".git", "node_modules", "dist", ".astro"} for part in rel.parts):
                    continue
                found.add(path)
        return sorted(found)


@dataclass
class DomainResult:
    domain: str
    status: str  # ok | not_implemented | failed
    findings: list[Finding] = field(default_factory=list)
    note: str = ""

    def __post_init__(self) -> None:
        if self.status not in {"ok", "not_implemented", "failed"}:
            raise ValueError(f"status inválido: {self.status!r}")


class Auditor(Protocol):
    id: str
    domain: str
    description: str

    def run(self, context: AuditContext) -> DomainResult: ...

"""Registro persistente, deduplicação e histórico de findings do Night Shift."""
from __future__ import annotations

import hashlib
import json
import os
import tempfile
from pathlib import Path
from typing import Any, Iterable

from .classify import priority_score
from .models import DOMAIN_PREFIX, Finding, RunMetadata

SCHEMA_VERSION = 1
MAX_HISTORY_PER_FINDING = 200


class RegistryError(ValueError):
    """Registro ausente de integridade/schema: a execução deve falhar fechada."""


def assign_identity(finding: Finding) -> Finding:
    fingerprint = hashlib.sha256(finding.identity_source().encode("utf-8")).hexdigest()
    prefix = DOMAIN_PREFIX.get(finding.domain, "GEN")
    finding.fingerprint = fingerprint
    finding.id = f"NS-{prefix}-{fingerprint[:8]}"
    return finding


def dedupe_findings(findings: Iterable[Finding]) -> list[Finding]:
    """Deduplica por ID estável mantendo o de maior prioridade."""
    by_id: dict[str, Finding] = {}
    for finding in findings:
        assign_identity(finding)
        current = by_id.get(finding.id)
        if current is None:
            by_id[finding.id] = finding
            continue
        atual = priority_score(current.severity, current.impact, current.confidence, current.effort)
        novo = priority_score(finding.severity, finding.impact, finding.confidence, finding.effort)
        if novo > atual:
            by_id[finding.id] = finding
    return list(by_id.values())


def empty_registry() -> dict[str, Any]:
    return {"schema_version": SCHEMA_VERSION, "updated_at": None, "findings": {}}


def validate_registry(data: Any) -> dict[str, Any]:
    if not isinstance(data, dict) or set(data) != {"schema_version", "updated_at", "findings"}:
        raise RegistryError("Registro deve conter exatamente schema_version, updated_at e findings.")
    if type(data["schema_version"]) is not int or data["schema_version"] != SCHEMA_VERSION:
        raise RegistryError(f"Versão de schema do registro não suportada: {data['schema_version']!r}.")
    if data["updated_at"] is not None and not isinstance(data["updated_at"], str):
        raise RegistryError("updated_at deve ser string ISO ou null.")
    if not isinstance(data["findings"], dict):
        raise RegistryError("findings deve ser um objeto.")
    for finding_id, entry in data["findings"].items():
        if not isinstance(finding_id, str) or not isinstance(entry, dict):
            raise RegistryError("Entrada de registro inválida.")
        required = {"id", "fingerprint", "domain", "status", "first_seen", "last_seen", "occurrences", "latest", "history"}
        if not required.issubset(entry):
            raise RegistryError(f"Entrada {finding_id} incompleta.")
        if entry["id"] != finding_id:
            raise RegistryError(f"ID divergente na entrada {finding_id}.")
        if entry["status"] not in {"open", "fixed", "false_positive", "resolved", "improvement"}:
            raise RegistryError(f"Status inválido em {finding_id}: {entry['status']!r}.")
        if not isinstance(entry["history"], list):
            raise RegistryError(f"Histórico inválido em {finding_id}.")
    return data


def load_registry(path: Path) -> dict[str, Any]:
    if not path.exists():
        return empty_registry()
    try:
        raw = path.read_text(encoding="utf-8")
        data = json.loads(raw)
    except (OSError, json.JSONDecodeError) as exc:
        raise RegistryError(f"Não foi possível ler o registro {path}: {exc}") from exc
    return validate_registry(data)


def save_registry_atomic(path: Path, data: dict[str, Any]) -> None:
    validate_registry(data)
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=".registry-", suffix=".json", dir=str(path.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            json.dump(data, handle, ensure_ascii=False, indent=2, sort_keys=True)
            handle.write("\n")
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(tmp_name, path)
    except BaseException:
        if os.path.exists(tmp_name):
            os.unlink(tmp_name)
        raise


def _append_history(entry: dict[str, Any], event: dict[str, Any]) -> None:
    entry["history"].append(event)
    if len(entry["history"]) > MAX_HISTORY_PER_FINDING:
        entry["history"] = entry["history"][-MAX_HISTORY_PER_FINDING:]


def upsert_run(
    registry: dict[str, Any],
    findings: list[Finding],
    run: RunMetadata,
    timestamp: str,
) -> dict[str, list[str]]:
    """Atualiza o registro e devolve a comparação com execuções anteriores.

    Regra fail-closed: um finding só é marcado como corrigido se o domínio que
    o produziu executou com sucesso nesta execução.
    """
    validate_registry(registry)
    comparison: dict[str, list[str]] = {
        "new": [],
        "recurring": [],
        "regressions": [],
        "fixed": [],
        "suppressed": [],
        "improvements": [],
        "rejected": [],
    }
    entries = registry["findings"]
    current_ids = {finding.id for finding in findings}

    for finding in findings:
        payload = finding.to_dict()
        entry = entries.get(finding.id)
        if entry is None:
            entries[finding.id] = {
                "id": finding.id,
                "fingerprint": finding.fingerprint,
                "domain": finding.domain,
                "status": "improvement" if finding.classification == "improvement" else
                ("false_positive" if finding.classification == "false_positive" else "open"),
                "first_seen": timestamp,
                "last_seen": timestamp,
                "occurrences": 1,
                "latest": payload,
                "history": [{"run_id": run.run_id, "timestamp": timestamp, "event": "discovered", "note": finding.title}],
            }
            if finding.classification == "improvement":
                comparison["improvements"].append(finding.id)
            elif finding.classification == "false_positive":
                comparison["rejected"].append(finding.id)
            else:
                comparison["new"].append(finding.id)
            continue

        entry["last_seen"] = timestamp
        entry["occurrences"] = int(entry["occurrences"]) + 1
        entry["latest"] = payload

        if entry["status"] == "false_positive":
            _append_history(entry, {"run_id": run.run_id, "timestamp": timestamp, "event": "suppressed", "note": "Recorrência de finding marcado como falso positivo; não reaberto automaticamente."})
            comparison["suppressed"].append(finding.id)
        elif entry["status"] in {"fixed", "resolved"}:
            entry["status"] = "open"
            _append_history(entry, {"run_id": run.run_id, "timestamp": timestamp, "event": "regression", "note": "Finding reapareceu após ter sido marcado como corrigido."})
            comparison["regressions"].append(finding.id)
        elif finding.classification == "improvement":
            entry["status"] = "improvement"
            _append_history(entry, {"run_id": run.run_id, "timestamp": timestamp, "event": "recurring", "note": "Melhoria ainda proposta."})
            comparison["improvements"].append(finding.id)
        else:
            _append_history(entry, {"run_id": run.run_id, "timestamp": timestamp, "event": "recurring", "note": finding.title})
            comparison["recurring"].append(finding.id)

    succeeded = set(run.domains_succeeded)
    for finding_id, entry in entries.items():
        if finding_id in current_ids:
            continue
        if entry["status"] != "open":
            continue
        if entry["domain"] not in succeeded:
            # Domínio não executou: não é possível afirmar correção.
            continue
        entry["status"] = "fixed"
        _append_history(entry, {"run_id": run.run_id, "timestamp": timestamp, "event": "resolved", "note": "Finding ausente nesta execução de um domínio executado com sucesso."})
        comparison["fixed"].append(finding_id)

    for key in comparison:
        comparison[key].sort()
    registry["updated_at"] = timestamp
    return comparison

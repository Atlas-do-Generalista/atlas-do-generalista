"""Orquestrador do Atlas Night Shift Foundation (somente leitura).

Uso:
    python -m scripts.night_shift.orchestrator \
        --repo-root . \
        --output-dir .atlas-autonomous/reports/night-shift

Escreve apenas relatórios e o registro dentro do diretório de saída validado.
Nunca altera código de produção, allowlists, permissões ou workflows.
"""
from __future__ import annotations

import argparse
import contextlib
import signal
import subprocess
import sys
import threading
import traceback
from datetime import datetime, timezone
from pathlib import Path

from .auditors import (
    AuditContext,
    ContrastAuditor,
    EmojiAuditor,
    HardcodedColorsAuditor,
    MotionAuditor,
    UnsafePathError,
    stub_auditors,
)
from .classify import sort_key
from .contracts import CONTRACTS
from .models import RunMetadata
from .registry import (
    RegistryError,
    dedupe_findings,
    load_registry,
    save_registry_atomic,
    upsert_run,
)
from .report import build_report, write_report

EXIT_OK = 0
EXIT_ERROR = 1
EXIT_BLOCKED = 2


class BlockedError(RuntimeError):
    """Estado inseguro ou desconhecido: abortar sem escrever."""


class TimeoutExceeded(RuntimeError):
    pass


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


@contextlib.contextmanager
def time_limit(seconds: float):
    if seconds <= 0:
        raise TimeoutExceeded(f"Limite de tempo inválido: {seconds}")
    if not hasattr(signal, "SIGALRM") or threading.current_thread() is not threading.main_thread():
        yield
        return

    def handler(signum, frame):  # noqa: ARG001
        raise TimeoutExceeded(f"Tempo excedido após {seconds}s")

    previous = signal.signal(signal.SIGALRM, handler)
    signal.setitimer(signal.ITIMER_REAL, max(0.001, seconds))
    try:
        yield
    finally:
        signal.setitimer(signal.ITIMER_REAL, 0)
        signal.signal(signal.SIGALRM, previous)


def ensure_inside(root: Path, path: Path, label: str, allow_root: bool = False) -> Path:
    resolved = path.resolve(strict=False)
    if not resolved.is_relative_to(root):
        raise BlockedError(f"{label} fora da raiz do repositório: {resolved}")
    if resolved == root and not allow_root:
        raise BlockedError(f"{label} não pode ser a raiz do repositório.")
    relative = resolved.relative_to(root)
    probe = root
    for part in relative.parts:
        probe = probe / part
        if probe.is_symlink():
            raise BlockedError(f"{label} atravessa symlink: {probe}")
    return resolved


def git_metadata(root: Path) -> tuple[str | None, str | None]:
    def run(*args: str) -> str | None:
        try:
            result = subprocess.run(
                ["git", *args],
                cwd=root,
                text=True,
                capture_output=True,
                timeout=10,
                check=False,
            )
        except (OSError, subprocess.SubprocessError):
            return None
        return result.stdout.strip() if result.returncode == 0 else None

    return run("rev-parse", "HEAD"), run("branch", "--show-current")


def build_auditors(domains: list[str]):
    implemented = {
        "readability_contrast": [ContrastAuditor()],
        "design_system": [HardcodedColorsAuditor(), EmojiAuditor(), MotionAuditor()],
    }
    units = []
    contracts_by_domain = {contract["domain"]: contract for contract in CONTRACTS}
    for domain in domains:
        if domain not in contracts_by_domain:
            raise BlockedError(f"Domínio desconhecido: {domain}")
        if domain in implemented:
            units.extend(implemented[domain])
        else:
            units.extend(stub_auditors([contracts_by_domain[domain]]))
    return units


def parse_domains(raw: str | None) -> list[str]:
    all_domains = [contract["domain"] for contract in CONTRACTS]
    if raw is None:
        return all_domains
    requested = [item.strip() for item in raw.split(",") if item.strip()]
    if not requested:
        raise BlockedError("Lista de domínios vazia.")
    unknown = [item for item in requested if item not in all_domains]
    if unknown:
        raise BlockedError(f"Domínios desconhecidos: {', '.join(unknown)}")
    return requested


def run(args: argparse.Namespace) -> int:
    root = Path(args.repo_root).resolve(strict=True)
    if not root.is_dir():
        raise BlockedError(f"Raiz inválida: {root}")

    output_dir = ensure_inside(root, Path(args.output_dir), "output-dir")
    registry_path = ensure_inside(
        root,
        Path(args.registry) if args.registry else output_dir / "registry.json",
        "registry",
    )
    allowed_registry_roots = [output_dir, (root / ".atlas-autonomous" / "reports").resolve(strict=False)]
    if not any(registry_path.is_relative_to(candidate) for candidate in allowed_registry_roots):
        raise BlockedError("registry deve ficar dentro do output-dir ou de .atlas-autonomous/reports/.")

    domains = parse_domains(args.domains)
    context = AuditContext(root)

    # Fail-closed: registro corrompido ou incompatível aborta antes de qualquer escrita.
    registry = load_registry(registry_path)

    run_id = args.run_id or datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    sha, branch = git_metadata(root)
    run_meta = RunMetadata(
        run_id=run_id,
        started_at=utc_now(),
        finished_at=None,
        repo_root=str(root),
        git_sha=sha,
        branch=branch,
        mode="read_only",
        limits={
            "max_findings": args.max_findings,
            "timeout_seconds": args.timeout_seconds,
            "auditor_timeout_seconds": args.auditor_timeout_seconds,
        },
    )

    auditors = build_auditors(domains)
    findings = []
    domain_results = []
    domain_status: dict[str, list[str]] = {domain: [] for domain in domains}
    started = datetime.now(timezone.utc).timestamp()

    for auditor in auditors:
        remaining = args.timeout_seconds - (datetime.now(timezone.utc).timestamp() - started)
        if remaining <= 0:
            domain_status[auditor.domain].append("failed")
            domain_results.append(
                {"domain": auditor.domain, "auditor": auditor.id, "status": "failed", "findings_count": 0, "note": "Orçamento global de tempo esgotado."}
            )
            continue
        try:
            with time_limit(min(remaining, args.auditor_timeout_seconds)):
                result = auditor.run(context)
            domain_status[auditor.domain].append(result.status)
            findings.extend(result.findings)
            domain_results.append(
                {
                    "domain": auditor.domain,
                    "auditor": auditor.id,
                    "status": result.status,
                    "findings_count": len(result.findings),
                    "note": result.note,
                }
            )
        except TimeoutExceeded:
            domain_status[auditor.domain].append("failed")
            domain_results.append(
                {"domain": auditor.domain, "auditor": auditor.id, "status": "failed", "findings_count": 0, "note": "Timeout do auditor."}
            )
        except UnsafePathError as exc:
            domain_status[auditor.domain].append("failed")
            domain_results.append(
                {"domain": auditor.domain, "auditor": auditor.id, "status": "failed", "findings_count": 0, "note": f"Caminho inseguro: {exc}"}
            )
        except Exception as exc:  # noqa: BLE001
            domain_status[auditor.domain].append("failed")
            domain_results.append(
                {"domain": auditor.domain, "auditor": auditor.id, "status": "failed", "findings_count": 0, "note": f"Falha do auditor: {exc}"}
            )
            if args.verbose:
                traceback.print_exc()

    run_meta.domains_run = list(domains)
    run_meta.domains_succeeded = sorted(
        domain for domain, statuses in domain_status.items() if statuses and all(status == "ok" for status in statuses)
    )
    run_meta.domains_failed = sorted(
        domain for domain, statuses in domain_status.items() if "failed" in statuses
    )
    run_meta.domains_pending = sorted(
        domain
        for domain, statuses in domain_status.items()
        if statuses and all(status == "not_implemented" for status in statuses)
    )
    run_meta.finished_at = utc_now()

    unique = dedupe_findings(findings)
    ordered = sorted(unique, key=sort_key)
    if len(ordered) > args.max_findings:
        run_meta.truncated_findings = len(ordered) - args.max_findings
        ordered = ordered[: args.max_findings]

    comparison = upsert_run(registry, ordered, run_meta, utc_now())
    report = build_report(run_meta, ordered, comparison, domain_results)

    save_registry_atomic(registry_path, registry)
    md_path, json_path = write_report(output_dir, report)

    if not args.quiet:
        print(f"Night Shift {run_id}: {len(ordered)} finding(s).")
        print(f"Domínios OK: {', '.join(run_meta.domains_succeeded) or '—'}")
        print(f"Pendentes: {', '.join(run_meta.domains_pending) or '—'}")
        print(f"Falhas: {', '.join(run_meta.domains_failed) or '—'}")
        print(f"Novos: {len(comparison['new'])} · Recorrentes: {len(comparison['recurring'])} · Regressões: {len(comparison['regressions'])} · Corrigidos: {len(comparison['fixed'])}")
        print(f"Relatório: {md_path}")
        print(f"JSON: {json_path}")
        print(f"Registro: {registry_path}")
    return EXIT_OK


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Atlas Night Shift Foundation (somente leitura).")
    parser.add_argument("--repo-root", default=".")
    parser.add_argument("--output-dir", default=".atlas-autonomous/reports/night-shift")
    parser.add_argument("--registry", default=None)
    parser.add_argument("--domains", default=None, help="Lista separada por vírgula; padrão: todos.")
    parser.add_argument("--max-findings", type=int, default=200)
    parser.add_argument("--timeout-seconds", type=float, default=120)
    parser.add_argument("--auditor-timeout-seconds", type=float, default=30)
    parser.add_argument("--run-id", default=None)
    parser.add_argument("--quiet", action="store_true")
    parser.add_argument("--verbose", action="store_true")
    args = parser.parse_args(argv)

    if args.max_findings <= 0:
        print("ERRO: --max-findings deve ser positivo.", file=sys.stderr)
        return EXIT_BLOCKED
    if args.timeout_seconds <= 0 or args.auditor_timeout_seconds <= 0:
        print("ERRO: limites de tempo devem ser positivos.", file=sys.stderr)
        return EXIT_BLOCKED

    try:
        return run(args)
    except (BlockedError, RegistryError, UnsafePathError) as exc:
        print(f"NIGHT SHIFT BLOCKED: {exc}", file=sys.stderr)
        return EXIT_BLOCKED
    except Exception as exc:  # noqa: BLE001
        print(f"NIGHT SHIFT ERROR: {exc}", file=sys.stderr)
        if args.verbose:
            traceback.print_exc()
        return EXIT_ERROR


if __name__ == "__main__":
    raise SystemExit(main())

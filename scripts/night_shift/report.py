"""Geração do relatório consolidado (Markdown + JSON) do Night Shift."""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from .classify import priority_label, priority_score, sort_key
from .contracts import contracts_as_dicts
from .models import Finding, RunMetadata

REPORT_SCHEMA_VERSION = 1

LIMITATIONS = [
    "Validação em navegador (Playwright/axe-core) não executada neste ambiente; a verificação de contraste é programática a partir de tokens e CSS.",
    "Cores com transparência, gradientes ou overlays não resolvíveis estaticamente são marcadas como não verificáveis, nunca aprovadas.",
    "Os domínios marcados como pending não foram investigados e não devem ser lidos como 'sem findings'.",
    "O Night Shift não altera código de produção nesta sprint; findings são registros, não correções.",
]


def _count(items: list[str]) -> dict[str, int]:
    result: dict[str, int] = {}
    for item in items:
        result[item] = result.get(item, 0) + 1
    return dict(sorted(result.items()))


def build_report(
    run: RunMetadata,
    findings: list[Finding],
    comparison: dict[str, list[str]],
    domain_results: list[dict[str, Any]],
) -> dict[str, Any]:
    ordered = sorted(findings, key=sort_key)
    payload_findings = []
    for finding in ordered:
        item = finding.to_dict()
        item["priority"] = priority_score(finding.severity, finding.impact, finding.confidence, finding.effort)
        item["priority_label"] = priority_label(item["priority"])
        payload_findings.append(item)

    backlog = [
        {
            "id": item["id"],
            "title": item["title"],
            "domain": item["domain"],
            "severity": item["severity"],
            "confidence": item["confidence"],
            "effort": item["effort"],
            "priority": item["priority"],
            "priority_label": item["priority_label"],
        }
        for item in payload_findings
    ]

    return {
        "schema_version": REPORT_SCHEMA_VERSION,
        "run": run.to_dict(),
        "summary": {
            "findings": len(payload_findings),
            "by_severity": _count([item["severity"] for item in payload_findings]),
            "by_domain": _count([item["domain"] for item in payload_findings]),
            "by_classification": _count([item["classification"] for item in payload_findings]),
            "comparison": {key: len(value) for key, value in comparison.items()},
        },
        "comparison": comparison,
        "domains": domain_results,
        "contracts": contracts_as_dicts(),
        "findings": payload_findings,
        "backlog": backlog,
        "limitations": list(LIMITATIONS),
    }


def _finding_line(item: dict[str, Any]) -> str:
    return (
        f"| {item['priority_label']} | `{item['id']}` | {item['domain']} | {item['severity']} | "
        f"{item['confidence']} | {item['effort']} | {item['title']} |"
    )


def _ids_section(report: dict[str, Any], key: str) -> list[str]:
    ids = set(report["comparison"].get(key, []))
    return [item for item in report["findings"] if item["id"] in ids]


def render_markdown(report: dict[str, Any]) -> str:
    run = report["run"]
    summary = report["summary"]
    lines: list[str] = []
    lines.append(f"# Night Shift Report — {run['run_id']}")
    lines.append("")
    lines.append(f"- **Modo:** {run['mode']}")
    lines.append(f"- **Início:** {run['started_at']} · **Fim:** {run['finished_at']}")
    lines.append(f"- **SHA:** `{run['git_sha']}` · **Branch:** `{run['branch']}`")
    lines.append(f"- **Domínios executados:** {', '.join(run['domains_run']) or '—'}")
    lines.append(f"- **Domínios OK:** {', '.join(run['domains_succeeded']) or '—'}")
    lines.append(f"- **Domínios pendentes:** {', '.join(run['domains_pending']) or '—'}")
    lines.append(f"- **Domínios com falha:** {', '.join(run['domains_failed']) or '—'}")
    if run.get("truncated_findings"):
        lines.append(f"- **Findings truncados pelo limite:** {run['truncated_findings']}")
    lines.append("")

    lines.append("## Resumo")
    lines.append("")
    lines.append(f"Total de findings: **{summary['findings']}**")
    lines.append("")
    lines.append("| Severidade | Quantidade |")
    lines.append("|---|---|")
    for severity, count in summary["by_severity"].items():
        lines.append(f"| {severity} | {count} |")
    lines.append("")
    lines.append("| Comparação | Quantidade |")
    lines.append("|---|---|")
    for key, count in summary["comparison"].items():
        lines.append(f"| {key} | {count} |")
    lines.append("")

    lines.append("## Domínios")
    lines.append("")
    lines.append("| Domínio | Status | Findings | Observação |")
    lines.append("|---|---|---|---|")
    for domain in report["domains"]:
        lines.append(
            f"| {domain['domain']} | {domain['status']} | {domain.get('findings_count', 0)} | "
            f"{(domain.get('note') or '').replace('|', '/')} |"
        )
    lines.append("")

    sections = [
        ("Novos", "new"),
        ("Recorrentes", "recurring"),
        ("Regressões", "regressions"),
        ("Corrigidos nesta execução", "fixed"),
        ("Rejeitados / suprimidos", "suppressed"),
        ("Melhorias propostas", "improvements"),
    ]
    for title, key in sections:
        items = _ids_section(report, key)
        lines.append(f"## {title} ({len(items)})")
        lines.append("")
        if not items:
            lines.append("Nenhum.")
        for item in items:
            lines.append(f"- `{item['id']}` {item['title']} ({item['severity']}, {item['domain']})")
        lines.append("")

    lines.append("## Backlog priorizado")
    lines.append("")
    lines.append("| Prioridade | ID | Domínio | Severidade | Confiança | Esforço | Título |")
    lines.append("|---|---|---|---|---|---|---|")
    for item in report["backlog"]:
        lines.append(_finding_line(item))
    lines.append("")

    lines.append("## Detalhamento dos findings")
    lines.append("")
    for item in report["findings"]:
        lines.append(f"### `{item['id']}` — {item['title']}")
        lines.append("")
        lines.append(f"- **Domínio:** {item['domain']} · **Regra:** {item['rule']}")
        lines.append(f"- **Severidade:** {item['severity']} · **Confiança:** {item['confidence']} · **Impacto:** {item['impact']} · **Esforço:** {item['effort']}")
        lines.append(f"- **Agente:** {item['agent']} · **Classificação:** {item['classification']}")
        for ref in item["files"]:
            linha = f" linha {ref['line']}" if ref.get("line") else ""
            lines.append(f"- **Arquivo:** `{ref['path']}`{linha}")
        if item.get("theme"):
            lines.append(f"- **Tema:** {item['theme']}")
        if item.get("component"):
            lines.append(f"- **Componente:** {item['component']}")
        if item.get("wcag"):
            lines.append(f"- **WCAG:** {item['wcag']}")
        if item.get("contrast_ratio") is not None:
            lines.append(f"- **Contraste:** {item['contrast_ratio']}:1 (texto {item.get('text_color')} / fundo {item.get('background_color')})")
        lines.append("")
        lines.append(f"**Descrição.** {item['description']}")
        lines.append("")
        lines.append(f"**Evidência.** {item['evidence']}")
        lines.append("")
        if item.get("root_cause"):
            lines.append(f"**Causa-raiz provável.** {item['root_cause']}")
            lines.append("")
        if item.get("reproduction"):
            lines.append(f"**Reprodução.** {item['reproduction']}")
            lines.append("")
        if item.get("acceptance"):
            lines.append("**Critérios de aceite.**")
            for criterion in item["acceptance"]:
                lines.append(f"- {criterion}")
            lines.append("")

    lines.append("## Limitações")
    lines.append("")
    for limitation in report["limitations"]:
        lines.append(f"- {limitation}")
    lines.append("")
    return "\n".join(lines)


def write_report(output_dir: Path, report: dict[str, Any]) -> tuple[Path, Path]:
    """Grava report-<run_id>.md/json. O output_dir já deve ter sido validado."""
    run_id = report["run"]["run_id"]
    output_dir.mkdir(parents=True, exist_ok=True)
    json_path = output_dir / f"report-{run_id}.json"
    md_path = output_dir / f"report-{run_id}.md"
    json_path.write_text(json.dumps(report, ensure_ascii=False, indent=2, sort_keys=False) + "\n", encoding="utf-8")
    md_path.write_text(render_markdown(report), encoding="utf-8")
    return md_path, json_path

"""Contratos dos agentes de investigação do Night Shift.

Cada contrato descreve o domínio, o agente responsável, o que pode ler,
o que nunca pode fazer e o schema de saída. Contratos `pending` não são
executados nesta sprint e NUNCA são reportados como "sem findings".
"""
from __future__ import annotations

from typing import Any

FORBIDDEN_COMMON = (
    "editar arquivos de produção",
    "executar comandos no repositório",
    "fazer commit, push ou abrir PR",
    "ampliar allowlists ou permissões",
    "publicar conteúdo clínico",
    "acessar dados reais de pacientes",
    "incluir PII/PHI em relatórios",
    "fazer merge",
)

OUTPUT_SCHEMA = {
    "domain": "str",
    "status": "ok | not_implemented | failed",
    "findings": "list[Finding]",
    "note": "str",
}

CONTRACTS: tuple[dict[str, Any], ...] = (
    {
        "domain": "engineering",
        "title": "Engenharia e arquitetura",
        "agent": "atlas-explorer",
        "qwen_card": ".qwen/agents/atlas-explorer.md",
        "atlas_card": ".atlas-autonomous/agents/coordinator.md",
        "status": "pending",
        "inputs": ["src/**", "scripts/**", "package.json", "tsconfig.json", "docs/**"],
        "outputs": ["duplicação", "acoplamento", "código morto", "pontos únicos de falha"],
    },
    {
        "domain": "calculators",
        "title": "Calculadoras e integridade matemática",
        "agent": "atlas-medical-auditor",
        "qwen_card": ".qwen/agents/atlas-medical-auditor.md",
        "atlas_card": ".atlas-autonomous/agents/medical-researcher.md",
        "status": "pending",
        "inputs": ["src/lib/calc-engine/**", "src/lib/clinical-fields/**"],
        "outputs": ["fórmula divergente", "limite ausente", "unidade inconsistente", "oráculo independente ausente"],
    },
    {
        "domain": "idg",
        "title": "IDG e segurança do raciocínio clínico",
        "agent": "atlas-medical-auditor",
        "qwen_card": ".qwen/agents/atlas-medical-auditor.md",
        "atlas_card": ".atlas-autonomous/agents/medical-researcher.md",
        "status": "pending",
        "inputs": ["src/lib/idg/**"],
        "outputs": ["falso negativo perigoso", "fechamento prematuro", "ausência interpretada como negativo", "triggerMode inadequado"],
    },
    {
        "domain": "evidence",
        "title": "Evidências científicas",
        "agent": "atlas-medical-auditor",
        "qwen_card": ".qwen/agents/atlas-medical-auditor.md",
        "atlas_card": ".atlas-autonomous/agents/medical-researcher.md",
        "status": "pending",
        "inputs": ["src/lib/clinical-governance/**", "docs/**"],
        "outputs": ["referência ausente", "referência não rastreável", "versão desatualizada"],
    },
    {
        "domain": "medical_content",
        "title": "Conteúdo médico",
        "agent": "atlas-medical-auditor",
        "qwen_card": ".qwen/agents/atlas-medical-auditor.md",
        "atlas_card": ".atlas-autonomous/agents/medical-researcher.md",
        "status": "pending",
        "inputs": ["src/content/**"],
        "outputs": ["unidade inconsistente", "contraindicação ausente", "recomendação categórica sem referência"],
    },
    {
        "domain": "ux_accessibility",
        "title": "UX, acessibilidade e responsividade",
        "agent": "atlas-developer",
        "qwen_card": ".qwen/agents/atlas-developer.md",
        "atlas_card": ".atlas-autonomous/agents/developer.md",
        "status": "pending",
        "inputs": ["src/pages/**", "src/components/**", "src/assets/**"],
        "outputs": ["overflow", "alvo de toque pequeno", "navegação por teclado quebrada", "estado de foco ausente"],
    },
    {
        "domain": "pediatrics_obstetrics",
        "title": "Pediatria e gestação",
        "agent": "atlas-medical-auditor",
        "qwen_card": ".qwen/agents/atlas-medical-auditor.md",
        "atlas_card": ".atlas-autonomous/agents/medical-researcher.md",
        "status": "pending",
        "inputs": ["src/lib/pediatrics/**", "src/pages/calculadora/crianca.astro", "src/pages/calculadora/gestacao.astro", "docs/pediatria/**"],
        "outputs": ["faixa etária inadequada", "curva OMS divergente", "limite gestacional ausente"],
    },
    {
        "domain": "security_privacy",
        "title": "Segurança e privacidade",
        "agent": "atlas-security-auditor",
        "qwen_card": ".qwen/agents/atlas-security-auditor.md",
        "atlas_card": ".atlas-autonomous/agents/security-auditor.md",
        "status": "pending",
        "inputs": ["src/**", "astro.config.mjs", ".github/workflows/**"],
        "outputs": ["XSS", "segredo exposto", "dado clínico transmitido", "permissão excessiva"],
    },
    {
        "domain": "design_system",
        "title": "Design system e consistência visual",
        "agent": "atlas-developer",
        "qwen_card": ".qwen/agents/atlas-developer.md",
        "atlas_card": ".atlas-autonomous/agents/developer.md",
        "status": "implemented",
        "auditor": "hardcoded_colors",
        "inputs": ["src/assets/custom.css", "src/pages/**", "src/components/**"],
        "outputs": ["cor fora de token", "raio inconsistente", "peso tipográfico excessivo"],
    },
    {
        "domain": "readability_contrast",
        "title": "Legibilidade e contraste",
        "agent": "atlas-developer",
        "qwen_card": ".qwen/agents/atlas-developer.md",
        "atlas_card": ".atlas-autonomous/agents/developer.md",
        "status": "implemented",
        "auditor": "contrast",
        "inputs": ["src/assets/custom.css", "src/pages/**", "src/components/**"],
        "outputs": ["par text/fundo abaixo de WCAG AA", "token de tema invertido usado como texto", "alerta clínico ilegível"],
    },
    {
        "domain": "forms_components",
        "title": "Formulários e componentes interativos",
        "agent": "atlas-developer",
        "qwen_card": ".qwen/agents/atlas-developer.md",
        "atlas_card": ".atlas-autonomous/agents/developer.md",
        "status": "pending",
        "inputs": ["src/pages/calculadora/**"],
        "outputs": ["campo sem label", "erro não associado", "botão sem funcionalidade", "dado perdido"],
    },
)


def get_contract(domain: str) -> dict[str, Any] | None:
    for contract in CONTRACTS:
        if contract["domain"] == domain:
            return contract
    return None


def contracts_as_dicts() -> list[dict[str, Any]]:
    return [
        {
            **contract,
            "forbidden": list(FORBIDDEN_COMMON),
            "output_schema": OUTPUT_SCHEMA,
        }
        for contract in CONTRACTS
    ]

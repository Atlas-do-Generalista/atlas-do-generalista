# Auditoria da Infraestrutura Autônoma Preexistente

**Sprint 1 · 2026-12-20 · Branch `feat/night-shift-foundation` · Somente leitura**

## 1. Inventário inspecionado

| Área | Arquivos |
|---|---|
| Configuração autônoma | `.atlas-autonomous/config.yml`, `BUDGET.yml`, `BACKLOG.yml`, `aider.model.settings.yml` |
| Políticas | `.atlas-autonomous/policies/permissions.yml`, `risk-classification.yml` |
| Escopo | `.atlas-autonomous/DISCOVERY_SCOPE.md`, `README.md`, `PROJECT_CONTEXT.md` |
| Allowlists | `.atlas-autonomous/discovery-allowlist.json`, `auto-fix-allowlist.json` |
| Prompts | `.atlas-autonomous/prompts/nightly-discovery.md`, `local-execution.md` |
| Agentes | `.atlas-autonomous/agents/*.md` (7), `.qwen/agents/*.md` (7) |
| Scripts | `scripts/atlas_agent_pipeline.py`, `atlas_discovery_selector.py`, `atlas-autonomous-local.sh`, `scripts/night_shift/` (vazio) |
| Workflows | `.github/workflows/atlas-nightly-discovery.yml`, `atlas-agent-remediation.yml`, `atlas-autonomous-quality.yml`, `validate.yml`, `deploy.yml` |
| Testes | `scripts/test_atlas_agent_pipeline.py`, `test_atlas_agent_pipeline_integration.py`, `test_atlas_discovery_selector.py` |

## 2. Capacidades existentes e funcionais

1. **Descoberta noturna read-only** (02:00 America/Sao_Paulo, `0 5 * * *` UTC), ativada por `ATLAS_AUTONOMOUS_ENABLED=true`, executando Aider em modo `ask` sobre arquivos reais da allowlist.
2. **Seletor fail-closed** que valida schema, rejeita traversal, caminhos absolutos, duplicatas, symlink em qualquer componente, arquivos ausentes e limite rígido de 5 arquivos.
3. **Remediação cloud em 7 papéis** (explorer, developer, tester, reviewer, security auditor, medical auditor, documenter), com patch unificado como dado e aplicação determinística pelo host após `git apply --check`.
4. **Gates determinísticos** no host: allowlist exata de 1 arquivo, limite de 80 linhas, validação de caminhos alterados, bloqueio de padrões inseguros (`innerHTML`, `eval`, `<script`, `on*=`, etc.).
5. **Revisão por agentes** com veredictos estruturados e bloqueio em qualquer dúvida.
6. **Dois workflows reutilizáveis** (`validate.yml` e `atlas-autonomous-quality.yml`) sobre o SHA exato da PR antes do merge squash.
7. **Merge automático condicionado** (somente em `atlas-agent-remediation.yml`) e deploy explícito após merge.
8. **Execução local manual** em sandbox Docker com clone temporário e PR isolada.
9. **Orçamento**: teto mensal de US$ 3, sem recarga automática, parada antes de exceder.
10. **Testes de fundação** em Python (unittest).

## 3. Limitações de escopo

- A descoberta cobre **somente** `src/components/CustomTitle.astro` (1 arquivo).
- A auto-fix cobre **somente** o mesmo arquivo.
- Não há registro de findings entre execuções, deduplicação, histórico, comparação ou backlog gerado automaticamente.
- Não há investigação visual, de contraste, acessibilidade, responsividade, IDG, calculadoras, evidências ou conteúdo médico.
- `scripts/night_shift/` existia vazio: não havia fundação de investigação noturna local.
- Não há execução automatizada de axe/Playwright.

## 4. Redundâncias

| Redundância | Evidência | Observação |
|---|---|---|
| Duas allowlists com o mesmo caminho | `discovery-allowlist.json` e `auto-fix-allowlist.json` | Justificável: descoberta ≠ escrita, mas a manutenção é duplicada |
| Cartões de agente em dois diretórios | `.qwen/agents/` e `.atlas-autonomous/agents/` | O pipeline lê ambos (`AGENTS[qwen]/[atlas]`) |
| Validação do JSON de descoberta em dois lugares | Python inline em `atlas-nightly-discovery.yml` (linhas 139-204) e `load_discovery_report` em `atlas_agent_pipeline.py` | Regras parcialmente sobrepostas |
| Configuração de limites em `config.yml` e `BUDGET.yml` | ambos | Valores coincidem, mas podem divergir |

## 5. Inconsistências entre documentação, configuração e código

| Inconsistência | Evidência | Impacto |
|---|---|---|
| README sugere que a remediação pode fazer merge automático; `config.yml` tem `git.auto_merge: false`, mas `cloud_remediation.auto_merge_after_all_gates: true` | `README.md:40`, `config.yml:31,51` | Leitura confusa; são camadas diferentes (git genérico vs remediação cloud) |
| `autonomy: ambitious` contra `permissions.yml` `default: deny` | `config.yml:5`, `permissions.yml:1` | Contradição aparente de postura |
| `BACKLOG.yml` referencia PRs #26/#34/#35/#36 | `BACKLOG.yml:12` | Podem estar obsoletas; exigem revalidação no GitHub |
| `activation.cloud_discovery_default: false` | `config.yml:10` | Descoberta só roda com variável do repositório |
| `README` fala em "02:00 BRT" | cron UTC `0 5 * * *` | Correto (Brasil sem horário de verão), mas depende de fuso fixo |
| Teste de integração invoca `python` (não `python3`) | `scripts/test_atlas_agent_pipeline_integration.py:135` | Falha em ambientes sem o alias `python`; observado nesta auditoria. Não alterado (fora do escopo) |

## 6. Riscos de segurança

| Risco | Evidência | Mitigação existente | Avaliação |
|---|---|---|---|
| Autonomia de escrita + merge automático | `atlas-agent-remediation.yml`, `permissions.yml` | Allowlist exata, 7 papéis, gates, workflows, SHA | Residual: alto poder, mas fortemente restrito a 1 arquivo não clínico |
| Ações do GitHub fixadas por tag móvel | `actions/checkout@v4`, `setup-node@v4`, `upload-pages-artifact@v3`, `deploy-pages@v4` | Tags oficiais | Supply chain: recomenda-se pin por SHA |
| Download externo no CI | `atlas-autonomous-quality.yml:47` (`curl` actionlint) | Hash SHA-256 verificado | Baixo, mas é dependência de rede |
| Conteúdo do modelo como dado não confiável | prompts/pipeline | Host revalida patch e padrões perigosos | Adequado |
| Segredos | `QWEN_API_KEY` só no job do modelo; job de publicação sem a chave | Separação de jobs | Adequado |
| Permissões | `contents: read` na descoberta; escrita só no job de publicação | Mínimo | Adequado |
| Dados clínicos/PII | Descoberta envia código ao provedor Groq | Nenhum dado de paciente no repositório | Adequado, mas exige manter o repo livre de PHI |

## 7. Oportunidades de reaproveitamento

- Diretório `.atlas-autonomous/reports/` para os relatórios do Night Shift.
- Vocabulário de risco (`risk-classification.yml`) para classificar findings.
- Cartões de agente (`.qwen/agents`, `.atlas-autonomous/agents`) como referência dos contratos dos 11 domínios.
- Padrão de testes `unittest` descobertos por `python -m unittest discover -s scripts`.
- Validação de caminhos do seletor (traversal/symlink) como referência para o isolamento do Night Shift.
- Workflow `atlas-autonomous-quality.yml` como ponto de integração de novos testes da fundação.

## 8. O que foi criado nesta sprint

`scripts/night_shift/` (fundação read-only), `scripts/test_night_shift_*.py` (46 testes) e a documentação em `docs/night-shift/`. Nenhuma allowlist, permissão, workflow ou arquivo de produção foi alterado.

## 9. Conclusão

A infraestrutura existente é madura em isolamento de escrita e governança de merge, mas **não** possui investigação contínua multi-domínio nem memória de findings. O Night Shift Foundation preenche essa lacuna reaproveitando o vocabulário de risco, o diretório de relatórios e os contratos de agente, sem duplicar o pipeline de remediação.

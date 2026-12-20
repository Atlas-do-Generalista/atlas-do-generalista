# Atlas Night Shift Foundation — Arquitetura

**Sprint 1 · 2026-12-20 · Branch `feat/night-shift-foundation` · Base `origin/main` `ad14fd5`**

## 1. Objetivo

Fundação de investigação noturna **somente leitura** do repositório, reaproveitando a infraestrutura autônoma existente, sem duplicá-la e sem ampliar permissões clínicas.

## 2. Auditoria da infraestrutura preexistente

| Mecanismo existente | O que já faz | Reaproveitamento |
|---|---|---|
| `.atlas-autonomous/config.yml` | Orçamento, limites, branches, `auto_merge: false`, `push_to_main: false`, limites clínicos | Lido como fonte de limites (não modificado) |
| `.atlas-autonomous/BUDGET.yml` | Teto mensal, sem recarga automática, parar antes de exceder | Respeitado; o Night Shift não faz chamadas pagas nesta sprint |
| `.atlas-autonomous/policies/permissions.yml` | `default: deny`, caminhos negados, operações proibidas | Referência de isolamento (não modificado) |
| `.atlas-autonomous/policies/risk-classification.yml` | low/medium/high/critical | Reusado para classificar findings |
| `.atlas-autonomous/discovery-allowlist.json` + `scripts/atlas_discovery_selector.py` | Seleção fail-closed de arquivos reais, rejeição de traversal/symlink | Reusado para escopo de escrita; **não** limita a leitura do Night Shift (que é read-only) |
| `.atlas-autonomous/auto-fix-allowlist.json` + `scripts/atlas_agent_pipeline.py` | Remediação low-risk com 7 papéis e gates | **Fora do escopo**: o Night Shift não corrige nada |
| `.github/workflows/atlas-nightly-discovery.yml` | Descoberta cloud 02:00 BRT, Aider ask, artefato | Ponto de extensão futuro (o Night Shift local não o substitui) |
| `.github/workflows/atlas-agent-remediation.yml` | Remediação e merge condicionado | Intocado |
| `.github/workflows/validate.yml` | testes + build em PR/push | Gate de validação da PR |
| `.atlas-autonomous/reports/` | Diretório de relatórios | Diretório de saída do Night Shift |
| `.atlas-autonomous/BACKLOG.yml` | Backlog protegido | **Não modificado**; o backlog do Night Shift é gerado nos relatórios |

### Inconsistências encontradas na auditoria
- `.atlas-autonomous/README.md` afirma que o merge automático pode ocorrer após gates, mas `config.yml` define `git.auto_merge: false` e `auto_merge_after_all_gates: true`; a política `permissions.yml` autoriza merge condicional. São camadas diferentes (configuração genérica vs remediação cloud), mas a leitura pode parecer contraditória.
- `config.yml` define `autonomy: ambitious`, enquanto as políticas são `default: deny`.
- `scripts/night_shift/` existia vazio: ponto natural para a fundação.
- O pipeline de remediação usa `AGENTS` e allowlists duplicadas em `discovery-allowlist.json` e `auto-fix-allowlist.json`.

Nenhuma dessas inconsistências foi alterada nesta sprint (fora do escopo de produção).

## 3. Arquitetura proposta

```text
┌──────────────────────────────────────────────────────────────────┐
│ Orchestrator (scripts/night_shift/orchestrator.py)               │
│  • valida repo root, output dir, registry (fail-closed)           │
│  • aplica deadline global e limite de findings                    │
│  • executa cada auditor com timeout isolado                       │
│  • NUNCA escreve fora do output dir                               │
└───────────────┬───────────────────────────────┬──────────────────┘
                │                               │
        ┌───────▼────────┐              ┌───────▼───────────────┐
        │ Audit Registry │              │ Domain Contracts       │
        │ (11 domínios)  │              │ (contracts.py)         │
        └───────┬────────┘              └───────────────────────┘
                │
   ┌────────────▼─────────────┐
   │ Auditors (somente leitura)│
   │ implemented:              │
   │  • contrast (tokens/tema) │
   │  • hardcoded_colors       │
   │  • emoji                  │
   │  • motion                 │
   │ stubs (pending, não ok):  │
   │  • engineering, calculators, IDG, evidence, medical content,
   │    UX/accessibility, pediatrics/obstetrics, security/privacy,
   │    design system, forms/components
   └────────────┬─────────────┘
                │ Finding[]
   ┌────────────▼─────────────┐
   │ Classifier + fingerprinter│
   │ severity/confidence/impact/│
   │ effort → priority         │
   └────────────┬─────────────┘
                │
   ┌────────────▼─────────────┐      ┌──────────────────────────┐
   │ Finding Registry (JSON)  │─────▶│ Comparator                │
   │ history + status         │      │ new/recurring/regression/ │
   │ (output dir only)        │      │ fixed/false positive/     │
   └────────────┬─────────────┘      │ improvement               │
                │                    └──────────┬───────────────┘
                ▼                               ▼
   ┌───────────────────────────────────────────────────────────┐
   │ Report writer: Markdown + JSON (run, comparison, backlog)  │
   └───────────────────────────────────────────────────────────┘
```

## 4. Módulos

| Arquivo | Responsabilidade |
|---|---|
| `scripts/night_shift/models.py` | `Finding`, `FileRef`, `HistoryEvent`, `RunMetadata`, enums de estado |
| `scripts/night_shift/classify.py` | Normalização de severidade/confiança/impacto/esforço, prioridade e validação |
| `scripts/night_shift/registry.py` | Persistência atômica do registro, esquema versionado, estados e histórico |
| `scripts/night_shift/compare.py` | Deduplicação e comparação entre execuções |
| `scripts/night_shift/report.py` | Relatório consolidado Markdown + JSON e backlog priorizado |
| `scripts/night_shift/contracts.py` | Contratos dos 11 domínios de investigação |
| `scripts/night_shift/auditors/base.py` | Protocolo `Auditor`, `AuditContext`, resultado por domínio |
| `scripts/night_shift/auditors/contrast.py` | Contraste WCAG a partir de tokens, matriz de temas e uso indevido de tokens |
| `scripts/night_shift/auditors/hardcoded_colors.py` | Cores fora do sistema de tokens |
| `scripts/night_shift/auditors/emoji.py` | Emoji na interface (regressão) |
| `scripts/night_shift/auditors/motion.py` | `transition: all`, `translateY`, animações em loop |
| `scripts/night_shift/auditors/stubs.py` | Domínios ainda não implementados (status explícito `not_implemented`) |
| `scripts/night_shift/orchestrator.py` | CLI, limites, timeout, fail-closed, gravação restrita |
| `scripts/test_night_shift_*.py` | Testes (unittest, stdlib apenas) |

## 5. Identidade, deduplicação e histórico

- **Fingerprint:** `sha256(domain | rule | files ordenados | evidência normalizada)`.
- **ID estável:** `NS-<domínio>-<8 primeiros hex do fingerprint>`.
- O mesmo problema em execuções diferentes gera o mesmo ID.
- Estados: `open`, `fixed`, `false_positive`, `resolved`, `improvement`.
- Eventos de histórico: `discovered`, `recurring`, `regression`, `resolved`, `rejected`, `suppressed`.
- **Regra de "fixed":** só é marcado quando (a) o finding não aparece na execução atual **e** (b) o domínio que o gerou executou com sucesso nesta execução. Se um auditor falhou ou não rodou, o finding permanece `open` (fail-closed).
- **Falso positivo rejeitado** não reabre automaticamente; a recorrência é registrada como `suppressed` até revisão humana.

## 6. Classificação

| Campo | Valores |
|---|---|
| Severidade | `critical`, `high`, `medium`, `low`, `info` |
| Confiança | `confirmed`, `likely`, `suspected`, `unverifiable` |
| Impacto | `clinical_safety`, `data_integrity`, `security`, `accessibility`, `usability`, `maintainability`, `performance` |
| Esforço | `trivial`, `small`, `medium`, `large` |
| Classificação | `confirmed`, `hypothesis`, `false_positive`, `improvement`, `resolved` |

Prioridade = `severity × impacto × confiança ÷ esforço` (pesos documentados em `classify.py`), ordenada de forma determinística (prioridade, depois ID).

Findings que prejudiquem leitura de alertas de segurança clínica entram como `high`/`critical` conforme impacto real avaliado, nunca por cor apenas.

## 7. Relatórios

Saída por execução em `.atlas-autonomous/reports/night-shift/<run_id>/`:
- `report.md` — consolidado legível.
- `report.json` — schema versionado, findings completos, comparação e backlog.
- `registry.json` (ou caminho configurado) — estado acumulado.

Cada finding contém os campos da seção 6 do briefing. Findings de interface acrescentam página, componente, tema, viewport, estado, cores efetivas, razão de contraste, critério WCAG, causa-raiz provável e extensão estimada.

## 8. Domínios e contratos

11 contratos em `contracts.py`, exportados no relatório: engenharia/arquitetura; calculadoras; IDG; evidências científicas; conteúdo médico; UX/acessibilidade/responsividade; pediatria/gestação; segurança/privacidade; design system; legibilidade/contraste; formulários/componentes.

Cada contrato declara: entradas permitidas (somente leitura), ações proibidas (editar, executar, publicar, ampliar allowlist), schema de saída, agente responsável e status (`implemented` ou `pending`). Nesta sprint apenas legibilidade/contraste e os guards estáticos de design são implementados; os demais são contratos com `pending`.

## 9. Isolamento, orçamento e fail-closed

- O orquestrador só escreve no `--output-dir` validado (dentro do repositório, sem symlink/traversal).
- Nunca altera `src/**`, `.github/**`, allowlists, permissões ou conteúdo clínico.
- Limites: deadline global, timeout por auditor, `--max-findings`, uma execução por vez.
- Estados desconhecidos (registry corrompido, schema não suportado, caminho inseguro) abortam com código 2 sem sobrescrever o registro.
- Falha de auditor não é convertida em "sem findings": o domínio é marcado `failed` e seus findings antigos não são marcados como corrigidos.
- Sem PII/PHI: entradas são código e tokens; relatórios de exemplo são fictícios.

## 10. Estratégia de testes

`unittest` (stdlib): deduplicação e ID estável; persistência e integridade do registro; classificação; histórico; comparação entre execuções; relatórios; falhas de agente; respostas inválidas; timeout e orçamento; ausência de permissões; fail-closed; tentativas de path traversal; auditores de contraste/cores/emoji/movimento.

## 11. Dependências externas

**Nenhuma.** A fundação usa apenas Python 3.12 stdlib. A auditoria visual em navegador (Playwright/axe) permanece indisponível neste ambiente e é registrada como limitação; a fundação faz verificação programática de contraste a partir de tokens e CSS.

## 12. Riscos identificados

| Risco | Mitigação |
|---|---|
| Tokens CSS com transparência/`color-mix` não resolvem para cor final | O auditor de contraste resolve `var()` e mescla alfa sobre o fundo; casos não resolvíveis são marcados `unverifiable`, não aprovados |
| Falso sentido de cobertura (stubs parecerem "ok") | Status `pending` explícito; stubs não retornam "sem findings" |
| Ausência de finding por falha do auditor ser confundida com correção | Regra de "fixed" condicionada ao sucesso do domínio |
| Registry crescer sem limite | Deduplicação por fingerprint + limite de findings por execução |
| Path traversal na saída | `resolve()` + verificação `is_relative_to(repo_root)` + rejeição de symlink |
| Mudança acidental em produção | O orquestrador não recebe permissão de escrita fora do output dir; testes cobrem |
| Dependência de Aider/modelo | Nenhuma nesta sprint; sem chamadas externas |

## 13. O que esta sprint NÃO faz

- Não corrige os problemas de contraste (somente registra).
- Não implementa investigações clínicas profundas.
- Não altera a allowlist, workflows, permissões ou a `main`.
- Não substitui o Aider discovery existente.
- Não faz merge.

## 14. Próxima sprint

Ver `SPRINT-2-PROMPT.md`, priorizado pelos findings reais desta execução.

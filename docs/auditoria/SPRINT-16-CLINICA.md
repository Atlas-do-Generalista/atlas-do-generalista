# Sprint 16 / Frente A — Integridade Clínica e Completude Funcional

**Branch:** `feat/s16-clinical-integrity`
**Base:** `origin/main` (`d0c5bfa`, conteúdo idêntico ao HEAD `ecdf919`)
**Data:** 2026-12-20
**Responsável:** agente principal de engenharia (auditoria e implementação)

## 1. Decisões registradas

| ID | Decisão | Fundamentação |
|---|---|---|
| A1 | Remover o qSOFA do catálogo operacional | Surviving Sepsis Campaign 2026 recomenda NEWS/NEWS2, MEWS ou SIRS em preferência ao qSOFA como ferramenta isolada de rastreio de sepse em adultos agudamente enfermos no hospital. |
| A2 | Nunca presumir idade no Déficit de Água Livre; manter coeficientes fixos explícitos | AUD-01. Ver `PESQUISA-AGUA-CORPORAL-TOTAL.md`. |
| A3 | Corrigir `hasFunctionalFlow` para exigir base de conhecimento própria | Auditoria: a função retornava `true` para as 13 apresentações por vazamento de hipóteses perigosas compartilhadas. |
| A4 | Centralizar `escapeHtml` e aplicá-lo a todo conteúdo dinâmico injetado em `innerHTML` da IDG | AUD-03. |

## 2. A1 — Remoção do qSOFA

### 2.1 Locais afetados (todos tratados)

| Arquivo | Alteração |
|---|---|
| `src/lib/calc-engine/calculadoras/qsofa.ts` | Removido (`git rm`) |
| `src/lib/calc-engine/registry.ts` | Import e entrada removidos (33 → 32) |
| `src/lib/eligibility/evaluator.ts` | Inventário de elegibilidade do qSOFA removido |
| `src/lib/idg/engine/calc-adapters.ts` | `qsofa` removido dos escores relevantes de sepse/choque |
| `src/lib/clinical-summary/composer.ts` | Parágrafo e token de resumo do qSOFA removidos |
| `src/lib/patient-state/session-store.ts` | `qsofa` removido do conjunto de campos de escore |
| `src/lib/clinical-governance/registry.ts` | Entrada operacional da calculadora removida; evidência `sepsis-3-qsofa` mantida como referência histórica explícita |
| `src/lib/clinical-fields/catalog.ts` | Textos de PAS/FR atualizados |
| `src/lib/clinical-fields/__tests__/clinical-fields.test.ts` | Consumidor esperado de PAS alterado para `news2` |
| `src/lib/calc-engine/__tests__/characterization/registry.test.ts` | Lista e contagem atualizadas (32) |
| `src/lib/calc-engine/__tests__/characterization/novas-calculadoras.test.ts` | Import e bloco de testes do qSOFA removidos |
| `src/lib/calc-engine/__tests__/safety-hotfixes.test.ts` | Caso de preservação de `0` migrado para IMC (peso=0 → erro, não incompleto) |
| `src/lib/context-engine/__tests__/context-engine.test.ts` | Casos migrados para RCRI |
| `src/lib/context-engine/__tests__/etapa-9-integration.test.ts` | Casos migrados para RCRI |
| `src/lib/context-engine/__tests__/etapa-9-1-real-integration.test.ts` | Cenários A–C migrados para RCRI |
| `src/lib/context-engine/__tests__/unified-render.test.ts` | Migrado para PAM |
| `src/lib/eligibility/__tests__/eligibility.test.ts` | Casos migrados para Pádua/NEWS2 |
| `src/lib/clinical-governance/__tests__/registry.test.ts` | `qsofa` removido da lista de metadados associados |
| `README.md` | Tabela do domínio "Gravidade e hemodinâmica (6)" sem qSOFA |
| `src/lib/idg/README.md` | Menção atualizada: removido do catálogo operacional |
| `src/lib/calc-engine/ATUALIZACAO-2026-09-22.md` | Menção histórica explícita |

Nenhum import órfão, link inválido ou teste obsoleto permanece no código operacional.

### 2.2 Substituição e contexto

Não foi implementado substituto universal automático (conforme instrução).

| Instrumento | Implementado no Atlas? | Documentado? | População definida? |
|---|---|---|---|
| NEWS2 | Sim (`news2.ts`) | Sim (RCP NEWS2, escala SpO₂ 1) | Sim (`populacaoAlvo` = adultos com doença aguda; elegibilidade ≥16 anos, exclui gestação) |
| MEWS | **Não** | Não há implementação | Não aplicável |
| SIRS | **Não** como calculadora | Citado apenas em textos clínicos | Não aplicável |

O Atlas mantém NEWS2 e SOFA-2 como instrumentos operacionais de gravidade/sepse. A inclusão de MEWS ou SIRS exigiria implementação, documentação e validação próprias, não realizadas nesta sprint.

## 3. A2 — Déficit de Água Livre

- Idade agora é **entrada obrigatória** (`entradas: ['sodio','peso','sexo','idade']`).
- Removido o default silencioso `idade = 40`.
- O detalhamento exibe `fator_act`, `act` (L) e a fórmula.
- O resumo declara "estimativa, não é prescrição de volume".
- `validar` rejeita sódio/peso/idade não finitos ou inválidos e exige sexo masculino/feminino.
- Coeficientes fixos mantidos e documentados como aproximação.
- Pesquisa completa: `docs/auditoria/PESQUISA-AGUA-CORPORAL-TOTAL.md`.

## 4. A3 — IDG

Ver `docs/auditoria/SPRINT-16-IDG.md`.
Resumo: `hasFunctionalFlow` corrigido; apenas 5 das 13 apresentações têm módulo próprio; as 8 restantes foram documentadas e escaladas para revisão científica (não foram inventadas regras).

## 5. A4 — Sanitização e validadores

### 5.1 Sanitização (AUD-03)
- Criado `src/lib/sanitize.ts` com `escapeHtml` único e testado (`src/lib/sanitize.test.ts`).
- As quatro cópias locais (`idg`, `condicao-atual`, `unificada`, `psiquiatria`) foram substituídas pelo módulo central.
- Na IDG, passaram a ser escapados: campos dos alertas (`severity`, `title`, `description`, `immediateActionRequired`, `ruleReference`), nomes no cognitive forcing e rótulos de status.

### 5.2 Validadores (AUD-04)
Padronizados para rejeitar explicitamente `undefined`, `null` e não finitos:
`osmolaridade-plasmatica`, `osmolaridade-efetiva`, `sodio-corrigido-glicemia`, `anion-gap`, `imc`, `shock-index`, `meld-3`, `rcri`.

Preservado o comportamento de `0` e `false` como valores legítimos (testes de contrato existentes permanecem verdes).

## 6. Testes adicionados

| Arquivo | Testes | Cobertura |
|---|---|---|
| `src/lib/sanitize.test.ts` | 5 | escape de `< > & " '`, injeção de atributo, null/undefined/número |
| `src/lib/idg/__tests__/sprint16-presentations.test.ts` | 37 | contrato das 13 apresentações: inventário funcional, ausência de confirmação sem dados, pendências, Eixo 2 para perigosos classificados, contradição, gravidade + cognitive forcing, hipótese cogitada, apresentação sem módulo, inconsistência do fecaloma |
| `src/lib/calc-engine/__tests__/audit-diagnostico.test.ts` (atualizado) | 7 | D1 (idade obrigatória e premissa explícita), D4, D5, D6, D7 (32), D8 |

> Os testes independentes contra oráculo externo (AUD-06) **não** foram adicionados nesta sprint; permanecem rastreados.

## 7. Resultados de execução

| Verificação | Resultado |
|---|---|
| `npx vitest run` | ✅ 48 arquivos, 507 testes passando |
| `npm run build` | ✅ 16 páginas geradas |
| `git status` | Alterações intencionais na branch; auditoria preservada |

## 8. Pendências e riscos residuais

1. **Revisão clínica independente** de todos os instrumentos (AUD-07) permanece pendente.
2. **MEWS/SIRS** não implementados.
3. **Oráculos matemáticos independentes** (AUD-06) pendentes.
4. **Testes de interface/acessibilidade** (AUD-10) pendentes.
5. As referências de 2026 (R1/R2) não foram verificadas nesta auditoria.
6. A remoção do qSOFA não altera a cobertura do IDG para sepse (SOFA-2 e NEWS2 continuam); a IDG mantém a hipótese de sepse na base de conhecimento com referência histórica.

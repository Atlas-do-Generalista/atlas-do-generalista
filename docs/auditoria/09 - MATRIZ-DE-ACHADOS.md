# 09 - MATRIZ-DE-ACHADOS.md

# Matriz Consolidada de Achados — Auditoria Integral do Atlas do Generalista

## Identificação

- SHA inicial: `ecdf91924556930a32a4241e6ca8d9b622d2dcd9`
- Branch: `audit/full-atlas-audit`
- Data: 20 de dezembro de 2026

## Legenda

**Gravidade:**
- P0 — Crítico: risco imediato de segurança, exposição de dados ou resultado clínico gravemente incorreto.
- P1 — Alto: defeito importante com potencial de causar dano, comprometer funcionalidades centrais ou produzir resultados incorretos.
- P2 — Moderado: problema funcional, técnico ou de usabilidade com impacto relevante, sem risco imediato demonstrado.
- P3 — Baixo: cosmético, documentação, manutenção ou melhoria incremental.
- P4 — Informativo: oportunidade de melhoria ou observação sem defeito confirmado.

**Confiança:** Confirmado / Altamente provável / Suspeito / Não verificável.

**Status:** Todos os achados desta matriz estão **documentados** (não foram corrigidos automaticamente, conforme a política de correção da missão).

---

## Matriz

| ID | Categoria | Problema | Arquivo | Gravidade | Confiança | Status |
|---|---|---|---|---|---|---|
| AUD-01 | Clínico / Cálculo | Déficit de Água Livre aplica `idade = 40` por padrão sem declarar `idade` como entrada obrigatória; cálculo pode estar errado para idosos sem alertar | `src/lib/calc-engine/calculadoras/deficit-agua-livre.ts:14` | P1 | Confirmado | Documentado |
| AUD-02 | Clínico / Cálculo | qSOFA infere GCS automaticamente a partir de `consciencia` (`confusao` → GCS 14 → 1 ponto) sem dado explícito | `src/lib/calc-engine/calculadoras/qsofa.ts:25` | P1 | Confirmado | Documentado |
| AUD-03 | Segurança / Acessibilidade | `renderAlerts` da IDG injeta alertas via `innerHTML` sem `escapeHtml` (quebra de defense-in-depth; fonte hardcoded hoje) | `src/pages/calculadora/idg.astro:595` | P2 | Confirmado | Documentado |
| AUD-04 | Técnico / Validação | Vários `validar` usam `(dados.x as number) <= 0` que não rejeita `undefined` (osmolaridade, ânion gap, sódio corrigido, IMC, Shock Index, MELD 3.0, RCRI) | vários em `src/lib/calc-engine/calculadoras/` | P2 | Confirmado | Documentado |
| AUD-05 | Clínico / Cálculo | Peso ideal (Devine) e peso predito (ARDSNet) não validam altura mínima (152,4 cm); geram valores absurdos para estaturas baixas | `peso-ideal.ts`, `peso-predito.ts` | P2 | Confirmado (leitura) | Documentado |
| AUD-06 | Testes | Nenhuma calculadora possui testes independentes contra referência externa (oráculo); todos reproduzem a própria implementação | `src/lib/calc-engine/__tests__/characterization/` | P2 | Confirmado | Documentado |
| AUD-07 | Governança clínica | Grande parte das calculadoras e alertas IDG está `pendente_revisao`; sem revisor nomeado nem revisão independente concluída | `registry.ts`, `knowledge/modules/*.ts`, tipos | P2 | Confirmado | Documentado |
| AUD-08 | Clínico / Inferência | Sexo inferido de texto livre (regex) além do dado estruturado; pode remover hipóteses (ex. gravidez ectópica) com base em texto do acompanhante | `src/lib/idg/engine/differentials.ts:34-41` | P2 | Confirmado (leitura) | Documentado |
| AUD-09 | Cobertura clínica | 5 de 13 apresentações do catálogo IDG não têm fluxo funcional (dispneia, alteração consciência, cefaleia aguda, síncope, choque); cenários de estresse parcialmente cobertos | `presentations.ts`, `registry.ts (hasFunctionalFlow)` | P2 | Confirmado | Documentado |
| AUD-10 | Qualidade | Nenhum teste automatizado de acessibilidade (axe-core) ou interface (Playwright) no CI ou local | `validate.yml`, `package.json` | P2 | Confirmado | Documentado |
| AUD-11 | UX | Rota `quadro-específico` vazia mantida na navegação (expectativa falsa de funcionalidade) | `src/pages/calculadora/quadro-especifico.astro` | P3 | Confirmado | Documentado |
| AUD-12 | Operacional | CI `atlas-autonomous-quality.yml` baixa `actionlint` via `curl` do GitHub (dependência externa no pipeline, com verificação de hash) | `.github/workflows/atlas-autonomous-quality.yml:47-50` | P3 | Confirmado | Documentado |
| AUD-13 | Jurídico | Ausência de arquivo `LICENSE` na raiz do repositório | raiz | P3 | Confirmado | Documentado |
| AUD-14 | Acessibilidade | Não há declaração `prefers-reduced-motion`; transições de hover não condicionadas à redução de movimento | CSS das páginas | P3 | Confirmado (leitura) | Documentado |
| AUD-15 | UX / Responsividade | Viewports 320–1920 px não testados dinamicamente; apenas um breakpoint explícito (760 px) encontrado | várias páginas | P3 | Não verificável | Documentado |
| AUD-16 | Segurança operacional | `dompurify` instalada mas não usada no `src/` | `package.json:18` | P3 | Confirmado | Documentado |
| AUD-17 | Segurança operacional | Sem varredura automatizada de dependências (npm audit, Dependabot, Code Scanning) nos workflows lidos | `.github/workflows/` | P3 | Confirmado | Documentado |
| AUD-18 | Privacidade | Exportação JSON da psiquiatria é texto aberto sem criptografia e sem aviso técnico na interface no momento da exportação | `psiquiatria.astro`, README | P3 | Confirmado | Documentado |
| AUD-19 | UX | Não há CSS de impressão (`@media print`) específico identificado | várias páginas | P4 | Não verificável | Documentado |
| AUD-20 | Operacional | Não há passo de notificação explícita (comentário no PR/alerta) além da falha nativa do job em `validate.yml` | `validate.yml` | P4 | Confirmado (leitura) | Documentado |
| AUD-21 | Privacidade | Nenhum dado clínico sai do navegador (condiz com a política declarada) — não há divergência | — | P4 | Confirmado | Documentado |

---

## Resumo quantitativo

| Gravidade | Quantidade |
|---|---|
| P0 — Crítico | 0 |
| P1 — Alto | 2 |
| P2 — Moderado | 8 |
| P3 — Baixo | 8 |
| P4 — Informativo | 3 |
| **Total** | **21** |

> Nota: nenhum P0 foi confirmado nesta auditoria. Não houve resultado clínico gravemente incorreto silencioso, não houve exfiltração de dados, não houve XSS explorável, não houve exposição de segredos.

## Distribuição por categoria

| Categoria | IDs | Quantidade |
|---|---|---|
| Clínico / Cálculo | AUD-01, AUD-02, AUD-05 | 3 |
| Segurança | AUD-03, AUD-16, AUD-17 | 3 |
| Acessibilidade / UX | AUD-03, AUD-10, AUD-14, AUD-15, AUD-19 | 5 |
| Governança clínica | AUD-07, AUD-08, AUD-09 | 3 |
| Testes | AUD-06 | 1 |
| Operacional / CI-CD | AUD-12, AUD-20 | 2 |
| Jurídico | AUD-13 | 1 |
| Privacidade | AUD-18, AUD-21 | 2 |
| Validação técnica | AUD-04 | 1 |

> Algum ID aparece em mais de uma categoria quando o problema é transversal (ex. AUD-03 é segurança e acessibilidade).

## Referência cruzada com os relatórios

- **01 - Relatório Executivo:** AUD-01 a AUD-10 (problemas prioritários).
- **03 - Auditoria de Calculadoras:** AUD-01, AUD-02, AUD-04, AUD-05, AUD-06.
- **04 - Auditoria IDG:** AUD-03, AUD-08, AUD-09 (e AUD-07 relacionado).
- **05 - Auditoria Clínica:** AUD-07 (governança de revisão).
- **06 - Auditoria UX/Acessibilidade:** AUD-03, AUD-10, AUD-14, AUD-15, AUD-16, AUD-19.
- **07 - Auditoria Segurança/Privacidade:** AUD-03, AUD-16, AUD-17, AUD-18, AUD-21.
- **08 - Auditoria Infraestrutura:** AUD-12, AUD-17, AUD-20.

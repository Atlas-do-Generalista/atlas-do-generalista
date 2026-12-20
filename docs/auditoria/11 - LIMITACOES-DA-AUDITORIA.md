# 11 - LIMITACOES-DA-AUDITORIA.md

# Limitações da Auditoria — Atlas do Generalista

## Identificação

- SHA inicial: `ecdf91924556930a32a4241e6ca8d9b622d2dcd9`
- Branch: `audit/full-atlas-audit`
- Data: 20 de dezembro de 2026

---

## 1. O que não pôde ser efetivamente testado

### 1.1 Testes dinâmicos de interface (Playwright) — NÃO EXECUTADOS
A missão exigia testes de responsividade em 10 viewports (320, 360, 375, 390, 430, 768, 1024, 1280, 1440, 1920 px) e inspeção de overflow, elementos cortados, textos ilegíveis, botões pequenos, sobreposição, tabelas inutilizáveis, cards desalinhados, formulários largos e navegação quebrada.

**Motivo:** Playwright não está instalado no ambiente e não está listado como dependência de desenvolvimento do projeto. A política de correção veta a instalação de dependências que alterem desnecessariamente a arquitetura sem autorização.

**Consequência:** nenhum viewport foi testado dinamicamente. A avaliação de responsividade é apenas estática (inspeção de media queries e layouts). Apenas um breakpoint explícito foi encontrado (`max-width: 760 px` na home do Motor). Não há evidência de overflow, elementos cortados ou navegação quebrada em nenhum viewport específico.

**Registro:** não verificável (AUD-15).

### 1.2 Testes automatizados de acessibilidade (axe-core / WCAG 2.2 AA) — NÃO EXECUTADOS
A missão exigia avaliação de nomes acessíveis, labels, contraste, foco visível, ordem de tabulação, landmarks, hierarquia de títulos, ARIA, mensagens de erro, regiões live, leitores de tela, ampliação de texto e redução de movimento.

**Motivo:** axe-core não está instalado; não houve execução com leitor de tela (NVDA/JAWS/VoiceOver); contraste de cores não verificável estaticamente (depende de variáveis CSS do Starlight renderizadas).

**Consequência:** não há evidência suficiente para declarar conformidade com WCAG 2.2 AA. Elementos de acessibilidade básicos foram identificados estaticamente (labels, ARIA, `aria-live`, foco visível, landmarks), mas não validados dinamicamente.

**Registro:** não verificável (AUD-10, AUD-14, AUD-15).

### 1.3 Revisão clínica independente de conteúdo médico — NÃO REALIZADA
A missão exigia confrontar critérios diagnósticos, classificações, escores, doses, unidades, contraindicações, indicações e recomendações com referências científicas primárias, diretrizes oficiais e fontes institucionais, para NEWS2, SOFA-2, APACHE II, CIWA-Ar, COWS, HISS, Pádua, RCRI, PHQ-9, instrumentos pediátricos e ferramentas gestacionais.

**Motivo:** o auditor não é substituto de revisão clínica independente. As regras clínicas implementadas não foram inventadas nem alteradas para fazer o sistema passar nos testes; apenas foram confrontadas com as referências citadas no próprio código.

**Consequência:** todos os instrumentos clínicos estão classificados como **pendência de revisão clínica independente**. Não foi confirmado nem rejeitado clinicamente nenhum ponto de corte, dose ou interpretação.

**Registro:** pendência de revisão clínica independente (AUD-07, e toda a seção clínica do relatório 05).

### 1.4 Varredura de vulnerabilidades de dependências (npm audit / Dependabot / Code Scanning) — NÃO EXECUTADA
**Motivo:** não executada para evitar alterações no ambiente; não há varredura configurada nos workflows lidos.

**Registro:** não verificável quanto a vulnerabilidades conhecidas (AUD-17).

### 1.5 Workflows `atlas-agent-remediation.yml` e `atlas-nightly-discovery.yml` — NÃO LIDOS NA ÍNTEGRA
**Motivo:** prioridade dada aos workflows de validação e deploy, que são os que afetam diretamente a missão de auditoria.

**Registro:** não verificável (AUD-24).

### 1.6 CSS de impressão (`@media print`) — NÃO VERIFICADO DINAMICAMENTE
**Registro:** não verificável (AUD-19).

### 1.7 Conteúdo clínico dos capítulos publicados (xABCDE, câncer de mama, SOMP) — REVISÃO ESTÁTICA DE METADADOS APENAS
Foram verificados frontmatter (autoria, data, DOI, ausência de revisor) e não o conteúdo clínico em si.

**Registro:** pendência de revisão clínica independente.

---

## 2. O que foi testado (escopo efetivo)

| Item | Foi testado? | Como | Resultado |
|---|---|---|---|
| Todas as páginas inventariadas | Sim | Leitura estática + build gerou 16 páginas | 14 rotas identificadas |
| Todas as calculadoras identificadas | Sim | `registry.ts` (33) | 33 confirmadas (teste D7) |
| Todas as calculadoras efetivamente auditadas | Sim | Leitura estática dos 33 arquivos + engine + contratos | Sem saída silenciosamente errada para entradas válidas |
| IDG examinado em profundidade | Sim | Leitura de engine, conhecimento, types, estado | Dois eixos, alertas, exclusão, bayesiano |
| Todos os formulários inspecionados | Sim | Leitura de 8 páginas de calculadora | Funcionais, estados coerentes |
| Build executado | Sim | `npm run build` | Sucesso, 16 páginas |
| Testes executados | Sim | `npx vitest run` | 45 arquivos, 461 casos passando |
| Interface em diferentes resoluções | Não | — | Não verificável |
| Acessibilidade avaliada | Parcial (estática) | Inspeção de atributos ARIA/labels/foco | Não verificável dinamicamente |
| Segurança investigada | Sim (estática) | Inspeção de innerHTML/eval/localStorage/fetch/segredos | Sem vulnerabilidade explorável confirmada |
| Privacidade investigada | Sim (estática + teste) | sessionStorage, IDG memória, sem rede, teste de privacidade | Condiz com a política declarada |
| Referências clínicas confrontadas | Parcial | Confronto com referências citadas no código | Pendência de revisão clínica independente |
| Problemas possuem evidências | Sim | Testes diagnósticos (D1–D8) + leitura de código | Todos os achados confirmados têm evidência |
| Limitações documentadas | Sim | Este relatório | — |

---

## 3. Autoverificação do auditor (perguntas obrigatórias)

| # | Pergunta | Resposta | Observação |
|---|---|---|---|
| 1 | Todas as páginas foram inventariadas? | **Sim** | 14 rotas identificadas (10 calculadora + 3 capítulos + 404) |
| 2 | Todas as calculadoras foram identificadas? | **Sim** | 33 confirmadas pelo registry (teste D7) |
| 3 | Todas as calculadoras foram efetivamente auditadas? | **Sim** | Leitura estática dos 33 + engine + contratos + testes diagnósticos |
| 4 | O IDG foi examinado em profundidade? | **Sim** | Engine, conhecimento, estado, tipos, testes |
| 5 | Todos os formulários foram inspecionados? | **Sim** | 8 páginas de calculadora inspecionadas |
| 6 | O build foi executado? | **Sim** | `npm run build` — sucesso, 16 páginas |
| 7 | Os testes foram executados? | **Sim** | `npx vitest run` — 461 passando |
| 8 | A interface foi testada em diferentes resoluções? | **Não** | Playwright não disponível (ver seção 1.1) |
| 9 | Acessibilidade foi avaliada? | **Parcial (estática apenas)** | axe-core não disponível (ver seção 1.2) |
| 10 | Segurança foi investigada? | **Sim (estática)** | Sem vulnerabilidade explorável confirmada |
| 11 | Privacidade foi investigada? | **Sim** | sessionStorage + IDG memória + teste de privacidade |
| 12 | As referências clínicas foram confrontadas? | **Parcial** | Confrontadas com as citadas no código; revisão independente pendente |
| 13 | Os problemas possuem evidências? | **Sim** | Todos os achados confirmados têm teste diagnóstico ou leitura de código |
| 14 | As limitações foram documentadas? | **Sim** | Este relatório |

Respostas negativas/parciais aparecem explicitamente acima (itens 8, 9, 12).

---

## 4. Estado do Git preservado

- Branch de trabalho: `audit/full-atlas-audit` (criada a partir de `fix/forms-validation-responsive-ui`).
- Nenhum commit realizado em `main`.
- Nenhum merge realizado.
- Nenhum arquivo apagado ou funcionalidade removida.
- Nenhuma configuração de produção modificada.
- Nenhum deploy executado.
- Nenhum segredo/token alterado.
- Um arquivo de teste diagnóstico foi adicionado (`src/lib/calc-engine/__tests__/audit-diagnostico.test.ts`) como artefato de evidência da auditoria (testes isolados que reproduzem problemas, permitido pela política de correção).
- Onze relatórios de auditoria produzidos em `docs/auditoria/`.

A árvore de trabalho está limpa (exceto os arquivos novos da auditoria, que são intencionais e não alteram funcionalidade de produção).

# ATLAS NIGHT SHIFT — REGISTRO PERSISTENTE

> Missão original preservada em `docs/night-shift/MISSION-PROMPT.md`.
> Este arquivo é o checklist de progresso (fonte de verdade para retomada).

## 1. Estado inicial (checkpoint 2026-12-20)

| Item | Valor |
|---|---|
| SHA de referência (`origin/main`) | `51317e3` (PR #68 mergeada) |
| Branch de trabalho | `night-shift/continuous-improvement` |
| Worktrees presentes | `atlas-do-generalista` (esta), `bronzed-pan` (kilo pool, detached 147eee8), `brave-sailor` (open code, detached ad14fd5) |
| PR #68 | **MERGED** (ECG, palpitações, síncope) |
| PRs abertas | nenhuma |
| Testes iniciais | 50 arquivos / **523 testes passando** |
| Build inicial | `npm run build` OK (17 páginas) |
| Dados não commitados | `NIGHT_SHIFT.md`, `opencode.json` (untracked, preservados) |
| Módulos IDG funcionais | 7/13: dor torácica, dor vertebral, dor abdominal, febre, obstipação (via abdominal), palpitações, síncope |

## 2. Legenda de estado

`pending` · `investigating` · `in_progress` · `testing` · `independent_review` · `blocked` · `resolved` (implementado + testado) · `verified` (evidência reproduzível + revisão independente) · `deferred_with_justification`

## 3. Findings históricos (docs/auditoria/09 - MATRIZ-DE-ACHADOS.md)

| ID | Severidade | Descrição curta | Estado | Evidência |
|---|---|---|---|---|
| AUD-01 | P1 | Déficit de água livre presume idade=40 | **verified** (resolvido em #65) | `audit-diagnostico.test.ts` D1 exige `idade`; coeficiente ACT 0,5/0,6 |
| AUD-02 | P1 | qSOFA infere GCS de `consciencia` | **verified** (removido em #65) | calculadora `qsofa` ausente do registry |
| AUD-03 | P2 | `innerHTML` sem escape em alertas IDG | **resolved** | todos os campos dinâmicos de alertas/hipóteses/exames/escores usam `escapeHtml` |
| AUD-04 | P2 | `(x as number) <= 0` aceita `undefined` | **verified** | `isPositiveClinicalNumber`/`isNonNegativeClinicalNumber`; `validacao-numerica.test.ts` |
| AUD-05 | P2 | Peso ideal/predito sem altura mínima | **verified** | altura 120–250 cm + aviso <152,4 cm; `validacao-numerica.test.ts` |
| AUD-06 | P2 | Sem oráculos matemáticos independentes | **in_progress** | PBW ARDSNet com valor externo esperado; demais calculadoras pendentes |
| AUD-07 | P2 | Governança clínica pendente | **blocked** | exige revisor clínico nomeado (humano) |
| AUD-08 | P2 | Sexo inferido de texto livre remove hipóteses | **verified** | supressão só com contexto estruturado; `patient-sex-filter.test.ts` |
| AUD-09 | P2 | Apresentações IDG sem fluxo funcional | **verified** | 13/13 funcionais (teste de inventário); conteúdo clínico segue `pendente_revisao` |
| AUD-10 | P2 | Sem testes automatizados de UI/axe | **resolved** | axe-core executado no navegador real: 0 violações em 9 páginas × 2 temas; automação no CI segue ausente (sem browser no CI) |
| AUD-11 | P3 | Rota `quadro-especifico` vazia | **resolved** | redireciona para `/calculadora/` respeitando `BASE_URL`; verificado no build |
| AUD-12 | P3 | `actionlint` baixado por curl no CI | **deferred_with_justification** | infraestrutura fora do escopo clínico |
| AUD-13 | P3 | Sem arquivo LICENSE | **blocked** | escolha de licença exige decisão humana |
| AUD-14 | P3 | Sem `prefers-reduced-motion` | **verified** | `custom.css` |
| AUD-15 | P3 | Viewports não testados | **in_progress** | verificado em 320px via navegador real; demais tamanhos pendentes |
| AUD-16 | P3 | `dompurify` instalada e não usada | **resolved** | dependência removida; build OK |
| AUD-17 | P3 | Sem varredura automatizada de dependências | **resolved** | `npm audit --omit=dev`: 0 vulnerabilidades após override de `css-what`; varredura ainda não está no CI (registrado) |
| AUD-18 | P3 | Exportação psiquiátrica sem aviso técnico | **verified** | aviso em `psiquiatria.astro:479` e feedback pós-exportação |
| AUD-19 | P4 | Sem CSS de impressão | **resolved** | `@media print` em `custom.css` (esconde navegação, evita corte de cards/tabelas); build e smoke OK |
| AUD-20 | P4 | Sem notificação explícita no CI | **deferred_with_justification** | infraestrutura |
| AUD-21 | P4 | Nenhum dado clínico sai do navegador | **verified** | `privacy.test.ts` do IDG |

### 3.1 Findings do relatório Night Shift anterior (`.atlas-autonomous/reports/night-shift/report-20261220T060200Z.md`)

Os 18 findings (8 high, 10 medium) eram todos de legibilidade/contraste e foram endereçados por NS-M01 (tokens, `--atlas-on-*`, `--atlas-*-ink`):

| Grupo | IDs | Estado | Evidência |
|---|---|---|---|
| Token de superfície usado como texto (`--sl-color-white`/`gray-1`) em alertas, SOAP e páginas | NS-CON-156bea24, 164ce7b0, 1708f61d, 54cfc954, b346c52a, 06f653af, 1896e65e, 49507d05, 95b2f8b7, 97058b9f, a407653a, e754d238, ee087dd2 | **resolved** | substituídos por `--atlas-text`; `contrast.test.ts` bloqueia reincidência |
| Contraste insuficiente em alerta crítico (dark) | NS-CON-1b2b2e0e | **resolved** | `--atlas-on-critical`/`--atlas-critical-ink` ≥4,5:1 |
| Contraste insuficiente no alerta de segurança cognitiva (light/dark) | NS-CON-9d017dcc, e415fd9d | **resolved** | texto `--atlas-text` sobre superfície suave; teste de contraste |
| Contraste insuficiente no SOAP: cabeçalho e letra da seção (light/dark) | NS-CON-669f700c, b42fa42c | **resolved** | `.soap-block h4`/`.soap-letter` com `--atlas-text` |

## 4. Findings novos deste ciclo

| ID | Severidade | Descrição | Estado | Evidência |
|---|---|---|---|---|
| NS-001 | P1 | Texto branco sobre superfícies semânticas no tema escuro (warning 2,15:1; positive 2,22:1; critical 3,91:1) | **resolved** | tokens `--atlas-on-*`; `contrast.test.ts` exige ≥4,5:1 |
| NS-002 | P1 | `--sl-color-gray-1` sobrescrito INVERTIDO em relação à convenção do Starlight (claro deveria ser texto escuro), tornando componentes nativos ilegíveis | **resolved** | override alinhado a `--atlas-text`; varredura real no navegador: 0 violações de contraste em 8 páginas × 2 temas |
| NS-003 | P2 | `--atlas-text-muted` claro com 4,31:1 | **resolved** | `#766d61` (4,63:1) |
| NS-004 | P2 | 6 vulnerabilidades moderate em dependências de build | **resolved** | override `css-what@^8.1.0`; `npm audit`: 0 vulnerabilidades; build e testes OK |
| NS-005 | P1 | Módulos IDG novos sem validação clínica independente | **independent_review** | `pendente_revisao` em `choque.ts` e `dispneia.ts` |
| NS-006 | P3 | ID de exame duplicado entre módulos (`lactato_gasometria`) | **resolved** | renomeado para `lactato_gasometria_sepse`; teste de unicidade |
| NS-007 | P2 | Dezenas de referências a perguntas/exames inexistentes nos módulos legados | **resolved** | referências de perguntas removidas (achados já coletáveis), 24 exames faltantes implementados; teste global de integridade |
| NS-008 | P2 | Alertas de segurança com gatilhos impossíveis de coletar pela UI | **resolved** | perguntas adicionadas (dor torácica, vertebral, abdominal, infecção); teste de alcançabilidade |
| NS-009 | P2 | Apresentações legadas referenciam hipóteses perigosas inexistentes | **resolved** | `endocardite_infecciosa` implementada; catálogo de síncope corrigido para ids reais; teste global de hipóteses perigosas primárias |
| NS-010 | P2 | `mielite_aguda` listada como perigosa primária sem hipótese correspondente | **resolved** | hipótese adicionada ao módulo vertebral |
| NS-011 | P2 | Log de erro de `JSON.parse` podia expor trecho de dados clínicos | **resolved** | registra apenas `error.name` em `session-store.ts` e `condicao-atual.astro` |
| NS-012 | P2 | Alertas críticos em `triggerMode: all` silenciavam com o segundo achado não coletado | **resolved** | sinal cardinal usa `any` (HSA, hipoglicemia, herniação, choque, tempo-cérebro) + testes de red flag isolada |
| NS-013 | P2 | Perguntas/hipótese obstétricas disponíveis para sexo masculino estruturado | **resolved** | supressão ampliada em `evaluator.ts`/`differentials.ts`; teste |
| NS-014 | P3 | Punção lombar podia "afastar" HSA precocemente (`canExclude: true`) | **resolved** | `canExclude: false` com justificativa de janela de xantocromia |
| NS-015 | P3 | Referências clínicas trocadas/incertas e ID com acento | **resolved** | HDA (Laine 2021), TVC (Ferro 2017), antídotos (Ann Emerg Med 2009), `alerta_cefaleia_disseccao` |
| NS-016 | P3 | Achados compostos e modelo de tempo binário (sem timestamp) no IDG | **deferred_with_justification** | exige mudança de schema do Patient State / revisão clínica |
| NS-017 | P4 | `lastReviewed` preenchido mesmo com revisor pendente | **deferred_with_justification** | campo obrigatório no tipo; convenção a revisar com governança |
| NS-018 | P2 | APACHE II pontuava errado 3 faixas (leucócitos 20–39,9; hematócrito 20–29,9; potássio 2,0–2,4) | **resolved** | corrigido contra Knaus 1985 Tabela 1; oráculo independente `oraculos-apache2.test.ts` |
| NS-019 | P1 | Critérios de elegibilidade não aplicados a SOFA-2, APACHE II, CKD-EPI e Cockcroft-Gault (chaves divergentes do registry) | **resolved** | chaves alinhadas; teste de inventário + cenários pediátrico/adulto/sexo |
| NS-020 | P2 | 9 calculadoras aceitavam NaN/Infinity na validação (`typeof number` + comparação) | **resolved** | migradas para `isValid/isPositive/isNonNegativeClinicalNumber`; `validacao-calculadoras.test.ts` |
| NS-021 | P2 | Documento HTML declarava `lang="en"` em site em português | **resolved** | `locales.root.lang: 'pt-BR'` no Starlight; smoke test verifica o atributo |
| NS-022 | P4 | Hierarquia de títulos: 2 `<h1>` nas páginas do motor e capítulos com vários `<h1>` | **in_progress** | motor corrigido e verificado no smoke; capítulos dependem de revisão editorial |
| NS-023 | P2 | Páginas do motor aninhavam um segundo `<main>` dentro do `<main>` do Starlight | **resolved** | containers convertidos para `<div>`; smoke exige exatamente 1 `<main>` |
| NS-024 | P3 | Teste da infraestrutura Night Shift chamava o executável `python` (inexistente em ambientes só com `python3`) | **resolved** | usa `sys.executable`; suíte Python da infra: 71 testes OK |
| NS-025 | P2 | Módulos IDG citavam 5 evidências inexistentes no registro de governança (`acls-2020`, `esc-syncope-2018`, `esc-va-2022`, `esc-svt-2019`, `esc-af-2020`) | **resolved** | registros adicionados com DOI e teste de integridade das citações |
| NS-032 | P1 | `tsc` reportava 33 erros de tipo (7 em produção: comparação número/string no APACHE II, status inexistente em next-steps, contrato de `importedPatientContext`, propriedade inválida em pergunta, `recordedAt` possivelmente indefinido, tipagem do diff da linha do tempo) | **resolved** | `npm run typecheck` (tsconfig.check.json) agora em 0 erros; integração no CI aguarda aprovação humana (AA-005) |
| NS-026 | P2 | Idade gestacional usava a data UTC: no Brasil (UTC−3) à noite aparecia 1 dia adiantada | **resolved** | `todayUTC()` passa a usar a data local do usuário; verificado no navegador (DUM 01/06/2026: 29s0d → 28s6d) |
| NS-027 | P2 | Botões de resposta do IDG indicavam seleção apenas por cor (WCAG 1.4.1/4.1.2) | **resolved** | `aria-pressed` adicionado; confirmado na árvore de acessibilidade do navegador |
| NS-028 | P2 | axe: checkboxes de listas de tarefas do Mermaid sem rótulo acessível em capítulos (`label`, critical) | **resolved** | script de aprimoramento copia o texto do item para `aria-label`; axe limpo no capítulo |
| NS-029 | P2 | axe: tabelas em região rolável sem foco de teclado em capítulos (`scrollable-region-focusable`, serious) | **resolved** | script adiciona `tabindex=0` apenas a tabelas com overflow; axe limpo |
| NS-030 | P2 | axe: contraste insuficiente em rótulos de arestas do Mermaid em capítulos (`color-contrast`, serious) | **resolved** | rótulos usam superfície/texto do tema; varredura axe final: 0 violações em 16 páginas × 2 temas |
| NS-031 | P3 | axe: cabeçalho de tabela vazio em capítulo (`empty-table-header`, minor) | **resolved** | coluna "Aspecto" adicionada à tabela comparativa NEXUS × CCR |

## 5. Missões

| ID | Frente | Missão | Prioridade | Estado | Dependência |
|---|---|---|---|---|---|
| NS-M01 | C | Corrigir tokens de cor ilegíveis (claro/escuro) | P1 | **verified** | revisão UI independente + varredura real no navegador (8 páginas, 2 temas, 0 violações) |
| NS-M02 | A/B | Contratos numéricos das calculadoras | P2 | **verified** | — |
| NS-M03 | A/B | Altura e limites em peso ideal/predito | P2 | **verified** | — |
| NS-M04 | A | Escape de `innerHTML` na IDG | P2 | **resolved** | revisão independente |
| NS-M05 | A | Sexo estruturado para supressão de hipóteses | P2 | **verified** | — |
| NS-M06 | B | Módulo IDG de **Choque** | P2 | **independent_review** | validação clínica humana |
| NS-M07 | B | Módulo IDG de **Dispneia** | P2 | **independent_review** | validação clínica humana |
| NS-M08 | B | Módulo IDG de **Alteração de consciência** | P2 | **independent_review** | validação clínica humana |
| NS-M09 | B | Módulo IDG de **Déficit neurológico focal** | P2 | **independent_review** | validação clínica humana |
| NS-M10 | B | Módulo IDG de **Sangramento** | P2 | **independent_review** | validação clínica humana |
| NS-M11 | B | Módulo IDG de **Cefaleia aguda** | P2 | **independent_review** | validação clínica humana |
| NS-M12 | D/E | Oráculos independentes para calculadoras críticas | P2 | **deferred_with_justification** | 6 calculadoras, CKD-EPI, Padua, Child-Pugh, NEWS2, MELD 3.0, APACHE II (3 bugs corrigidos) e 4 oráculos bayesianos; SOFA-2 exige o texto primário do consenso, inacessível neste ambiente (JAMA paywall) |
| NS-M13 | C | Testes de acessibilidade automatizados (axe/Playwright) | P2 | **verified** | axe-core 4.x no navegador: 0 violações em 16 páginas × 2 temas + 5 verificações estáticas no CI; Playwright não disponível |
| NS-M14 | E | Aviso técnico na exportação psiquiátrica | P3 | **pending** | — |
| NS-M15 | D | Revisão clínica independente de módulos `pendente_revisao` | P1 | **blocked** | revisor humano |
| NS-M16 | D | Resolver referências órfãs dos módulos legados (NS-007) | P2 | **resolved** | achados órfãos: 49 → 0; referências de pergunta/exame: 68 → 0 |
| NS-M18 | A | Detecção de contradições nos achados de entrada | P2 | **resolved** | pares mutuamente exclusivos sinalizados no SOAP (informativo, não altera probabilidades); lista clínica `pendente_revisao` |
| NS-M19 | D | Script de typecheck | P1 | **resolved** | `npm run typecheck` limpo; CI depende de aprovação humana (AA-005) |
| NS-M20 | D | Adotar `noUncheckedIndexedAccess` | P3 | **deferred_with_justification** | 176 erros atuais (acesso a tabelas/índices); exige lote próprio com revisão, não habilitar às pressas |
| NS-M17 | B | Completar hipóteses perigosas das apresentações legadas (NS-009) | P2 | **resolved** | teste de integridade global |

## 6. Arquivos afetados neste ciclo

- `src/assets/custom.css` (tokens de contraste e tinta semântica)
- `src/pages/calculadora/{idg,index,psiquiatria,condicao-atual,crianca}.astro`
- `src/lib/clinical-fields/contracts.ts`
- `src/lib/calc-engine/calculadoras/{delta-gap,albi,fena,feureia,anion-gap-albumina,child-pugh,peso-ideal,peso-predito}.ts`
- `src/lib/idg/engine/{differentials,evaluator}.ts`
- `src/lib/idg/knowledge/registry.ts`
- `src/lib/idg/knowledge/modules/{choque,dispneia,alteracao-consciencia,deficit-neurologico,sangramento,cefaleia-aguda}.ts` (novos)
- `src/lib/idg/knowledge/modules/{dor-toracica,dor-vertebral,dor-abdominal,suspeita-infeccao}.ts`
- `src/lib/patient-state/session-store.ts`
- `src/lib/design-system/{contrast.ts,__tests__/contrast.test.ts}`
- `src/lib/calc-engine/__tests__/{validacao-numerica,oraculos-matematicos,registry-contratos}.test.ts`
- `src/lib/idg/__tests__/{choque.test.ts,alteracao-consciencia.test.ts,deficit-neurologico.test.ts,sangramento.test.ts,cefaleia-aguda.test.ts,registry-integrity.test.ts,patient-sex-filter.test.ts,sprint16-presentations.test.ts}`
- `src/pages/calculadora/quadro-especifico.astro`
- `package.json` / `package-lock.json` (remoção de `dompurify`)

## 7. Testes

| Momento | Arquivos | Testes | Build |
|---|---|---|---|
| Inicial (origin/main) | 50 | 523 | OK |
| Checkpoint atual | 91 | **1201** | OK (17 páginas) |

Verificação em navegador real (Chromium do app, 320×498): axe-core sem violações em 9 páginas do motor nos dois temas; 8 páginas do motor × 2 temas sem violações de contraste WCAG AA após corrigir o override invertido de `--sl-color-gray-1` e o botão de histórico da psiquiatria. A interação do IDG também foi exercitada ponta a ponta (seleção de apresentação → perguntas → reordenação de hipóteses) sem erros de console. O motor de calculadoras foi verificado no navegador: IMC 70 kg / 175 cm → 22,90 kg/m²; peso 0 remove o resultado inválido e exibe a faixa permitida, sem erros de console. Na psiquiatria, PHQ-9 todo em 3 → 27/27 grave, com alerta explícito do item 9 (risco de suicídio) e sem erros de console. O redirecionamento de `quadro-especifico` foi confirmado no navegador. Também foi confirmado no navegador que um único achado de instabilidade em Sangramento dispara o alerta "Choque hemorrágico" com conduta imediata e sem erros de console (valida o `triggerMode: any`). A curva pediátrica foi verificada no navegador (9,5 kg / 75 cm / 6 meses, sexo feminino): z-scores de peso, estatura, peso/comprimento e IMC calculados, sem `undefined`/`NaN` nem erros de console. O leitor de ECG foi verificado contra cálculo independente: R-R 4 → 75 bpm; QRS em 10 s 12 → 72 bpm; PR 4 → 160 ms; QRS 2 → 80 ms; QT 400 ms com RR 800 ms → QTc 447 ms, sem erros de console.

CI remoto da PR #69: `validate` e `validate-foundation` **pass**, estado `MERGEABLE`.

Executados: `npm test`, `npm run build`, `npm run smoke` (18 HTML verificados), `npx vitest run` por suíte e a suíte Python da infraestrutura Night Shift (`python3 -m unittest`, 71 testes).

Cobertura (`npm run test:coverage`, v8): base **84,31% statements / 78,19% branches** → atual **91,15% statements / 86,53% branches / 93,24% functions / 93,61% lines**.
O IMC passou de 54% para **100%** (fronteiras OMS + validação) e a análise
gasométrica de ~68% para **82,5%** (cenários de Winter, compensações, mistos,
oxigenação e lactato) e o composer do resumo clínico de ~70% para **100%**.
SOFA-2: testes de propriedade (monotonicidade por domínio) elevam para ~71%; o oráculo exato depende do texto primário do consenso, inacessível neste ambiente.

## 8. Decisões

- Não alterar fórmulas clínicas; apenas contratos, limites de plausibilidade e avisos.
- Não escolher licença sem decisão humana.
- Não fazer upgrade forçado de dependências.
- Novos módulos IDG entram como `pendente_revisao`.
- Supressão por sexo só com dado estruturado.
- Dívida legada de referências órfãs é registrada, não apagada em massa (preserva intenção clínica para revisão).

## 9. Riscos residuais

- Referências órfãs e hipóteses perigosas ausentes em apresentações legadas (NS-007/NS-009).
- Calculadoras sem oráculos externos além do PBW.
- Sem testes de acessibilidade dinâmicos.
- 6 vulnerabilidades moderate em dependências de build.
- Módulos clínicos aguardando revisão médica humana (NS-005/NS-M15).
- `astro preview` não pôde ser exercitado neste ambiente: Node 22.23.2, e o Astro exige ≥22.23.4 para o servidor de preview. Build e smoke do `dist/` passaram.

## 10. Continuidade / prompt de retomada

> Retome o Night Shift no repositório `atlas-do-generalista`, branch `night-shift/continuous-improvement`. Leia `NIGHT_SHIFT.md` e `docs/night-shift/MISSION-PROMPT.md`. Antes de começar: `npm test`, `npm run build`, `git status`.
> Apresentações IDG: 13/13 com fluxo funcional. Próximas missões executáveis: NS-M12 (oráculos matemáticos), NS-M13 (axe/Playwright), NS-M14 (aviso de exportação), NS-M16/NS-M17 (dívida de referências e hipóteses legadas).
> Bloqueios que exigem humano: NS-M15 (revisão clínica), AUD-13 (licença), AUD-07 (governança).

# 02 - INVENTARIO-ARQUITETURAL.md

# Inventário Arquitetural — Atlas do Generalista

## 1. Visão geral

O Atlas do Generalista é um site estático gerado com **Astro** e o integrador **Starlight**, hospedado em GitHub Pages. O conteúdo editorial (oito Livros) vive em Markdown/MDX sob `src/content/docs/`. O Motor de Decisão Clínica (calculadoras + IDG) é escrito em **TypeScript** sob `src/lib/` e executado no navegador dentro de páginas Astro em `src/pages/calculadora/`.

Não há backend, não há autenticação, não há banco de dados, não há analytics e não há transmissão de dados clínicos pela rede.

---

## 2. Árvore de diretórios relevante (src)

```
src/
├── content.config.ts                 # Configuração de coleções de conteúdo (Starlight)
├── tsconfig.json                     # extends astro/tsconfigs/strict (modo strict)
├── assets/
│   └── custom.css                    # CSS customizado do Starlight
├── components/
│   └── CustomTitle.astro             # Componente de título com metadados acadêmicos (autores, ORCID, revisor, data, DOI)
├── content/
│   └── docs/
│       ├── index.mdx                 # Página inicial
│       ├── guides/example.md         # Exemplo (Starlight)
│       ├── reference/example.md      # Exemplo (Starlight)
│       ├── livro2/                   # Livro II — Procedimentos & Trauma (1 capítulo publicado: xABCDE/ATLS)
│       ├── livro3/                   # Livro III — Oncologia (1 capítulo: rastreamento câncer de mama)
│       └── livro5/                   # Livro V — Ginecologia/Obstetrícia (1 capítulo: SOMP)
├── lib/
│   ├── calc-engine/                  # MOTOR DE CÁLCULO (ver seção 4)
│   │   ├── types.ts                  # Contratos centrais (ContextoPaciente, Calculadora, ResultadoCalculadora, UNIDADES_CANONICAS)
│   │   ├── registry.ts               # Registro central das 33 calculadoras
│   │   ├── engine.ts                 # Engine de abstenção e execução (resolverEntradasFaltantes, calcularDisponiveis)
│   │   ├── VALIDACAO-E-ACESSIBILIDADE.md
│   │   ├── ATUALIZACAO-2026-09-22.md
│   │   ├── calculadoras/             # 33 arquivos de calculadora individual
│   │   └── __tests__/                # Testes do motor (contracts, safety-hotfixes, characterization/*)
│   ├── clinical-fields/
│   │   ├── contracts.ts              # isAbsentClinicalValue, isValidClinicalNumber, resolveCollectionState
│   │   ├── catalog.ts                # Catálogo de campos clínicos (consumidores, dependências, unidades canônicas)
│   │   ├── index.ts
│   │   └── __tests__/clinical-fields.test.ts
│   ├── clinical-governance/          # Catálogo de evidências, referências e estado de revisão de regras
│   │   ├── index.ts, registry.ts, types.ts, __tests__/
│   ├── clinical-assessment/          # Glasgow (deriveGlasgow), psiquiatria (exame de estado mental), tipos
│   │   ├── glasgow/, index.ts, psychiatry.ts, types.ts, __tests__/
│   ├── clinical-summary/             # Compositor de síntese/SOAP
│   │   ├── composer.ts, index.ts, types.ts, __tests__/
│   ├── context-engine/               # Motor de contexto e adaptadores de módulo
│   │   ├── context-engine.ts, format-result.ts, index.ts, module-adapters.ts, __tests__/
│   ├── eligibility/                  # Avaliador de elegibilidade e critérios pediátricos de idade
│   │   ├── evaluator.ts, index.ts, pediatric-age.ts, types.ts, __tests__/
│   ├── idg/                          # INVESTIGAÇÃO DIAGNÓSTICA GUIADA (ver seção 5)
│   │   ├── index.ts, types.ts, README.md
│   │   ├── bayesian/                 # Calculadora bayesiana (pré-teste, LR, pós-teste)
│   │   ├── engine/                   # evaluator, differentials, safety, calc-adapters, synthesis, soap-composer, adaptive-questions, next-steps, test-recommender, cross-synthesis
│   │   ├── knowledge/                # Base de conhecimento (apresentações, hipóteses, questões, exames, alertas) por módulo clínico
│   │   ├── state/                    # InMemoryIDGStore (estado somente em memória)
│   │   └── __tests__/                # 11 arquivos de teste IDG
│   ├── patient-state/                # PATIENT STATE (estado da sessão clínica em sessionStorage)
│   │   ├── index.ts, types.ts, session-store.ts, validator.ts, form-sync.ts, derived-dependencies.ts, clinical-timeline.ts, __tests__/
│   └── pediatrics/                   # Módulo pediátrico (crescimento OMS/LMS, sinais vitais, suplementação)
│   ├── clinical-dates.ts             # Parser de data YYYY-MM-DD estrito (UTC)
│   └── clinical-dates.test.ts
├── pages/
│   └── calculadora/
│       ├── index.astro               # Home do Motor de Decisão Clínica (cartões de categoria)
│       ├── condicao-atual.astro      # Formulário principal de condição atual + execução de calculadoras
│       ├── crianca.astro             # Pediatria (crescimento, sinais vitais, suplementação)
│       ├── emergencia-pediatrica.astro # ABCDE pediátrica
│       ├── gestacao.astro            # Pré-natal (DUM/USG, IMC, MEOWS, plano gestacional)
│       ├── idg.astro                 # IDG (interface de dois eixos + script reativo inline)
│       ├── psiquiatria.astro         # Psiquiatria (estado mental, PHQ-9, EGPA, JSON export/import)
│       ├── quadro-especifico.astro   # Rota reservada, VAZIA (1 linha, não funcional)
│       └── unificada.astro           # Interface unificada (condição atual + IDG integradas)
```

---

## 3. Páginas identificadas (inventário completo)

| # | Rota | Arquivo | Funcionalidade | Status |
|---|------|---------|----------------|--------|
| 1 | `/` | `src/content/docs/index.mdx` | Página inicial / home do site | Publicada |
| 2 | `/calculadora/` | `src/pages/calculadora/index.astro` | Home do Motor de Decisão Clínica | Funcional |
| 3 | `/calculadora/condicao-atual/` | `src/pages/calculadora/condicao-atual.astro` | Formulário de condição atual + execução de 33 calculadoras | Funcional (2394 linhas) |
| 4 | `/calculadora/crianca/` | `src/pages/calculadora/crianca.astro` | Pediatria (crescimento OMS/LMS, sinais vitais, suplementação Fe/VitA) | Funcional (856 linhas) |
| 5 | `/calculadora/emergencia-pediatrica/` | `src/pages/calculadora/emergencia-pediatrica.astro` | ABCDE de emergência pediátrica | Funcional (251 linhas) |
| 6 | `/calculadora/gestacao/` | `src/pages/calculadora/gestacao.astro` | Pré-natal, DUM/USG, IMC, MEOWS, plano/suplementação/vacinação gestacional | Funcional (784 linhas) |
| 7 | `/calculadora/idg/` | `src/pages/calculadora/idg.astro` | IDG — dois eixos, alertas, perguntas, exames, escores, SOAP | Funcional (2150 linhas, script inline) |
| 8 | `/calculadora/psiquiatria/` | `src/pages/calculadora/psiquiatria.astro` | Exame de estado mental, PHQ-9, EGPA, exportação/importação JSON | Funcional (1290 linhas) |
| 9 | `/calculadora/quadro-especifico/` | `src/pages/calculadora/quadro-especifico.astro` | Rota reservada — VAZIA, não funcional | Não funcional |
| 10 | `/calculadora/unificada/` | `src/pages/calculadora/unificada.astro` | Interface unificada (condição atual + IDG) | Funcional (1301 linhas) |
| 11 | `/livro2/.../xABCDE-do-ATLS` | `src/content/docs/livro2/...` | Capítulo xABCDE/ATLS (DOI Zenodo) | Publicado |
| 12 | `/livro3/.../rastreamento-cancer-mama` | `src/content/docs/livro3/...` | Capítulo rastreamento câncer de mama (DOI Zenodo) | Publicado |
| 13 | `/livro5/.../SOMP` | `src/content/docs/livro5/...` | Capítulo SOMP (sem DOI no frontmatter) | Publicado |
| 14 | `/404.html` | (gerado pelo Starlight) | Página de não encontrado | Gerada |

**Total de páginas identificadas: 14** (sendo 10 rotas de calculadora/Motor + 3 capítulos de conteúdo + 404).

Aviso de build: `The collection "i18n" does not exist or is empty.` e `Entry docs → 404 was not found.` — Starlight espera uma página 404 explicitamente; não é bloqueante.

---

## 4. Módulo: Motor de Cálculo (calc-engine)

### 4.1 Contratos (`types.ts`)
- `ContextoPaciente`: interface ampla com ~120 campos clínicos (demografia, sinais vitais, lab, gasometria, vasoativos, suporte respiratório, renal, RCRI, Pádua, CIWA-Ar, COWS, HISS, hepático, APACHE II/SOFA-2 legados) + index signature `[campo: string]: ValorClinico | ... | undefined`.
- `ValorClinico = number | string | boolean | null | undefined`.
- `OrigemDadoClinico = 'manual' | 'importado' | 'derivado' | 'legado'`.
- `EstadoAvaliacaoClinica = 'avaliado' | 'nao_avaliado' | 'nao_aplicavel' | 'indisponivel' | 'recusado' | 'desconhecido'`.
- `MetadadoCampoClinico<T>`: valor, unidadeCanonica, origem, estado, timestamp, derivacao.
- `UNIDADES_CANONICAS`: 33 unidades canônicas (idade, altura, peso, fc, pas, pad, fr, temperatura, spo2, gcs, hemograma, eletrólitos, etc.).
- `Calculadora`: id, nome, categoria, entradas (readonly string[]), calcular, interpretar?, validar?, obterEntradasFaltantes?, populacaoAlvo, limitacoes, referencias, versao, ultimaRevisao, statusRevisao, criticidadeRegra, tipoMetrica, dominioClinico, evidenciaIds.
- `ResultadoCalculadora`: valor (number), unidade, resumo, detalhamento[], avisos[], nivelGravidade.
- `ResultadoDisponivel`: ok / incompleto / erro.

### 4.2 Engine (`engine.ts`)
- `resolverEntradasFaltantes`: usa `obterEntradasFaltantes` da calculadora ou filtro default por `isAbsentClinicalValue`; acrescenta campos com `number` não-finito (NaN/Infinity). Deduplica.
- `resolverEntradasComTipoInvalido`: detecta sentinelas textuais `'true' | 'false' | 'NaN' | 'Infinity' | '-Infinity'` em entradas declaradas.
- `calcularDisponiveis`: para cada calculadora do registry → faltantes → tipos inválidos → `validar` → `calcular` (try/catch) → verifica `resultado.valor` número finito → `ok | incompleto | erro`.
- Garante que `0` e `false` são preservados como valores presentes (`isAbsentClinicalValue` não os trata como ausentes).

### 4.3 Registry (`registry.ts`)
- 33 calculadoras registradas, organizadas em 8 categorias:
  - Antropometria (5): imc, superfície-corporal, peso-ideal, peso-ajustado, peso-predito
  - Gravidade/hemodinâmica (7): news2, qsofa, sofa-2, apache-2, pam, pressao-pulso, shock-index
  - Função renal (4): ckd-epi-2021, cockcroft-gault, fena, fe-ureia
  - Função hepática (3): child-pugh, meld-3, albi
  - Gasometria (1): analise-gasometria
  - Metabolismo/eletrólitos (8): osmolaridade-plasmatica, osmolaridade-efetiva, anion-gap, anion-gap-albumina, delta-gap, sodio-corrigido-glicemia, calcio-corrigido, deficit-agua-livre
  - Risco/profilaxia (2): rcri, padua
  - Específicas/neurológicas (3): hiss, ciwa-ar, cows

### 4.4 Observações arquiteturais
- Cada calculadora declara `entradas` independentemente; não há um único contrato de entrada global imposto no engine (cada `calcular` faz `as number` nos campos).
- `obterEntradasFaltantes` é opcional; quando ausente, o engine usa o filtro default sobre `calc.entradas`.
- Não há validação cruzada de consistência entre calculadoras (ex: PAM calculada em `pam.ts` e re-calculada dentro de `sofa-2.ts` e `apache-2.ts` — lógica duplicada `(pas + 2*pad)/3`).
- `ContextoPaciente` tem index signature aberta, permitindo campos não tipados (risco de digitação de campo sem erro de compilação).

---

## 5. Módulo: IDG (Investigação Diagnóstica Guiada)

### 5.1 Base de conhecimento (`idg/knowledge/`)
- `presentations.ts`: 13 apresentações clínicas (dor_toracica, dor_abdominal, dor_vertebral, obstipacao, dispneia, febre, alteracao_consciencia, deficit_neurologico, cefaleia_aguda, sincope, sangramento, choque, palpitacoes). Cada uma com `primaryDangerousHypothesisIds`.
- `modules/`: 4 módulos funcionais implementados (dor-toracica, dor-vertebral, dor-abdominal, suspeita-infeccao). Cada um exporta HYPOTHESES, QUESTIONS, TESTS, SAFETY_ALERTS.
- `registry.ts`: `IDGKnowledgeRegistry` agrega hipóteses, questões, exames e alertas dos 4 módulos. Metadata dos 4 módulos (versão 1.0.0, revisor comitês clínicos, reviewedAt 2026-09-22).

### 5.2 Motor (`idg/engine/`)
- `differentials.ts`: `evaluateHypotheses` (eixo 1 provável, eixo 2 crítico, perigosas não cogitadas), `inferPatientSex` (estruturado + free text via regex), `evaluateSingleHypothesis` (achados favoráveis/contrários, exclusão, bayesiano, matriz quadridimensional compatibilidade/probabilidade/gravidade/urgência).
- `safety.ts`: `evaluateSafetyAlerts` — dispara alertas por `triggeredByFindings` com `triggerMode` 'all' (default) ou 'any'.
- `calc-adapters.ts`: integra escores do calc-engine ao IDG.
- `synthesis.ts`, `soap-composer.ts`: geração de síntese e SOAP.
- `adaptive-questions.ts`, `test-recommender.ts`, `next-steps.ts`, `cross-synthesis.ts`.

### 5.3 Estado (`idg/state/`)
- `InMemoryIDGStore`: estado somente em memória da aba. Documentado como não persistindo em localStorage/sessionStorage/IndexedDB/cookies.

### 5.4 Observações arquiteturais
- A IDG usa um store em memória SEPARADO do Patient State (sessionStorage). A integração entre páginas é parcial (importação explícita e unidirecional via `btn-import-context`).
- `inferPatientSex` infere sexo a partir do `freeTextDescription` via regex (`\bhomem\b`, `\bmulher\b`) — inferência de texto livre, não apenas dado estruturado.
- Filtro de hipóteses por sexo: `gravidez_ectopica_rota` e questão `sangramento_vaginal_com_dor_pelvica` são removidos quando sexo = masculino.
- Algumas apresentações cadastradas (obstipacao, dispneia, alteracao_consciencia, etc.) não têm módulo de conhecimento implementado (`hasFunctionalFlow = false`) mas aparecem na UI como "Cobertura em preparação".

---

## 6. Módulo: Patient State

### 6.1 Contratos (`types.ts`)
- `PatientSessionState`: schemaVersion (3), sessionId, createdAt, updatedAt, general, obstetric, pediatric, specificAssessments, mentalState, clinicalConflicts, clinicalTimeline.
- `DadosObstetricos`, `DadosPediatricos`, `EstadoMentalState`, `AvaliacoesEspecificas`.
- `ClinicalTimelineRecord`: registro auditável com category, nature, status (active|revised|removed), provenance, data, metadata, supersedesId.
- `ClinicalDataConflict`: detecção de conflito entre fontes (valor atual vs recebido, metadados, status pendente|resolvido).

### 6.2 Implementação (`session-store.ts`)
- Persiste em `sessionStorage` sob chave `atlas_generalista_patient_session_v3` (com suporte a legacy v1/v2 e migração).
- `getValidatedGeneralContext`: retorna somente campos com `estado === 'avaliado'`, unidade canônica conferida, proveniência válida, `Object.is(meta.valor, value)`, timestamp válido, e derivados com campos-base válidos (detecta derivados órfãos).
- `canOverwriteClinicalField`: precedência por recência (timestamp) com desempate por origem (legado < importado < derivado < manual). Impede sobrescrita silenciosa de dados mais recentes.
- `updateGeneralData`: registra conflitos de proveniência/temporalidade em `clinicalConflicts`; invalida derivados em cascata (`invalidateDerivedFields`).
- `updateObstetricData`, `updatePediatricData`, `updateSpecificAssessment`, `updateMentalState`, `removeGeneralFields`, `clearPatientSession`.
- `subscribeToPatientSession`: evento customizado `atlas:patient-state-change`.

### 6.3 Sincronização de formulários (`form-sync.ts`)
- `createFormSyncController`: hidrata sem gravar, sincroniza apenas campos alterados, detecta exclusões, renova derivados em cascata, persiste origem `manual` ou `derivado`.

### 6.4 Observações arquiteturais
- Dados clínicos saem do navegador? Não. sessionStorage é tab-scoped (não sincroniza entre abas/dispositivos).
- IDG mantém estado separado em memória (não persiste ao recarregar).
- Estados obstétrico e pediátrico ainda não têm validação/proveniência por campo no mesmo contrato do Patient State geral (declaração no README).

---

## 7. Outros módulos

- `clinical-fields/contracts.ts`: `isAbsentClinicalValue` (preserva 0 e false), `isValidClinicalNumber`, `resolveCollectionState`.
- `clinical-fields/catalog.ts`: `CATALOGO_CAMPOS_CLINICOS` construído a partir do registry + `UNIDADES_CANONICAS` + `DERIVED_FIELD_DEPENDENCIES`. Mapeia consumidores (quais calculadoras usam cada campo).
- `context-engine/`: motor de contexto e adaptadores de módulo (integração parcial entre módulos).
- `eligibility/`: avaliador de elegibilidade e `pediatric-age.ts`.
- `clinical-assessment/glasgow/`: `deriveGlasgow` (deriva GCS a partir de ocular/verbal/motora).
- `clinical-summary/composer.ts`: síntese SOAP.

---

## 8. Configuração e build

| Arquivo | Conteúdo relevante |
|---|---|
| `astro.config.mjs` | site `https://atlas-do-generalista.github.io`, base `/atlas-do-generalista`, integrações starlight + mermaid + sitemap, sidebar com 8 Livros + link `/calculadora/`, `PageTitle` customizado |
| `package.json` | dependências: astro, @astrojs/starlight, @astrojs/sitemap, astro-mermaid, mermaid, dompurify, katex, semver, sharp; dev: vitest. Scripts: dev, build, preview, test (vitest run) |
| `tsconfig.json` | `extends: astro/tsconfigs/strict` (TypeScript strict ativado) |
| `run-astro.mjs` | wrapper que invoca `astro` CLI |

---

## 9. CI/CD (`.github/workflows/`)

| Workflow | Escopo | Gatilho | Notas |
|---|---|---|---|
| `validate.yml` | Testes + build | PR para main, push main | `npm test` + `npm run build`; `contents: read` |
| `deploy.yml` | Deploy GitHub Pages | push main, workflow_call, workflow_dispatch | Build, upload-pages-artifact, deploy-pages; recusa SHA estaleiro; `pages: write`, `id-token: write`, environment `github-pages` |
| `atlas-autonomous-quality.yml` | Lint actionlint + testes Python dos agentes autônomos | PR main (caminhos autônomos), workflow_call, dispatch | Baixa actionlint via curl (hash SHA256 verificado); `contents: read` |
| `atlas-agent-remediation.yml` | (não lido na íntegra) | — | — |
| `atlas-nightly-discovery.yml` | (não lido na íntegra) | — | — |

---

## 10. Dependências de produção (package.json)

`@astrojs/sitemap ^3.7.4`, `@astrojs/starlight ^0.41.9`, `astro ^7.1.6`, `astro-mermaid ^2.2.2`, `dompurify ^3.5.1`, `katex ^0.19.1`, `mermaid ^12.4.1`, `semver ^7.8.6`, `sharp ^0.35.3`.

- `dompurify` está instalado mas não foi encontrado em uso no `src/` (grep sem correspondência de `DOMPurify`/`dompurify` no código-fonte) — dependência potencialmente não utilizada.
- Não há `eslint`, `prettier`, `axe-core`, `playwright`, `lighthouse` como dependências de desenvolvimento (apenas vitest).

---

## 11. Acoplamento, duplicação e pontos de atenção

| Item | Descrição | Risco |
|---|---|---|
| Duplicação de PAM `(pas + 2*pad)/3` | `pam.ts`, `sofa-2.ts`, `apache-2.ts` | Manutenção: mudança de fórmula requer edição em 3 lugares |
| IDG store separado do Patient State | estado em memória vs sessionStorage | Dados não fluem automaticamente entre páginas (parcial, declarado) |
| `inferPatientSex` por free text | regex sobre descrição livre | Inferência clínica a partir de texto não estruturado |
| `quadro-especifico.astro` vazio | rota na navegação sem função | Expectativa falsa de funcionalidade |
| `dompurify` instalado, não usado | dependência sem uso | Supply chain / bundle desnecessário |
| `ContextoPaciente` index signature aberta | campos não tipados aceitos | Digitação de campo silenciosa (sem erro TS) |
| `innerHTML` em várias páginas | idg.astro (alertas sem escape), gestacao.astro, condicao-atual.astro, unificada.astro | Defense-in-depth inconsistente (ver AUD-03) |

---

## 12. Pontos únicos de falha

- Nenhum ponto único de falha técnico crítico (site estático, sem backend).
- O engine de cálculo depende de cada calculadora implementar corretamente `validar` e `obterEntradasFaltantes`; uma calculadora nova que omita `obterEntradasFaltantes` depende do filtro default (razoável).
- A revisão científica depende de comitês clínicos externos (não automação).

---

## 13. Conclusão do inventário

A arquitetura é modular, tipada (strict) e respeita o modelo estático. Possui separação razoável entre engine, registry, tipos, patient-state e IDG. As principais fraquezas arquiteturais são: (a) inferências clínicas automáticas em calculadoras específicas, (b) duplicação de fórmulas (PAM), (c) patient-state e IDG desconectados (integração parcial), e (d) ausência de testes de interface/acessibilidade. Nenhuma dessas fraquezas constitui um ponto único de falha que impeça expansão segura, desde que novas calculadoras sigam o contrato existente.

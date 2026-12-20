# 04 - AUDITORIA-IDG.md

# Auditoria da Investigação Diagnóstica Guiada (IDG) — Atlas do Generalista

## 1. Visão geral

A IDG é um componente de apoio ao raciocínio clínico executado no navegador, estruturado em dois eixos independentes:
- **Eixo 1 (mais provável):** hipóteses ordenadas por compatibilidade com os achados.
- **Eixo 2 (não posso deixar passar):** condições graves/tempo-dependentes não formalmente excluídas.

Inclui alertas críticos de segurança, perguntas adaptativas discriminatórias, recomendação de exames com limitações, adaptadores para escores do calc-engine e geração de síntese SOAP. O estado é mantido em memória (`InMemoryIDGStore`), não persistido ao recarregar.

**Base de conhecimento auditada:** 4 módulos implementados (dor torácica, dor vertebral, dor abdominal, suspeita de infecção/sepse) com hipóteses, questões, exames e alertas cadastrados, todos com `version: '1.0.0'`, `lastReviewed: '2026-09-22'` e `statusRevisao: 'pendente_revisao'` (exceto alguns alertas sem status).

## 2. Entrada de dados

### 2.1 Campos e validações
A interface da IDG (`src/pages/calculadora/idg.astro`) coleta:
- Sexo (select: não informado/feminino/masculino/outro) — usado para filtragem de hipóteses.
- Idade (input number 0–120).
- Apresentações clínicas (chips, alguns desabilitados sem fluxo funcional).
- Resumo do caso (texto livre).
- Hipóteses iniciais (texto livre, separado por vírgula).
- Exames iniciais (15 campos de laboratório, tipo text/decimal/numeric).
- Perguntas adaptativas (resposta presente/ausente/desconhecido por achado).

**Achado:** não há validação de consistência entre dados contraditórios na camada de entrada da IDG (ex: não há bloqueio se o usuário informa tanto "dor pleurítica" quanto ausência de dor). O motor trata achados ausentes como `not_assessed`/`unknown` e não como evidência negativa, o que é seguro do ponto de vista de não-fechar-prematuramente.

### 2.2 Persistência e transmissão
- Estado somente em memória da aba (`InMemoryIDGStore`).
- Documentado (`src/lib/idg/state/in-memory-store.ts:16`, `README.md`): não grava em `localStorage`, `sessionStorage`, `IndexedDB` nem cookies; não transmite pela rede.
- Confirmado pelo teste de privacidade (`src/lib/idg/__tests__/privacy.test.ts`).
- Importação do contexto geral (Patient State) é ação explícita e unidirecional (`btn-import-context`).

## 3. Motor de decisão

### 3.1 Geração de hipóteses e classificação
- `evaluateHypotheses` (`src/lib/idg/engine/differentials.ts`) agrega hipóteses das apresentações selecionadas, remove `gravidez_ectopica_rota` se sexo masculino, avalia cada hipótese (favoráveis/contrários, exclusão, bayesiano, matriz quadridimensional).
- **Eixo 1:** ordenado por `compositePriority = compatibilidade*0.6 + probabilidade*0.4`; filtra compatibilidade < 20.
- **Eixo 2:** condições `critico`/`alto` ou `isTimeSensitive`, não definitivamente excluídas, ordenadas por periculosidade + tempo-sensibilidade + compatibilidade.
- **Não cogitadas (cognitive forcing):** hipóteses do Eixo 2 que o usuário não listou inicialmente e que não correspondem por nome/ID.

### 3.2 Inferências automáticas (pontos de atenção)

**A. Inferência de sexo a partir de texto livre (`inferPatientSex`, linhas 34-41)**
- Além do contexto estruturado (`importedPatientContext.sexo`), o sexo é inferido do `freeTextDescription` via regex (`\bhomem\b`, `\bmulher\b`, etc.).
- Isso significa que escrever "homem" no resumo do caso remove `gravidez_ectopica_rota` e a questão de sangramento vaginal. É uma inferência clínica a partir de texto não estruturado.
- **Risco:** se o texto livre mencionar o sexo de um acompanhante (não do paciente), a filtragem pode ser inadequada. Recomenda-se basear-se apenas no dado estruturado.

**B. Filtro por sexo em `evaluateIDGState` (`evaluator.ts:19-21, 24-26`)**
- Alerta `gravidez_ectopica_rota` e questão `sangramento_vaginal_com_dor_pelvica` removidos quando `patientSex === 'masculino'`.
- Razão clínica válida, mas depende da correção da inferência de sexo acima.

### 3.3 Critérios de exclusão e regras `all` / `any`
- Exclusão: um critério definitivo com achado presente exclui a hipótese (`scoreProbable = 0`, `afastada_criterio_validado`). Critérios não definitivos marcam `parcialmente_afastada`.
- Alertas de segurança: `triggerMode` default `'all'` quando ausente (`safety.ts:14`). Alertas auditados usam `'all'` (dissecação) e `'any'` (pneumotórax hipertensivo — apropriado, pois qualquer um dos sinais basta).
- **Não foram encontrados alertas com `triggerMode` inadequado** entre os implementados. O padrão `'all'` é conservador.

### 3.4 Dados insuficientes interpretados como negativos
- **Não ocorre.** Achados ausentes (`not_assessed`/`unknown`) não contam como favoráveis nem contrários (linhas 141, 153 do `differentials.ts`). Apenas `absent` explícito com `lrNegative` conta como contrário. Isso é seguro: ausência de registro não é evidência negativa.

### 3.5 Risco de falso negativo e fechamento prematuro
- O Eixo 2 mantém condições críticas não excluídas mesmo com baixo score, mitigando fechamento prematuro.
- O cognitive forcing lista condições críticas não cogitadas inicialmente.
- **Limite:** se nenhuma apresentação for selecionada, não há hipóteses avaliadas (caixa vazia segura).

## 4. Apresentação

### 4.1 Clareza e transparência
- Cada hipótese exibe: categoria, nível de perigo, tempo-dependência, status (evidência favorável/contrária/indeterminada/etc.), exclusão, pontuação relativa (não probabilística), compatibilidade, gravidade, urgência, achados a favor/contra, evidência bayesiana (LR, fonte, população, limitações), achados críticos pendentes, próximo passo obrigatório.
- Disclaimer explícito de que probabilidade não é prevalência validada; pré-teste só com estimativa informada.
- A síntese SOAP separa "hipóteses mais prováveis" de "condições graves ainda não excluídas".

### 4.2 Alertas de segurança
Renderizados com `aria-live="assertive"` (boa prática de acessibilidade). Contêm título, descrição, conduta imediata e referência da diretriz.
- **AUD-03 (P2, Confirmado):** `renderAlerts` injeta o conteúdo dos alertas via `innerHTML` sem aplicar `escapeHtml` (`idg.astro:595`). Os campos `title`, `description`, `immediateActionRequired`, `ruleReference` vêm da base de conhecimento hardcoded (fonte confiável atualmente), então **não é XSS explorável hoje**. Porém, quebra o defense-in-depth: se um alerta futuro receber conteúdo de usuário, estará sujeito a XSS. As demais renderizações (SOAP, detalhamento de cálculo) usam `escapeHtml` consistentemente.

### 4.3 Responsividade e navegação por teclado
- A página usa botões nativos (`<button>`, `<select>`, `<input>`) com foco nativo.
- `.category-card:focus-visible` e `aria-pressed` nos chips da IDG.
- Não há evidência de teste automatizado de teclado/leitor de tela (fase 6 não executada com Playwright/axe).

## 5. Cenários de estresse

A base de conhecimento cobre as apresentações exigidas pela missão com hipóteses perigosas mapeadas:

| Cenário | Apresentação | Hipóteses perigosas (Eixo 2) |
|---|---|---|
| Dor torácica / síndrome aórtica aguda | `dor_toracica` | disseccao_aorta, sca, tep, pneumotorax_hipertensivo, tamponamento_cardiaco, ruptura_esofagica |
| Dor abdominal / isquemia mesentérica | `dor_abdominal` | isquemia_mesenterica_aguda, aneurisma_aorta_abdominal_roto, perfuracao_viscera_oca, obstrucao_intestinal_estrangulada, gravidez_ectopica_rota |
| Dor vertebral / compressão medular | `dor_vertebral` | compressao_medular_metastatica, abscesso_epidural_espinhal, hematoma_epidural_espinhal, sindrome_cauda_equina, fratura_vertebral_instavel, mielite_aguda |
| Dispneia / TEP | `dispneia` | tep, edema_agudo_pulmao, pneumotorax_hipertensivo, tamponamento_cardiaco, anafilaxia |
| Febre / sepse | `febre` (suspeita-infeccao) | sepse_choque_septico, meningite_bacteriana_aguda, endocardite_infecciosa, fasciite_necrotizante |
| Alteração aguda do estado mental | `alteracao_consciencia` | hemorragia_intracraniana, meningite_encefalite, sepse_choque_septico, hipoglicemia_grave, intoxicacao_exogena |
| Cefaleia súbita | `cefaleia_aguda` | hemorragia_subaracnoidea, meningite_bacteriana_aguda, trombose_venosa_cerebral, disseccao_arterial_cervical |
| Síncope / causa cardíaca | `sincope` | arritmia_grave, disseccao_aorta, tep, hemorragia_digestiva_oculta, tamponamento_cardiaco |
| Choque / etiologia indefinida | `choque` | choque_septico, choque_cardiogenico, choque_hipovolemico_hemorragico, choque_obstrutivo, choque_anafilatico, sepse_choque_septico, tep, tamponamento, anafilaxia_mimetizador_sepse |

**Observação:** a missão lista 9 cenários; a IDG implementa apresentações que os cobrem (dor torácica, dor abdominal, dor vertebral, febre/suspeita-infeccao + dispneia, alteracao_consciencia, cefaleia_aguda, sincope, choque como apresentações no catálogo). Porém, **apenas 4 apresentações têm módulo de conhecimento funcional** (dor torácica, dor vertebral, dor abdominal, suspeita-infeccao). Dispneia, alteracao_consciencia, cefaleia_aguda, sincope e choque aparecem no catálogo mas sem fluxo diagnóstico funcional (`hasFunctionalFlow = false`), ou seja, não geram hipóteses/questões/exames/alertas ativos. Isso limita a cobertura dos cenários de estresse na prática.

**Não foram inventadas regras clínicas.** As regras existentes são confrontadas com referências citadas (ESC 2022, ACC/AHA 2021/2023, JAMA Rational Clinical Examination, IRAD, etc.). As divergências documentadas são:
- Várias hipóteses têm `bayesian.lrPositive`/`lrNegative` sem `confidenceInterval95` completo; aceitável, mas limita a precisão da estimativa pós-teste.
- Algumas `exclusionCriteria` usam `isDefinitive: true` com caveats (ex: angioTC negativa exclui dissecção com >98%). Coerente com a literatura.

### 5.1 Regras que dependem de substring em texto livre
- `inferPatientSex` usa regex sobre `freeTextDescription`. Não há outras regras de diagnóstico por substring no texto livre para hipóteses (os achados são campos estruturados via `state.findings`). Isso é seguro: não há interpretação generativa irrestrita de linguagem natural.

## 6. Achados específicos do IDG

| ID | Categoria | Problema | Arquivo | Gravidade | Confiança |
|---|---|---|---|---|---|
| AUD-03 | Segurança (defense-in-depth) | `innerHTML` sem `escapeHtml` em alertas da IDG | `idg.astro:595` | P2 | Confirmado |
| AUD-11 | Clínico / Inferência | Sexo inferido de texto livre (regex) além do dado estruturado | `differentials.ts:34-41` | P2 | Confirmado (leitura) |
| AUD-12 | Cobertura | 5 de 13 apresentações do catálogo não têm fluxo funcional (dispneia, alteracao_consciencia, cefaleia_aguda, sincope, choque); cenários de estresse parcialmente cobertos na prática | `presentations.ts`, `registry.ts hasFunctionalFlow` | P2 | Confirmado |
| AUD-13 | Documentação / Clínico | Todos os 4 módulos de conhecimento e alertas estão `pendente_revisao` (revisor comitê, sem data de revisão independente concluída) | `knowledge/modules/*.ts`, `registry.ts getModulesMetadata` | P2 | Confirmado |

## 7. Conclusão da auditoria IDG

A IDG tem arquitetura sólida: dois eixos, não-interpretação generativa, ausência de dado ≠ evidência negativa, critérios de exclusão, alertas críticos e cognitive forcing. Os riscos são de **cobertura parcial** (apenas 4/13 apresentações funcionais), **inferência de sexo por texto livre** e **falta de escape consistente em alertas**. Nenhum resulta em diagnóstico incorreto silencioso; o sistema erra pelo lado da cautela (não fecha hipóteses sem evidência).

# Sprint 16 / A3 — Completude Funcional do IDG

**Branch:** `feat/s16-clinical-integrity`
**Data:** 2026-12-20
**Evidência:** `src/lib/idg/__tests__/sprint16-presentations.test.ts` (37 testes)

## 1. Inventário das 13 apresentações (estado real)

O catálogo (`src/lib/idg/knowledge/presentations.ts`) tem 13 apresentações. A base de conhecimento (`src/lib/idg/knowledge/modules/`) tem 4 módulos dedicados.

| # | Apresentação | Módulo próprio? | Fluxo funcional? | Onde interrompe |
|---|---|---|---|---|
| 1 | Dor torácica (`dor_toracica`) | Sim | Sim | — |
| 2 | Dor vertebral (`dor_vertebral`) | Sim | Sim | — |
| 3 | Dor abdominal (`dor_abdominal`) | Sim | Sim | — |
| 4 | Febre / suspeita de infecção (`febre`) | Sim (`suspeita-infeccao`) | Sim | — |
| 5 | Obstipação (`obstipacao`) | Sim (hipóteses no módulo abdominal) | Sim | Ressalva: fecaloma fora do Eixo 2 (ver §5) |
| 6 | Dispneia (`dispneia`) | **Não** | **Não** | Sem hipóteses, questões ou exames próprios |
| 7 | Alteração de consciência (`alteracao_consciencia`) | **Não** | **Não** | Sem base própria |
| 8 | Déficit neurológico focal (`deficit_neurologico`) | **Não** | **Não** | Sem base própria |
| 9 | Cefaleia aguda (`cefaleia_aguda`) | **Não** | **Não** | Sem base própria |
| 10 | Síncope (`sincope`) | **Não** | **Não** | Sem base própria |
| 11 | Sangramento (`sangramento`) | **Não** | **Não** | Sem base própria |
| 12 | Choque (`choque`) | **Não** | **Não** | Sem base própria |
| 13 | Palpitações (`palpitacoes`) | **Não** | **Não** | Sem base própria |

**Resultado:** 5 com fluxo funcional; **8 sem fluxo funcional** (não 5). A contagem anterior da auditoria era uma estimativa; esta é a contagem verificada por teste.

## 2. Defeito corrigido: `hasFunctionalFlow`

**Antes:** `hasFunctionalFlow` chamava `getHypothesesForPresentations([id])`, que inclui as hipóteses perigosas primárias compartilhadas de outras apresentações. Como há questões e exames para essas hipóteses, a função retornava `true` para **todas as 13** apresentações. Consequência: a UI habilitava chips de apresentações sem módulo próprio, dando falsa impressão de cobertura, contrariando o README ("apresentações sem fluxo funcional ficam desabilitadas").

**Depois:** exige hipóteses com `presentationId === id` e questões/exames para elas. Resultado verificado: 5 funcionais, 8 desabilitadas ("Cobertura em preparação").

Isso não é apenas cosmético: evita falsa precisão em apresentações sem critérios clínicos revisados.

## 3. Por que os 8 fluxos não foram "completados"

A instrução da sprint é dupla: completar fluxos, mas **não inventar regras** e, quando faltarem critérios, **solicitar revisão científica**. Não há clínico no laço desta execução e não há, no repositório, base de conhecimento revisada para essas 8 apresentações. Criar hipóteses, questões, exames e alertas por geração de modelo violaria a proibição de substituir evidência clínica por opinião de modelo.

Decisão: **escalar para revisão científica**, mantendo as apresentações desabilitadas. A lacuna está registrada abaixo, item a item.

## 4. Solicitação de revisão científica (lacunas por apresentação)

Para cada apresentação, é necessário definir, com referência primária:

| Apresentação | Hipóteses perigosas a considerar | Questões discriminatórias mínimas | Exames iniciais | Alertas críticos |
|---|---|---|---|---|
| Dispneia | TEP, edema agudo de pulmão, pneumotórax hipertensivo, tamponamento, anafilaxia | Início, oxigenação, sinais de TVP, alergênico, uso de VPP | ECG, gasometria, POCUS, D-dímero/angioTC conforme probabilidade | Instabilidade + hipoxemia refratária |
| Alteração de consciência | AVC hemorrágico, meningite/encefalite, sepse, hipoglicemia grave, intoxicação | Glicemia capilar, início, febre, rigidez de nuca, déficit focal, toxidrome | Glicemia, GCS, TC de crânio, liquor se indicado | Hipoglicemia, herniação, sepse |
| Déficit neurológico focal | AVC isquêmico, AVC hemorrágico, trombose venosa cerebral, compressão medular | Horário do início, déficit, NIHSS, anticoagulação | TC de crânio, angioTC/angioRM, glicemia | Janela de trombólise/trombectomia |
| Cefaleia aguda | HSA, meningite, trombose venosa cerebral, dissecção cervical | Início em trovoada, rigidez de nuca, déficit, trauma | TC sem contraste, punção lombar se indicado | HSA, meningite |
| Síncope | Arritmia, dissecção de aorta, TEP, hemorragia digestiva, tamponamento | Palpitações, dor torácica, esforço, recuperação, idade | ECG, troponina, hemograma, POCUS | Síncope cardíaca, dissecção |
| Sangramento | Hemorragia digestiva alta maciça, gravidez ectópica, choque hemorrágico | Local, volume, instabilidade, gestação | Hemograma, tipagem, POCUS, beta-hCG | Choque hemorrágico |
| Choque | Séptico, cardiogênico, hipovolêmico, obstrutivo, anafilático | Lactato, PA, perfusão, foco, alergênico | Lactato, hemocultura, POCUS, ECG | Láctato elevado, hipotensão refratária |
| Palpitações | TV, FA de alta resposta, SCA, TEP | Instabilidade, duração, cardiopatia, síncope | ECG, monitor, troponina | Taquiarritmia instável |

Nenhuma dessas linhas foi transformada em regra operacional nesta sprint.

## 5. Achado adicional: fecaloma fora do Eixo 2

`fecaloma_impactacao_fecal` está em `primaryDangerousHypothesisIds` de `obstipacao`, mas sua definição tem `dangerLevel: 'moderado'` e `isTimeSensitive: false`. Como o Eixo 2 filtra por crítico/alto/tempo-dependente, o fecaloma **não aparece** no eixo "não posso deixar passar", apesar de ser declarado perigoso primário.

Isso é uma inconsistência de dados clínicos. Não foi alterado nesta sprint (alterar `dangerLevel` é decisão clínica que requer referência). Está registrado como pendência de revisão.

## 6. Testes de contrato adicionados

Arquivo: `src/lib/idg/__tests__/sprint16-presentations.test.ts`.

| Caso | O que verifica |
|---|---|
| Inventário | 5 funcionais, 8 sem fluxo (lista explícita) |
| Entrada válida / ausência de dados | Cada uma das 13 não lança com achados vazios; nenhuma hipótese é confirmada; nenhum alerta dispara |
| Entrada incompleta | Achados críticos pendentes aparecem em `missingCriticalFindings`; ausência nunca vira `evidencia_contraria` |
| Diagnóstico perigoso | Hipóteses perigosas classificadas aparecem no Eixo 2 nas apresentações funcionais |
| Dados contraditórios | Achado presente + outro ausente → nunca `confirmada` |
| Sinal de gravidade | Dissecação com dor máxima + assimetria de pulsos dispara alerta crítico e cognitive forcing |
| Hipótese cogitada | Sai do cognitive forcing quando o médico a informa |
| Sem módulo | UI desabilita; nenhuma hipótese específica da apresentação |
| Inconsistência documentada | Fecaloma não está no Eixo 2 |

## 7. Princípios preservados

- Dois eixos (probabilidade × periculosidade).
- Ausência de dado ≠ resultado negativo.
- Não há confirmação diagnóstica sem critério validado.
- Não há conduta sem fundamentação cadastrada.
- Não há interpretação generativa de linguagem natural.

## 8. Pendências

1. Revisão científica das 8 apresentações (§4).
2. Revisão da classificação do fecaloma (§5).
3. Validação dos módulos existentes ainda como `pendente_revisao`.

# Inventário do módulo pediátrico e proposta de arquitetura

> Auditoria realizada em 2026-12-19, branch `feat/pediatric-core-expansion` a partir da `main`.

## 1. Inventário do que já existia

### 1.1. Núcleo clínico pediátrico

`src/lib/pediatrics/assessment.ts` (541 linhas antes desta etapa; 801 no histórico da branch
pediátrica):

| Função | Entrada | Saída | Método/fonte | Estado |
|---|---|---|---|---|
| `calculatePediatricAge` | data de nascimento, data de referência | idade em dias, anos/meses/dias, texto | aritmética de calendário em UTC | implementado |
| `calculateCorrectedAge` | idade cronológica, IG ao nascer (semanas + dias) | IG em dias, dias de correção, idade corrigida | 40 semanas − IG ao nascer | implementado |
| `calculateBmi` | peso, estatura | IMC | peso / estatura² | implementado; **sem classificação pediátrica** |
| `calculateHollidaySegar` | peso | faixas 100/50/20 mL/kg/dia, total, mL/h | Holliday–Segar | implementado; teto de 2.400 mL/dia no código, teste ainda espera 7.100 mL para 300 kg (ver §5) |
| `evaluateHollidaySegarApplicability` | idade em meses, via enteral, contexto especializado | elegível / indeterminado | 1 mês–18 anos, somente IV quando via enteral impossível | implementado |
| `evaluatePediatricRedFlags` | sinais presentes/ausentes/não avaliados | alertas | regra explícita; ausência de marcação ≠ ausência de risco | implementado |
| `evaluateUnderFiveFeverAssessment` | idade, febre, sinais vitais, sinais clínicos | alerta crítico/atenção/incompleto | NICE NG143, <5 anos | implementado |

Contrato local `ClinicalResult<T>` com `determined`, `indeterminate` e `error`. É compatível
com o princípio de "afirmação sustentada" da especificação, embora não use os quatro estados
nomeados (`incompleto` e `não elegível` são representados por `indeterminate` com motivo).

### 1.2. Interface

`src/pages/calculadora/crianca.astro` (761 linhas): formulário único com idade, prematuridade,
antropometria, sinais vitais, queixa, sinais de alerta, cálculos auxiliares e links de
desenvolvimento/vacinação. Toda a lógica roda no navegador; não há backend.

### 1.3. Patient State

`src/lib/patient-state/types.ts` define `DadosPediatricos` com idade, sexo, peso, estatura,
perímetro cefálico, FC, FR, PA, temperatura, SpO₂, peso/estatura ao nascer, Apgar, IG, tipo de
parto, alimentação, vacinação, marcos e notas perinatais. O schema é válido e versionado.

`src/lib/context-engine/module-adapters.ts` já reconhece o contexto pediátrico (`ativa` quando
idade real < 18 anos ou há dados neonatais) e mantém isolamento entre Pediatria, Gestação e
Psiquiatria. **A página `crianca.astro` ainda não grava no Patient State**; o formulário é
independente.

### 1.4. Elegibilidade

`src/lib/eligibility/pediatric-age.ts` calcula idade real em anos completos a partir de datas,
recusando data ausente, inválida ou futura. Não há faixas pediátricas por ferramenta.

### 1.5. Motor de calculadoras

`src/lib/calc-engine/` tem 33 calculadoras, todas com população adulta ou geral. Nenhuma é
específica de pediatria. A calculadora `imc` aplica classificação de adulto e declara a limitação
para crianças. O contrato `Calculadora` não possui campos de faixa etária, estado de revisão
clínica ou versão da referência.

### 1.6. IDG

`src/lib/idg/` possui apresentações e hipóteses gerais (dor torácica, abdominal, vertebral,
febre/infecção). Não há apresentação pediátrica dedicada, nem critérios de idade. A hipótese de
sepse cita neonatos/lactentes como grupo de risco, mas os escores e doses são adultos.

### 1.7. Documentação

`docs/` não possuía documentação pediátrica antes desta etapa.

## 2. Lacunas e inconsistências identificadas

1. **Antropometria incompleta:** IMC era calculado, mas sem z-score/percentil e sem curvas;
   peso/idade, estatura/idade, peso/comprimento, peso/estatura e perímetro cefálico não eram
   interpretados.
2. **Faixas etárias não aplicadas:** a página não distinguia comprimento deitado (<2 anos) de
   estatura em pé (≥2 anos), OMS 2006 de OMS 2007, nem os limites de 60/61/228 meses.
3. **Sinais vitais sem faixa pediátrica:** FC, FR, PA e SpO₂ eram registrados, mas não
   interpretados por idade (exceto critérios NICE de febre).
4. **Peso real vs. peso estimado:** não havia régua de peso, nem distinção explícita.
5. **Doses e diluições inexistentes:** correto do ponto de vista de segurança, mas é a maior
   lacuna funcional do pronto-socorro.
6. **Bilirrubina neonatal ausente:** sem idade em horas, sem limiares por IG/horas, sem
   indicação de fototerapia/exsanguineotransfusão.
7. **Desenvolvimento e vacinação apenas como links:** sem marcos estruturados, sem situação
   vacinal, sem identificação de atraso.
7. **Desidratação e hidratação parcial:** apenas manutenção Holliday–Segar; sem déficit,
   reposição de perdas, hidratação oral ou classificação de desidratação.
8. **Patient State desconectado da página:** os campos pediátricos existem no schema, mas não
   são sincronizados com o formulário.
9. **Falha de teste pré-existente:** `calculateHollidaySegar(300)` retorna 2.400 mL/dia (teto
   implementado), mas o teste espera 7.100 mL/dia. Não foi alterado nesta etapa sem decisão
   clínica explícita.
10. **Sem metadados de revisão:** nenhuma ferramenta pediátrica declara revisor, data de
    revisão ou estado `pendente_revisao` de forma estruturada.

## 3. Arquitetura proposta

### 3.1. Reutilização, não segunda arquitetura

```
Interface (crianca.astro)
   │
   ├─ Patient State (session-store, metadados de proveniência)
   │
   ├─ Núcleo pediátrico puro (src/lib/pediatrics/)
   │     ├─ assessment.ts      idade, prematuridade, sinais de alerta, NICE NG143
   │     ├─ growth/           LMS OMS 2006/2007, z-score, percentil, faixas
   │     ├─ neonatal/         (planejado) bilirrubina, hipoglicemia, classificação PIG/AIG/GIG
   │     ├─ fluids/           (planejado) manutenção, déficit, reposição, hidratação oral
   │     ├─ emergency/        (planejado) ABCDE, sinais vitais por idade, peso estimado
   │     ├─ medication/       (planejado) banco de doses com revisão obrigatória
   │     └─ development/      (planejado) marcos e instrumentos licenciados
   │
   ├─ IDG (apresentações pediátricas como módulos de conhecimento)
   │
   └─ Síntese/SOAP (clinical-summary)
```

O núcleo pediátrico permanece **puro e testável** (sem DOM, sem rede, sem persistência). A
interface consome funções e o Patient State fornece proveniência. O `calc-engine` adulto não
é forçado a acomodar regras pediátricas que exigem faixa etária, estado de revisão e múltiplas
referências; quando a calculadora for matematicamente comum (IMC, superfície corporal), a
fórmula é compartilhada, mas a interpretação é separada.

### 3.2. Contrato de cada ferramenta

Toda ferramenta pediátrica deve declarar, no próprio código ou em metadados tipados:

1. Identificador estável (`kebab-case`).
2. Nome e descrição.
3. População aplicável e faixa etária exata.
4. Entradas obrigatórias e opcionais, com unidade.
5. Validações e limites de plausibilidade.
6. Fórmula/algoritmo.
7. Fonte científica e versão da referência.
8. Data da revisão e revisor responsável.
9. Limitações.
10. `statusRevisao`: `pendente_revisao` por padrão.
11. Testes unitários e de integração.

O núcleo de crescimento já segue esse contrato em `src/lib/pediatrics/growth/types.ts`
(`GrowthIndicatorResult`, `GrowthClassification.pendingReview`, `sourceUrl`).

### 3.3. Integração com o Patient State

Nenhuma mudança de schema foi feita nesta etapa. Proposta para etapas seguintes, com
justificativa prévia obrigatória:

- `pediatric.medidas[]`: série longitudinal com data, peso, estatura/comprimento, posição da
  medida, perímetro cefálico, origem e timestamp. Necessário para velocidade de crescimento e
  cruzamento de canais.
- `pediatric.nascimento`: IG (semanas/dias), peso, comprimento, PC, Apgar, tipo de parto
  (parte já existe em campos soltos).
- `pediatric.vacinacao[]`: vacina, dose, data, fonte (PNI/SBP), estado.
- `pediatric.desenvolvimento`: marcos com data, instrumento, resultado de triagem e
  proveniência (`relatado`, `observado`, `instrumento`).

Os dados existentes não devem ser promovidos automaticamente; campos novos entram como
`nao_avaliado`/`desconhecido` quando não informados.

### 3.4. Integração com a IDG

Apresentações pediátricas prioritárias para módulos próprios (não adaptar cegamente os
adultos): lactente com febre, dificuldade respiratória/bronquiolite, desidratação/vômitos e
diarreia, convulsão, TCE, anafilaxia. Cada hipótese deve carregar `dangerLevel`,
`isTimeSensitive`, red flags e limitações por idade. A IDG pediátrica deve declarar quando
um escore é validado apenas em adultos.

### 3.5. Compatibilidade

- Sem backend, sem API externa em runtime, sem telemetria.
- Dados de referência embarcados localmente (92 KB de tabelas LMS OMS).
- Compatível com `astro build` estático e GitHub Pages.
- Sem persistência local nova nesta etapa.

## 4. O que foi implementado nesta etapa

`src/lib/pediatrics/growth/`:

- `types.ts` — contratos.
- `lms.ts` — interpolação LMS, z-score com ajuste de extremos da OMS, percentil.
- `evaluate.ts` — seleção de referência por idade/medida, ajuste de 0,7 cm, classificação.
- `data/` — tabelas LMS oficiais da OMS 2006 (peso/idade, comprimento-estatura/idade,
  peso/comprimento-estatura, IMC/idade, PC/idade, circunferência braquial/idade) e OMS 2007
  (estatura/idade, IMC/idade, peso/idade 5–10 anos).
- `__tests__/growth.test.ts` — 13 testes.
- `__tests__/supplements.test.ts` — 6 testes.
- `medication/supplements.ts` — regras de ferro e vitamina A do Ministério da Saúde, com
  apresentação, via, intervalo, fonte e `pendente_revisao`.

A página `crianca.astro` passou a exibir z-score, percentil e classificação por indicador,
com ajuste explícito de posição da medida e sem presumir posição quando não informada.

## 5. Riscos residuais

1. **Classificação por pontos de corte** ainda não revisada por pediatra.
2. **Interpolação linear de LMS** entre meses é uma decisão técnica; as tabelas oficiais
   são mensais (ou por 0,5 cm) e a OMS publica tabelas expandidas por dia.
3. ~~Falha de teste pré-existente de Holliday–Segar~~: resolvida por decisão explícita de
   manter o teto de 2.400 mL/dia e atualizar o teste (60 kg = 2.300; 70 kg = 2.400).
4. **Sem validação em navegador** nesta etapa.
5. **Sem doses, reanimação, bilirrubina ou vacinação** implementadas; são justamente as áreas
   de maior risco e exigem revisão clínica dedicada.

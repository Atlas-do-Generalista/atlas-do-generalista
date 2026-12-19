# Catálogo de calculadoras e ferramentas pediátricas

> Estado em 2026-12-19. `implementado · pendente_revisao` significa que o cálculo existe e
> tem testes, mas a interpretação clínica ainda não foi validada por revisor pediatra.
> Nenhuma dose ou algoritmo de reanimação é apresentado sem revisão clínica documentada.

## 1. Antropometria e crescimento

| ID | Ferramenta | Entradas | Saída | Método/população | Fonte | Estado |
|---|---|---|---|---|---|---|
| `growth.evaluate` | Avaliação de crescimento | sexo, idade em dias, peso, comprimento/estatura, posição, PC | z-score, percentil e classificação por indicador | LMS; OMS 2006 (0–60 m) e OMS 2007 (61–228 m) | Tabelas LMS oficiais da OMS | implementado · pendente_revisao |
| `growth.weight-for-age-0-5` | Peso/idade 0–5 | idade, sexo, peso | z, percentil | LMS OMS 2006 | OMS | implementado · pendente_revisao |
| `growth.length-height-for-age-0-5` | Comprimento/estatura/idade 0–5 | idade, sexo, medida | z, percentil | LMS OMS 2006; comprimento <24 m, estatura ≥24 m | OMS | implementado · pendente_revisao |
| `growth.weight-for-length-0-2` | Peso/comprimento | comprimento, sexo, peso | z, percentil | LMS OMS 2006 (45–110 cm) | OMS | implementado · pendente_revisao |
| `growth.weight-for-height-2-5` | Peso/estatura | estatura, sexo, peso | z, percentil | LMS OMS 2006 (65–120 cm) | OMS | implementado · pendente_revisao |
| `growth.bmi-for-age-0-5` | IMC/idade 0–5 | idade, sexo, peso, medida | z, percentil | LMS OMS 2006 | OMS | implementado · pendente_revisao |
| `growth.head-circumference-0-5` | PC/idade 0–5 | idade, sexo, PC | z, percentil | LMS OMS 2006 | OMS | implementado · pendente_revisao |
| `growth.arm-circumference-3-5` | Circunferência braquial/idade 3–60 m | idade, sexo, MUAC | z, percentil e ponto de corte (≥6 m) | LMS OMS 2006 por dia | OMS | implementado · pendente_revisao |
| `growth.height-for-age-5-19` | Estatura/idade 5–19 | idade, sexo, estatura | z, percentil | LMS OMS 2007 | OMS | implementado · pendente_revisao |
| `growth.bmi-for-age-5-19` | IMC/idade 5–19 | idade, sexo, peso, estatura | z, percentil | LMS OMS 2007 | OMS | implementado · pendente_revisao |
| `growth.weight-for-age-5-10` | Peso/idade 5–10 | idade, sexo, peso | z, percentil | LMS OMS 2007 | OMS | implementado · pendente_revisao |
| `growth.velocity` | Velocidade de crescimento | duas medidas + datas | g/dia, cm/mês | diferença aritmética; interpretação pendente | OMS (incrementos) | planejado |
| `growth.channel-crossing` | Cruzamento de canais | série longitudinal | alerta de cruzamento | requer série e critério clínico | OMS/Caderneta | planejado |
| `growth.target-height` | Estatura-alvo familiar | estatura do pai e da mãe, sexo | alvo ± faixa | fórmula de estatura-alvo; faixa a validar | literatura pediátrica | planejado |
| `growth.corrected-age` | Idade corrigida | IG, idade cronológica | idade corrigida | 40 semanas − IG | já em `assessment.ts` | implementado |

Decisões obrigatórias:

- Abaixo de 24 meses usa-se comprimento deitado; a partir de 24 meses, estatura em pé. Se a
  posição da medida for contrária à esperada, aplica-se ±0,7 cm com registro explícito. Se a
  posição não for informada, **não se ajusta** e a limitação é exibida.
- IMC isolado não diagnostica desnutrição ou obesidade em lactentes; a OMS recomenda
  peso/comprimento ou peso/estatura para magreza abaixo de 5 anos.
- Não se mistura OMS 2006, OMS 2007, Fenton, INTERGROWTH ou Caderneta no mesmo indicador.

## 2. Idade, prematuridade e classificação neonatal

| ID | Ferramenta | Entradas | Saída | Método | População | Fonte | Estado |
|---|---|---|---|---|---|---|---|
| `age.chronological` | Idade cronológica | nascimento, referência | dias, anos/meses/dias | calendário | todas | — | implementado |
| `age.corrected` | Idade corrigida | IG ao nascer, idade | dias corrigidos | 40 semanas − IG | prematuros | OMS/SBP | implementado |
| `neonatal.pma` | Idade pós-menstrual | IG, idade pós-natal | semanas | IG + dias/7 | neonatos | — | planejado |
| `neonatal.birth-classification` | PIG/AIG/GIG | peso, IG, sexo | classificação | curvas de nascimento | neonatos | Fenton/INTERGROWTH | bloqueado (curva) |
| `neonatal.bilirubin` | Bilirrubina por horas | horas de vida, IG, peso, bilirrubina, fatores | zona de risco, fototerapia, exsanguíneo | AAP 2022 | ≥35 semanas e <35 semanas | AAP 2022 | bloqueado (tabelas + revisão) |
| `neonatal.hypoglycemia` | Hipoglicemia neonatal | glicemia, idade, alimentação, sintomas | limiar e conduta | protocolo institucional | neonatos | AAP/PES | bloqueado (revisão) |
| `neonatal.weight-loss` | Perda ponderal neonatal | peso ao nascer, peso atual | % de perda | diferença | neonatos | OMS | planejado |

## 3. Emergência pediátrica

| ID | Ferramenta | Saída | Método | Fonte | Estado |
|---|---|---|---|---|---|
| `emergency.vitals-by-age` | FC, FR, PA e limites por idade | faixas de referência e alerta | faixas PALS/APLS | PALS 2025 | bloqueado (tabela + revisão) |
| `emergency.weight-estimate` | Peso estimado por idade/comprimento | kg | fórmulas/regras publicadas | APLS/PALS | bloqueado (escolha da fórmula) |
| `emergency.abcde` | Avaliação inicial estruturada | achados e alertas | ABCDE explícito | PALS 2025 | planejado |
| `emergency.dehydration` | Desidratação | grau e plano | clínico (OMS/RCH) | OMS/RCH | planejado |
| `emergency.sepsis-risk` | Risco de sepse pediátrica | alertas e exames | NICE NG254/sepse pediátrica | NICE NG254 | bloqueado (revisão) |
| `emergency.anaphylaxis` | Anafilaxia | critérios e adrenalina | AAP/EAACI | diretrizes | bloqueado (doses) |
| `emergency.dka` | Cetoacidose diabética | déficit, insulina, potássio | ISPAD | ISPAD | bloqueado (doses) |
| `emergency.tbi` | TCE | indicação de imagem | NICE NG232/PECARN | NICE NG232 | bloqueado (revisão) |
| `emergency.poisoning` | Intoxicações | risco e antídotos | tox base | centros de toxicologia | bloqueado |

Reanimação (parada, ritmos, bradicardia, taquicardia, choque, desfibrilação, cardioversão,
via aérea, cuidados pós-parada) permanece **bloqueada** até conferência da PALS 2025 e revisão
independente. O Atlas não reproduz algoritmos da AHA sem autorização.

## 4. Hidratação e fluidoterapia

| ID | Ferramenta | Entradas | Saída | Método | Fonte | Estado |
|---|---|---|---|---|---|---|
| `fluids.maintenance` | Manutenção | peso | mL/dia e mL/h | Holliday–Segar | literatura pediátrica | implementado · pendente_revisao |
| `fluids.maintenance-applicability` | Elegibilidade | idade, via enteral, contexto | elegível/indeterminado | restrição a 1 mês–18 anos | RCH/OMS | implementado |
| `fluids.4-2-1` | Manutenção horária | peso | mL/h | 4-2-1 | RCH | planejado |
| `fluids.deficit` | Déficit | peso, % desidratação | mL | peso × % × 10 | OMS/RCH | planejado |
| `fluids.ongoing-losses` | Perdas em curso | perdas | mL | reposição | RCH | planejado |
| `fluids.oral-rehydration` | Hidratação oral | peso, grau, tolerância | volume e plano | OMS (plano B) | OMS | planejado |
| `fluids.electrolyte-correction` | Correção de Na/K | Na, peso, metas | variação e limites | fórmulas | RCH | bloqueado (revisão) |

Regras: manutenção, ressuscitação e déficit nunca se somam automaticamente. Neonatos,
prematuros, cardiopatas, nefropatas e distúrbios eletrolíticos não recebem aplicação
automática de fórmula de manutenção.

## 5. Medicamentos e doses

Estrutura proposta em `src/lib/pediatrics/medication/`:

```
Medicamento {
  id, nomeGenerico, apresentacoes[],
  indicacoes[], dosePorKg, doseMaxima, via, intervalo,
  doseAtaque?, diluicao?, concentracao?, velocidadeInfusao?,
  ajusteRenal?, ajusteHepatico?, contraindicacoes[], alertas[],
  fonte, versaoReferencia, dataRevisao, revisor, statusRevisao
}
```

Ferramentas: dose por peso, conversão mg→mL, diluição, infusão contínua, superfície corporal,
dose máxima adulta, verificação por faixa etária e peso.

**Nenhuma dose de medicamento de emergência foi cadastrada nesta etapa.** A suplementação de
ferro e vitamina A do Ministério da Saúde foi implementada separadamente (seção 7), com
apresentação, via, intervalo, fonte e `pendente_revisao`. O contrato deve recusar exibir dose
sem unidade, concentração, via e intervalo, e deve exigir `statusRevisao = revisado` para
prescrição de emergência. Peso real, ideal e de dosagem serão campos distintos, com a regra da
referência explícita.

## 6. Desenvolvimento neuropsicomotor

| ID | Ferramenta | Saída | Licença | Estado |
|---|---|---|---|---|
| `dev.milestones-caderneta` | Marcos por faixa da Caderneta | presentes/ausentes/não avaliados | Ministério da Saúde (verificar) | planejado |
| `dev.regression-alert` | Alerta de regressão | alerta crítico | própria | planejado |
| `dev.mchat-rf` | M-CHAT-R/F | triagem de TEA | verificar uso digital | bloqueado |
| `dev.asq3` | ASQ-3 | triagem de desenvolvimento | proprietário (Brookes) | bloqueado |
| `dev.denver2` | Denver II | triagem | proprietário | bloqueado |
| `dev.swyc` | SWYC | triagem | verificar | bloqueado |

Vigilância (observação clínica), rastreamento (instrumento) e diagnóstico são estados
distintos. Um rastreio positivo **não é diagnóstico**.

## 7. Vacinação e suplementação

| ID | Ferramenta | Saída | Fonte | Estado |
|---|---|---|---|---|
| `vaccine.pni-schedule` | Calendário PNI | doses por idade | Ministério da Saúde | planejado |
| `vaccine.sbp-schedule` | Calendário SBP | doses por idade | SBP 2026–2027 | planejado |
| `vaccine.delayed-doses` | Doses atrasadas | esquema de recuperação | PNI/SBP | planejado |
| `vaccine.special-schemes` | Vacinas especiais | esquema | PNI/SBP | planejado |
| `vaccine.contraindications` | Contraindicações/precauções | alertas | PNI/SBP | planejado |
| `supplement.iron` | Ferro | dose e volume por apresentação | Ministério da Saúde (PNSF) | implementado · pendente_revisao |
| `supplement.vitamin-a` | Vitamina A | dose e intervalo por faixa | Ministério da Saúde (PNSVA) | implementado · pendente_revisao |

PNI e SBP devem ser exibidos separadamente quando divergirem, com disponibilidade no SUS e na
rede privada.

## 8. Puericultura estruturada

Formulário longitudinal proposto (sem cálculo automático de conduta):

```
Identificação e responsáveis
Antecedentes gestacionais e perinatais (IG, peso, intercorrências)
História alimentar (aleitamento, introdução, qualidade)
Sono, eliminações, atividade
Vacinação e suplementação
Desenvolvimento (marcos, regressão, audição, visão)
Saúde bucal
Segurança doméstica e prevenção de acidentes
Contexto familiar e social
Exame físico dirigido
Crescimento (integrar growth.evaluate)
Problemas identificados
Orientações e retorno
```

Periodicidade inicial: Caderneta/Ministério da Saúde; ajuste por risco. Nenhuma “consulta perfeita”
é inferida: campos não avaliados permanecem não avaliados.

## 9. Apresentações clínicas (IDG pediátrica)

Prioridades: febre em lactente jovem, febre sem foco, bronquiolite/dificuldade respiratória,
asma aguda, pneumonia, desidratação, vômitos/diarreia, dor abdominal/apendicite, ITU,
convulsão, alteração de consciência, cefaleia, meningite, anafilaxia, TCE, intoxicação,
hipoglicemia, DKA, dor torácica, síncope, exantemas, icterícia neonatal, dificuldade
alimentar/falha de crescimento.

Cada apresentação deve conter: diferenciais prováveis, graves que não podem ser perdidos,
critérios, sinais de alerta, exames indicados, exames que não devem ser rotineiros, critérios
de internação/encaminhamento, conduta inicial, tratamento específico, alta e seguimento.

Estado: **planejado**; nenhum módulo pediátrico novo da IDG foi implementado nesta etapa.

# Avaliação pediátrica de emergência: ABCDE e sinais vitais

## Estado desta implementação

**Pendente de revisão clínica pediátrica. Não usar como protocolo assistencial autônomo.**
Esta etapa não implementa PALS, prescrição, doses, diluições, expansão volêmica ou algoritmos terapêuticos.

## Escopo

- Avaliação estruturada ABCDE com registro de achados críticos.
- Referências aproximadas de FC, FR e pressão arterial sistólica por idade.
- Alertas explícitos para achados de ameaça imediata à vida.
- Dados ausentes permanecem incompletos, nunca são interpretados como normais.
- Reavaliação clínica e acionamento de equipe não podem depender da conclusão do formulário.

## Referência de sinais vitais

A tabela de âncoras está baseada na European Resuscitation Council Guidelines 2025, Paediatric Life Support, tabela 2. Os valores mudam continuamente com a idade; a diretriz recomenda usar valores intermediários entre as idades tabuladas. O Atlas interpola linearmente os pontos publicados, arredonda ao inteiro mais próximo e identifica essa interpolação como aproximação técnica.

| Idade | FC min–máx (bpm) | FR min–máx (irpm) | PAS P5 / P10 / P50 (mmHg) |
|---|---:|---:|---:|
| 1 mês | 110–180 | 25–60 | 50 / 55 / 75 |
| 1 ano | 100–170 | 20–50 | 70 / 75 / 95 |
| 2 anos | 90–160 | 18–40 | 73 / 77 / 98 |
| 5 anos | 70–140 | 17–30 | 75 / 80 / 100 |
| 10 anos | 60–120 | 14–25 | 80 / 85 / 110 |
| 18 anos | 60–100 | 12–20 | 90 / 105 / 120 |

**Limitações importantes**

- A tabela não fornece referência neonatal para menores de 1 mês; o módulo recusa extrapolação nessa faixa.
- Os percentis de PAS da ERC são referências para o percentil 50 de estatura. Não substituem tabelas de PA por idade, sexo e estatura para avaliação diagnóstica de hipertensão.
- PAS abaixo do P5 é sinal de alerta, mas hipotensão é um sinal tardio de choque em pediatria. Perfusão, pulsos, estado mental e tendência importam.
- FC e FR variam com sono, choro, febre, dor, ansiedade e estado clínico. Valores isolados não diagnosticam choque ou insuficiência respiratória.
- A oximetria, temperatura, dor, glicemia, peso em kg, tendência temporal e contexto clínico continuam necessários na avaliação completa. A implementação inicial não cria limites universais de SpO₂ ou temperatura.
- A impressão inicial pediátrica (aparência, trabalho respiratório e circulação cutânea) deve ocorrer antes e em paralelo à coleta completa de sinais vitais.

## ABCDE: conteúdo de avaliação

- **A — Airway:** patência, sons de obstrução, estridor, ronco, capacidade de vocalizar/chorar, risco de trauma cervical.
- **B — Breathing:** frequência e esforço, retrações, gemência, batimento de asa nasal, postura, expansão torácica, entrada de ar, ausculta, SpO₂ e cianose.
- **C — Circulation:** frequência e qualidade dos pulsos centrais/periféricos, perfusão, TEC, cor/temperatura de extremidades, pressão arterial, hemorragia e diurese.
- **D — Disability:** AVPU/Glasgow pediátrico, interação compatível com desenvolvimento, pupilas, convulsões, glicemia e sinais focais.
- **E — Exposure:** temperatura, pele/exantema, trauma, sangramento, hidratação, dispositivos, contexto e prevenção de hipotermia.

Achados de ameaça imediata incluem obstrução de via aérea, apneia/gasping, estridor em repouso, esforço respiratório grave, tórax silencioso, cianose central, pulso central fraco/ausente, perfusão gravemente comprometida, hemorragia importante, alteração importante da consciência, convulsão em curso, suspeita de hipoglicemia, hipotermia e trauma maior. A lista é um auxílio de reconhecimento, não um escore validado.

## Fontes

1. European Resuscitation Council. **ERC Guidelines 2025: Paediatric Life Support**. *Resuscitation*. 2025;215:110767. DOI: 10.1016/j.resuscitation.2025.110767. https://www.erc.edu/media/ad5dtph1/gl2025-01-exec-e.pdf
2. Resuscitation Council UK. **Paediatric Life Support (basic and advanced), Guidelines 2025**. https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/paediatric-basic-life-support-guidelines
3. American Academy of Pediatrics. **Pediatric Readiness in the Emergency Department: Technical Report**. Pediatrics. 2025. https://publications.aap.org/pediatrics/article/doi/10.1542/peds.2025-075319/206123/Pediatric-Readiness-in-the-Emergency-Department
4. NICE. **NG143: Fever in under 5s: assessment and initial management**. https://www.nice.org.uk/guidance/ng143

## Revisão clínica necessária antes de liberar

- Pediatra/emergencista deve confirmar a população e os valores de referência, especialmente transições etárias e limites de PAS.
- Validar técnica e dimensões de manguito, estado de repouso e repetição de medidas.
- Revisar lista de sinais críticos e garantir que não se apresente como escala prognóstica.
- Validar a interface em celular, acessibilidade e fluxo de acionamento de ajuda.
- Registrar nome do revisor, CRM/RQE quando aplicável, data, versão das referências e decisão explícita.

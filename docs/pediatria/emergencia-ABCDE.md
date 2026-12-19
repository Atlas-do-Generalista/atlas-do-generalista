# Avaliação pediátrica de emergência: ABCDE e sinais vitais

## Estado desta implementação

**Pendente de revisão clínica pediátrica. Não usar como protocolo assistencial autônomo.**
Esta etapa não implementa PALS, prescrição, doses, diluições, expansão volêmica ou algoritmos
terapêuticos.

## Escopo

- Avaliação estruturada ABCDE com 33 achados distribuídos nos cinco domínios.
- Estados explícitos por achado: presente, ausente, não avaliado e não aplicável.
- Resumo por domínio (crítico, atenção, incompleto ou sem achado registrado), sem produzir
  um "normal" global.
- Alertas críticos independentes por domínio; um domínio tranquilizador não neutraliza outro.
- Referências aproximadas de FC, FR e pressão arterial sistólica por idade.
- Registro de SpO₂ com contexto de oxigênio, temperatura, peso, AVPU e dor, sem classificação
  automática de SpO₂/temperatura.
- Dados ausentes permanecem incompletos, nunca são interpretados como normais.
- Reavaliação clínica e acionamento de equipe não podem depender da conclusão do formulário.

## Domínios e achados

| Domínio | Exemplos de achados registráveis |
|---|---|
| **A — Airway** | obstrução de via aérea, estridor em repouso, suspeita de corpo estranho, incapacidade de vocalizar, secreções/vômitos, risco de trauma cervical |
| **B — Breathing** | apneia/gasping, esforço grave, tórax silencioso, cianose central, entrada de ar reduzida, gemência, asa nasal, retrações, expansão assimétrica |
| **C — Circulation** | pulso central fraco/ausente, perfusão gravemente comprometida, hemorragia ativa, TEC prolongado, pele moteada/pálida, extremidades frias |
| **D — Disability** | alteração importante da consciência, convulsão em curso, suspeita de hipoglicemia, déficit focal, pupilas anormais |
| **E — Exposure** | hipotermia, hipertermia, trauma maior, exantema não branqueável/petéquias, desidratação, queimaduras, outras lesões |

A lista completa está em `PEDIATRIC_EMERGENCY_FINDINGS` (`src/lib/pediatrics/emergency.ts`).
A lista é um auxílio de reconhecimento, não um escore prognóstico validado.

### Regra de agregação

- **Crítico:** pelo menos um achado crítico presente no domínio.
- **Atenção:** sem achado crítico, mas com achado de atenção presente.
- **Incompleto:** sem achado presente e com pelo menos um item não avaliado.
- **Sem achado registrado:** todos os itens avaliados como ausentes ou não aplicáveis.

O resultado global prioriza crítico > atenção > incompleto > nenhum achado crítico. Os rótulos
"normal" e "baixo risco" não são produzidos.

## Referência de sinais vitais

A tabela de âncoras está baseada na European Resuscitation Council Guidelines 2025, Paediatric
Life Support, tabela 2. Os valores mudam continuamente com a idade; a diretriz recomenda usar
valores intermediários entre as idades tabuladas. O Atlas interpola linearmente os pontos
publicados, arredonda ao inteiro mais próximo e identifica essa interpolação como aproximação
técnica.

| Idade | FC min–máx (bpm) | FR min–máx (irpm) | PAS P5 / P10 / P50 (mmHg) |
|---|---:|---:|---:|
| 1 mês | 110–180 | 25–60 | 50 / 55 / 75 |
| 1 ano | 100–170 | 20–50 | 70 / 75 / 95 |
| 2 anos | 90–160 | 18–40 | 73 / 77 / 98 |
| 5 anos | 70–140 | 17–30 | 75 / 80 / 100 |
| 10 anos | 60–120 | 14–25 | 80 / 85 / 110 |
| 18 anos | 60–100 | 12–20 | 90 / 105 / 120 |

**Limitações importantes**

- A tabela não fornece referência neonatal para menores de 1 mês; o módulo recusa extrapolação
  nessa faixa.
- Os percentis de PAS da ERC são referências para o percentil 50 de estatura. Não substituem
  tabelas de PA por idade, sexo e estatura para avaliação diagnóstica de hipertensão.
- PAS abaixo do P5 é sinal de alerta, mas hipotensão é um sinal tardio de choque em pediatria.
  Perfusão, pulsos, estado mental e tendência importam.
- FC e FR variam com sono, choro, febre, dor, ansiedade e estado clínico. Valores isolados não
  diagnosticam choque ou insuficiência respiratória.
- SpO₂ depende de altitude, método, qualidade do sinal e oxigênio suplementar; não há limite
  universal aplicado automaticamente. Temperatura também não é classificada automaticamente
  nesta página.
- Peso é registrado apenas para documentação; nenhuma dose ou fluido é calculado.
- A impressão inicial pediátrica (aparência, trabalho respiratório e circulação cutânea) deve
  ocorrer antes e em paralelo à coleta completa de sinais vitais.

## Fontes

1. European Resuscitation Council. **ERC Guidelines 2025: Paediatric Life Support**.
   *Resuscitation*. 2025;215:110767. DOI: 10.1016/j.resuscitation.2025.110767.
   https://www.erc.edu/media/ad5dtph1/gl2025-01-exec-e.pdf
2. Resuscitation Council UK. **Paediatric Life Support (basic and advanced), Guidelines 2025**.
   https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/paediatric-basic-life-support-guidelines
3. American Academy of Pediatrics. **Pediatric Readiness in the Emergency Department:
   Technical Report**. Pediatrics. 2025.
   https://publications.aap.org/pediatrics/article/doi/10.1542/peds.2025-075319/206123/Pediatric-Readiness-in-the-Emergency-Department
4. NICE. **NG143: Fever in under 5s: assessment and initial management**.
   https://www.nice.org.uk/guidance/ng143

## Revisão clínica necessária antes de liberar

- Pediatra/emergencista deve confirmar a população e os valores de referência, especialmente
  transições etárias e limites de PAS.
- Validar a lista de achados críticos por domínio e os rótulos de atenção.
- Validar a regra de agregação e garantir que não seja lida como escala prognóstica.
- Validar técnica e dimensões de manguito, estado de repouso e repetição de medidas.
- Validar a interface em celular, acessibilidade e fluxo de acionamento de ajuda.
- Registrar nome do revisor, CRM/RQE quando aplicável, data, versão das referências e decisão
  explícita.

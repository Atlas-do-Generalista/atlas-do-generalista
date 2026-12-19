# Referências pediátricas e benchmarking

> Consulta em 2026-12-19. Links verificados nesta data; fórmulas e licenças de terceiros
> marcadas como `n/v` **não foram verificadas nesta revisão** e não devem ser tratadas como fato.

## 1. Referências primárias adotadas

### Crescimento e antropometria

| Referência | População | Uso no Atlas | Estado |
|---|---|---|---|
| OMS 2006 — Child Growth Standards | 0–60 meses | peso/idade, comprimento-estatura/idade, peso/comprimento-estatura, IMC/idade, perímetro cefálico/idade | LMS incorporadas |
| OMS 2007 — Growth Reference 5–19 anos | 61–228 meses | estatura/idade, IMC/idade, peso/idade 5–10 anos | LMS incorporadas |
| Caderneta da Criança (Ministério da Saúde) | 0–9 anos | fluxo brasileiro de puericultura, pontos de corte e vigilância | citada; texto integral não incorporado |
| Fenton 2025 | prematuros 22–50 semanas | crescimento neonatal de prematuros | catalogada, não implementada |
| INTERGROWTH-21st | fetal e pós-natal | crescimento fetal e neonatal | catalogada, não implementada |
| WHO Anthro / AnthroPlus | 0–19 anos | software de referência e análise de inquéritos | benchmark |

Fenton TR, Elmrayed S, Alshaikh BN. Fenton Third-Generation Growth Charts of Preterm Infants
Without Abnormal Fetal Growth: A Systematic Review and Meta-Analysis. *Paediatr Perinat
Epidemiol.* 2025;39(6):543-555. doi:10.1111/ppe.70035. PMID: 40534585.

### Puericultura e saúde pública

- Ministério da Saúde — Caderneta da Criança:
  https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/s/saude-da-crianca/caderneta
- Ministério da Saúde — Linha de cuidado da puericultura na APS:
  https://linhasdecuidado.saude.gov.br/portal/puericultura/unidade-de-atencao-primaria/crianca/
- Ministério da Saúde — Acompanhamento da saúde na primeira infância:
  https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/s/saude-da-crianca/primeira-infancia/acompanhamento-da-saude
- Ministério da Saúde — Vacinação: https://www.gov.br/saude/pt-br/vacinacao/
- Ministério da Saúde — Guia alimentar para crianças brasileiras menores de 2 anos (2019):
  https://www.gov.br/saude/pt-br/composicao/saps/promocao-da-saude/guias-alimentares/publicacoes/guia_da_crianca_2019.pdf/view
- Ministério da Saúde — Caderno de programas nacionais de suplementação (2ª ed. revisada):
  https://bvsms.saude.gov.br/bvs/publicacoes/caderno_programas_nacionais_2edrev_1reimpr.pdf
- Sociedade Brasileira de Pediatria: https://www.sbp.com.br/
- SBP — Calendário de vacinação 2026–2027:
  https://www.sbp.com.br/calendario-de-vacinacao-da-sbp-atualizacao-2026-2027/

### Emergência e neonatologia

- AHA/AAP — PALS 2025:
  https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/pediatric-advanced-life-support
- NICE NG254 — sepse em menores de 16 anos: https://www.nice.org.uk/guidance/ng254
- NICE NG143 — febre em menores de 5 anos: https://www.nice.org.uk/guidance/ng143
- NICE NG9 — bronquiolite: https://www.nice.org.uk/guidance/ng9
- NICE NG232 — trauma craniano: https://www.nice.org.uk/guidance/ng232
- NICE NG224 — infecção urinária: https://www.nice.org.uk/guidance/ng224
- GINA 2026: https://ginasthma.org/2026-gina-strategy-report/
- AAP 2021 — lactentes febris de 8–60 dias:
  https://publications.aap.org/pediatrics/article/148/2/e2021052228/179825/Evaluation-and-Management-of-Well-Appearing
- AAP 2022 — hiperbilirrubinemia neonatal:
  https://publications.aap.org/pediatrics/article/150/3/e2022058859/188726/Clinical-Practice-Guideline-Revision-Management-of
- RCH — fluidos intravenosos: https://www.rch.org.au/clinicalguide/guideline_index/intravenous_fluids/
- RCH — calculadora de fluidos: https://www.rch.org.au/clinicalguide/forms/fluids-calculator/
- RCH — desidratação: https://www.rch.org.au/clinicalguide/guideline_index/Dehydration/

## 2. Benchmarking das plataformas pediátricas

Legenda: `n/v` = não verificado nesta revisão (não significa inexistente).

### 2.1. Ped(z)

- **Nome:** Ped(z) (https://www.pedz.de/de/pedz/main.html).
- **Funcionalidade:** calculadoras pediátricas; as páginas de antropometria
  (https://www.pedz.de/de/pedz/bmi.html) e pressão arterial
  (https://www.pedz.de/de/pedz/bp.html) foram indicadas.
- **Dados de entrada / resultado / fórmula / população / referência / data:** n/v.
- **Limitações:** n/v.
- **Reprodução independente:** n/v.
- **Licença:** n/v; tratar como proprietário até verificação.
- **Utilidade para o Atlas:** benchmark de organização de calculadoras por faixa etária e
  de apresentação de percentis; não copiar conteúdo.

### 2.2. PediTools

- **Nome:** PediTools (https://peditools.org/).
- **Funcionalidade:** calculadoras para profissionais de pediatria; a página de crescimento
  (https://www.peditools.org/growth/) reúne crescimento de prematuros, lactentes, crianças e
  populações especiais com z-scores e percentis.
- **Dados de entrada / resultado:** medidas antropométricas, idade, sexo e, para prematuros,
  idade gestacional; saída em z-score e percentil.
- **Fórmula:** método LMS conforme a página de fontes e métodos
  (https://www.peditools.org/sources/), com restrição da OMS além de ±3 DP.
- **População:** múltiplas faixas, incluindo prematuros, 0–5 anos, 5–19 anos e síndromes
  específicas (Down, Noonan, Turner, Prader–Willi e outras).
- **Referências citadas na fonte:** OMS 2006 (diária e 0–5 anos), OMS 2007 (5–19 anos), Fenton
  2025 e 2013, Olsen 2010/2015, INTERGROWTH-21st, CDC 0–36 meses e 2–20 anos, entre outras.
- **Data da publicação/atualização:** n/v; a fonte cita verificação de z-scores em 2026-10-22.
- **Limitações:** diferentes curvas para diferentes populações exigem seleção correta; a
  existência da calculadora não valida diagnóstico.
- **Reprodução independente:** metodologia LMS é pública para as tabelas OMS; curvas
  proprietárias de populações especiais exigem verificação de licença.
- **Licença:** n/v; verificar termos antes de reutilizar dados ou textos.
- **Utilidade para o Atlas:** principal benchmark de referência para crescimento e de
  separação por população. O Atlas usa apenas OMS 2006/2007 nesta etapa.

### 2.3. WHO Anthro e AnthroPlus

- **Nome:** WHO Anthro Survey Analyser e ferramentas relacionadas
  (https://www.who.int/tools/child-growth-standards/software).
- **Funcionalidade:** análise de inquéritos e cálculo de indicadores de crescimento de acordo
  com os padrões OMS.
- **Dados de entrada / resultado:** medidas, idade, sexo; saída em z-scores, prevalências e
  indicadores de qualidade.
- **Fórmula:** LMS da OMS, com os procedimentos oficiais de z-score.
- **População:** 0–5 anos (Anthro) e 5–19 anos (AnthroPlus).
- **Referência:** OMS 2006 e OMS 2007.
- **Data / limitações / licença:** n/v.
- **Utilidade para o Atlas:** é a fonte de referência para comportamento de z-scores e para o
  tratamento de valores extremos. As tabelas LMS incorporadas vêm diretamente das planilhas
  oficiais da OMS.

### 2.4. BiliTool

- **Nome:** BiliTool (https://www.bilitool.org/).
- **Funcionalidade:** recomendações de cuidado para recém-nascidos com icterícia e risco de
  encefalopatia bilirrubínica/kernicterus.
- **Dados de entrada:** idade em horas, IG, peso, bilirrubina, fatores de risco (n/v em detalhe).
- **Resultado:** estratificação de risco e recomendação de seguimento/fototerapia/exsanguíneo.
- **Fórmula / população / referência / data:** n/v; a ferramenta é associada às curvas de
  Bhutani/AAP e à diretriz AAP 2022.
- **Limitações:** n/v; decisões dependem de contexto clínico.
- **Reprodução independente:** verificar licença e permissão antes de reproduzir limiares.
- **Licença:** n/v; tratar como proprietário.
- **Utilidade para o Atlas:** benchmark de fluxo neonatal por idade em horas. O Atlas não deve
  reproduzir seus textos ou tabelas sem verificar a fonte original (AAP 2022).

### 2.5. PedPronto

- **Nome:** PedPronto (https://pedpronto.com.br/calculadoras/).
- **Funcionalidade:** calculadoras e escores de urgência pediátrica. A página informa oito
  escores e a dose pelo peso abertos no site; receita e outras calculadoras ficam no app para
  profissionais verificados.
- **Dados de entrada / resultado:** variam por escore; dose pelo peso usa o peso.
- **Fórmula / população / data:** n/v em detalhe.
- **Referências citadas (amostra verificada):** PALS 2025 (AHA/AAP) para o registro da parada;
  protocolos institucionais para sequência rápida de intubação.
- **Limitações:** é uma ferramenta de apoio; não substitui protocolo.
- **Reprodução independente:** n/v.
- **Licença:** n/v; app proprietário.
- **Utilidade para o Atlas:** benchmark brasileiro de organização por gravidade e de
  apresentação de dose por peso. Não copiar conteúdo.

### 2.6. MDCalc

- **Nome:** MDCalc (https://www.mdcalc.com/).
- **Funcionalidade:** calculadoras médicas, escores, equações e algoritmos em diversas especialidades.
- **Dados de entrada / resultado / fórmula / população / data:** variam por calculadora; n/v nesta revisão.
- **Limitações:** cada calculadora tem sua própria população de validação.
- **Reprodução independente:** as fórmulas costumam ser publicadas nos artigos originais, mas o
  conteúdo editorial é proprietário.
- **Licença:** proprietário; não copiar textos, tabelas ou layout.
- **Utilidade para o Atlas:** benchmark de estrutura de página por calculadora (entradas,
  interpretação, evidência, limitações). O Atlas deve implementar a partir da fonte primária.

### 2.7. Royal Children's Hospital — Clinical Practice Guidelines

- **Nome:** RCH Melbourne Clinical Practice Guidelines
  (https://www.rch.org.au/clinicalguide/).
- **Funcionalidade:** diretrizes clínicas pediátricas e recursos de emergência.
- **População:** crianças, ampla faixa etária.
- **Referências / data / força da recomendação:** declaradas em cada diretriz; n/v em detalhe.
- **Limitações:** contexto australiano; disponibilidade de exames e protocolos locais difere do Brasil.
- **Reprodução independente:** recomendações são públicas para consulta, mas o texto é
  protegido; não copiar.
- **Licença:** n/v; tratar como proprietário.
- **Utilidade para o Atlas:** benchmark de clareza, de separação entre manutenção/ressuscitação/
  déficit de fluidos e de alertas de contexto (cardiopatias, nefropatias, neonatos).

### 2.8. RCH — Emergency medication and resuscitation resources

- **Nome:** RCH Emergency medication and resuscitation resources
  (https://www.rch.org.au/clinicalguide/guideline_index/Emergency_medication_and_resuscitation_resources/).
- **Funcionalidade:** cartões e referências de medicação de emergência e reanimação.
- **Dados de entrada / resultado / fórmula / população / referência / data:** n/v em detalhe.
- **Limitações:** doses de emergência são de altíssimo risco e dependem de peso, indicação e protocolo local.
- **Licença:** n/v; não reproduzir tabelas sem autorização.
- **Utilidade para o Atlas:** referência para desenhar cartões legíveis e para a regra de que
  toda dose deve mostrar unidade, concentração, via e intervalo.

## 3. Proveniência das tabelas LMS incorporadas

As tabelas de `src/lib/pediatrics/growth/data/` foram extraídas das planilhas oficiais da OMS
(colunas L, M e S). O script `scripts/pediatria/gerar-referencia-oms.py` reproduz a geração a
partir das URLs da OMS. Hashes SHA-256 das planilhas usadas (verificação em 2026-12-19):

| Arquivo OMS | SHA-256 |
|---|---|
| wfa_b_05.xlsx | f8f5a77b944ff7a8c1524e76f9d33f8a93cc423d23c2e7f2b10ba6b96a428e69 |
| wfa_g_05.xlsx | 01e9a6fda2f3723dbc74d3c86bfbfcb9f6d474367d1d7b4a804501a2debd2ef1 |
| lhfa_b_02.xlsx | ccfd8e455141c9a39dd728d99b7d7e080a925b06ea4a4d7592229665713dba54 |
| lhfa_g_02.xlsx | 6757f5eb96b51ab5cdb4828105929c78b1fb3d73b0fd8fa65682ad9f60f8c083 |
| lhfa_b_25.xlsx | a44ed06039e0a9dd6920e4a4d928395c541c9732662e49eacd489d2194ccc80d |
| lhfa_g_25.xlsx | a976c56a6d36885cc32bf77c5539ca066e396ef2adad06011cd71d9eb0f0eb5c |
| wfl_b_02.xlsx | 10158fa492315ae26d8ac993dbdb12e7b79cedf56e872ec6ba424644e5e29ad0 |
| wfl_g_02.xlsx | 689ec4e19b9112de14f1715aa85e583f0a466fea3adc9ad966e32d87254f8084 |
| wfh_b_25.xlsx | e838f4678547ba76399e6f57f0cfcceebb3894eb2b213003b43c014692cc76e8 |
| wfh_g_25.xlsx | 5d1263d799e6a4fb1292d8ff83fed9e6d686e85353db441c18d9f4c36856a3f7 |
| bmi_b_02.xlsx | 1d5e9e0062795ec5e7b06f1e36c23bea32d6f554840bef5a755cc0b47858e1b0 |
| bmi_g_02.xlsx | daf06e553ef31c7100cbb7f27fa9ddc8a9e9326167865b07ee8c1268931e1eb6 |
| bmi_b_25.xlsx | 874063e82b4592e4d2dc8b7534861d759541548abe38269fba50ba3861e9aff1 |
| bmi_g_25.xlsx | 9e27264b319e9290fc32b7896894da6c5b41b4f471695f2e13016cae8f329973 |
| hcfa_b_05.xlsx | 296038a15de807ee74940627bd1ddc638e68b223b410b4ca3ccf1ff4a8b5770a |
| hcfa_g_05.xlsx | 134cd53ca39f0f55b0b3c2bc6c94278c83d9945842bc64088464f73effcd12e7 |
| acfa_b_05.xlsx | 20066947ff80fb5d7718dcae4ead71b4eb747c1d4fd871bdb3434b28dc6d303c |
| acfa_g_05.xlsx | ebbfac8c73a017914c970e513bcb0534789c3ad97c5a71ab41a48c2b1b7bba5d |
| hfa_b_519.xlsx | d78fa8cafcab77dcb5f03d71506d92bdcb28f89c642816b6bb0eef466b007466 |
| hfa_g_519.xlsx | df07ee16d3d2916569f1d869b7c874d7b880a41321d871215ed0254cb16679b3 |
| bmi_b_519.xlsx | 0a60849673f34a06b8e2fe4defe5d00348de687b6c9fce0278f1525fff89eb6d |
| bmi_g_519.xlsx | 66f5c6284b44579ad6135fc639f22c09e36fe5a695b04390377113f6a00deb72 |
| wfa_b_510.xlsx | a6ed0d9f3cfa209747afe49f7503b7cc24a1be6b6a8e7222e85a36b7850cb99f |
| wfa_g_510.xlsx | d747e068fcef4238cbaf1c201dd7788f266d9903685f4495360614eed0153562 |

**Licença dos dados da OMS:** os termos de uso do conteúdo da OMS devem ser verificados antes
de uso comercial. O Atlas mantém atribuição à OMS e à fonte original. Isso é uma observação
técnica, não uma autorização legal.

## 4. Regras de citação no Atlas

1. Toda recomendação clínica deve exibir instituição, título, ano/versão e URL.
2. Quando a recomendação for brasileira, a fonte brasileira vem primeiro; a internacional,
   quando divergir, é mostrada ao lado com a justificativa da escolha.
3. Diretrizes não são copiadas para o código. O código implementa cálculos e regras
   explícitas; o texto de apoio resume a recomendação com referência.
4. `n/v` nunca vira `normal`, `ausente` ou `negativo`.


### Avaliação pediátrica de emergência

- European Resuscitation Council. **ERC Guidelines 2025: Paediatric Life Support**.
  *Resuscitation*. 2025;215:110767. https://www.erc.edu/media/ad5dtph1/gl2025-01-exec-e.pdf
- Resuscitation Council UK. **Paediatric Life Support (basic and advanced), Guidelines 2025**.
  https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/paediatric-basic-life-support-guidelines
- American Academy of Pediatrics. **Pediatric Readiness in the Emergency Department: Technical Report**.
  *Pediatrics*. 2025. https://publications.aap.org/pediatrics/article/doi/10.1542/peds.2025-075319/206123/Pediatric-Readiness-in-the-Emergency-Department
- NICE. **NG143: Fever in under 5s: assessment and initial management**.
  https://www.nice.org.uk/guidance/ng143

A primeira versão do Atlas utiliza a ERC 2025 como fonte das âncoras de sinais vitais. Valores
intermediários são interpolados por decisão técnica e precisam de validação local. NICE NG143
continua restrito à avaliação de doença febril em menores de cinco anos e não deve ser
generalizado para toda a população pediátrica.

A ampliação ABCDE registra SpO₂ (com contexto de oxigênio), temperatura, peso, AVPU e dor. SpO₂
e temperatura não recebem limite universal automático: a interpretação depende de altitude,
método, contexto e protocolo. A referência ERC não cobre menores de 1 mês e não é um critério
diagnóstico de hipertensão.

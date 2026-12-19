# Plano de implementação: bilirrubina neonatal

## Estado

**Planejamento técnico e revisão documental. Nenhum limiar terapêutico está liberado no Atlas.**
A calculadora só deve ser implementada após extração verificável das tabelas originais, testes de referência e revisão por neonatologista.

## 1. Problema clínico e fontes

### Recém-nascidos com IG ao nascer ≥35 semanas

Fonte de referência principal: AAP 2022, *Clinical Practice Guideline Revision: Management of Hyperbilirubinemia in the Newborn Infant 35 or More Weeks of Gestation*.

A AAP determina que a decisão de fototerapia e escalonamento depende de:
- bilirrubina total sérica (TSB/BT);
- idade pós-natal exata em horas;
- idade gestacional ao nascer;
- presença de fatores de risco de neurotoxicidade além da idade gestacional.

Fatores de neurotoxicidade: albumina <3,0 g/dL; doença hemolítica isoimune (incluindo DAT positivo), deficiência de G6PD ou outra hemólise; sepse; instabilidade clínica significativa nas 24 horas anteriores. A IG <38 semanas é fator de risco e também determina a curva específica; para RN de 35–37 semanas sem outros fatores, não selecionar automaticamente a curva de fatores adicionais.

A AAP ressalta expressamente que seus limiares não foram desenvolvidos para países de baixa e média renda nos quais os recursos de rastreio, seguimento e tratamento podem não estar disponíveis. No Atlas, a diretriz será uma referência técnica, não uma adoção automática de protocolo nacional: a implementação exige reconciliação documentada com SBP/Ministério da Saúde, contexto assistencial brasileiro e revisão por neonatologista.

A TSB é o exame definitivo para decisões de fototerapia e escalonamento, inclusive exsanguineotransfusão. Não subtrair bilirrubina direta/conjugada da bilirrubina total para comparar com limiares. Se a fração direta for muito elevada (por exemplo, >50% da total), a ferramenta deve interromper a interpretação automatizada e orientar avaliação especializada.

Icterícia antes de 24 horas, elevação rápida da bilirrubina ou sinais neurológicos exigem avaliação urgente de causa patológica/hemólise. A taxa de aumento que sugere hemólise é >0,3 mg/dL/h nas primeiras 24 h e >0,2 mg/dL/h depois das primeiras 24 h.

### Recém-nascidos com IG ao nascer <35 semanas

A diretriz AAP 2022 não foi desenvolvida para esta população. O documento SBP 2021 apresenta abordagem separada e limiares por faixa de IG corrigida, com faixas de fototerapia e exsanguineotransfusão. Não se deve extrapolar as curvas AAP para prematuros <35 semanas, nem interpolar tabelas de uma população na outra.

A SBP 2021 apresenta uma tabela separada para prematuros <35 semanas, com faixas de limiar por idade gestacional corrigida, mas não uma curva horária equivalente à AAP 2022. Como são intervalos e dependem de condições clínicas, não devem ser convertidos em um único ponto de corte automático sem consenso neonatal. Atenção: a tabela SBP 2021 para RN ≥35 semanas remete às curvas AAP 2004 e não deve ser reutilizada como se fosse a atualização AAP 2022.

A SBP 2021 também destaca a avaliação independente de bilirrubina direta: BD >1 mg/dL é anormal e exige investigação de colestase, independentemente do nível de BT. Icterícia persistente por mais de 14 dias também é alerta para colestase.

## 2. Entradas obrigatórias

1. Data e hora do nascimento, com fuso horário explícito.
2. Data e hora da coleta da bilirrubina.
3. IG ao nascer em semanas e dias completos.
4. BT sérica em mg/dL e tipo de amostra.
5. BD/conjugada, se disponível, sem subtrair da BT.
6. Método de medida: sérica ou transcutânea.
7. Fatores de neurotoxicidade individualizados.
8. Fatores de risco de desenvolvimento de hiperbilirrubinemia: icterícia <24 h, hemólise suspeita, aleitamento com ingestão insuficiente/perda ponderal, irmão com fototerapia/EST, hematoma/cefalohematoma, deficiência G6PD/família, entre outros.
9. Estado clínico e sinais de encefalopatia bilirrubínica aguda.

A idade em horas deve ser calculada entre timestamps reais de nascimento e coleta. Não usar apenas data civil, idade em dias completos ou arredondamento grosseiro.

## 3. Saídas planejadas

Para IG ≥35 semanas, somente após validação:
- curva aplicável e justificativa da seleção;
- limiar de fototerapia;
- limiar de escalonamento de cuidados;
- limiar de exsanguineotransfusão;
- distância absoluta entre BT e limiar;
- alerta para coleta/medição confirmatória;
- intervalo de seguimento conforme distância do limiar, contexto e recomendação vigente;
- memória de cálculo, unidades, fonte e versão da tabela.

Para IG <35 semanas, fluxo SBP separado, sem reutilizar a curva AAP. Se não houver tabela digital transcrita e conferida, apresentar apenas a referência documental e declarar cálculo indisponível.

## 4. Regras de bloqueio e segurança

- Não calcular limiar sem timestamp de nascimento, timestamp da coleta e IG completa.
- Não aceitar idade gestacional fora da população da curva selecionada.
- Não usar bilirrubina transcutânea como substituta da TSB para decisão terapêutica.
- Não subtrair bilirrubina direta da total.
- Não inferir ausência de hemólise, sepse, instabilidade ou deficiência de G6PD a partir de campos vazios.
- Não apresentar “normal”, “baixo risco” ou “sem indicação” se houver dados incompletos.
- Não oferecer recomendação terapêutica automática diante de encefalopatia, icterícia <24 h, suspeita de hemólise importante ou resultado extremo. Acionar avaliação neonatal urgente.
- Não incorporar tabelas de calculadoras proprietárias como BiliTool/PediTools.
- Não reproduzir tabela AAP/SBP a partir de imagens sem transcrição independente, dupla conferência e verificação de direitos/licença.
- Doses, imunoglobulina, fototerapia como prescrição operacional, hidratação IV e exsanguineotransfusão permanecem fora do escopo.

## 5. Estratégia de dados e testes

1. Obter tabelas suplementares oficiais AAP 2022 em formato estruturado (Supplemental Tables 1–4) e confirmar a correspondência com figuras/curvas.
2. Criar dados versionados, com fonte, URL, data de extração, hash e revisão de cada faixa.
3. Criar tabela SBP <35 semanas em arquivo independente, com transcrição dupla e revisão por neonatologista.
4. Testar todos os nós publicados e pontos de transição de idade em horas e IG.
5. Testar valores imediatamente abaixo, iguais e acima de cada limiar.
6. Testar 23:59/24:00 h, mudança de semana gestacional, limites de 35 semanas, e idade >14 dias.
7. Testar fatores de neurotoxicidade e a escolha entre curva AAP padrão e curva com fatores adicionais.
8. Testar TSB/TcB, unidade inválida, BT/BD, fração direta >50%, taxa de elevação e timestamps ausentes/invertidos.
9. Comparar resultados com ferramenta de referência independente e casos publicados, sem copiar seu código.
10. Revisão clínica documentada por neonatologista antes de ativar qualquer limiar.

## 6. Fontes primárias

1. Kemper AR et al. **Clinical Practice Guideline Revision: Management of Hyperbilirubinemia in the Newborn Infant 35 or More Weeks of Gestation**. *Pediatrics*. 2022;150(3):e2022058859. https://publications.aap.org/pediatrics/article/150/3/e2022058859/188726/Clinical-Practice-Guideline-Revision-Management-of
2. American Academy of Pediatrics. **Frequently Asked Questions About the 2022 AAP Guideline on the Management of Hyperbilirubinemia**. https://www.aap.org/en/patient-care/hyperbilirubinemia/frequently-asked-questions-about-the-2022-aap-guideline-on-the-management-of-hyperbilirubinemia/
3. Sociedade Brasileira de Pediatria, Departamento Científico de Neonatologia. **Hiperbilirrubinemia indireta no período neonatal**. Manual de Orientação nº 10, 29 set 2021. https://www.sbp.com.br/fileadmin/user_upload/23176c-MO_Hiperbilirrubinemia_indireta_periodo_neo.pdf
4. Ministério da Saúde. **Atenção à saúde do recém-nascido: guia para os profissionais de saúde, Volume II**. https://bvsms.saude.gov.br/bvs/publicacoes/atencao_saude_recem_nascido_profissionais_v2.pdf

## 7. Decisão de arquitetura

Criar `src/lib/pediatrics/neonatal/bilirubin/` com:
- tipos de entrada e população;
- cálculo de idade em horas;
- fatores de risco e validação;
- dados AAP ≥35 semanas versionados;
- dados SBP <35 semanas separados;
- seleção explícita de curva;
- avaliador puro com estado `indeterminate` quando faltarem dados ou cobertura;
- testes de tabela e regressão.

A interface deverá ser uma página própria, sem misturar com avaliação pediátrica geral. O estado inicial será `pendente_revisao` e os limiares não serão exibidos como recomendação até aprovação clínica formal.

## 8. Implementação atual (2026-12-19)

### O que foi implementado

```
src/lib/pediatrics/neonatal/bilirubin/
├── types.ts                  contratos de entrada, fatores, saída e metadados
├── age.ts                    idade pós-natal exata em horas (ISO 8601 com fuso obrigatório)
├── validation.ts             IG, limites de plausibilidade, unidades, direta
├── risk-factors.ts           neurotoxicidade (separada de risco de hiperbilirrubinemia)
├── thresholds.ts             metadados versionados + provedor bloqueado
├── curves-aap-2022.ts        seleção explícita da curva AAP (sem valores)
├── preterm-sbp.ts            caminho separado <35 semanas (sem valores)
├── assessment.ts             orquestração, alertas e bloqueios
├── index.ts
└── __tests__/bilirubin.test.ts
```

### Regras de segurança implementadas

- Timestamps sem fuso explícito são recusados; coleta anterior ao nascimento é erro.
- IG em semanas/dias inteiros, 22–44 semanas; fronteira de 35 semanas sem arredondamento.
- <35 semanas: caminho SBP separado, curva AAP não aplicada.
- ≥35 semanas: curva AAP só é selecionada quando os fatores de neurotoxicidade estão
  explicitamente avaliados; desconhecido não é ausência.
- IG <38 semanas isolada não seleciona a curva de risco adicional (FAQ AAP 2022).
- TcB não substitui TSB; amostra desconhecida não é tratada como sérica.
- Direta nunca é subtraída da total; fração direta >50% interrompe a interpretação;
  direta >1 mg/dL gera alerta de colestase.
- Icterícia <24 h, encefalopatia, apneia/convulsão e BT ≥30 mg/dL geram alertas críticos.
- Velocidade de elevação >0,3 mg/dL/h nas primeiras 24 h e >0,2 mg/dL/h depois.
- Nenhum limiar terapêutico é exibido; o provedor AAP retorna sempre `blocked`.
- A saída nunca contém "normal", "baixo risco" ou "sem indicação de tratamento".

### Fontes consultadas

- AAP 2022 (artigo e FAQ oficial, atualizado em 2025-07-17).
- SBP 2021 (Manual de Orientação nº 10).
- Ministério da Saúde — Atenção à saúde do recém-nascido, guia para profissionais, vol. II.

### Dados estruturados

**Não obtidos.** As tabelas suplementares oficiais da AAP não foram acessadas em formato
estruturado nesta revisão. Nenhuma coordenada foi estimada a partir das figuras e nenhum valor
foi transcrito de calculadoras proprietárias.

### Testes

22 testes automatizados: idade em horas (incluindo fusos diferentes), coleta invertida,
timestamp sem fuso, fronteiras de IG, seleção de curva, fatores desconhecidos, unidade e
limites, direta e fração direta, icterícia precoce, TcB, velocidade de elevação, encefalopatia,
valor extremo, bloqueio de limiares e integridade dos metadados.

### O que permanece bloqueado

- Limiares de fototerapia, escalonamento e exsanguineotransfusão.
- Intervalo de seguimento e indicação terapêutica.
- Tabela SBP para <35 semanas.
- Interface própria da bilirrubina.
- Revisão por neonatologista.

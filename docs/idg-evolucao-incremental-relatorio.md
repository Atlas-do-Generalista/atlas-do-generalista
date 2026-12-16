# Relatório técnico — evolução incremental do IDG

## Resumo

O IDG agora reúne hipóteses perigosas já cadastradas para apresentações clínicas
simultâneas, avalia cada hipótese uma vez contra os achados compartilhados e
mantém separadas evidência, compatibilidade, gravidade e urgência. Estados
Bayesianos e clínicos não substituem julgamento profissional nem representam
diagnósticos confirmados.

## Causas-raiz

- O registry selecionava hipóteses apenas pelo `presentationId` primário e
  ignorava perigos já declarados nas apresentações clínicas.
- O motor não distinguia adequadamente dados ausentes de achados negativos e
  estados de evidência de exclusão diagnóstica.
- RVs de achados múltiplos eram combinadas por uma regra de atenuação sem
  validação de independência condicional; havia também prevalência padrão de
  15% para estimar pós-teste.
- A interface apresentava pontuações heurísticas como plausibilidade/probabilidade
  e ocultava a população e as limitações das estimativas utilizadas.

## Decisões e alterações

- Definidos estados explícitos: não investigada, em investigação, evidência
  favorável, evidência contrária, parcialmente afastada, afastada por critério
  validado e indeterminada.
- Dados ausentes não excluem hipóteses; achados favoráveis e contrários juntos
  produzem indeterminação. Exclusão requer critério cadastrado como definitivo.
- Hipóteses declaradas como perigos primários são resolvidas contra o registry e
  deduplicadas antes da avaliação. A pontuação não recebe bônus por uma hipótese
  ocorrer em várias apresentações.
- Uma única RV documentada pode ser exibida e contextualizada. RVs múltiplas não
  são combinadas sem independência condicional validada. Pós-teste requer
  prevalência explícita da população de validação; VPP/VPN requerem também
  sensibilidade e especificidade. Nenhuma prevalência padrão foi mantida.
- A interface mantém as apresentações no catálogo, informa quando não há fluxo,
  distingue gravidade e urgência e rotula as pontuações heurísticas como não
  probabilísticas.
- Patient State e Context Engine não tiveram schema, persistência ou integração
  alterados. A importação de dados à IDG permanece sob ação explícita.

## Cobertura clínica incremental

Foram testadas apresentações isoladas de dispneia, alteração de consciência,
déficit neurológico focal, cefaleia aguda, síncope, sangramento, choque e
palpitações, além da combinação febre + dispneia + alteração de consciência.
Elas reutilizam somente hipóteses, perguntas, exames e alertas existentes; a
cobertura não equivale a uma investigação abrangente de todas as causas dessas
apresentações. Hemorragia aguda está representada pelo identificador existente
`sangramento`.

Entre os diferenciais existentes reutilizados estão TEP, pneumotórax hipertensivo,
tamponamento, anafilaxia, sepse, meningite bacteriana, compressão medular,
gravidez ectópica e SCA. Arritmias primárias, AVC e hemorragia digestiva maciça
não receberam hipóteses ou critérios novos nesta entrega. Apresentações sem
perguntas/exames funcionais seguem visíveis, mas desabilitadas para seleção.

## Referências reutilizadas

As fontes abaixo já constavam nas definições clínicas do IDG e foram preservadas;
nenhuma referência ou estimativa clínica nova foi criada nesta implementação:

- Hagan CA et al. JAMA. 2000;283(7):897-903; von Kodolitsch Y et al. *Arch Intern
  Med*. 2000;160(19):2977-2982 — dissecção aórtica.
- Swap CJ, Nagurney JT. JAMA. 2005;294(20):2623-2629 — avaliação de dor torácica.
- Erbel R et al. 2014 ESC Guidelines on the diagnosis and treatment of aortic
  diseases. *Eur Heart J*. 2014;35(41):2873-2926.
- Byrne RA et al. 2023 ESC Guidelines for the management of acute coronary
  syndromes. *Eur Heart J*. 2023;44(38):3720-3826.
- Konstantinides SV et al. 2019 ESC Guidelines for acute pulmonary embolism.
  *Eur Heart J*. 2020;41(4):543-603.
- Volpicelli G et al. Recommendations for point-of-care lung ultrasound.
  *Intensive Care Med*. 2012;38(4):577-591.
- Adler Y et al. 2015 ESC Guidelines for pericardial diseases. *Eur Heart J*.
  2015;36(42):2921-2964.
- Singer M et al. Sepsis-3. *JAMA*. 2016;315(8):801-810.
- Attia J et al. Acute meningitis. *JAMA*. 1999;282(2):175-181; van de Beek D et
  al. ESCMID guideline for acute bacterial meningitis. *Clin Microbiol Infect*.
  2016;22:S37-S62.
- Cardona V et al. World Allergy Organization Anaphylaxis Guidelines 2020.
  *World Allergy Organ J*. 2020;13(10):100472.
- ACOG Practice Bulletin No. 193: Tubal Ectopic Pregnancy. *Obstet Gynecol*.
  2018;131(3):e91-e103.
- Loblaw DA et al. Malignant extradural spinal cord compression guidelines.
  *J Clin Oncol*. 2005;23(9):2028-2037; Savage P et al. Spinal cord compression.
  *Clin Oncol*. 2014;26(10):609-616.

As referências são reproduzidas das definições existentes; não houve auditoria
clínica independente de sua aplicabilidade, qualidade ou atualidade. População,
limitações e fonte de cada RV exibida permanecem vinculadas à definição
Bayesiana correspondente.

## Validação executada

- Testes focados do IDG após as alterações: 9 arquivos e 54 testes aprovados.
- Suíte completa (`npm test`): **31 arquivos e 226 testes aprovados**.
- Build estático (`npm run build`): **concluído**, 15 páginas geradas; saída Astro
  em modo estático.
- `git diff --check`: sem erros de whitespace.
- O build reportou avisos de chunk acima de 500 kB, coleção `i18n` ausente/vazia
  e entrada `docs → 404` ausente. Não impediram a geração do site e não foram
  corrigidos por estarem fora do escopo.
- Não foi executado typecheck independente; o build Astro gerou os tipos e
  compilou os entrypoints sem erro.
- Testes automatizados não constituem validação clínica independente.

## Compatibilidade e itens fora de escopo

A aplicação segue gerada como site estático, compatível com a arquitetura de
deploy GitHub Pages existente. Patient State, persistência, Context Engine,
regras clínicas não relacionadas, módulos vazios e deploy não foram alterados.
Não foi feito merge.

## Riscos residuais

- A cobertura das novas apresentações é parcial e deriva dos módulos já
  cadastrados; não equivale a fluxos clínicos completos.
- A ordem heurística continua não calibrada como probabilidade diagnóstica.
- A qualidade das estimativas depende da população e das limitações registradas
  nas fontes já existentes, que não foram revalidadas clinicamente.
- Os avisos de chunk grande e conteúdo Astro ausente permanecem.

## Entrega

- Branch: `agents/agente-4-evoluc-a-o-do-i-ndice`
- Commit de implementação: `67c6711`.
- PR: [#28](https://github.com/Atlas-do-Generalista/atlas-do-generalista/pull/28).
- Merge e deploy: não realizados.

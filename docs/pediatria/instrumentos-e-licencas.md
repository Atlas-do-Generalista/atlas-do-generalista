# Instrumentos pediátricos e restrições de licença

> Levantamento documental em 2026-12-19. **Nenhuma licença abaixo foi confirmada por parecer
> jurídico.** Antes de incorporar conteúdo de terceiros, a permissão deve ser verificada na fonte
> e registrada no repositório. Na dúvida, o instrumento não é incorporado.

## 1. Regra do Atlas

1. **Fórmula, critério matemático e fato clínico** podem ser implementados a partir da fonte
   primária, com atribuição. Texto, tabela, figura, layout e questionário protegidos **não**
   podem ser copiados sem autorização.
2. Todo instrumento de triagem entra com referência, versão e estado `pendente_revisao`.
3. Instrumento com licença restrita fica fora do código e da interface até autorização escrita.
4. Não se traduz nem se adapta um instrumento protegido por conta própria.
5. Não se usa dado de paciente real em teste.

## 2. Antropometria e curvas

| Recurso | Natureza | Uso no Atlas | Licença/estado |
|---|---|---|---|
| Tabelas LMS OMS 2006/2007 | dados estatísticos oficiais | incorporadas em `src/lib/pediatrics/growth/data/` | termos da OMS a verificar; atribuição obrigatória; sem uso comercial presumido |
| Caderneta da Criança | publicação do Ministério da Saúde | referência e links | termos do gov.br a verificar |
| Caderno de Programas Nacionais de Suplementação | publicação do Ministério da Saúde | regras de ferro e vitamina A implementadas | termos do gov.br a verificar |
| Fenton 2025 | gráfico e parâmetros publicados | catalogado, não incorporado | copyright dos autores/editora; permissão a verificar |
| INTERGROWTH-21st | curvas e tabelas | catalogado, não incorporado | termos de uso a verificar |
| PediTools | plataforma | benchmark | termos do site a verificar |
| WHO Anthro | software | benchmark | licença do software a verificar |

## 3. Desenvolvimento neuropsicomotor

| Instrumento | O que avalia | Natureza | Estado no Atlas |
|---|---|---|---|
| Marcos da Caderneta | vigilância do desenvolvimento | documento público brasileiro | planejado; reproduzir apenas o que a licença permitir |
| M-CHAT-R/F | triagem de TEA | questionário protegido; há condições de uso clínico/ pesquisa | **bloqueado** até verificar uso digital |
| ASQ-3 | triagem de desenvolvimento | proprietário (editora comercial) | **bloqueado** |
| Denver II | triagem de desenvolvimento | proprietário | **bloqueado** |
| SWYC | triagem breve | uso gratuito em certos contextos, a verificar | **bloqueado** |
| PEDS | triagem por relato parental | proprietário, a verificar | **bloqueado** |

Distinção obrigatória na interface: **vigilância** (observação e marcos), **rastreamento**
(instrumento com ponto de corte) e **diagnóstico** (avaliação especializada). Um rastreio
positivo não é diagnóstico.

## 4. Emergência e reanimação

| Recurso | Natureza | Estado |
|---|---|---|
| PALS 2025 (AHA/AAP) | diretriz e algoritmos | referência; não copiar algoritmos/tabelas |
| Cartões de dose de emergência | tabelas clínicas | implementar só com banco revisado e fonte primária |
| RCH medication resources | tabelas hospitalares | não copiar sem autorização |
| PedPronto | app proprietário | benchmark |
| BiliTool | app proprietário | benchmark |

## 5. Vacinação e diretrizes

| Recurso | Natureza | Estado |
|---|---|---|
| Calendário PNI | programa público | usar como fonte oficial, com versão/data |
| Calendário SBP | recomendação de sociedade | exibir separado do PNI |
| Diretrizes NICE | texto protegido | resumir recomendação com referência, não copiar |
| GINA | texto protegido | resumir com referência |
| AAP guidelines | texto protegido | resumir com referência |

## 6. Checklist antes de incorporar um instrumento

- [ ] Identificar titular dos direitos.
- [ ] Localizar a licença exata (clínica, pesquisa, digital, comercial).
- [ ] Verificar se há tradução brasileira oficial e se pode ser usada.
- [ ] Verificar se a pontuação e os pontos de corte podem ser reproduzidos.
- [ ] Registrar autorização no PR.
- [ ] Implementar com fonte, versão e `pendente_revisao`.
- [ ] Submeter à revisão clínica.

# Validação, dados ausentes, acessibilidade e responsividade

Este documento registra o padrão transversal adotado pelo Atlas para formulários
clínicos e calculadoras. Ele descreve o que os testes garantem e o que **não**
garantem: aprovação em testes de interface não é validação clínica.

## 1. Camadas de validação

| Camada | Onde | Papel |
| --- | --- | --- |
| Semântica HTML | `src/pages/calculadora/*.astro` | Tipo de controle, teclado (`inputmode`), `min`/`max`/`step`, rótulo associado. É uma dica de interface, nunca a autoridade final. |
| Parsing da interface | scripts das páginas | Converte o valor do formulário em `ValorClinico`; campo vazio vira ausência, não `0` ou `false`. |
| Contrato do motor | `src/lib/calc-engine/engine.ts` | Resolve entradas ausentes/não finitas, chama `validar` e impede resultado não finito. |
| Regra da calculadora | `calculadoras/*.ts` (`validar`) | Faixas, unidades e combinações específicas de cada instrumento. |
| Interpretação clínica | `resumo` / `interpretar` / `avisos` | Traduz o resultado sem transformar ausência de dado em normalidade. |

O motor é a barreira de segurança: mesmo que a interface seja contornada
(importação, dado legado, chamada direta), `calcularDisponiveis` não devolve
`status: 'ok'` para entrada inválida.

## 2. Contrato do motor

Definido em `engine.ts` e coberto por `__tests__/contracts.test.ts`:

- **Ausente:** `null`, `undefined`, `''`, `NaN`, `Infinity`, `-Infinity`.
- **Presente:** `0` e `false` (nunca tratados como ausência).
- Nenhuma calculadora do registro produz resultado com contexto vazio.
- Qualquer número não finito em `entradas` é tratado como indisponível, mesmo em
  calculadoras com `obterEntradasFaltantes` condicional.
- Resultado não numérico ou não finito vira `status: 'erro'`, nunca sucesso.
- Campos ausentes são deduplicados entre a regra da calculadora e o contrato.

## 3. Diferença entre validação de interface e validação clínica

- `required`, `min`, `max`, `pattern` e `step` apenas antecipam feedback.
- O `validar` da calculadora aplica as faixas clínicas e pode ser mais restritivo.
- Uma mensagem de interface não substitui julgamento clínico nem define conduta.
- Nenhuma calculadora é considerada clinicamente validada por passar em testes.

## 4. Dados incompletos

Estados são mantidos distintos:

- **Ausente:** campo não informado.
- **Não avaliado:** exame ainda não realizado.
- **Desconhecido:** informação indisponível.
- **Não aplicável:** critério fora do contexto.
- **Negativo:** `false` ou `0`, quando o domínio permite.
- **Inválido:** fora de faixa, tipo incompatível ou não finito.

Regras:

1. Campo vazio não vira `0`, `false` nem resultado normal.
2. Calculadoras que exigem todos os critérios retornam `incompleto` ou `erro`.
3. Interpretações com aplicabilidade desconhecida/limitada não usam rótulos
   tranquilizadores (`normal`, “muito leve/ausente”).
4. Pontuação parcial pode ser exibida como registro do que foi coletado, desde
   que explicitamente não interpretável.

## 5. Mensagens de erro

Padrão esperado:

- Campo identificado pelo rótulo visível.
- Motivo da invalidade e faixa/unidade esperada.
- Instrução de correção.
- Associação via `aria-invalid` e `aria-describedby`.
- Região `role="status"`/`aria-live` para anúncio a leitores de tela.

Implementado em `condicao-atual.astro` (resumo de validação) e
`unificada.astro` (associação do primeiro campo inválido ao feedback).

## 6. Acessibilidade

- Rótulos associados envolvendo o controle (`<label>` com o campo dentro).
- Foco visível com `:focus-visible`; nenhum `outline: none` sem indicador substituto.
- Gravidade não é comunicada apenas por cor: há texto no resumo, badges e selos.
- Alertas críticos usam `aria-live="assertive"`; resultados gerais usam `polite`.
- Controles de formulário mantêm altura mínima de toque de 46 px em
  `condicao-atual`; no mobile, a grid não reduz a largura do controle.
- Alvos WCAG 2.2 AA são a referência. Auditar teclado, leitor de tela e contraste
  continua sendo uma etapa manual.

## 7. Responsividade

Viewports auditados: **320, 375, 390, 430, 768, 1024, 1280 e 1440 px**.

- **CIWA-Ar:** 10 domínios e 8 campos de aplicabilidade em 2 colunas entre 360 e
  700 px; 1 coluna abaixo de 360 px. Isso reduz rolagem sem reduzir a área
  clicável.
- **IDG:** o Eixo 2 (perigo) aparece antes do Eixo 1 no DOM; alertas críticos
  continuam visíveis e empilhados no mobile; nenhuma tabela larga é necessária.
- **Geral:** ausência de overflow horizontal (`scrollWidth <= innerWidth + 1`).

Método usado nesta auditoria: iframes same-origin com largura fixa, verificando
`document.documentElement.scrollWidth` e estilos computados.

## 8. Estratégia de testes

```bash
npm test          # Vitest: contratos, regras e integrações
npm run build     # Astro: compilação de páginas e scripts
```

- Testes automatizados cobrem o motor e as bibliotecas.
- Não há Playwright nem suíte de navegador no repositório neste momento; a matriz
  de viewports é verificada manualmente com a ferramenta de navegador disponível.
- Se uma automação de navegador for adicionada, ela deve reutilizar o build de
  produção e a matriz de viewports acima, sem transformar testes de UI em
  aprovação clínica.

## 9. Limitações conhecidas

- Não há script de `typecheck` no projeto nem `tsc` instalado.
- Não há infraestrutura automatizada de testes de navegador.
- A validação de acessibilidade depende de auditoria manual e não substitui
  testes com usuários e tecnologias assistivas.
- Regras operacionais de aplicabilidade (por exemplo, CIWA-Ar) exigem revisão
  clínica independente.

## 10. Inventário dos formulários clínicos

| Página | Conteúdo principal | Observações de validação |
| --- | --- | --- |
| `condicao-atual.astro` | Coleta transversal que alimenta as 33 calculadoras do registro; blocos de CIWA-Ar, COWS, HISS, Pádua, RCRI, SOFA-2 e afins. | `min`/`max`/`step` no HTML; parsing de número/booleano; `calcularDisponiveis` aplica o contrato e o `validar` de cada calculadora. Principal formulário de emergência/enfermagem. |
| `unificada.astro` | Contexto do paciente, resultados por domínio, diferencial IDG, SOAP e linha do tempo. | Reutiliza o motor; validação numérica nativa com foco no primeiro campo inválido e associação ARIA. |
| `idg.astro` | Apresentações, achados, exames iniciais, eixos 1/2, alertas, escores integrados e síntese SOAP. | Estado em memória; adaptadores de escore reutilizam `calcularDisponiveis`; Eixo 2 (perigo) é independente de probabilidade. |
| `psiquiatria.astro` | Exame do estado mental, PHQ-9, EGPA e histórico longitudinal. | Escalas só pontuam completas; item 9 do PHQ-9 gera alerta independente do total; histórico em sessão. |
| `crianca.astro` | Idade e avaliação pediátrica geral. | Datas obrigatórias no HTML; parser pediátrico estrito valida datas de calendário. |
| `emergencia-pediatrica.astro` | ABCDE e sinais vitais por idade. | Campos por faixa etária; não presume normalidade quando dado ausente. |
| `gestacao.astro` | DUM/USG, antropometria, pressão, alertas e plano. | Datas `YYYY-MM-DD` passam por parser estrito (rejeita 2026-02-31 e formato inválido). |
| `quadro-especifico.astro` | Cálculo específico por quadro. | Entradas condicionais; validar no motor antes de interpretar. |

Campos obrigatórios e opcionais variam por instrumento e são declarados em `entradas` e no `validar` de cada calculadora. O HTML expressa a intenção de coleta; o motor expressa o contrato clínico.

## 11. Checklist ao adicionar um formulário/calculadora

- [ ] Rótulo visível e associado ao controle.
- [ ] Tipo de entrada, unidade e `inputmode` corretos.
- [ ] Campo vazio tratado como ausência, nunca como zero/false.
- [ ] `validar` rejeita `NaN`, infinitos, tipos incompatíveis e faixa inválida.
- [ ] Resultado não finito é bloqueado pelo motor.
- [ ] Interpretação não tranquiliza quando a aplicabilidade é limitada/desconhecida.
- [ ] Mensagem de erro indica campo, motivo, faixa e correção.
- [ ] Foco visível e ordem de tabulação preservados.
- [ ] Verificado em 320, 375, 768 e 1440 px no mínimo.
- [ ] Referências e limitações registradas no objeto da calculadora.

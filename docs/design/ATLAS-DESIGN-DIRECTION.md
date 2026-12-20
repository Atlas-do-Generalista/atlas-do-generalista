# Atlas Design Direction

**Metodologia:** [Unslop](https://github.com/heydamir/unslop) de Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0. Adaptação própria para o Atlas.

**Status:** APROVADA pelo proprietário em 2026-12-20. Nove passagens aplicadas na branch `feat/s16-unslop-redesign`; ver `UNSLOP-CHANGELOG.md`.

## As cinco linhas

**PRODUCT**
Instrumento de consulta e raciocínio clínico para o médico generalista que atende emergência, enfermaria e atenção primária: reúne calculadoras, escores, o IDG de dois eixos e acompanhamento por especialidade, com conteúdo médico aberto em português.

**CHARACTER**
Exato, sóbrio, humano. Um manual que não grita: números legíveis, risco inconfundível, nenhuma decoração competindo com a conduta.

**WORLD**
O mundo material do Atlas anatômico impresso e do caderno de campo clínico: papel, tinta, lâminas de referência, réguas e índices marginais. É um objeto de estudo e de beira-leito, não um painel de software.

**MOMENTS**
1. O **Eixo 2 — "o que não posso deixar passar"**: o único lugar onde o vermelho aparece com peso, separado visualmente do Eixo 1.
2. O **cartão de resultado da calculadora**: o número em destaque, tipografia tabular, unidade discreta e a interpretação logo abaixo.

**SIGNATURE**
Uma **régua marginal de atlas**: uma hairline vertical com um pequeno quadrado de indexação ao lado de cada seção numerada (01, 02, 03…), repetida nos cabeçalhos e nos cartões de hipótese. É o detalhe que só um atlas clínico teria.

---

## Direção investigada (conforme o briefing)

O briefing sugeriu investigar atlas anatômicos, cadernos de campo, literatura científica, instrumentos clínicos, cartografia e diagramas. A auditoria apoia **atlas anatômico + caderno de campo**: o produto é um manual de referência com ferramentas de beira-leito, e o mundo "papel/tinta/régua" organiza naturalmente a hierarquia (seções numeradas, índices, tabelas, alertas). Cartografia e diagramas entram como **estrutura de algoritmos** (fluxos do IDG), não como tema visual.

Não foi imposta uma direção futurista/neon: ela contradiria a prioridade de segurança clínica.

---

## Proposta de sistema (a aprovar antes de aplicar)

### Cor

- **Rampa neutra quente (papel/tinta)**, três papéis de texto (primário, secundário, mudo).
  - Claro: fundo `#f7f4ee`, superfície `#fdfbf7`, elevado `#efe9df`, texto `#1f1b16`, secundário `#5e554a`, mudo `#7b7266`.
  - Escuro: fundo `#161513`, superfície `#1c1a18`, elevado `#262421`, texto `#efe9de`, secundário `#aaa398`, mudo `#8a847a`.
- **Accent:** um único, fora da família roxo-azul. Proposta: **petróleo/teal de instrumento** (`#0f6b63` no claro, `#5fb8ad` no escuro), usado raramente (ação primária, seleção, um número que importa).
- **Semânticos** (apenas com significado clínico, tonados): crítico `#b42318`/`#e5484d`, atenção `#a15c00`/`#f59e0b`, positivo `#16a34a`/`#4cc38a`.
- Hairlines: texto primário a 8–10% de opacidade.
- **Contraste:** accent com texto ≥ 4,5:1; alertas críticos mantêm contraste AA.

### Tipografia

| Papel | Família | Uso |
|---|---|---|
| Interface | Instrument Sans (ou Inter) | corpo, navegação, labels |
| Títulos | Newsreader (serifada editorial) | h1/h2 de capítulos e cabeçalhos de página |
| Números/meta | IBM Plex Mono (tabular) | resultados, doses, unidades, contagens |

Pesos 400 e 500 (600 raro). Sem itálico para ênfase. Sentence case. Escala: 12/13/14/15/18/20/28/36/56.

### Ícones

- Um único conjunto: **lucide**, 16/18px, stroke 1,5, cor do papel de texto.
- **Todos os emojis da UI são substituídos** por ícones de linha (ou removidos quando decorativos). Emojis permanecem apenas em conteúdo editorial quando forem texto do autor.

### Espaçamento e forma

- Grade de 4px: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.
- Raio: controle 8, card 12, painel 16 (aninhado = externo − padding, mínimo 4).
- Sem pills generalizados: `999px` apenas para status/tag real.
- Profundidade por degrau de superfície + hairline; sombras neutras e pequenas só no que flutua.

### Movimento

- Uma curva: `cubic-bezier(0.22,1,0.36,1)`.
- 120–180 ms para feedback; 300–500 ms para entrada.
- Apenas cor, fundo, borda, opacidade e transform. Sem loop, sem bounce, sem `transition-all`.

### preservação clínica obrigatória

- Alertas críticos continuam visualmente distintos (cor + ícone + rótulo textual, nunca só cor).
- Doses, unidades, contraindicações, tabelas e critérios mantêm legibilidade e não são escondidos.
- Nenhuma fórmula, critério, população ou fluxo é alterado pelo redesign.

---

## As nove passagens (a executar após aprovação)

1. **Spacing** — normalizar margens/paddings/gaps na grade de 4px; igualar irmãos.
2. **Color** — rampa quente + accent petróleo; remover hex soltos e superfícies com accent.
3. **Icons** — trocar emojis por lucide; um tamanho, um stroke.
4. **Copy** — títulos e rótulos próprios do Atlas; sem hype, sem exclamação decorativa.
5. **Type** — Instrument Sans + Newsreader + Plex Mono; pesos 400/500; sentence case.
6. **Layout** — ritmo assimétrico (peça de destaque + lista), proporções de app, ordem preservada.
7. **Details** — raio aninhado, hairlines, estados de foco/hover/seleção, assinatura marginal.
8. **Visuals** — momento no Eixo 2 e no resultado; sem imagem gerada (não há ferramenta de imagem nesta direção; o momento é construído em código).
9. **Motion** — uma curva, transições nomeadas, sem loops.

---

## O que NÃO muda

Fórmulas, critérios clínicos, populações de aplicação, ordem dos conteúdos, alertas, referências, fluxos do IDG. Qualquer mudança funcional seria registrada separadamente.

## Limitação de validação

Sem Playwright/axe no ambiente, a validação visual "antes/depois" e os testes de responsividade/acessibilidade automatizados **não podem ser executados** nesta máquina. A comparação será feita por inspeção de código e build; screenshots exigem aprovação para instalar ferramenta ou execução em ambiente com navegador.

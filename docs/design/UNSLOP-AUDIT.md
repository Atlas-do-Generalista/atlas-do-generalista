# Unslop Audit — Atlas do Generalista

**Metodologia:** [Unslop](https://github.com/heydamir/unslop), de Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licenciada sob CC BY 4.0. Este documento aplica a auditoria de "signs of slop" (`references/signs.md`) ao Atlas. Nenhuma identidade visual de exemplo foi copiada.

**Data:** 2026-12-20 · **Branch:** `feat/s16-unslop-redesign` (a criar) · **Base:** `feat/s16-clinical-integrity` / `origin/main`

## Método de inspeção

- Inspeção estática de todas as páginas renderizadas por Astro/Starlight em `src/pages/calculadora/` (9 arquivos), `src/components/`, `src/assets/custom.css`, `astro.config.mjs` e do conteúdo Markdown/MDX em `src/content/docs/`.
- Build de produção executado (`npm run build`) para confirmar as 16 páginas geradas.
- **LIMITAÇÃO:** Playwright e axe-core não estão disponíveis no ambiente. **Não foi possível capturar screenshots** nem observar a interface renderizada em navegador. Os achados abaixo são baseados em código e CSS (arquivo:linha), não em evidência visual. Responsividade nos 10 viewports não foi testada dinamicamente.

## Inventário de páginas inspecionadas

| Página | Arquivo |
|---|---|
| Home do Motor | `src/pages/calculadora/index.astro` |
| Condição atual | `src/pages/calculadora/condicao-atual.astro` |
| IDG | `src/pages/calculadora/idg.astro` |
| Psiquiatria | `src/pages/calculadora/psiquiatria.astro` |
| Gestação | `src/pages/calculadora/gestacao.astro` |
| Criança | `src/pages/calculadora/crianca.astro` |
| Emergência pediátrica | `src/pages/calculadora/emergencia-pediatrica.astro` |
| Unificada | `src/pages/calculadora/unificada.astro` |
| Quadro específico | `src/pages/calculadora/quadro-especifico.astro` (vazia) |
| Navegação / capa / capítulos | `astro.config.mjs`, `src/content/docs/**`, `src/components/CustomTitle.astro` |

---

## 1. Surfaces and color

| Sinal | Onde | Evidência | Correção |
|---|---|---|---|
| Accent na família violeta | `src/assets/custom.css` | `--sl-color-accent: #7f6df2` / `#9b8cf2` | Uma rampa neutra + accent fora da família roxo-azul, salvo se a marca for realmente violeta |
| Muitas cores hex soltas, fora de token | páginas de calculadora | `#ef4444` (21×), `#10b981` (13×), `#f87171` (12×), `#f59e0b` (7×), `#f97316` (5×), `#3b82f6`, `#8b5cf6`, `#c0392b`, `#2877b8`… | Reduzir a uma rampa neutra + accent + semânticos tonados |
| Superfícies com acento demais | `idg.astro`, `gestacao.astro`, `condicao-atual.astro` | Fundos `color-mix(...accent...)`, painéis coloridos | Superfícies neutras; accent só onde significa algo |

**Positivo:** não foram encontrados gradientes de matiz (`gradient` ausente em `src/pages`/`src/components`), nem glow, nem sombras coloridas. As sombras existentes são neutras (`rgba(0,0,0,…)`) ou anéis de foco com accent.

## 2. Type

| Sinal | Onde | Evidência | Correção |
|---|---|---|---|
| Pesos 700–800 em títulos e labels | `index.astro:162`, `crianca.astro:821,830`, `condicao-atual.astro:1662,1877,2089`, `gestacao.astro:719,727`, `psiquiatria.astro:1193,1240`, `unificada.astro:1217` | `font-weight: 800/750/700` | Máximo 600, ideal 400–500; hierarquia por tamanho e cor |
| Labels em MAIÚSCULAS com tracking | `.eyebrow`, `.score-label`, `.summary-label` | `text-transform: uppercase; letter-spacing: .05–.08em` | Sentence case; tracking 0 em textos pequenos |
| Excessivas variações de tamanho/peso numa tela | páginas densas | muitos `font-size` em rem fracionários (0.68, 0.72, 0.75, 0.8, 0.88…) | Poucos passos da escala |

## 3. Icons

| Sinal | Onde | Evidência | Correção |
|---|---|---|---|
| Emoji como ícone/decoração | ~44 ocorrências | `idg.astro` (13: 🚨 ⚠️ 📥 📋 ⏱️ ✓ ✗), `index.astro` (8: 🧭 🩺 🧠 🤰 🚑 👶), `gestacao.astro` (8: 🔴 🟠 🟢), `CustomTitle.astro` (4: 👀 ✍ 🎓 📅), `crianca.astro` (3), `condicao-atual.astro` (3), `unificada.astro` (2), `psiquiatria.astro` (1), `emergencia-pediatrica.astro` (1), `astro.config.mjs` (🧮 no sidebar) | Um único conjunto de ícones de linha (lucide), 16/18px, stroke 1,5, na cor do papel de texto |
| Emoji em pills/status | ✓ ✗ ? nos botões de resposta IDG; 🔴🟠🟢 em gestação | idem | Ícone de linha ou texto simples + ponto de status |

## 4. Spacing

| Sinal | Onde | Evidência | Correção |
|---|---|---|---|
| Valores fora da grade de 4px | várias páginas | `6px` (50×), `10px` (35×), `14px` (30×), `18px` (21×), `5px`, `7px`, `9px`, `13px`, `15px`, `17px`, `22px`, `30px`, `34px`, `38px`, `46px`, `26px` | Grade de 4px; passos 4/8/12/16/20/24/32/40/48/64 |
| Ritmo inconsistente entre grupos | páginas densas | margens/paddings variados entre seções irmãs | Mesmo comportamento, mesmo tamanho |

## 5. Copy

| Sinal | Onde | Evidência | Correção |
|---|---|---|---|
| Textos promocionais/genéricos | home do Motor | "Ferramentas de cálculo e apoio à decisão clínica organizadas a partir dos dados disponíveis do paciente." | Dizer o que o produto faz com substantivos próprios do Atlas |
| Rótulos longos | botões IDH | "📋 Copiar Síntese SOAP para Prontuário", "⏱️ Registrar Avaliação / Reavaliação" | Rótulos curtos, sem emoji |
| Exclamações em UI | alertas | "NÃO aguardar radiografia!" (dentro de alerta clínico) | Manter o conteúdo de segurança, sem `!` decorativo; alerta crítico tem peso próprio |

## 6. Components

| Sinal | Onde | Evidência | Correção |
|---|---|---|---|
| Raio inconsistente | todas | ~19 valores distintos: 4, 5, 6, 7, 8, 9, 10, 12, 14, 15, 16, 18, 20, 99, 999 px | Uma escala: controle 8, card 12, painel 16 |
| Tudo vira pill | todas | `border-radius: 999px` (10×), `99px` (2×); 126 declarações de raio | Raio por tamanho; pills só para status/tags reais |
| Excesso de cards | páginas de calculadora | múltiplos cards aninhados (resultado, breakdown, avisos, referência) | Menos cards; agrupar por espaço e hairlines |
| Badges decorativos | IDG, gestação | pills de gravidade, urgência, compatibilidade, status lado a lado | Texto quieto / mono para meta |

## 7. Motion

| Sinal | Onde | Evidência | Correção |
|---|---|---|---|
| Transições genéricas | `index.astro:228-231`, `condicao-atual.astro:1722,1995` | `transition: transform … box-shadow …` em cards | Transicionar apenas cor, superfície, borda, opacidade e transform; uma curva `cubic-bezier(.22,1,.36,1)` |
| Hover com deslocamento | `index.astro` | `transform: translateY(-2px)` no card | Mudança de superfície/cor no hover; sem levantar o card |

## 8. Visuals

| Sinal | Onde | Evidência | Correção |
|---|---|---|---|
| Ícones/emoji como visual | sidebar e cards | 🧮, fila de emojis nas categorias | Ícones de linha; o "momento" visual fica no conteúdo clínico (Eixo 2 / resultado) |
| Sem momento de conteúdo | home | grade uniforme de cards | Um momento real: o par "provável × perigoso" ou o cartão de resultado |

## 9. Template look

| Sinal | Onde | Evidência | Correção |
|---|---|---|---|
| Cards iguais lado a lado | home do Motor | 6 `category-card` com mesma estrutura | Ritmo: uma peça de destaque + lista compacta |
| Headline que serviria a outro produto | home | "O que você precisa calcular?" | Vocabulário próprio do Atlas |

---

## Resumo quantitativo

| Grupo Unslop | Sinais encontrados |
|---|---|
| Surfaces and color | 3 |
| Type | 3 |
| Icons | 2 |
| Spacing | 2 |
| Copy | 3 |
| Components | 4 |
| Motion | 2 |
| Visuals | 2 |
| Template look | 2 |

**Classificação honesta (passo 3 do Unslop):** o Atlas é **light-to-heavy slop** na camada visual: não há gradientes/glow/blobs, mas há emoji generalizado, pesos excessivos, raio caótico e accent violeta. A estrutura e o conteúdo clínico são fortes e não devem ser alterados.

**O que já é craft (preservar):** ausência de gradientes/glow/sombras coloridas, foco visível (`:focus-visible`), `aria-live` nos alertas, separação semântica de gravidade (vermelho/âmbar/verde usados com significado clínico), layout responsivo base do Starlight.

---

## Próximo passo

Ver `ATLAS-DESIGN-DIRECTION.md`. **Nenhuma alteração de UI foi feita:** aguarda-se aprovação explícita da direção antes das nove passagens.

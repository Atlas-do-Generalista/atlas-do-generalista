# Auditoria de Legibilidade e Contraste

**Sprint 1 · 2026-12-20 · Branch `feat/night-shift-foundation` · Somente leitura (nenhuma correção aplicada)**

## 1. Método

- Leitura estática do CSS de cada página (`src/pages/calculadora/*.astro`), do design system (`src/assets/custom.css`) e dos componentes Astro.
- Verificação programática de contraste WCAG 2.2 AA por `scripts/night_shift/auditors/contrast.py` (resolução de `var()`, `color-mix`, alfa e composição sobre o fundo).
- **LIMITAÇÃO:** Playwright/axe-core indisponíveis. Não houve captura de tela nem medição em navegador. Os valores abaixo são calculados a partir do CSS, e o que não pôde ser resolvido é marcado como não verificável.

## 2. Evidências iniciais (Casos A, B, C)

| Caso | Sintoma relatado | Local |
|---|---|---|
| A | Tema claro: seção "Subjetivo" com texto quase branco em fundo muito claro | IDG, bloco SOAP |
| B | Alerta de segurança cognitiva com texto muito claro sobre âmbar claro | IDG, banner de cognitive forcing |
| C | Tema escuro: "Subjetivo"/"Objetivo" com texto excessivamente escuro sobre fundo escuro | IDG, bloco SOAP |

## 3. Causa-raiz (sistêmica)

O Starlight **inverte** `--sl-color-white` e `--sl-color-black` entre temas
(`node_modules/@astrojs/starlight/style/props.css`):

- Tema claro: `--sl-color-white: #ffffff`, `--sl-color-black: hsl(224,10%,10%)`, `--sl-color-gray-1: hsl(224,20%,94%)` (quase branco).
- Tema escuro: `--sl-color-white: hsl(224,10%,10%)` (quase preto), `--sl-color-black: #ffffff`, `--sl-color-gray-1: hsl(224,14%,16%)` (quase preto).

Portanto:

1. `.soap-block h4 { color: var(--sl-color-white) }` e `.soap-letter { color: var(--sl-color-white) }` produzem **branco sobre superfície clara** no tema claro (Caso A) e **quase preto sobre superfície escura** no tema escuro (Caso C).
2. `.cognitive-forcing-banner p { color: var(--sl-color-gray-1) }` usa um **token de superfície** como cor de texto: quase branco no claro (Caso B) e quase preto no escuro. O fundo âmbar translúcido (`color-mix(warning 12%, transparent)`) agrava a perda de contraste.

**Conclusão:** a causa não está nos componentes individuais, mas no uso de tokens de superfície/invertidos como cor de texto, repetido em várias páginas.

## 4. Cores efetivas e razões calculadas

| Componente | Tema | Texto efetivo | Fundo efetivo | Razão | WCAG |
|---|---|---|---|---|---|
| SOAP: cabeçalho e letra | claro | `#ffffff` | `#fdfbf7` | **1,03:1** | 1.4.3 FALHA |
| SOAP: cabeçalho e letra | escuro | `#171a20` | `#1c1a18` | **1,02:1** | 1.4.3 FALHA |
| Alerta cognitivo: parágrafo | claro | `#efe9df` | composto âmbar 12% sobre `#fdfbf7` | **1,00:1** | 1.4.3 FALHA |
| Alerta cognitivo: parágrafo | escuro | `#262421` | composto âmbar 12% sobre `#1c1a18` | **1,10:1** | 1.4.3 FALHA |
| Alerta crítico (token `critical` sobre `critical-soft`) | escuro | `#e5484d` | `#2e1a1a` | **4,20:1** | 1.4.3 FALHA (< 4,5) |

Pares de tokens que passam: ver `THEME-MATRIX.md`.

## 5. Uso indevido do mesmo padrão em outras páginas (evidência do Night Shift)

Findings `NS-CON-*` gerados na execução de 2026-12-20:

| Arquivo | Token usado como texto | Componente |
|---|---|---|
| `src/pages/calculadora/idg.astro` | `--sl-color-white` | SOAP |
| `src/pages/calculadora/idg.astro` | `--sl-color-white` | alerta clínico |
| `src/pages/calculadora/idg.astro` | `--sl-color-gray-1` | alerta cognitivo |
| `src/pages/calculadora/idg.astro` | `--sl-color-gray-1` | geral |
| `src/pages/calculadora/idg.astro` | `--sl-color-white` | geral |
| `src/pages/calculadora/psiquiatria.astro` | `--sl-color-gray-1` | alerta clínico |
| `src/pages/calculadora/psiquiatria.astro` | `--sl-color-gray-1` | geral |
| `src/pages/calculadora/psiquiatria.astro` | `--sl-color-white` | geral |
| `src/pages/calculadora/condicao-atual.astro` | `--sl-color-gray-1` | geral |
| `src/pages/calculadora/condicao-atual.astro` | `--sl-color-white` | geral |
| `src/pages/calculadora/crianca.astro` | `--sl-color-white` | geral |
| `src/pages/calculadora/index.astro` | `--sl-color-white` | geral |

## 6. Outros riscos de legibilidade identificados estaticamente

- **`color: white` / `#fff` sobre fundos coloridos** (badges de gravidade): legítimos quando o fundo é sólido e escuro, mas não há verificação automática par a par; devem ser cobertos por testes.
- **Placeholders e estados desabilitados:** dependem dos defaults do navegador/Starlight; não verificados.
- **Conteúdo Markdown renderizado:** herda `--sl-color-text`; sem falha identificada.
- **Conteúdo dinâmico (SOAP, alertas):** é exatamente onde a falha ocorre, por interpolação em `innerHTML`.

## 7. Correções propostas (NÃO aplicadas nesta sprint)

1. Substituir todo `color: var(--sl-color-white)` e `color: var(--sl-color-gray-1)` usado como texto por `--sl-color-text` (ou token semântico de texto).
2. Definir tokens semânticos explícitos: `--atlas-text`, `--atlas-text-secondary`, `--atlas-text-muted`, `--atlas-on-alert`, `--atlas-alert-text` para cada estado (info, success, warning, error) nos dois temas.
3. Recalibrar `--atlas-critical`/`--atlas-critical-soft` no tema escuro para ≥ 4,5:1.
4. Adicionar testes de contraste por componente (SOAP, alertas, formulários) nos dois temas.
5. Nunca usar tokens de superfície (`gray-1..7`, `white`, `black`) como cor de texto.

## 8. Matriz de validação proposta (execução pendente de navegador)

| Dimensão | Estados |
|---|---|
| Tema | claro, escuro |
| Viewport | 320, 375, 768, 1024, 1440, 1920 px |
| Formulários | vazio, preenchido, inválido, desabilitado |
| Alertas | informação, sucesso, aviso, erro |
| Interação | normal, hover, focus, active |
| Conteúdo | curto, longo, multiline, dinâmico |

Nenhuma linha desta matriz foi marcada como validada visualmente.

## 9. Pendências

- Executar auditoria em navegador real com axe-core e screenshots (requer instalação de ferramenta ou ambiente com navegador).
- Revisão clínica dos textos de alerta não é afetada: nenhuma alteração de conteúdo foi feita.

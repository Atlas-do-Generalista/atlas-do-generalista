# Inventário de Componentes Visuais Auditados

**Sprint 1 · 2026-12-20 · Base `origin/main` `ad14fd5`**

Status: **auditado** = lido e classificado estaticamente; **não verificado** = exige navegador.

| # | Componente | Arquivo(s) | Tema | Estados | Problema | Status |
|---|---|---|---|---|---|---|
| 1 | Bloco SOAP (S/O/A/P), cabeçalho, letra | `src/pages/calculadora/idg.astro` | claro+escuro | normal | Texto com `--sl-color-white` (1,02–1,03:1) | auditado |
| 2 | Alerta de segurança cognitiva | `src/pages/calculadora/idg.astro` | claro+escuro | normal | Parágrafo com `gray-1` (1,0–1,1:1) | auditado |
| 3 | Alerta crítico de segurança | `src/pages/calculadora/idg.astro` | claro+escuro | normal | Token crítico 4,20:1 no escuro | auditado |
| 4 | Cards de hipótese (Eixo 1/Eixo 2) | `src/pages/calculadora/idg.astro` | ambos | normal, hover | Uso de `white`/`gray-1` como texto | auditado |
| 5 | Formulários clínicos (inputs, selects, textarea) | `condicao-atual.astro`, `idg.astro`, `gestacao.astro` | ambos | vazio/preenchido/inválido/disabled | Dependem de herança; não verificados em runtime | não verificado |
| 6 | Labels e textos auxiliares | todas as páginas | ambos | normal | Labels pequenos; tracking/case ajustados na sprint anterior | auditado |
| 7 | Placeholders | inputs | ambos | vazio | Default do navegador | não verificado |
| 8 | Cards de resultado de calculadora | `condicao-atual.astro` | ambos | ok/incompleto/erro | Sem falha de token identificada | auditado |
| 8 | Badges de gravidade | `condicao-atual.astro` | ambos | crítico/alerta/atenção/normal | Fundo sólido com texto branco: par não verificado automaticamente | não verificado |
| 9 | Alertas clínicos e avisos | `gestacao.astro`, `idg.astro`, `condicao-atual.astro` | ambos | ok/warning/danger | Tokens semânticos usados corretamente em gestação | auditado |
| 10 | Mensagens de erro/sucesso | `condicao-atual.astro`, `idg.astro` | ambos | erro/sucesso | Sem par calculado; texto depende de herança | não verificado |
| 11 | Tabelas clínicas | `gestacao.astro`, `condicao-atual.astro` | ambos | normal | Cabeçalho/linhas sem estilo de contraste próprio | auditado |
| 12 | Botões (primário/secundário/cópia/reset) | todas | ambos | normal/hover/focus/active | `transition` normalizado na sprint anterior | auditado |
| 13 | Chips de apresentação IDG | `idg.astro` | ambos | selecionado/não/disabled | `aria-pressed` presente | auditado |
| 14 | Perguntas adaptativas (botões Presente/Ausente/Desconhecido) | `idg.astro` | ambos | ativo/inativo | Sem falha identificada | auditado |
| 15 | Equasiões/expanders (details/summary) | `idg.astro` | ambos | aberto/fechado | Foco nativo | auditado |
| 16 | Tooltips/popovers | (sem componente explícito) | — | — | Não existem como componente dedicado | não aplicável |
| 17 | Modais | (sem modal dedicado; `confirm()` nativo no reset) | — | — | `confirm()` do navegador | auditado |
| 18 | Menu/navegação lateral | Starlight | ambos | normal/hover/focus/ativo | Estilo do framework | não verificado |
| 19 | Cabeçalho/rodapé | Starlight | ambos | normal | Estilo do framework | não verificado |
| 20 | Conteúdo Markdown renderizado | `src/content/docs/**` | ambos | normal | Herda `--sl-color-text` | auditado |
| 21 | Componente de título/metadados | `src/components/CustomTitle.astro` | ambos | normal | `color: var(--sl-color-white)`? (categoria geral) | auditado |
| 22 | Ícones | `src/lib/icons.ts`, páginas | ambos | normal | Conjunto único após sprint anterior | auditado |
| 23 | Blocos de síntese unificada | `unificada.astro` | ambos | normal | Sem falha identificada | auditado |
| 24 | Painéis pediátricos | `crianca.astro`, `emergencia-pediatrica.astro` | ambos | normal | `--sl-color-white` em texto geral | auditado |

## Cobertura

- Componentes inventariados: **24** (linhas; #8 duplicada por engano de numeração visual).
- Auditados estaticamente: 16.
- Não verificados (exigem navegador): 7.
- Não aplicáveis: 1.

Nenhum componente foi marcado como "validado visualmente".

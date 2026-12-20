# Unslop Changelog — Atlas do Generalista

**Status:** APLICADO (parcialmente validado) na branch `feat/s16-unslop-redesign`.
**Direção aprovada pelo proprietário** em 2026-12-20.

Metodologia adaptada de [Unslop](https://github.com/heydamir/unslop), de Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licenciada sob CC BY 4.0.

## Registro

| Data | Passagem | Alterações | Arquivos | Evidência |
|---|---|---|---|---|
| 2026-12-20 | 1. Spacing | Tokens de grade de 4px definidos; novos componentes usam múltiplos de 4. **Normalização de valores legados das páginas é parcial** (ver limitações). | `custom.css`, `index.astro`, `CustomTitle.astro` | `--space-*` |
| 2026-12-20 | 2. Color | Rampa neutra quente (papel/tinta), accent único petróleo; hex soltos e rgba coloridos mapeados para tokens; accent violeta eliminado; Starlight sobrescrito (claro e escuro). | `custom.css`, 7 páginas, `CustomTitle.astro` | 0 hex não semântico restante (exceto `#fff` de contraste); grep de `7f6df2/9b8cf2/8b5cf6` = 0 |
| 2026-12-20 | 3. Icons | Conjunto único de ícones de linha (traço 1,5, 24×24); todos os emojis da UI substituídos; ícones de apresentação migrados de emoji para nomes. | `src/lib/icons.ts`, `src/components/Icon.astro`, `index.astro`, `idg.astro`, `CustomTitle.astro`, `presentations.ts`, `astro.config.mjs`, `index.mdx` | grep de emoji em `src/pages`, `src/components`, `presentations.ts`, `astro.config.mjs` = 0 |
| 2026-12-20 | 4. Copy | Headings da home sem emoji; exclamação removida; labels de ação reescritos em sentence case. | `index.mdx`, `idg.astro` | — |
| 2026-12-20 | 5. Type | Instrument Sans + Newsreader + IBM Plex Mono (stacks com fallback); pesos ≤600 (800/750/700→600); `text-transform: uppercase` removido; tracking reduzido; números tabulares. | `custom.css`, todas as páginas | grep `font-weight: 800` = 0 |
| 2026-12-20 | 6. Layout | Home com cards de altura menor e sem deslocamento no hover; proporções de app preservadas; ordem de conteúdo intacta. | `index.astro` | — |
| 2026-12-20 | 7. Details | Escala de raios (controle 8 / card 12 / painel 16) normalizada; assinatura de régua marginal nos cabeçalhos de seção; focus visível com accent. | `custom.css`, todas as páginas | ~19 raios → 3 + círculos |
| 2026-12-20 | 8. Visuals | Momento visual mantido no conteúdo clínico (Eixo 2 e resultado); sem imagem gerada (sem ferramenta de imagem). | `idg.astro`, `condicao-atual.astro` | — |
| 2026-12-20 | 9. Motion | `transition: all` eliminado; transições nomeadas (cor, fundo, borda, opacidade, transform); uma curva `cubic-bezier(.22,1,.36,1)`; `prefers-reduced-motion` respeitado; hover sem `translateY`. | `custom.css`, `condicao-atual.astro`, `idg.astro` | grep `transition: all` / `translateY` / `animate-` = 0 |

## Resultados de validação

| Verificação | Resultado |
|---|---|
| `npm run build` | ✅ 16 páginas |
| `npx vitest run` | ✅ 45 arquivos / 461 testes |
| Emojis na UI-fonte | ✅ 0 |
| `transition: all` / `translateY` / `animate-*` | ✅ 0 |
| Accent violeta residual | ✅ 0 |

## Limitações e pendências desta PR

1. **Fontes:** as famílias foram declaradas com fallbacks de sistema; os arquivos das fontes **não foram vendorizados** (sem acesso a binários neste ambiente e para não introduzir dependência externa de CDN em app clínico). Até o vendor, a tipografia efetiva cai nos fallbacks.
2. **Screenshots antes/depois:** não capturados (Playwright indisponível).
3. **Responsividade 320–1920 px:** não testada dinamicamente.
4. **Acessibilidade automatizada (axe):** não executada. Contrastes foram escolhidos para AA, mas não medidos em runtime.
5. **Spacing:** a normalização de todos os valores legados das páginas para a grade de 4px não foi feita em massa para não quebrar alinhamentos sem validação visual; os novos estilos usam a grade.
6. **Starlight:** ícones do seletor de tema e detalhes internos do framework permanecem os originais.

Estas pendências estão registradas e não são declaradas como concluídas.

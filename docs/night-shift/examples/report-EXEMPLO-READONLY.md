# Night Shift Report — EXEMPLO-READONLY

- **Modo:** read_only
- **Início:** 2026-12-20T06:00:00Z · **Fim:** 2026-12-20T06:00:42Z
- **SHA:** `0000000000000000000000000000000000000000` · **Branch:** `exemplo`
- **Domínios executados:** engineering, calculators, idg, readability_contrast, design_system
- **Domínios OK:** readability_contrast, design_system
- **Domínios pendentes:** engineering, calculators, idg
- **Domínios com falha:** —

## Resumo

Total de findings: **3**

| Severidade | Quantidade |
|---|---|
| high | 1 |
| low | 1 |
| medium | 1 |

| Comparação | Quantidade |
|---|---|
| new | 3 |
| recurring | 0 |
| regressions | 0 |
| fixed | 0 |
| suppressed | 0 |
| improvements | 0 |
| rejected | 0 |

## Domínios

| Domínio | Status | Findings | Observação |
|---|---|---|---|
| readability_contrast | ok | 2 |  |
| design_system | ok | 1 |  |
| engineering | not_implemented | 0 | Contrato definido; investigação profunda em sprint futura. |
| calculators | not_implemented | 0 | Contrato definido; investigação profunda em sprint futura. |
| idg | not_implemented | 0 | Contrato definido; investigação profunda em sprint futura. |

## Novos (3)

- `NS-CON-e61b5269` Contraste insuficiente: cabeçalho de seção (exemplo) (high, readability_contrast)
- `NS-DS-e21a932e` Cor hardcoded fora do design system: #ff00aa em exemplo.astro (low, design_system)
- `NS-CON-88ce5e48` Contraste não verificável: alerta de atenção (exemplo) (medium, readability_contrast)

## Recorrentes (0)

Nenhum.

## Regressões (0)

Nenhum.

## Corrigidos nesta execução (0)

Nenhum.

## Rejeitados / suprimidos (0)

Nenhum.

## Melhorias propostas (0)

Nenhum.

## Backlog priorizado

| Prioridade | ID | Domínio | Severidade | Confiança | Esforço | Título |
|---|---|---|---|---|---|---|
| P1 | `NS-CON-e61b5269` | readability_contrast | high | confirmed | small | Contraste insuficiente: cabeçalho de seção (exemplo) |
| P4 | `NS-DS-e21a932e` | design_system | low | confirmed | small | Cor hardcoded fora do design system: #ff00aa em exemplo.astro |
| P4 | `NS-CON-88ce5e48` | readability_contrast | medium | unverifiable | small | Contraste não verificável: alerta de atenção (exemplo) |

## Detalhamento dos findings

### `NS-CON-e61b5269` — Contraste insuficiente: cabeçalho de seção (exemplo)

- **Domínio:** readability_contrast · **Regra:** contrast-component-pair
- **Severidade:** high · **Confiança:** confirmed · **Impacto:** accessibility · **Esforço:** small
- **Agente:** atlas-developer · **Classificação:** confirmed
- **Arquivo:** `componente-exemplo.astro` linha 42
- **Tema:** light
- **Componente:** Cabeçalho de seção
- **WCAG:** 1.4.3
- **Contraste:** 1.03:1 (texto #ffffff / fundo #fdfbf7)

**Descrição.** Texto branco sobre superfície clara no tema claro.

**Evidência.** componente-exemplo.astro:42

**Causa-raiz provável.** Token de superfície usado como cor de texto.

**Reprodução.** Abrir o componente no tema claro e inspecionar a cor computada.

**Critérios de aceite.**
- Razão >= 4.5:1
- Teste de regressão de contraste

### `NS-DS-e21a932e` — Cor hardcoded fora do design system: #ff00aa em exemplo.astro

- **Domínio:** design_system · **Regra:** hardcoded-color
- **Severidade:** low · **Confiança:** confirmed · **Impacto:** maintainability · **Esforço:** small
- **Agente:** atlas-developer · **Classificação:** confirmed
- **Arquivo:** `exemplo.astro` linha 10
- **Tema:** light+dark

**Descrição.** 1 ocorrência de cor literal sem token semântico.

**Evidência.** exemplo.astro:10

**Causa-raiz provável.** Valor literal em vez de variável.

**Reprodução.** Buscar #ff00aa no arquivo.

**Critérios de aceite.**
- Substituir por token semântico.

### `NS-CON-88ce5e48` — Contraste não verificável: alerta de atenção (exemplo)

- **Domínio:** readability_contrast · **Regra:** contrast-token-pair
- **Severidade:** medium · **Confiança:** unverifiable · **Impacto:** accessibility · **Esforço:** small
- **Agente:** atlas-developer · **Classificação:** confirmed
- **Arquivo:** `tokens-exemplo.css`
- **Tema:** dark
- **WCAG:** 1.4.3

**Descrição.** Token composto não resolvido estaticamente.

**Evidência.** tokens-exemplo.css

**Reprodução.** Inspecionar o token no CSS computado.

**Critérios de aceite.**
- Resolver o token ou documentar a exceção normativa.

## Limitações

- Validação em navegador (Playwright/axe-core) não executada neste ambiente; a verificação de contraste é programática a partir de tokens e CSS.
- Cores com transparência, gradientes ou overlays não resolvíveis estaticamente são marcadas como não verificáveis, nunca aprovadas.
- Os domínios marcados como pending não foram investigados e não devem ser lidos como 'sem findings'.
- O Night Shift não altera código de produção nesta sprint; findings são registros, não correções.

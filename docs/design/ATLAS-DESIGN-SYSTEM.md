# Atlas Design System (proposta)

**Status:** PROPOSTA NÃO APLICADA. Depende de aprovação da direção (`ATLAS-DESIGN-DIRECTION.md`).
Metodologia adaptada de [Unslop](https://github.com/heydamir/unslop), Damir Sokolovsky, CC BY 4.0.

## Tokens propostos

```css
:root {
  /* Neutral ramp (warm paper) */
  --atlas-bg: #f7f4ee;
  --atlas-surface: #fdfbf7;
  --atlas-raised: #efe9df;
  --atlas-hairline: rgb(31 27 22 / 0.08);
  --atlas-text: #1f1b16;
  --atlas-text-secondary: #5e554a;
  --atlas-text-muted: #7b7266;

  /* Accent: instrument petrol */
  --atlas-accent: #0f6b63;
  --atlas-accent-contrast: #ffffff;

  /* Semantic (clinical meaning only) */
  --atlas-critical: #b42318;
  --atlas-warning: #a15c00;
  --atlas-positive: #16a34a;

  /* Spacing (4px grid) */
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px;
  --space-5: 20px; --space-6: 24px; --space-8: 32px; --space-10: 40px;
  --space-12: 48px; --space-16: 64px;

  /* Radius */
  --radius-control: 8px; --radius-card: 12px; --radius-panel: 16px;

  /* Type */
  --font-ui: "Instrument Sans", system-ui, sans-serif;
  --font-display: "Newsreader", Georgia, serif;
  --font-mono: "IBM Plex Mono", ui-monospace, monospace;

  /* Motion */
  --ease: cubic-bezier(0.22, 1, 0.36, 1);
  --dur-fast: 140ms; --dur-enter: 360ms;
}

:root[data-theme='dark'] {
  --atlas-bg: #161513;
  --atlas-surface: #1c1a18;
  --atlas-raised: #262421;
  --atlas-text: #efe9de;
  --atlas-text-secondary: #aaa398;
  --atlas-text-muted: #8a847a;
  --atlas-accent: #5fb8ad;
  --atlas-accent-contrast: #10201e;
  --atlas-critical: #e5484d;
  --atlas-warning: #f59e0b;
  --atlas-positive: #4cc38a;
}
```

## Regras de uso

| Token | Uso | Proibido |
|---|---|---|
| `--atlas-accent` | ação primária, seleção, um número que importa | fundos de seção, bordas decorativas |
| `--atlas-critical` | alerta crítico, gravidade crítica | decoração, badges sem significado |
| `--atlas-hairline` | bordas | bordas coloridas/neon |
| `--radius-*` | aninhar (interno = externo − padding, mín. 4) | `999px` fora de status/tag |
| `--font-display` | títulos grandes | labels, botões |
| `--font-mono` | números, doses, unidades | corpo de texto |
| `--ease` | todas as transições | `transition-all`, bounce |

## Componentes a redesenhar (após aprovação)

- Cabeçalho de página (título serifado + régua marginal numerada).
- Cartões de categoria da home (ritmo: destaque + lista).
- Cartão de resultado de calculadora (número tabular, unidade discreta, interpretação).
- Bloco de hipótese do IDG (Eixo 1 neutro, Eixo 2 com peso de risco).
- Alerta crítico (cor + ícone + rótulo, nunca só cor).
- Tabelas clínicas (cabeçalho quieto, linhas com hairline, números tabulares).
- Chips e botões de resposta (estado de seleção por superfície, não por glow).
- Badges de status → texto mono quieto.

## Critérios de aceite

- 0 emojis na UI.
- 1 conjunto de ícones.
- ≤ 1 accent por tela.
- Todos os espaçamentos múltiplos de 4.
- 3 raios no máximo (controle/card/painel).
- Contraste AA em texto e alertas.
- Nenhuma mudança de fórmula/critério/fluxo.

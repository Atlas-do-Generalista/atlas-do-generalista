# Matriz de Temas e Contraste

**Sprint 1 · 2026-12-20 · Valores calculados a partir de `src/assets/custom.css`**

Legenda: ✅ ≥ 4,5:1 (texto normal AA) · ⚠️ ≥ 3:1 e < 4,5:1 (apenas texto grande) · ❌ < 3:1

## Tokens por tema

| Token | Claro | Escuro | Papel |
|---|---|---|---|
| `--atlas-bg` | `#f7f4ee` | `#161513` | Fundo da página |
| `--atlas-surface` | `#fdfbf7` | `#1c1a18` | Superfície/card |
| `--atlas-raised` | `#efe9df` | `#262421` | Superfície elevada |
| `--atlas-text` | `#1f1b16` | `#efe9de` | Texto primário |
| `--atlas-text-secondary` | `#5e554a` | `#aaa398` | Texto secundário |
| `--atlas-text-muted` | `#7b7266` | `#8a847a` | Texto mudo/meta |
| `--atlas-accent` | `#0f6b63` | `#5fb8ad` | Accent |
| `--atlas-accent-contrast` | `#ffffff` | `#10201e` | Texto sobre accent |
| `--atlas-critical` | `#b42318` | `#e5484d` | Erro/crítico |
| `--atlas-critical-soft` | `#fbebe9` | `#2e1a1a` | Fundo de erro |
| `--atlas-warning` | `#a15c00` | `#f59e0b` | Aviso |
| `--atlas-warning-soft` | `#fbf1e3` | `#2b2316` | Fundo de aviso |
| `--atlas-positive` | `#166534` | `#4cc38a` | Sucesso |
| `--atlas-positive-soft` | `#e8f3ec` | `#17281f` | Fundo de sucesso |

## Pares verificados

| Par | Claro | Escuro | Mínimo | Resultado |
|---|---|---|---|---|
| texto / fundo | 15,60:1 | 15,10:1 | 4,5 | ✅ ✅ |
| texto / superfície | 16,56:1 | 14,36:1 | 4,5 | ✅ ✅ |
| texto secundário / superfície | 7,07:1 | 6,94:1 | 4,5 | ✅ ✅ |
| texto mudo / superfície | 4,58:1 | 4,68:1 | 4,5 | ✅ ✅ (limítrofe) |
| accent / fundo | 5,79:1 | 7,77:1 | 4,5 | ✅ ✅ |
| texto sobre accent | 6,36:1 | 7,17:1 | 4,5 | ✅ ✅ |
| crítico / crítico-soft | 5,69:1 | **4,20:1** | 4,5 | ✅ ❌ |
| aviso / aviso-soft | 4,64:1 | 7,22:1 | 4,5 | ✅ ✅ |
| positivo / positivo-soft | 6,27:1 | 6,97:1 | 4,5 | ✅ ✅ |

## Componentes reais (não tokens)

| Componente | Claro | Escuro | Resultado |
|---|---|---|---|
| SOAP cabeçalho/letra (`--sl-color-white` sobre superfície) | 1,03:1 | 1,02:1 | ❌ ❌ |
| Alerta cognitivo parágrafo (`gray-1` sobre âmbar 12%) | 1,00:1 | 1,10:1 | ❌ ❌ |

## Observações

- O tema escuro falha no par crítico (4,20:1), logo abaixo de 4,5.
- Texto mudo está no limite (4,58/4,68): qualquer ajuste de tom pode derrubá-lo.
- Os componentes SOAP e cognitivo falham por uso indevido de token, não por falta de token adequado.

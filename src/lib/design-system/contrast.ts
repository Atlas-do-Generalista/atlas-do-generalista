/**
 * Utilidades de contraste WCAG 2.2.
 *
 * Usadas pelos testes do design system para garantir que os tokens de tema
 * mantêm contraste mínimo AA (4,5:1 para texto normal) tanto no tema claro
 * quanto no escuro.
 */

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export function parseHexColor(value: string): Rgb | null {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (!match) return null;
  const hex = match[1].length === 3
    ? match[1].split('').map((char) => char + char).join('')
    : match[1];
  return {
    r: Number.parseInt(hex.slice(0, 2), 16),
    g: Number.parseInt(hex.slice(2, 4), 16),
    b: Number.parseInt(hex.slice(4, 6), 16),
  };
}

function channelLuminance(channel: number): number {
  const normalized = channel / 255;
  return normalized <= 0.03928
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance({ r, g, b }: Rgb): number {
  return (
    0.2126 * channelLuminance(r) +
    0.7152 * channelLuminance(g) +
    0.0722 * channelLuminance(b)
  );
}

/** Razão de contraste WCAG entre duas cores hexadecimais. */
export function contrastRatio(foreground: string, background: string): number {
  const fg = parseHexColor(foreground);
  const bg = parseHexColor(background);
  if (!fg || !bg) {
    throw new Error(`Cor inválida: ${!fg ? foreground : background}`);
  }
  const [lighter, darker] = [relativeLuminance(fg), relativeLuminance(bg)].sort(
    (a, b) => b - a,
  );
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Extrai os tokens `--atlas-*` de um bloco CSS (`:root` ou `:root[data-theme='dark']`).
 */
export function extractAtlasTokens(css: string, selector: string): Record<string, string> {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const block = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`).exec(css);
  if (!block) throw new Error(`Bloco CSS não encontrado: ${selector}`);
  const tokens: Record<string, string> = {};
  for (const match of block[1].matchAll(/--atlas-[\w-]+\s*:\s*(#[0-9a-fA-F]{3,6})/g)) {
    const [name, value] = match[0].split(':');
    tokens[name.trim()] = value.trim();
  }
  return tokens;
}

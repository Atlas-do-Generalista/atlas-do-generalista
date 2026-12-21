import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contrastRatio, extractAtlasTokens } from '../contrast';

const css = readFileSync('src/assets/custom.css', 'utf8');
const light = extractAtlasTokens(css, ':root');
const dark = extractAtlasTokens(css, ":root[data-theme='dark']");

/** Pares texto/superfície que precisam de 4,5:1 (WCAG 2.2 AA, texto normal). */
const TEXT_PAIRS: Array<[string, string]> = [
  ['--atlas-text', '--atlas-bg'],
  ['--atlas-text', '--atlas-surface'],
  ['--atlas-text-secondary', '--atlas-bg'],
  ['--atlas-text-secondary', '--atlas-raised'],
  ['--atlas-text-muted', '--atlas-bg'],
  ['--atlas-text-muted', '--atlas-surface'],
  ['--atlas-accent', '--atlas-bg'],
  ['--atlas-on-accent', '--atlas-accent'],
  ['--atlas-on-critical', '--atlas-critical'],
  ['--atlas-on-warning', '--atlas-warning'],
  ['--atlas-on-positive', '--atlas-positive'],
  ['--atlas-critical-ink', '--atlas-critical-soft'],
  ['--atlas-warning-ink', '--atlas-warning-soft'],
  ['--atlas-positive-ink', '--atlas-positive-soft'],
];

describe.each([
  ['claro', light],
  ['escuro', dark],
])('tokens de tema (%s)', (_theme, tokens) => {
  it.each(TEXT_PAIRS)('%s sobre %s atinge 4,5:1', (foreground, background) => {
    const fg = tokens[foreground];
    const bg = tokens[background];
    expect(fg, `token ausente: ${foreground}`).toBeDefined();
    expect(bg, `token ausente: ${background}`).toBeDefined();
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
});

/**
 * `--sl-color-white` e `--sl-color-gray-1` invertem com o tema no Starlight.
 * Usá-los como cor de texto produz texto invisível (claro sobre claro no tema
 * claro, escuro sobre escuro no tema escuro).
 */
describe('uso de tokens do Starlight como cor de texto', () => {
  const files = collectFiles(['src/pages', 'src/components']);
  it('não usa --sl-color-white nem --sl-color-gray-1 como cor de texto', () => {
    const offenders = files.filter((file) => {
      const content = readFileSync(file, 'utf8');
      return /color:\s*var\(--sl-color-(white|gray-1)\)/.test(content);
    });
    expect(offenders).toEqual([]);
  });

  /**
   * Branco fixo sobre preenchimento semântico falha no tema escuro (as
   * superfícies ficam claras). Use --atlas-on-*.
   */
  it('não usa branco fixo sobre preenchimentos semânticos', () => {
    const pattern =
      /background(?:-color)?:\s*var\(--(?:sl-color-accent(?:-high)?|atlas-(?:accent|critical|warning|positive))\)[\s\S]{0,200}?color:\s*(?:white|#fff|#ffffff)\b/;
    const offenders = files.filter((file) => pattern.test(readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });
});

function collectFiles(roots: string[]): string[] {
  const result: string[] = [];
  const visit = (path: string) => {
    const stats = statSync(path);
    if (stats.isDirectory()) {
      for (const entry of readdirSync(path)) visit(join(path, entry));
    } else if (/\.(astro|css)$/.test(path)) {
      result.push(path);
    }
  };
  roots.forEach(visit);
  return result;
}

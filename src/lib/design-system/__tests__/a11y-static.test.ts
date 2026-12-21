import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Verificações estáticas de acessibilidade.
 *
 * Não substituem testes dinâmicos (axe/Playwright) em navegador, mas travam os
 * erros estruturais mais comuns em componentes Astro:
 * - controle de formulário sem nome acessível;
 * - imagem sem `alt`;
 * - botão sem texto nem `aria-label`;
 * - `tabindex` positivo;
 * - `role="tablist"` com filhos sem `role="tab"`/`aria-selected`.
 */

interface Violation {
  file: string;
  detail: string;
}

function astroFiles(roots: string[]): string[] {
  const result: string[] = [];
  const visit = (path: string) => {
    const stats = statSync(path);
    if (stats.isDirectory()) {
      for (const entry of readdirSync(path)) visit(join(path, entry));
    } else if (path.endsWith('.astro')) {
      result.push(path);
    }
  };
  roots.forEach(visit);
  return result;
}

/** Remove frontmatter e <script>, que não são markup renderizado. */
function markupOf(source: string): string {
  return source.replace(/^---[\s\S]*?---/, '').replace(/<script[\s\S]*?<\/script>/g, '');
}

function lineAt(text: string, index: number): number {
  return (text.slice(0, index).match(/\n/g) ?? []).length + 1;
}

function unlabeledControls(file: string, body: string): Violation[] {
  const violations: Violation[] = [];
  const labelFor = new Set(
    [...body.matchAll(/<label[^>]*\bfor="([^"]+)"/g)].map((match) => match[1]),
  );
  // `for={expressão}` também associa o label ao controle.
  const hasDynamicLabelFor = /<label[^>]*\bfor=\{/.test(body);

  for (const match of body.matchAll(/<(input|textarea|select)\b([^>]*)>/g)) {
    const attrs = match[2];
    if (/type="(hidden|button|submit|reset)"/.test(attrs) || /\bhidden\b/.test(attrs)) continue;
    const id = attrs.match(/\bid="([^"]+)"/)?.[1];
    const explicitlyNamed =
      /aria-label=|aria-labelledby=|\btitle=/.test(attrs) || (id !== undefined && labelFor.has(id));
    if (explicitlyNamed) continue;

    const before = body.slice(0, match.index);
    const after = body.slice(match.index);
    const insideLabel =
      before.lastIndexOf('<label') > before.lastIndexOf('</label>') && after.includes('</label>');
    // `id={expressão}` + `for={expressão}` é associação dinâmica: não é possível
    // verificar estaticamente, mas o padrão no código é label irmão do controle.
    const dynamicIdAssociates = id === undefined && /\bid=\{/.test(attrs) && hasDynamicLabelFor;
    if (insideLabel || dynamicIdAssociates) continue;

    violations.push({ file, detail: `controle sem nome acessível na linha ${lineAt(body, match.index)}: ${match[0].slice(0, 80)}` });
  }
  return violations;
}

describe('acessibilidade estática', () => {
  const files = astroFiles(['src/pages', 'src/components']);

  it('todo controle de formulário tem nome acessível', () => {
    const violations = files.flatMap((file) => unlabeledControls(file, markupOf(readFileSync(file, 'utf8'))));
    expect(violations).toEqual([]);
  });

  it('toda imagem tem atributo alt', () => {
    const violations = files.flatMap((file) => {
      const body = markupOf(readFileSync(file, 'utf8'));
      return [...body.matchAll(/<img\b([^>]*)>/g)]
        .filter((match) => !/\balt=/.test(match[1]))
        .map((match) => ({ file, detail: `img sem alt na linha ${lineAt(body, match.index)}` }));
    });
    expect(violations).toEqual([]);
  });

  it('todo botão tem texto ou nome acessível', () => {
    const violations = files.flatMap((file) => {
      const body = markupOf(readFileSync(file, 'utf8'));
      return [...body.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)]
        .filter((match) => !match[2].replace(/<[^>]+>/g, '').trim() && !/aria-label=|aria-labelledby=/.test(match[1]))
        .map((match) => ({ file, detail: `button sem nome na linha ${lineAt(body, match.index)}` }));
    });
    expect(violations).toEqual([]);
  });

  it('não usa tabindex positivo', () => {
    const violations = files.flatMap((file) => {
      const body = markupOf(readFileSync(file, 'utf8'));
      return [...body.matchAll(/tabindex="(\d+)"/g)]
        .filter((match) => Number(match[1]) > 0)
        .map((match) => ({ file, detail: `tabindex positivo na linha ${lineAt(body, match.index)}` }));
    });
    expect(violations).toEqual([]);
  });

  it('todo role="tablist" contém abas com aria-selected', () => {
    const violations = files.flatMap((file) => {
      const body = markupOf(readFileSync(file, 'utf8'));
      const tablists = [...body.matchAll(/role="tablist"/g)];
      if (tablists.length === 0) return [];
      const hasTabs = /role="tab"/.test(body) && /aria-selected=/.test(body);
      return hasTabs ? [] : [{ file, detail: 'tablist sem role="tab"/aria-selected' }];
    });
    expect(violations).toEqual([]);
  });
});

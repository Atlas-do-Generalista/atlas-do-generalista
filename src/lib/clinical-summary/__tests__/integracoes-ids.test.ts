import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { registry } from '../../calc-engine/registry';

/**
 * Integridade das referências entre camadas.
 *
 * O resumo clínico e os adaptadores do IDG referenciam calculadoras por ID
 * literal. Um rename no registry não quebra o build (o lookup é dinâmico),
 * apenas some silenciosamente do resultado clínico. Este teste impede isso.
 */
function idsReferenciados(arquivo: string, padrão: RegExp): string[] {
  const fonte = readFileSync(arquivo, 'utf8');
  return [...fonte.matchAll(padrão)].map((match) => match[1]);
}

describe('Referências entre camadas e o registry', () => {
  const ids = [
    ...idsReferenciados('src/lib/clinical-summary/composer.ts', /mapRes\.get\('([^']+)'\)/g),
    ...idsReferenciados('src/lib/idg/engine/calc-adapters.ts', /relevantCalcIds\.add\('([^']+)'\)/g),
  ];

  it('há referências a verificar', () => {
    expect(ids.length).toBeGreaterThan(0);
  });

  it('todo ID referenciado existe no registry de calculadoras', () => {
    const registryIds = new Set(registry.map((calc) => calc.id));
    const ausentes = [...new Set(ids)].filter((id) => !registryIds.has(id));
    expect(ausentes).toEqual([]);
  });
});

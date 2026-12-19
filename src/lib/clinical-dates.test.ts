import { describe, expect, it } from 'vitest';
import { parseDateOnlyStrict } from './clinical-dates';

describe('parseDateOnlyStrict', () => {
  it.each([
    '2026-12-19',
    '2024-02-29',
    '2000-02-29',
    '2026-01-01',
    '2026-12-31',
  ])('aceita data válida %s', (valor) => {
    const data = parseDateOnlyStrict(valor);

    expect(data).toBeInstanceOf(Date);
    expect(data?.toISOString().slice(0, 10)).toBe(valor);
  });

  it.each([
    '',
    '19/12/2026',
    '2026-2-1',
    '2026-13-01',
    '2026-00-10',
    '2026-02-29',
    '2026-02-31',
    '2026-04-31',
    '2023-02-29',
  ])('rejeita formato ou data inexistente %s', (valor) => {
    expect(parseDateOnlyStrict(valor)).toBeNull();
  });
});

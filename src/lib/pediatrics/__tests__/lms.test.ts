import { describe, expect, it } from 'vitest';
import {
  formatPercentile,
  formatZScore,
  lmsAt,
  lmsZScore,
  percentileFromZ,
  valueAtZ,
} from '../growth/lms';
import type { LmsRow } from '../growth/types';

const ROWS: LmsRow[] = [
  [0, 1, 10, 0.1],
  [10, 1, 20, 0.2],
  [20, 0, 30, 0.3],
];

describe('LMS — localização e interpolação', () => {
  it('retorna a linha exata quando x coincide com a tabela', () => {
    expect(lmsAt(ROWS, 10)).toEqual({ x: 10, l: 1, m: 20, s: 0.2 });
  });

  it('interpola linearmente L, M e S entre linhas', () => {
    const ponto = lmsAt(ROWS, 5)!;
    expect(ponto.l).toBeCloseTo(1, 10);
    expect(ponto.m).toBeCloseTo(15, 10);
    expect(ponto.s).toBeCloseTo(0.15, 10);
  });

  it('nunca extrapola fora do intervalo publicado', () => {
    expect(lmsAt(ROWS, -1)).toBeUndefined();
    expect(lmsAt(ROWS, 21)).toBeUndefined();
    expect(lmsAt([], 1)).toBeUndefined();
    expect(lmsAt(ROWS, Number.NaN)).toBeUndefined();
  });
});

describe('LMS — z-score e valor', () => {
  it('z-score segue a fórmula LMS quando L ≠ 0', () => {
    const ponto = { x: 0, l: 1, m: 10, s: 0.1 };
    // ((12/10)^1 − 1) / (1 × 0,1) = 2
    expect(lmsZScore(12, ponto)).toBeCloseTo(2, 10);
  });

  it('z-score segue a fórmula logarítmica quando L = 0', () => {
    const ponto = { x: 0, l: 0, m: 10, s: 0.2 };
    // ln(12/10) / 0,2
    expect(lmsZScore(12, ponto)).toBeCloseTo(Math.log(1.2) / 0.2, 10);
  });

  it('valueAtZ e lmsZScore são inversos dentro de ±3 DP', () => {
    for (const ponto of [
      { x: 0, l: 1, m: 10, s: 0.1 },
      { x: 0, l: 0, m: 10, s: 0.2 },
      { x: 0, l: -0.7, m: 25, s: 0.12 },
    ]) {
      for (const z of [-2.5, -1, 0, 0.5, 2.5]) {
        expect(lmsZScore(valueAtZ(ponto, z), ponto)).toBeCloseTo(z, 8);
      }
    }
  });

  it('acima de +3 DP usa a distância linear ao DP3 (método OMS)', () => {
    const ponto = { x: 0, l: 1, m: 10, s: 0.1 };
    const valor = 16; // raw z = 6
    const sd3 = valueAtZ(ponto, 3);
    const sd2 = valueAtZ(ponto, 2);
    expect(lmsZScore(valor, ponto)).toBeCloseTo(3 + (valor - sd3) / (sd3 - sd2), 10);
  });

  it('abaixo de −3 DP usa a distância linear ao DP−3 (método OMS)', () => {
    const ponto = { x: 0, l: 1, m: 10, s: 0.1 };
    const valor = 5; // raw z = −5
    const sd3 = valueAtZ(ponto, -3);
    const sd2 = valueAtZ(ponto, -2);
    expect(lmsZScore(valor, ponto)).toBeCloseTo(-3 + (valor - sd3) / (sd2 - sd3), 10);
  });
});

describe('LMS — percentil e formatação', () => {
  it.each([
    [0, 50],
    [1.96, 97.5],
    [-1.96, 2.5],
    [1, 84.13],
  ])('percentil de z=%s ≈ %s%%', (z, esperado) => {
    expect(percentileFromZ(z)).toBeCloseTo(esperado, 1);
  });

  it('percentil é simétrico em torno de 50%', () => {
    for (const z of [0.5, 1, 2]) {
      expect(percentileFromZ(z) + percentileFromZ(-z)).toBeCloseTo(100, 6);
    }
  });

  it.each([
    [0.05, '<0,1'],
    [0.1, '0,1'],
    [50, '50,0'],
    [99.95, '>99,9'],
    [99.9, '99,9'],
  ])('formata percentil %s como %s', (valor, esperado) => {
    expect(formatPercentile(valor)).toBe(esperado);
  });

  it.each([
    [0, '0,00'],
    [1.234, '1,23'],
    [-1.5, '−1,50'],
  ])('formata z-score %s como %s', (valor, esperado) => {
    expect(formatZScore(valor)).toBe(esperado);
  });
});

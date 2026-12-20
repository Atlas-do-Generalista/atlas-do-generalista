import { describe, expect, it } from 'vitest';
import {
  calculatePostTest,
  calculatePredictiveValues,
  oddsToProbability,
  probabilityToOdds,
} from '../bayesian/calculator';

/**
 * Oráculos independentes para o motor bayesiano.
 *
 * As expressões esperadas vêm das definições (forma fechada de Bayes e da
 * matriz de confusão), não da implementação.
 */

const PROBABILIDADES = [0.01, 0.05, 0.1, 0.25, 0.5, 0.75, 0.9, 0.99];
const RAZOES = [0.05, 0.1, 0.5, 1, 2, 5, 10, 100];

describe('Oráculos bayesianos', () => {
  it('converte probabilidade em odds e volta (round-trip)', () => {
    for (const p of PROBABILIDADES) {
      expect(oddsToProbability(probabilityToOdds(p))).toBeCloseTo(p, 10);
    }
  });

  it('probabilidade pós-teste = (p0·RV) / (1 − p0 + p0·RV)', () => {
    for (const p0 of PROBABILIDADES) {
      for (const lr of RAZOES) {
        const esperado = (p0 * lr) / (1 - p0 + p0 * lr);
        const resultado = calculatePostTest(p0, lr);
        expect(resultado.isValid).toBe(true);
        expect(resultado.postTestProbability).toBeCloseTo(esperado, 10);
      }
    }
  });

  it('a probabilidade pós-teste é monotônica na razão de verossimilhança', () => {
    let anterior = -1;
    for (const lr of [...RAZOES].sort((a, b) => a - b)) {
      const atual = calculatePostTest(0.2, lr).postTestProbability;
      expect(atual).toBeGreaterThanOrEqual(anterior);
      anterior = atual;
    }
  });

  it('VPP e VPN coincidem com a matriz de confusão', () => {
    for (const sens of [0.5, 0.8, 0.95]) {
      for (const spec of [0.5, 0.8, 0.95]) {
        for (const prev of [0.05, 0.2, 0.5]) {
          const resultado = calculatePredictiveValues(sens, spec, prev);
          const vp = sens * prev;
          const fp = (1 - spec) * (1 - prev);
          const vn = spec * (1 - prev);
          const fn = (1 - sens) * prev;
          expect(resultado.positivePredictiveValue).toBeCloseTo(vp / (vp + fp), 10);
          expect(resultado.negativePredictiveValue).toBeCloseTo(vn / (vn + fn), 10);
          expect(resultado.positiveLikelihoodRatio).toBeCloseTo(sens / (1 - spec), 10);
          expect(resultado.negativeLikelihoodRatio).toBeCloseTo((1 - sens) / spec, 10);
        }
      }
    }
  });
});

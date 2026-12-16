import { describe, expect, it } from 'vitest';
import {
  calculateBmi,
  calculateCorrectedAge,
  calculateHollidaySegar,
  calculatePediatricAge,
  evaluatePediatricRedFlags,
} from '../assessment';

describe('avaliação pediátrica', () => {
  it('calcula idade exata em dias no período neonatal e em anos/meses após 2 anos', () => {
    expect(calculatePediatricAge('2026-12-01', '2026-12-16')).toMatchObject({
      status: 'determined',
      value: { totalDays: 15, display: '15 dias de vida' },
    });
    expect(calculatePediatricAge('2025-01-01', '2026-03-01')).toMatchObject({
      status: 'determined',
      value: { years: 1, months: 2, display: '14 meses' },
    });
    expect(calculatePediatricAge('2020-05-10', '2023-07-12')).toMatchObject({
      status: 'determined',
      value: { years: 3, months: 2, days: 2, display: '3 anos e 2 meses' },
    });
  });

  it('não presume idade diante de datas ausentes, inválidas ou futuras', () => {
    expect(calculatePediatricAge('', '2026-12-16').status).toBe('indeterminate');
    expect(calculatePediatricAge('2026-02-30', '2026-12-16').status).toBe('error');
    expect(calculatePediatricAge('2027-01-01', '2026-12-16').status).toBe('error');
  });

  it('expõe a memória de cálculo da idade corrigida para prematuridade', () => {
    expect(calculateCorrectedAge(60, 32, 3)).toMatchObject({
      status: 'determined',
      value: {
        gestationalAgeAtBirthDays: 227,
        prematurityCorrectionDays: 53,
        correctedAgeDays: 7,
      },
    });
    expect(calculateCorrectedAge(60, 37, 0).status).toBe('error');
    expect(calculateCorrectedAge(60, 0, 0).status).toBe('error');
  });

  it('calcula IMC sem aplicar percentil ou classificação pediátrica', () => {
    expect(calculateBmi(15, 100)).toEqual({ status: 'determined', value: 15 });
    expect(calculateBmi(0, 100).status).toBe('error');
  });

  it('calcula manutenção Holliday-Segar e detalha as faixas de peso', () => {
    expect(calculateHollidaySegar(15)).toMatchObject({
      status: 'determined',
      value: {
        first10KgMlPerDay: 1000,
        next10KgMlPerDay: 250,
        remainingKgMlPerDay: 0,
        totalMlPerDay: 1250,
        hourlyMl: 52.08,
      },
    });
    expect(calculateHollidaySegar(Number.NaN).status).toBe('error');
  });

  it('prioriza sinal de alerta explicitamente presente sem rebaixá-lo por dados faltantes', () => {
    expect(evaluatePediatricRedFlags({
      'respiratory-distress': 'present',
      'suspected-sepsis': 'not-assessed',
    })[0].priority).toBe('critical');
    expect(evaluatePediatricRedFlags({ 'meningeal-signs': 'not-assessed' })[0].title).toBe('Triagem incompleta');
    expect(evaluatePediatricRedFlags({})[0].title).toBe('Triagem incompleta');
    expect(evaluatePediatricRedFlags({ 'meningeal-signs': 'absent' })[0].priority).toBe('informational');
  });
});

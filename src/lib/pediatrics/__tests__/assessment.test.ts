import { describe, expect, it } from 'vitest';
import {
  calculateBmi,
  calculateCorrectedAge,
  calculateHollidaySegar,
  calculatePediatricAge,
  evaluateHollidaySegarApplicability,
  evaluatePediatricRedFlags,
  evaluateUnderFiveFeverAssessment,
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
    expect(calculateBmi(15, 19.9).status).toBe('error');
    expect(calculateBmi(301, 100).status).toBe('error');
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
    expect(calculateHollidaySegar(300)).toMatchObject({
      status: 'determined',
      value: { totalMlPerDay: 2400, remainingKgMlPerDay: 900 },
    });
    expect(calculateHollidaySegar(60)).toMatchObject({
      status: 'determined',
      value: { totalMlPerDay: 2300 },
    });
    expect(calculateHollidaySegar(70)).toMatchObject({
      status: 'determined',
      value: { totalMlPerDay: 2400, remainingKgMlPerDay: 900 },
    });
    expect(calculateHollidaySegar(300.01).status).toBe('error');
    expect(calculateHollidaySegar(Number.MAX_VALUE).status).toBe('error');
  });

  it('limita Holliday-Segar à faixa publicada e exige contexto de aplicação', () => {
    const applicable = {
      unableToReceiveEnteralFluids: true,
      specializedFluidContext: false,
    };
    expect(evaluateHollidaySegarApplicability({
      ageInCompletedMonths: 1,
      ...applicable,
    })).toEqual({ status: 'determined', value: true });
    expect(evaluateHollidaySegarApplicability({
      ageInCompletedMonths: 215,
      ...applicable,
    })).toEqual({ status: 'determined', value: true });
    expect(evaluateHollidaySegarApplicability({
      ageInCompletedMonths: 0,
      ...applicable,
    }).status).toBe('indeterminate');
    expect(evaluateHollidaySegarApplicability({
      ageInCompletedMonths: 216,
      ...applicable,
    }).status).toBe('indeterminate');
    expect(evaluateHollidaySegarApplicability({
      unableToReceiveEnteralFluids: true,
      specializedFluidContext: false,
    }).status).toBe('indeterminate');
  });

  it('não estima manutenção quando a via enteral é possível ou há contexto hídrico especial', () => {
    expect(evaluateHollidaySegarApplicability({
      ageInCompletedMonths: 12,
      unableToReceiveEnteralFluids: false,
      specializedFluidContext: false,
    }).status).toBe('indeterminate');
    expect(evaluateHollidaySegarApplicability({
      ageInCompletedMonths: 12,
      unableToReceiveEnteralFluids: true,
      specializedFluidContext: true,
    }).status).toBe('indeterminate');
  });

  it('aplica critérios NICE de risco febril somente na faixa etária validada e respeita os limites exatos', () => {
    expect(evaluateUnderFiveFeverAssessment({
      ageInCompletedMonths: 2,
      febrileIllness: true,
      temperatureC: 38,
    })).toMatchObject({
      status: 'determined',
      value: [{ priority: 'critical', title: 'Critério de alto risco' }],
    });
    expect(evaluateUnderFiveFeverAssessment({
      ageInCompletedMonths: 3,
      febrileIllness: true,
      temperatureC: 39,
    })).toMatchObject({
      status: 'determined',
      value: [{ priority: 'attention', title: 'Critério de risco intermediário' }],
    });
    expect(evaluateUnderFiveFeverAssessment({
      ageInCompletedMonths: 6,
      febrileIllness: true,
      temperatureC: 38.9,
      respiratoryRate: 50,
    })).toMatchObject({
      status: 'determined',
      value: [{ priority: 'informational', title: 'Avaliação incompleta' }],
    });
    expect(evaluateUnderFiveFeverAssessment({
      ageInCompletedMonths: 6,
      febrileIllness: true,
      temperatureC: 38.9,
      respiratoryRate: 51,
    })).toMatchObject({
      status: 'determined',
      value: [{ priority: 'attention', title: 'Critério de risco intermediário' }],
    });
  });

  it('não presume baixo risco quando os dados estão incompletos nem extrapola os limites NICE', () => {
    expect(evaluateUnderFiveFeverAssessment({
      ageInCompletedMonths: 60,
      febrileIllness: true,
      temperatureC: 39,
    }).status).toBe('indeterminate');
    expect(evaluateUnderFiveFeverAssessment({
      ageInCompletedMonths: 12,
      febrileIllness: false,
      temperatureC: 37,
    }).status).toBe('indeterminate');
    expect(evaluateUnderFiveFeverAssessment({
      ageInCompletedMonths: 12,
      febrileIllness: true,
    })).toMatchObject({
      status: 'determined',
      value: [{ priority: 'informational', title: 'Avaliação incompleta' }],
    });
  });

  it('respeita os limites exatos de frequência cardíaca, SpO₂ e enchimento capilar', () => {
    expect(evaluateUnderFiveFeverAssessment({
      ageInCompletedMonths: 11,
      febrileIllness: true,
      heartRate: 160,
    })).toMatchObject({
      status: 'determined',
      value: [{ priority: 'informational', title: 'Avaliação incompleta' }],
    });
    expect(evaluateUnderFiveFeverAssessment({
      ageInCompletedMonths: 11,
      febrileIllness: true,
      heartRate: 161,
    })).toMatchObject({
      status: 'determined',
      value: [{ priority: 'attention', title: 'Critério de risco intermediário' }],
    });
    expect(evaluateUnderFiveFeverAssessment({
      ageInCompletedMonths: 24,
      febrileIllness: true,
      spo2PercentInRoomAir: 95,
    })).toMatchObject({
      status: 'determined',
      value: [{ priority: 'attention', title: 'Critério de risco intermediário' }],
    });
    expect(evaluateUnderFiveFeverAssessment({
      ageInCompletedMonths: 24,
      febrileIllness: true,
      capillaryRefillSeconds: 2.9,
    })).toMatchObject({
      status: 'determined',
      value: [{ priority: 'informational', title: 'Avaliação incompleta' }],
    });
    expect(evaluateUnderFiveFeverAssessment({
      ageInCompletedMonths: 24,
      febrileIllness: true,
      capillaryRefillSeconds: 3,
    })).toMatchObject({
      status: 'determined',
      value: [{ priority: 'attention', title: 'Critério de risco intermediário' }],
    });
  });

  it('prioriza alto risco, respeita meses completos e rejeita sinais vitais extremos', () => {
    expect(evaluateUnderFiveFeverAssessment({
      ageInCompletedMonths: 18,
      febrileIllness: true,
      temperatureC: 48,
      signs: { 'no-social-response': 'present' },
    })).toMatchObject({
      status: 'determined',
      value: [{ priority: 'critical', title: 'Critério de alto risco' }],
    });
    expect(evaluateUnderFiveFeverAssessment({
      ageInCompletedMonths: 12,
      ageDaysAfterCompletedMonth: 1,
      febrileIllness: true,
      temperatureC: 38,
      respiratoryRate: 41,
    })).toMatchObject({
      status: 'determined',
      value: [{ priority: 'attention', title: 'Critério de risco intermediário' }],
    });
    expect(evaluateUnderFiveFeverAssessment({
      ageInCompletedMonths: 12,
      febrileIllness: true,
      temperatureC: 48,
    }).status).toBe('error');
    expect(evaluateUnderFiveFeverAssessment({
      ageInCompletedMonths: 12,
      febrileIllness: true,
      respiratoryRate: -1,
    }).status).toBe('error');
    expect(evaluateUnderFiveFeverAssessment({
      ageInCompletedMonths: 12,
      ageDaysAfterCompletedMonth: 31,
      febrileIllness: true,
    }).status).toBe('error');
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

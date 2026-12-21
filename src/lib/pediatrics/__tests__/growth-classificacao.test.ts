import { describe, expect, it } from 'vitest';
import { evaluateGrowth } from '../growth/evaluate';
import type { GrowthIndicatorId, GrowthIndicatorResult, GrowthInput } from '../growth/types';
import type { ClinicalResult } from '../assessment';

type Assessment = Extract<ClinicalResult<never>, { status: 'determined' }>;

function indicadores(input: GrowthInput): GrowthIndicatorResult[] {
  const resultado = evaluateGrowth(input);
  expect(resultado.status).toBe('determined');
  if (resultado.status !== 'determined') throw new Error('esperado determinado');
  return (resultado.value as unknown as { indicators: GrowthIndicatorResult[] }).indicators;
}

function classificacao(input: GrowthInput, id: GrowthIndicatorId) {
  return indicadores(input).find((item) => item.indicator === id)?.classification;
}

const LACTENTE_FEMININA = { sex: 'female' as const, ageDays: 365 };

describe('Crescimento pediátrico — classificações por faixa', () => {
  it('peso muito baixo e magreza acentuada abaixo de −3 DP', () => {
    const input = { ...LACTENTE_FEMININA, weightKg: 3, lengthHeightCm: 60 };
    expect(classificacao(input, 'weight-for-age-0-5')).toMatchObject({
      label: 'Peso muito baixo para a idade',
      level: 'critico',
    });
    expect(classificacao(input, 'weight-for-length-0-2')?.label).toBe('Magreza acentuada');
    expect(classificacao(input, 'bmi-for-age-0-5')?.label).toContain('IMC');
  });

  it('peso para idade baixo (entre −3 e −2 DP) é alerta, não crítico', () => {
    const input = { ...LACTENTE_FEMININA, weightKg: 7, lengthHeightCm: 70 };
    const cls = classificacao(input, 'weight-for-age-0-5');
    expect(cls?.level).not.toBe('critico');
    expect(cls?.pendingReview).toBe(true);
  });

  it('excesso de peso eleva peso/estatura e IMC para obesidade/sobrepeso', () => {
    const input = { ...LACTENTE_FEMININA, weightKg: 30, lengthHeightCm: 60 };
    expect(['Obesidade', 'Sobrepeso']).toContain(classificacao(input, 'weight-for-length-0-2')?.label);
    expect(classificacao(input, 'bmi-for-age-0-5')?.label).toBe('Obesidade');
  });

  it('perímetro cefálico extremo é sinalizado nos dois sentidos', () => {
    for (const headCircumferenceCm of [25, 60]) {
      const cls = classificacao({ ...LACTENTE_FEMININA, headCircumferenceCm }, 'head-circumference-for-age-0-5');
      expect(cls?.label).toContain('±3 DP');
      expect(cls?.note ?? '').toMatch(/não é diagnóstico/i);
    }
  });

  it('perímetro cefálico usual não é classificado como alterado', () => {
    const cls = classificacao({ ...LACTENTE_FEMININA, headCircumferenceCm: 45 }, 'head-circumference-for-age-0-5');
    expect(cls?.label).toBe('Sem critério de classificação alterada');
  });

  it.each([
    [10, 'critico', 'Desnutrição aguda grave'],
    [12, 'alerta', 'Desnutrição aguda moderada'],
    [16, 'sem-alteracao-identificada', 'Sem critério'],
  ] as const)('circunferência braquial %s cm → %s', (armCircumferenceCm, level, label) => {
    const cls = classificacao({ ...LACTENTE_FEMININA, armCircumferenceCm }, 'arm-circumference-for-age-3-5');
    expect(cls?.level).toBe(level);
    expect(cls?.label).toContain(label);
  });

  it('abaixo de 6 meses a circunferência braquial não aplica ponto de corte de desnutrição', () => {
    const cls = classificacao(
      { sex: 'female', ageDays: 100, armCircumferenceCm: 10 },
      'arm-circumference-for-age-3-5',
    );
    expect(cls?.label).toContain('Sem ponto de corte');
  });

  it('escolar com baixa estatura e IMC elevado é classificado nas curvas 5–19', () => {
    const input = { sex: 'female' as const, ageDays: 2922, weightKg: 25, lengthHeightCm: 80 };
    expect(classificacao(input, 'height-for-age-5-19')?.label).toBe('Muito baixa estatura para a idade');
    expect(['Obesidade', 'Sobrepeso']).toContain(classificacao(input, 'bmi-for-age-5-19')?.label);
    expect(classificacao(input, 'weight-for-age-5-10')).toBeDefined();
  });

  it('adolescente acima de 10 anos não recebe peso para idade e é avisada', () => {
    const resultado = evaluateGrowth({ sex: 'female', ageDays: 5000, weightKg: 45, lengthHeightCm: 155 });
    expect(resultado.status).toBe('determined');
    if (resultado.status === 'determined') {
      const ids = resultado.value.indicators.map((item) => item.indicator);
      expect(ids).not.toContain('weight-for-age-5-10');
      expect(resultado.value.notes.join(' ')).toContain('não há referência OMS de peso para idade');
    }
  });

  it('rejeita sexo inválido e idade fora da referência', () => {
    expect(evaluateGrowth({ sex: 'x' as never, ageDays: 365 }).status).toBe('error');
    expect(evaluateGrowth({ sex: 'female', ageDays: Number.NaN }).status).toBe('error');
    expect(evaluateGrowth({ sex: 'female', ageDays: 228 * 30.4375 + 1 }).status).toBe('indeterminate');
  });
});

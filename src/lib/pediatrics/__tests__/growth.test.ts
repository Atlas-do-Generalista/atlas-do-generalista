import { describe, expect, it } from 'vitest';
import { evaluateGrowth } from '../growth/evaluate';
import { lmsAt, lmsZScore, percentileFromZ } from '../growth/lms';
import { WHO_2006_WEIGHT_FOR_AGE_BOYS } from '../growth/data/who-2006-weight-for-age';
import { WHO_2006_LENGTH_HEIGHT_FOR_AGE_BOYS } from '../growth/data/who-2006-length-height-for-age';
import { WHO_2007_HEIGHT_FOR_AGE_BOYS } from '../growth/data/who-2007-height-for-age';

describe('núcleo de crescimento pediátrico (OMS LMS)', () => {
  it('encontra a linha LMS exata e interpola entre linhas publicadas', () => {
    const atBirth = lmsAt(WHO_2006_WEIGHT_FOR_AGE_BOYS, 0);
    expect(atBirth).toMatchObject({ l: 0.3487, m: 3.3464, s: 0.14602 });

    const atHalfMonth = lmsAt(WHO_2006_WEIGHT_FOR_AGE_BOYS, 0.5);
    expect(atHalfMonth?.m).toBeGreaterThan(atBirth!.m);
    expect(atHalfMonth?.m).toBeLessThan(lmsAt(WHO_2006_WEIGHT_FOR_AGE_BOYS, 1)!.m);

    expect(lmsAt(WHO_2006_WEIGHT_FOR_AGE_BOYS, -1)).toBeUndefined();
    expect(lmsAt(WHO_2006_WEIGHT_FOR_AGE_BOYS, 61)).toBeUndefined();
  });

  it('calcula z = 0 na mediana e z = 1 no DP1 publicado da OMS', () => {
    const atBirth = lmsAt(WHO_2006_WEIGHT_FOR_AGE_BOYS, 0)!;
    expect(lmsZScore(atBirth.m, atBirth)).toBeCloseTo(0, 10);

    const hfa61 = lmsAt(WHO_2007_HEIGHT_FOR_AGE_BOYS, 61)!;
    expect(hfa61.m).toBeCloseTo(110.2647, 4);
    expect(lmsZScore(114.856, hfa61)).toBeCloseTo(1, 2);
  });

  it('aplica o ajuste de z extremo documentado pela OMS além de ±3 DP', () => {
    const point = lmsAt(WHO_2006_WEIGHT_FOR_AGE_BOYS, 0)!;
    const sd3 = point.m * Math.pow(1 + point.l * point.s * 3, 1 / point.l);
    const sd2 = point.m * Math.pow(1 + point.l * point.s * 2, 1 / point.l);
    const value = sd3 + (sd3 - sd2);
    expect(lmsZScore(value, point)).toBeCloseTo(4, 6);
    expect(lmsZScore(value, point)).toBeGreaterThan(3);
  });

  it('converte z em percentil pela distribuição normal padrão', () => {
    expect(percentileFromZ(0)).toBeCloseTo(50, 5);
    expect(percentileFromZ(-2)).toBeCloseTo(2.28, 2);
    expect(percentileFromZ(2)).toBeCloseTo(97.72, 2);
  });

  it('usa referências distintas por faixa etária sem misturá-las', () => {
    const underFive = evaluateGrowth({ sex: 'male', ageDays: 365, weightKg: 10, lengthHeightCm: 76 });
    expect(underFive.status).toBe('determined');
    if (underFive.status !== 'determined') return;
    expect(new Set(underFive.value.indicators.map((item) => item.reference))).toEqual(new Set(['who-2006']));
    expect(underFive.value.indicators.map((item) => item.indicator)).not.toContain('height-for-age-5-19');

    const overFive = evaluateGrowth({ sex: 'female', ageDays: 8 * 365, weightKg: 25, lengthHeightCm: 125 });
    expect(overFive.status).toBe('determined');
    if (overFive.status !== 'determined') return;
    expect(new Set(overFive.value.indicators.map((item) => item.reference))).toEqual(new Set(['who-2007']));
    expect(overFive.value.indicators.map((item) => item.indicator)).not.toContain('weight-for-age-0-5');
  });

  it('troca comprimento deitado por estatura em pé exatamente aos 24 meses', () => {
    const at23 = evaluateGrowth({ sex: 'male', ageDays: 23 * 30.4375, weightKg: 12, lengthHeightCm: 87 });
    const at24 = evaluateGrowth({ sex: 'male', ageDays: 24 * 30.4375, weightKg: 12, lengthHeightCm: 87 });
    expect(at23.status).toBe('determined');
    expect(at24.status).toBe('determined');
    if (at23.status !== 'determined' || at24.status !== 'determined') return;
    expect(at23.value.indicators.map((item) => item.indicator)).toContain('weight-for-length-0-2');
    expect(at24.value.indicators.map((item) => item.indicator)).toContain('weight-for-height-2-5');
    const hfa24 = at24.value.indicators.find((item) => item.indicator === 'length-height-for-age-0-5');
    expect(hfa24?.lms.m).toBeCloseTo(87.1161, 4);
  });

  it('converte a posição da medida com o ajuste explícito de 0,7 cm', () => {
    const standingAt18m = evaluateGrowth({
      sex: 'female',
      ageDays: 18 * 30.4375,
      lengthHeightCm: 80,
      measurementPosition: 'standing',
    });
    expect(standingAt18m.status).toBe('determined');
    if (standingAt18m.status !== 'determined') return;
    expect(standingAt18m.value.adjustments[0]).toMatchObject({ informedCm: 80, adjustedCm: 80.7 });

    const lyingAt30m = evaluateGrowth({
      sex: 'female',
      ageDays: 30 * 30.4375,
      lengthHeightCm: 90,
      measurementPosition: 'lying',
    });
    expect(lyingAt30m.status).toBe('determined');
    if (lyingAt30m.status !== 'determined') return;
    expect(lyingAt30m.value.adjustments[0]).toMatchObject({ informedCm: 90, adjustedCm: 89.3 });
  });

  it('não presume posição da medida nem normalidade quando o dado falta', () => {
    const unspecified = evaluateGrowth({
      sex: 'male',
      ageDays: 18 * 30.4375,
      lengthHeightCm: 80,
    });
    expect(unspecified.status).toBe('determined');
    if (unspecified.status !== 'determined') return;
    expect(unspecified.value.adjustments).toHaveLength(0);
    expect(unspecified.value.notes.join(' ')).toContain('Posição da medida não informada');

    const withoutHead = evaluateGrowth({ sex: 'male', ageDays: 10, weightKg: 4.5, lengthHeightCm: 55 });
    expect(withoutHead.status).toBe('determined');
    if (withoutHead.status !== 'determined') return;
    expect(withoutHead.value.indicators.map((item) => item.indicator))
      .not.toContain('head-circumference-for-age-0-5');
  });

  it('classifica apenas por critérios documentados e mantém a classificação como pendente de revisão', () => {
    const result = evaluateGrowth({ sex: 'male', ageDays: 12 * 30.4375, weightKg: 5 });
    expect(result.status).toBe('determined');
    if (result.status !== 'determined') return;
    const wfa = result.value.indicators.find((item) => item.indicator === 'weight-for-age-0-5')!;
    expect(wfa.zScore).toBeLessThan(-3);
    expect(wfa.classification).toMatchObject({
      label: 'Peso muito baixo para a idade',
      level: 'critico',
      pendingReview: true,
    });
  });

  it('avalia circunferência braquial somente na faixa publicada e separa z-score de ponto de corte', () => {
    const severe = evaluateGrowth({ sex: 'female', ageDays: 365, armCircumferenceCm: 10.5 });
    expect(severe.status).toBe('determined');
    if (severe.status !== 'determined') return;
    const severeMuac = severe.value.indicators.find((item) => item.indicator === 'arm-circumference-for-age-3-5')!;
    expect(severeMuac.classification).toMatchObject({ level: 'critico', pendingReview: true });
    expect(severeMuac.xUnit).toBe('day');

    const moderate = evaluateGrowth({ sex: 'female', ageDays: 365, armCircumferenceCm: 12 });
    if (moderate.status !== 'determined') return;
    expect(moderate.value.indicators.find((item) => item.indicator === 'arm-circumference-for-age-3-5')!.classification.level).toBe('alerta');

    const youngInfant = evaluateGrowth({ sex: 'male', ageDays: 120, armCircumferenceCm: 12 });
    if (youngInfant.status !== 'determined') return;
    expect(youngInfant.value.indicators.find((item) => item.indicator === 'arm-circumference-for-age-3-5')!.classification.label)
      .toContain('menores de 6 meses');

    const beforeRange = evaluateGrowth({ sex: 'male', ageDays: 80, armCircumferenceCm: 12 });
    if (beforeRange.status !== 'determined') return;
    expect(beforeRange.value.indicators.map((item) => item.indicator)).not.toContain('arm-circumference-for-age-3-5');
  });

  it('não usa medida fora da faixa aceita como se fosse valor clínico', () => {
    const invalidWeight = evaluateGrowth({ sex: 'male', ageDays: 30, weightKg: 0, lengthHeightCm: 54 });
    expect(invalidWeight.status).toBe('determined');
    if (invalidWeight.status !== 'determined') return;
    expect(invalidWeight.value.indicators.map((item) => item.indicator)).not.toContain('weight-for-age-0-5');
    expect(invalidWeight.value.indicators.map((item) => item.indicator)).toContain('length-height-for-age-0-5');
    expect(invalidWeight.value.notes.join(' ')).toContain('Peso (kg) fora da faixa aceita');

    expect(evaluateGrowth({ sex: 'male', ageDays: 30, weightKg: 0 }).status).toBe('indeterminate');
  });

  it('respeita os limites de idade e não extrapola as curvas', () => {
    expect(evaluateGrowth({ sex: 'male', ageDays: 229 * 30.4375, weightKg: 60 }).status).toBe('indeterminate');
    expect(evaluateGrowth({ sex: 'male', ageDays: 30 }).status).toBe('indeterminate');
    expect(evaluateGrowth({ sex: 'male', ageDays: -1 }).status).toBe('error');
  });

  it('mantém tabelas monotônicas, finitas e com M/S positivos', () => {
    for (const table of [WHO_2006_WEIGHT_FOR_AGE_BOYS, WHO_2006_LENGTH_HEIGHT_FOR_AGE_BOYS, WHO_2007_HEIGHT_FOR_AGE_BOYS]) {
      for (let index = 1; index < table.length; index += 1) {
        expect(table[index][0]).toBeGreaterThan(table[index - 1][0]);
      }
      for (const row of table) {
        expect(Number.isFinite(row[1])).toBe(true);
        expect(row[2]).toBeGreaterThan(0);
        expect(row[3]).toBeGreaterThan(0);
      }
    }
  });
});

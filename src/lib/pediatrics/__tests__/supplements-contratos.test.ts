import { describe, expect, it } from 'vitest';
import {
  SUPPLEMENT_PRESENTATIONS,
  SUPPLEMENT_RULES,
  calculateSupplement,
  convertAmountToVolume,
} from '../medication/supplements';

const ferro = SUPPLEMENT_RULES.find((rule) => rule.id === 'ferro-pnsf-6-23-meses')!;
const vitA100k = SUPPLEMENT_RULES.find((rule) => rule.id === 'vitamina-a-pnsva-6-11-meses')!;
const vitA200k = SUPPLEMENT_RULES.find((rule) => rule.id === 'vitamina-a-pnsva-12-59-meses')!;

describe('Suplementação pediátrica — contratos', () => {
  it('rejeita idade inválida ou negativa', () => {
    expect(calculateSupplement(ferro, Number.NaN).status).toBe('error');
    expect(calculateSupplement(ferro, -1).status).toBe('error');
  });

  it('declara fora da faixa sem calcular', () => {
    expect(calculateSupplement(ferro, 5.9).status).toBe('indeterminate');
    expect(calculateSupplement(ferro, 24).status).toBe('indeterminate');
    expect(calculateSupplement(vitA100k, 12).status).toBe('indeterminate');
  });

  it.each([
    [ferro, 6],
    [ferro, 23],
    [vitA100k, 6],
    [vitA100k, 11],
    [vitA200k, 12],
    [vitA200k, 59],
  ] as const)('aceita os limites da faixa (%s meses %s)', (rule, meses) => {
    expect(calculateSupplement(rule, meses).status).toBe('determined');
  });

  it('usa o piso da idade em meses', () => {
    const resultado = calculateSupplement(ferro, 6.9);
    expect(resultado.status).toBe('determined');
    if (resultado.status === 'determined') expect(resultado.value.ageMonthsUsed).toBe(6);
  });

  it('calcula volume mínimo e máximo do ferro na apresentação de 5 mg/mL', () => {
    const resultado = calculateSupplement(ferro, 12, SUPPLEMENT_PRESENTATIONS.ferrousSulfate5mgMl.id);
    expect(resultado.status).toBe('determined');
    if (resultado.status === 'determined') {
      expect(resultado.value.doseText).toBe('10–12,5 mg por dose');
      expect(resultado.value.volumeText).toContain('2–2,5 mL');
      expect(resultado.value.route).toBe('via oral');
    }
  });

  it('calcula volume do ferro na apresentação de 25 mg/mL', () => {
    const resultado = calculateSupplement(ferro, 12, SUPPLEMENT_PRESENTATIONS.ferrousSulfate25mgMl.id);
    expect(resultado.status).toBe('determined');
    if (resultado.status === 'determined') expect(resultado.value.volumeText).toContain('0,4–0,5 mL');
  });

  it('vitamina A em dose única = 1 cápsula', () => {
    const resultado = calculateSupplement(vitA100k, 8);
    expect(resultado.status).toBe('determined');
    if (resultado.status === 'determined') {
      expect(resultado.value.doseText).toBe('100000 UI por dose');
      expect(resultado.value.volumeText).toContain('1 cápsula');
    }
  });

  it('rejeita apresentação inexistente', () => {
    expect(calculateSupplement(ferro, 12, 'nao-existe').status).toBe('error');
  });

  it('rejeita apresentação com unidade incompatível com a dose', () => {
    // Regra em UI com apresentação em mg.
    expect(calculateSupplement(vitA100k, 8, SUPPLEMENT_PRESENTATIONS.ferrousSulfate5mgMl.id).status).toBe('error');
  });

  it('toda regra carrega fonte, alertas e status de revisão explícito', () => {
    for (const rule of SUPPLEMENT_RULES) {
      expect(rule.source.institution).toBeTruthy();
      expect(rule.source.url).toMatch(/^https:\/\//);
      expect(rule.alerts.length).toBeGreaterThan(0);
      expect(rule.reviewStatus).toBe('pendente_revisao');
      expect(rule.presentations.length).toBeGreaterThan(0);
    }
  });

  describe('convertAmountToVolume', () => {
    it('converte quantidade em volume usando a concentração', () => {
      const resultado = convertAmountToVolume(10, 'mg', SUPPLEMENT_PRESENTATIONS.ferrousSulfate5mgMl);
      expect(resultado).toEqual({ status: 'determined', value: { value: 2, unit: 'mL' } });
    });

    it('converte UI em cápsulas', () => {
      const resultado = convertAmountToVolume(200000, 'UI', SUPPLEMENT_PRESENTATIONS.vitaminA200k);
      expect(resultado).toEqual({ status: 'determined', value: { value: 1, unit: 'cápsula' } });
    });

    it('rejeita quantidade não finita ou não positiva', () => {
      expect(convertAmountToVolume(0, 'mg', SUPPLEMENT_PRESENTATIONS.ferrousSulfate5mgMl).status).toBe('error');
      expect(convertAmountToVolume(-1, 'mg', SUPPLEMENT_PRESENTATIONS.ferrousSulfate5mgMl).status).toBe('error');
      expect(convertAmountToVolume(Number.NaN, 'mg', SUPPLEMENT_PRESENTATIONS.ferrousSulfate5mgMl).status).toBe('error');
    });

    it('rejeita unidade incompatível', () => {
      expect(convertAmountToVolume(10, 'UI', SUPPLEMENT_PRESENTATIONS.ferrousSulfate5mgMl).status).toBe('error');
    });

    it('rejeita concentração inválida da apresentação', () => {
      const invalida = { ...SUPPLEMENT_PRESENTATIONS.ferrousSulfate5mgMl, amountPerUnit: 0 };
      expect(convertAmountToVolume(10, 'mg', invalida).status).toBe('error');
    });
  });
});

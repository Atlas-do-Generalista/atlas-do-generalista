import { describe, expect, it } from 'vitest';
import {
  SUPPLEMENT_PRESENTATIONS,
  SUPPLEMENT_RULES,
  calculateSupplement,
  convertAmountToVolume,
} from '../medication/supplements';

const iron = SUPPLEMENT_RULES.find((rule) => rule.id === 'ferro-pnsf-6-23-meses')!;

describe('suplementação pediátrica com fonte brasileira', () => {
  it('exibe dose, apresentação, via e intervalo do ferro em 6–23 meses', () => {
    const result = calculateSupplement(iron, 12, SUPPLEMENT_PRESENTATIONS.ferrousSulfate5mgMl.id);
    expect(result.status).toBe('determined');
    if (result.status !== 'determined') return;
    expect(result.value.doseText).toBe('10–12,5 mg por dose');
    expect(result.value.volumeText).toContain('2–2,5 mL');
    expect(result.value.route).toBe('via oral');
    expect(result.value.interval).toBe('1 vez ao dia');
    expect(result.value.reviewStatus).toBe('pendente_revisao');
    expect(result.value.source.url).toContain('bvsms.saude.gov.br');
    expect(result.value.alerts.join(' ')).toContain('ferro elementar');
  });

  it('calcula o volume para cada concentração disponível', () => {
    const diluted = calculateSupplement(iron, 12, SUPPLEMENT_PRESENTATIONS.ferrousSulfate25mgMl.id);
    expect(diluted.status).toBe('determined');
    if (diluted.status !== 'determined') return;
    expect(diluted.value.volumeText).toContain('0,4–0,5 mL');
  });

  it('não aplica fora da faixa etária do programa', () => {
    expect(calculateSupplement(iron, 5).status).toBe('indeterminate');
    expect(calculateSupplement(iron, 24).status).toBe('indeterminate');
  });

  it('recusa apresentação desconhecida ou incompatível', () => {
    expect(calculateSupplement(iron, 12, 'inexistente').status).toBe('error');
    expect(calculateSupplement(iron, 12, SUPPLEMENT_PRESENTATIONS.vitaminA100k.id).status).toBe('error');
  });

  it('mantém a vitamina A separada por faixa e intervalo', () => {
    const infant = SUPPLEMENT_RULES.find((rule) => rule.id === 'vitamina-a-pnsva-6-11-meses')!;
    const child = SUPPLEMENT_RULES.find((rule) => rule.id === 'vitamina-a-pnsva-12-59-meses')!;
    const infantResult = calculateSupplement(infant, 8);
    const childResult = calculateSupplement(child, 24);
    expect(infantResult.status).toBe('determined');
    expect(childResult.status).toBe('determined');
    if (infantResult.status !== 'determined' || childResult.status !== 'determined') return;
    expect(infantResult.value.doseText).toBe('100000 UI por dose');
    expect(infantResult.value.volumeText).toContain('1 cápsula');
    expect(childResult.value.doseText).toBe('200000 UI por dose');
    expect(childResult.value.interval).toBe('1 vez a cada 6 meses');
  });

  it('converte quantidade em volume apenas com unidade compatível', () => {
    expect(convertAmountToVolume(10, 'mg', SUPPLEMENT_PRESENTATIONS.ferrousSulfate5mgMl)).toEqual({
      status: 'determined',
      value: { value: 2, unit: 'mL' },
    });
    expect(convertAmountToVolume(10, 'UI', SUPPLEMENT_PRESENTATIONS.ferrousSulfate5mgMl).status).toBe('error');
    expect(convertAmountToVolume(0, 'mg', SUPPLEMENT_PRESENTATIONS.ferrousSulfate5mgMl).status).toBe('error');
    expect(convertAmountToVolume(Number.NaN, 'mg', SUPPLEMENT_PRESENTATIONS.ferrousSulfate5mgMl).status).toBe('error');
  });
});

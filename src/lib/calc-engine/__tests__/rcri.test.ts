import { describe, expect, it } from 'vitest';
import { rcri } from '../calculadoras/rcri';

const BASE = {
  creatinina: 1,
  rcri_cirurgia_alto_risco: false,
  rcri_doenca_isquemica: false,
  rcri_insuficiencia_cardiaca: false,
  rcri_doenca_cerebrovascular: false,
  rcri_diabetes_insulina: false,
};

describe('RCRI', () => {
  it.each([
    [0, 'I', 'normal'],
    [1, 'II', 'atencao'],
    [2, 'III', 'alerta'],
    [3, 'IV', 'critico'],
    [5, 'IV', 'critico'],
  ] as const)('%s critérios → classe %s', (quantidade, classe, gravidade) => {
    const criterios = [
      'rcri_cirurgia_alto_risco',
      'rcri_doenca_isquemica',
      'rcri_insuficiencia_cardiaca',
      'rcri_doenca_cerebrovascular',
      'rcri_diabetes_insulina',
    ] as const;
    const dados: Record<string, unknown> = { ...BASE };
    criterios.slice(0, quantidade).forEach((campo) => (dados[campo] = true));
    const resultado = rcri.calcular(dados as never);
    expect(resultado.valor).toBe(quantidade);
    expect(resultado.resumo).toContain(`classe histórica ${classe}`);
    expect(resultado.nivelGravidade).toBe(gravidade);
  });

  it('todos os critérios, incluindo creatinina, chegam a 6 pontos', () => {
    const todos = {
      creatinina: 2,
      rcri_cirurgia_alto_risco: true,
      rcri_doenca_isquemica: true,
      rcri_insuficiencia_cardiaca: true,
      rcri_doenca_cerebrovascular: true,
      rcri_diabetes_insulina: true,
    };
    expect(rcri.calcular(todos).valor).toBe(6);
  });

  it('creatinina ≥2,0 mg/dL conta como critério (2,0 inclusive)', () => {
    expect(rcri.calcular({ ...BASE, creatinina: 2.0 }).valor).toBe(1);
    expect(rcri.calcular({ ...BASE, creatinina: 1.99 }).valor).toBe(0);
  });

  it('booleano falso ou ausente não pontua', () => {
    expect(rcri.calcular({ creatinina: 1 }).valor).toBe(0);
    expect(rcri.calcular({ ...BASE, rcri_doenca_isquemica: false }).valor).toBe(0);
  });

  it('interpretar distingue as quatro classes', () => {
    const textos = [0, 1, 2, 4].map((valor) =>
      rcri.interpretar?.({ valor, resumo: '', detalhamento: [] }) ?? '',
    );
    expect(textos[0]).toContain('Classe I');
    expect(textos[1]).toContain('Classe II');
    expect(textos[2]).toContain('Classe III');
    expect(textos[3]).toContain('Classe IV');
    expect(textos[3]).toContain('Alto risco');
  });

  it('validar rejeita creatinina inválida e booleanos não booleanos', () => {
    expect(rcri.validar?.({}) ?? []).not.toEqual([]);
    expect(rcri.validar?.({ creatinina: Number.NaN }) ?? []).not.toEqual([]);
    expect(rcri.validar?.({ creatinina: -1 }) ?? []).not.toEqual([]);
    expect(rcri.validar?.({ creatinina: 1, rcri_doenca_isquemica: 'sim' as never }) ?? []).not.toEqual([]);
    expect(rcri.validar?.(BASE) ?? []).toEqual([]);
  });
});

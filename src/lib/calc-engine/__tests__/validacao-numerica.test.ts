import { describe, expect, it } from 'vitest';
import { registry } from '../registry';
import type { Calculadora } from '../types';

function find(id: string): Calculadora {
  const calc = registry.find((entry) => entry.id === id);
  expect(calc, `Calculadora ${id} não encontrada no registry`).toBeDefined();
  return calc!;
}

describe('Contratos numéricos dos validadores (AUD-04)', () => {
  // `undefined <= 0` é falso em JS: validações baseadas apenas em comparação
  // aceitavam campo ausente. O contrato deve rejeitar ausência, NaN e Infinity.
  const casos: Array<[string, Record<string, unknown>]> = [
    ['delta-gap', { sodio: undefined, cloro: 100, hco3: 24, albumina: 4 }],
    ['fena', { sodio: undefined, creatinina: 1, sodio_urinario: 40, creatinina_urinaria: 100 }],
    ['fe-ureia', { ureia: undefined, creatinina: 1, ureia_urinaria: 300, creatinina_urinaria: 100 }],
    ['albi', { bilirrubina: undefined, albumina: 4 }],
    ['anion-gap-albumina', { sodio: 140, cloro: undefined, hco3: 24, albumina: 4 }],
    ['child-pugh', { bilirrubina: 1, albumina: undefined, inr: 1.2 }],
  ];

  it.each(casos)('%s rejeita entrada obrigatória ausente', (id, dados) => {
    const calc = find(id);
    const erros = calc.validar?.(dados as never) ?? [];
    expect(erros.length).toBeGreaterThan(0);
  });

  it.each(casos)('%s rejeita NaN na entrada obrigatória', (id, dados) => {
    const calc = find(id);
    const primeiroCampo = Object.keys(dados)[0];
    const erros = calc.validar?.({ ...dados, [primeiroCampo]: Number.NaN } as never) ?? [];
    expect(erros.length).toBeGreaterThan(0);
  });

  it('aceita valores válidos (inclusive zero onde o domínio permite)', () => {
    expect(find('delta-gap').validar?.({ sodio: 140, cloro: 100, hco3: 24, albumina: 4 }) ?? []).toEqual([]);
    expect(find('fena').validar?.({ sodio: 140, creatinina: 1, sodio_urinario: 0, creatinina_urinaria: 100 }) ?? []).toEqual([]);
    expect(find('child-pugh').validar?.({ bilirrubina: 0, albumina: 4, inr: 1.2 }) ?? []).toEqual([]);
  });
});

describe('Altura nos cálculos antropométricos (AUD-05)', () => {
  it('peso ideal rejeita altura ausente ou implausível', () => {
    const calc = find('peso-ideal');
    expect(calc.validar?.({ sexo: 'masculino' } as never) ?? []).not.toEqual([]);
    expect(calc.validar?.({ sexo: 'masculino', altura: 60 } as never) ?? []).not.toEqual([]);
    expect(calc.validar?.({ sexo: 'masculino', altura: 400 } as never) ?? []).not.toEqual([]);
    expect(calc.validar?.({ sexo: 'masculino', altura: 175 } as never) ?? []).toEqual([]);
  });

  it('peso predito rejeita altura ausente ou implausível', () => {
    const calc = find('peso-predito');
    expect(calc.validar?.({ sexo: 'masculino' } as never) ?? []).not.toEqual([]);
    expect(calc.validar?.({ sexo: 'masculino', altura: 60 } as never) ?? []).not.toEqual([]);
    expect(calc.validar?.({ sexo: 'masculino', altura: 175 } as never) ?? []).toEqual([]);
  });

  it('peso ideal abaixo de 152,4 cm emite aviso explícito de limitação', () => {
    const resultado = find('peso-ideal').calcular({ sexo: 'feminino', altura: 145 });
    expect(resultado.avisos?.some((aviso) => aviso.includes('152,4'))).toBe(true);
  });

  it('peso predito abaixo de 152,4 cm emite aviso explícito de limitação', () => {
    const resultado = find('peso-predito').calcular({ sexo: 'feminino', altura: 145 });
    expect(resultado.avisos?.some((aviso) => aviso.includes('152,4'))).toBe(true);
  });

  it('peso predito em altura usual calcula o PBW esperado (ARDSNet)', () => {
    // Homem 175 cm: 50 + 0,91 × (175 − 152,4) = 70,6 kg
    const resultado = find('peso-predito').calcular({ sexo: 'masculino', altura: 175 });
    expect(resultado.valor).toBeCloseTo(70.6, 1);
  });
});

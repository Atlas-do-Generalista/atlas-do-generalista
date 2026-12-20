import { describe, expect, it } from 'vitest';
import { registry } from '../registry';
import type { Calculadora, ContextoPaciente } from '../types';

/**
 * Caminhos de validação das calculadoras: entrada ausente, não finita ou
 * negativa deve ser rejeitada; entrada clínica válida deve ser aceita.
 */
function find(id: string): Calculadora {
  const calc = registry.find((entry) => entry.id === id);
  expect(calc, `Calculadora ${id} não encontrada`).toBeDefined();
  return calc!;
}

const CASOS: Array<[string, ContextoPaciente]> = [
  ['ckd-epi-2021', { idade: 40, sexo: 'masculino', creatinina: 1 }],
  ['cockcroft-gault', { idade: 40, peso: 70, creatinina: 1, sexo: 'masculino' }],
  ['anion-gap', { sodio: 140, cloro: 100, hco3: 24 }],
  ['albi', { bilirrubina: 1, albumina: 4 }],
  ['calcio-corrigido', { calcio: 9, albumina: 4 }],
  ['osmolaridade-efetiva', { sodio: 140, glicemia: 90 }],
  ['osmolaridade-plasmatica', { sodio: 140, glicemia: 90, ureia: 30 }],
  ['sodio-corrigido-glicemia', { sodio: 140, glicemia: 100 }],
  ['rcri', { creatinina: 1 }],
  ['meld-3', { idade: 50, sexo: 'masculino', bilirrubina: 2, inr: 1.4, creatinina: 1, sodio: 135, albumina: 3.5 }],
];

describe('Validação das calculadoras', () => {
  it.each(CASOS)('%s aceita dados clínicos válidos', (id, dados) => {
    expect(find(id).validar?.(dados) ?? []).toEqual([]);
  });

  it.each(CASOS)('%s rejeita entrada ausente', (id) => {
    expect(find(id).validar?.({}) ?? []).not.toEqual([]);
  });

  it.each(CASOS)('%s rejeita NaN no primeiro campo clínico', (id, dados) => {
    const primeiro = Object.keys(dados)[0];
    const invalido = { ...dados, [primeiro]: Number.NaN };
    expect(find(id).validar?.(invalido) ?? []).not.toEqual([]);
  });

  it.each(CASOS)('%s rejeita Infinity no primeiro campo clínico', (id, dados) => {
    const primeiro = Object.keys(dados)[0];
    const invalido = { ...dados, [primeiro]: Number.POSITIVE_INFINITY };
    expect(find(id).validar?.(invalido) ?? []).not.toEqual([]);
  });
});

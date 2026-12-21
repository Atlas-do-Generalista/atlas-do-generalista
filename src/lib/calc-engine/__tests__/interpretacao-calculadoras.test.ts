import { describe, expect, it } from 'vitest';
import { registry } from '../registry';
import type { Calculadora, ContextoPaciente } from '../types';

/**
 * Contratos de apresentação e validação: toda calculadora com `interpretar`
 * deve produzir texto não vazio para um resultado válido, e `validar` deve
 * aceitar dados clínicos válidos e rejeitar a ausência de dados.
 */
function find(id: string): Calculadora {
  const calc = registry.find((entry) => entry.id === id);
  expect(calc, `Calculadora ${id} não encontrada`).toBeDefined();
  return calc!;
}

const CASOS: Array<[string, ContextoPaciente]> = [
  ['albi', { bilirrubina: 1, albumina: 4 }],
  ['sodio-corrigido-glicemia', { sodio: 140, glicemia: 100 }],
  ['osmolaridade-efetiva', { sodio: 140, glicemia: 90 }],
  ['osmolaridade-plasmatica', { sodio: 140, glicemia: 90, ureia: 30 }],
  ['fena', { sodio: 140, creatinina: 1, sodio_urinario: 40, creatinina_urinaria: 100 }],
  ['fe-ureia', { ureia: 40, creatinina: 1, ureia_urinaria: 400, creatinina_urinaria: 100 }],
  ['meld-3', { idade: 50, sexo: 'masculino', bilirrubina: 2, inr: 1.4, creatinina: 1, sodio: 135, albumina: 3.5 }],
  ['calcio-corrigido', { calcio: 9, albumina: 4 }],
  ['delta-gap', { sodio: 140, cloro: 100, hco3: 24, albumina: 4 }],
];

describe('Interpretação das calculadoras', () => {
  it.each(CASOS)('%s produz interpretação não vazia', (id, dados) => {
    const calc = find(id);
    const resultado = calc.calcular(dados);
    expect(Number.isFinite(resultado.valor)).toBe(true);
    expect(calc.interpretar).toBeDefined();
    const texto = calc.interpretar?.(resultado) ?? '';
    expect(texto.trim().length).toBeGreaterThan(0);
    expect(texto).not.toMatch(/undefined|NaN/);
  });

  it.each(CASOS)('%s valida dados clínicos válidos', (id, dados) => {
    expect(find(id).validar?.(dados) ?? []).toEqual([]);
  });

  it.each(CASOS)('%s rejeita entrada ausente', (id) => {
    expect(find(id).validar?.({}) ?? []).not.toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { registry } from '../registry';
import type { Calculadora } from '../types';

/**
 * Oráculo independente do APACHE II.
 *
 * Pontuação implementada a partir da tabela publicada por
 * Knaus WA et al. Crit Care Med. 1985;13(10):818-829, e não do código.
 */

function find(id: string): Calculadora {
  const calc = registry.find((entry) => entry.id === id);
  expect(calc, `Calculadora ${id} não encontrada`).toBeDefined();
  return calc!;
}

type Banda = [number | null, number | null, number];
function pontuar(x: number, bandas: Banda[]): number {
  for (const [min, max, pontos] of bandas) {
    if ((min === null || x >= min) && (max === null || x <= max)) return pontos;
  }
  throw new Error(`fora das bandas: ${x}`);
}

interface ApacheInput {
  idade: number; temp: number; pas: number; pad: number; fc: number; fr: number;
  pao2: number; ph: number; na: number; k: number; cr: number; hct: number; wbc: number;
  gcs: number; ir: boolean; cronico: boolean; eletivo: boolean;
}

function apache2Esperado(v: ApacheInput): number {
  const temp = pontuar(v.temp, [[null, 29.9, 4], [30, 31.9, 3], [32, 33.9, 2], [34, 35.9, 1], [36, 38.4, 0], [38.5, 38.9, 1], [39, 40.9, 3], [41, null, 4]]);
  const map = (v.pas + 2 * v.pad) / 3;
  const mapPts = pontuar(map, [[null, 49, 4], [50, 69, 2], [70, 109, 0], [110, 129, 2], [130, 159, 3], [160, null, 4]]);
  const fc = pontuar(v.fc, [[null, 39, 4], [40, 54, 3], [55, 69, 2], [70, 109, 0], [110, 139, 2], [140, 179, 3], [180, null, 4]]);
  const fr = pontuar(v.fr, [[null, 5, 4], [6, 9, 2], [10, 11, 1], [12, 24, 0], [25, 34, 1], [35, 49, 3], [50, null, 4]]);
  const o2 = pontuar(v.pao2, [[null, 54, 4], [55, 60, 3], [61, 70, 1], [71, null, 0]]);
  const ph = pontuar(v.ph, [[null, 7.14, 4], [7.15, 7.24, 3], [7.25, 7.32, 2], [7.33, 7.49, 0], [7.5, 7.59, 1], [7.6, 7.69, 3], [7.7, null, 4]]);
  const na = pontuar(v.na, [[null, 110, 4], [111, 119, 3], [120, 129, 2], [130, 149, 0], [150, 154, 1], [155, 159, 2], [160, 179, 3], [180, null, 4]]);
  const k = pontuar(v.k, [[null, 1.9, 4], [2, 2.4, 3], [2.5, 2.9, 2], [3, 3.4, 1], [3.5, 5.4, 0], [5.5, 5.9, 1], [6, 6.9, 3], [7, null, 4]]);
  const crBase = pontuar(v.cr, [[null, 0.5, 2], [0.6, 1.4, 0], [1.5, 1.9, 2], [2, 3.4, 3], [3.5, null, 4]]);
  const cr = v.ir ? crBase * 2 : crBase;
  const hct = pontuar(v.hct, [[null, 19.9, 4], [20, 29.9, 1], [30, 45.9, 0], [46, 49.9, 1], [50, 59.9, 2], [60, null, 4]]);
  const wbc = pontuar(v.wbc, [[null, 0.9, 4], [1, 2.9, 1], [3, 14.9, 0], [15, 19.9, 1], [20, 39.9, 2], [40, null, 4]]);
  const gcs = 15 - v.gcs;
  const idade = v.idade < 45 ? 0 : v.idade < 55 ? 2 : v.idade < 65 ? 3 : v.idade < 75 ? 5 : 6;
  const cronico = !v.cronico ? 0 : v.eletivo ? 2 : 5;

  return temp + mapPts + fc + fr + o2 + ph + na + k + cr + hct + wbc + gcs + idade + cronico;
}

function comoEntrada(v: ApacheInput) {
  return {
    idade: v.idade,
    temperatura: v.temp,
    pas: v.pas,
    pad: v.pad,
    fc: v.fc,
    fr: v.fr,
    fio2: 0.21,
    pao2: v.pao2,
    ph: v.ph,
    sodio: v.na,
    potassio: v.k,
    creatinina: v.cr,
    hematocrito: v.hct,
    leucocitos: v.wbc,
    gcs: v.gcs,
    ira_atual: v.ir,
    insuficiencia_organica_grave_imunossupressao: v.cronico,
    tipo_admissao: v.eletivo ? ('pos_operatorio_eletivo' as const) : ('clinica' as const),
  };
}

const NORMAL: ApacheInput = {
  idade: 40, temp: 37, pas: 120, pad: 80, fc: 80, fr: 16, pao2: 90, ph: 7.4,
  na: 140, k: 4, cr: 1, hct: 40, wbc: 8, gcs: 15, ir: false, cronico: false, eletivo: false,
};

describe('Oráculo do APACHE II', () => {
  it('paciente sem alterações = 0 pontos', () => {
    const { valor } = find('apache-ii').calcular(comoEntrada(NORMAL));
    expect(valor).toBe(apache2Esperado(NORMAL));
    expect(valor).toBe(0);
  });

  it.each([
    { ...NORMAL, temp: 42, pas: 60, pad: 30, fc: 190, fr: 5, pao2: 50, ph: 7.0, na: 105, k: 7.5, cr: 4, hct: 15, wbc: 0.5, gcs: 3, cronico: true },
    { ...NORMAL, idade: 80, temp: 35, pas: 140, pad: 90, fc: 120, fr: 30, pao2: 60, ph: 7.55, na: 150, k: 3.2, cr: 1.8, hct: 50, wbc: 18, gcs: 10 },
    { ...NORMAL, idade: 58, temp: 39.5, pas: 100, pad: 60, fc: 130, fr: 28, pao2: 65, ph: 7.30, na: 128, k: 6.2, cr: 2.5, hct: 28, wbc: 22, gcs: 12, ir: true },
    { ...NORMAL, idade: 70, temp: 38.6, pas: 90, pad: 50, fc: 50, fr: 10, pao2: 58, ph: 7.52, na: 132, k: 3.0, cr: 0.4, hct: 47, wbc: 2, gcs: 14, eletivo: true },
    // Regressão: bandas corrigidas contra a Tabela 1 de Knaus 1985.
    { ...NORMAL, wbc: 25 },
    { ...NORMAL, hct: 25 },
    { ...NORMAL, k: 2.2 },
  ])('confere com a tabela publicada: %o', (cenario) => {
    const { valor } = find('apache-ii').calcular(comoEntrada(cenario));
    expect(valor).toBe(apache2Esperado(cenario));
  });
});

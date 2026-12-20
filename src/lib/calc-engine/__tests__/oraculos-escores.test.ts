import { describe, expect, it } from 'vitest';
import { registry } from '../registry';
import type { Calculadora } from '../types';

/**
 * Oráculos independentes para escores clínicos.
 *
 * As fórmulas esperadas vêm das publicações originais, não da implementação.
 */

function find(id: string): Calculadora {
  const calc = registry.find((entry) => entry.id === id);
  expect(calc, `Calculadora ${id} não encontrada`).toBeDefined();
  return calc!;
}

/** CKD-EPI 2021 baseada em creatinina (Inker et al., NEJM 2021). */
function ckdEpi2021(creatinina: number, idade: number, feminino: boolean): number {
  const kappa = feminino ? 0.7 : 0.9;
  const alpha = feminino ? -0.241 : -0.302;
  const ratio = creatinina / kappa;
  return (
    142 *
    Math.min(ratio, 1) ** alpha *
    Math.max(ratio, 1) ** -1.2 *
    0.9938 ** idade *
    (feminino ? 1.012 : 1)
  );
}

describe('Oráculos de escores clínicos', () => {
  it.each([
    [1.0, 40, false],
    [1.2, 65, true],
    [2.5, 70, false],
    [0.6, 30, true],
  ])('CKD-EPI 2021: creatinina %s, idade %s, feminino=%s', (creatinina, idade, feminino) => {
    const { valor } = find('ckd-epi-2021').calcular({
      creatinina,
      idade,
      sexo: feminino ? 'feminino' : 'masculino',
    });
    expect(valor).toBeCloseTo(ckdEpi2021(creatinina, idade, feminino), 1);
  });

  // Critérios publicados do Padua: câncer 3, TEV prévio 3, mobilidade 3,
  // trombofilia 3, trauma/cirurgia 2, idade ≥70, IC/IR, IAM/AVC, infecção,
  // hormonal e IMC ≥30 valem 1 cada.
  const paduaBase = {
    idade: 40,
    peso: 70,
    altura: 170,
    padua_cancer_ativo: false,
    padua_teve_vte: false,
    padua_mobilidade_reduzida: false,
    padua_trombofilia: false,
    padua_trauma_cirurgia: false,
    padua_insuficiencia_cardio_respiratoria: false,
    padua_iam_avc: false,
    padua_infeccao_reumatologica: false,
    padua_terapia_hormonal: false,
  };

  it('Padua: sem critérios = 0 pontos', () => {
    const { valor } = find('padua').calcular(paduaBase);
    expect(valor).toBe(0);
  });

  it('Padua: câncer + TEV prévio + mobilidade reduzida = 9 pontos', () => {
    const { valor } = find('padua').calcular({
      ...paduaBase,
      padua_cancer_ativo: true,
      padua_teve_vte: true,
      padua_mobilidade_reduzida: true,
    });
    expect(valor).toBe(9);
  });

  it('Padua: idade ≥70 e IMC ≥30 somam 2 pontos', () => {
    // 100 kg / 1,70 m² = 34,6 kg/m²
    const { valor } = find('padua').calcular({ ...paduaBase, idade: 70, peso: 100 });
    expect(valor).toBe(2);
  });

  // Child-Pugh (Pugh 1973): bilirrubina, albumina, INR, ascite, encefalopatia
  // pontuam 1-3 cada; A 5-6, B 7-9, C 10-15.
  it('Child-Pugh: valores mínimos = 5 pontos (classe A)', () => {
    const { valor } = find('child-pugh').calcular({
      bilirrubina: 1,
      albumina: 4,
      inr: 1.2,
      ascite: 'nenhuma',
      encefalopatia_hepatica: 'nenhuma',
    });
    expect(valor).toBe(5);
  });

  it('Child-Pugh: valores máximos = 15 pontos (classe C)', () => {
    const { valor } = find('child-pugh').calcular({
      bilirrubina: 4,
      albumina: 2.5,
      inr: 2.5,
      ascite: 'grave_refrataria',
      encefalopatia_hepatica: 'grau_3_4',
    });
    expect(valor).toBe(15);
  });

  it('Child-Pugh: combinação intermediária = 8 pontos (classe B)', () => {
    const { valor } = find('child-pugh').calcular({
      bilirrubina: 2.5,
      albumina: 3.0,
      inr: 1.2,
      ascite: 'leve_moderada_responsiva',
      encefalopatia_hepatica: 'nenhuma',
    });
    expect(valor).toBe(8);
  });
});

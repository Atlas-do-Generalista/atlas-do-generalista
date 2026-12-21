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

  // NEWS2 (Royal College of Physicians, 2017), SpO2 escala 1.
  function news2Esperado(v: {
    fr: number; spo2: number; pas: number; fc: number; temperatura: number;
    consciencia: 'alerta' | 'confusao' | 'rebaixamento'; o2: boolean;
  }): number {
    const ponto = (x: number, faixas: Array<[number | null, number | null, number]>) => {
      for (const [min, max, pontos] of faixas) {
        if ((min === null || x >= min) && (max === null || x <= max)) return pontos;
      }
      throw new Error(`valor fora das faixas: ${x}`);
    };
    const fr = ponto(v.fr, [[null, 8, 3], [9, 11, 1], [12, 20, 0], [21, 24, 2], [25, null, 3]]);
    const spo2 = ponto(v.spo2, [[null, 91, 3], [92, 93, 2], [94, 95, 1], [96, null, 0]]);
    const pas = ponto(v.pas, [[null, 90, 3], [91, 100, 2], [101, 110, 1], [111, 219, 0], [220, null, 3]]);
    const fc = ponto(v.fc, [[null, 40, 3], [41, 50, 1], [51, 90, 0], [91, 110, 1], [111, 130, 2], [131, null, 3]]);
    const temp = ponto(v.temperatura, [[null, 35, 3], [35.1, 36, 1], [36.1, 38, 0], [38.1, 39, 1], [39.1, null, 2]]);
    const consciencia = v.consciencia === 'alerta' ? 0 : 3;
    return fr + spo2 + pas + fc + temp + consciencia + (v.o2 ? 2 : 0);
  }

  it.each([
    { fr: 16, spo2: 98, pas: 130, fc: 70, temperatura: 37, consciencia: 'alerta' as const, o2: false },
    { fr: 30, spo2: 90, pas: 85, fc: 140, temperatura: 35, consciencia: 'confusao' as const, o2: true },
    { fr: 10, spo2: 95, pas: 105, fc: 100, temperatura: 38.5, consciencia: 'alerta' as const, o2: false },
    { fr: 22, spo2: 93, pas: 95, fc: 120, temperatura: 40, consciencia: 'rebaixamento' as const, o2: true },
  ])('NEWS2 confere com a tabela publicada: %o', (cenario) => {
    const { valor } = find('news2').calcular({
      fr: cenario.fr,
      spo2: cenario.spo2,
      pas: cenario.pas,
      fc: cenario.fc,
      temperatura: cenario.temperatura,
      consciencia: cenario.consciencia,
      o2_suplementar: cenario.o2,
    });
    expect(valor).toBe(news2Esperado(cenario));
  });

  // MELD 3.0 (Kim WR et al., Gastroenterology 2021, fórmula publicada).
  function meld3Esperado(v: {
    sexo: 'feminino' | 'masculino';
    bilirrubina: number;
    inr: number;
    creatinina: number;
    sodio: number;
    albumina: number;
    dialise?: boolean;
  }): number {
    const bili = Math.max(1, v.bilirrubina);
    const inr = Math.max(1, v.inr);
    const cr = v.dialise ? 3 : Math.min(3, Math.max(1, v.creatinina));
    const na = Math.min(137, Math.max(125, v.sodio));
    const alb = Math.min(3.5, Math.max(1.5, v.albumina));
    return (
      1.33 * (v.sexo === 'feminino' ? 1 : 0) +
      4.56 * Math.log(bili) +
      0.82 * (137 - na) -
      0.24 * (137 - na) * Math.log(bili) +
      9.09 * Math.log(inr) +
      11.14 * Math.log(cr) +
      1.85 * (3.5 - alb) -
      1.83 * (3.5 - alb) * Math.log(cr) +
      6
    );
  }

  it.each([
    { sexo: 'masculino' as const, bilirrubina: 2.5, inr: 1.5, creatinina: 1.5, sodio: 131, albumina: 3.5 },
    { sexo: 'feminino' as const, bilirrubina: 2.5, inr: 1.5, creatinina: 1.5, sodio: 131, albumina: 3.5 },
    { sexo: 'masculino' as const, bilirrubina: 6, inr: 1.5, creatinina: 1.5, sodio: 131, albumina: 2.2 },
    { sexo: 'feminino' as const, bilirrubina: 12, inr: 2.2, creatinina: 2.8, sodio: 128, albumina: 2 },
  ])('MELD 3.0 confere com a fórmula publicada: %o', (cenario) => {
    const { valor } = find('meld-3').calcular({ ...cenario, idade: 55 });
    expect(valor).toBeCloseTo(meld3Esperado(cenario), 0);
  });

  it('MELD 3.0 aplica os limites publicados de creatinina, sódio e albumina', () => {
    const base = { sexo: 'masculino' as const, bilirrubina: 3, inr: 1.4, idade: 55 };
    const limitado = find('meld-3').calcular({ ...base, creatinina: 4, sodio: 120, albumina: 4 });
    const noLimite = find('meld-3').calcular({ ...base, creatinina: 3, sodio: 125, albumina: 3.5 });
    expect(limitado.valor).toBeCloseTo(noLimite.valor, 5);
  });

  // KDIGO 2024: G1 >=90, G2 60-89, G3a 45-59, G3b 30-44, G4 15-29, G5 <15.
  function estagioKdigo(egfr: number): string {
    if (egfr >= 90) return 'G1';
    if (egfr >= 60) return 'G2';
    if (egfr >= 45) return 'G3a';
    if (egfr >= 30) return 'G3b';
    if (egfr >= 15) return 'G4';
    return 'G5';
  }

  it.each([
    [0.5, 30, true],
    [0.9, 60, false],
    [1.2, 70, true],
    [3.0, 75, true],
    [6.0, 80, false],
  ])('CKD-EPI classifica estágio KDIGO (Cr %s, idade %s, feminino=%s)', (creatinina, idade, feminino) => {
    const resultado = find('ckd-epi-2021').calcular({ creatinina, idade, sexo: feminino ? 'feminino' : 'masculino' });
    const esperado = estagioKdigo(ckdEpi2021(creatinina, idade, feminino));
    expect(resultado.resumo).toContain(esperado);
  });
});

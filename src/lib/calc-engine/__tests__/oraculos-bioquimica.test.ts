import { describe, expect, it } from 'vitest';
import { registry } from '../registry';
import type { Calculadora } from '../types';

/**
 * Oráculos independentes de calculadoras bioquímicas.
 * As expressões vêm das publicações/definições, não da implementação.
 */
function find(id: string): Calculadora {
  const calc = registry.find((entry) => entry.id === id);
  expect(calc, `Calculadora ${id} não encontrada`).toBeDefined();
  return calc!;
}

describe('Oráculos bioquímicos', () => {
  it.each([
    [140, 90, 2 * 140 + 90 / 18],
    [150, 90, 2 * 150 + 90 / 18],
    [165, 360, 2 * 165 + 360 / 18],
    [120, 90, 2 * 120 + 90 / 18],
  ])('osmolaridade efetiva = 2Na + Gli/18 (Na %s, Gli %s)', (na, gli, esperado) => {
    expect(find('osmolaridade-efetiva').calcular({ sodio: na, glicemia: gli }).valor).toBeCloseTo(esperado, 1);
  });

  it.each([
    [140, 90, 30],
    [150, 90, 30],
    [165, 360, 60],
    [120, 90, 30],
  ])('osmolaridade plasmática = 2Na + Gli/18 + Ureia/6 (Na %s, Gli %s, Ureia %s)', (na, gli, ureia) => {
    expect(
      find('osmolaridade-plasmatica').calcular({ sodio: na, glicemia: gli, ureia }).valor,
    ).toBeCloseTo(2 * na + gli / 18 + ureia / 6, 1);
  });

  it.each([
    [140, 90],
    [140, 100],
    [140, 200],
    [140, 600],
  ])('sódio corrigido (Hillier) para Na %s e Gli %s', (na, gli) => {
    const esperado = gli > 100 ? na + 2.4 * ((gli - 100) / 100) : na;
    expect(find('sodio-corrigido-glicemia').calcular({ sodio: na, glicemia: gli }).valor).toBeCloseTo(esperado, 1);
  });

  it('ânion gap = Na − (Cl + HCO₃)', () => {
    expect(find('anion-gap').calcular({ sodio: 140, cloro: 104, hco3: 24 }).valor).toBeCloseTo(12, 1);
    expect(find('anion-gap').calcular({ sodio: 130, cloro: 95, hco3: 10 }).valor).toBeCloseTo(25, 1);
  });

  it('cálcio corrigido = Ca + 0,8 × (4 − albumina)', () => {
    expect(find('calcio-corrigido').calcular({ calcio: 8, albumina: 2 }).valor).toBeCloseTo(9.6, 2);
    expect(find('calcio-corrigido').calcular({ calcio: 10, albumina: 4 }).valor).toBeCloseTo(10, 2);
  });

  it('ALBI = 0,66 × log10(bilirrubina µmol/L) − 0,0852 × albumina g/L', () => {
    const bilirrubina = 2;
    const albumina = 3.5;
    const esperado =
      0.66 * Math.log10(bilirrubina * 17.104) - 0.0852 * (albumina * 10);
    expect(find('albi').calcular({ bilirrubina, albumina }).valor).toBeCloseTo(esperado, 2);
  });

  it.each([
    [60, 70, 1, 'masculino', ((140 - 60) * 70) / (72 * 1)],
    [60, 70, 1, 'feminino', (((140 - 60) * 70) / (72 * 1)) * 0.85],
    [80, 55, 2, 'masculino', ((140 - 80) * 55) / (72 * 2)],
  ])('Cockcroft-Gault (idade %s, peso %s, Cr %s, %s)', (idade, peso, creatinina, sexo, esperado) => {
    expect(
      find('cockcroft-gault').calcular({ idade, peso, creatinina, sexo: sexo as never }).valor,
    ).toBeCloseTo(esperado, 1);
  });

  it('FeNa = (Na urinário × Cr sérica) / (Na sérico × Cr urinária) × 100', () => {
    const dados = { sodio: 140, creatinina: 1, sodio_urinario: 40, creatinina_urinaria: 100 };
    expect(find('fena').calcular(dados).valor).toBeCloseTo(((40 * 1) / (140 * 100)) * 100, 2);
  });

  it('FeUreia = (Ureia urinária × Cr sérica) / (Ureia sérica × Cr urinária) × 100', () => {
    const dados = { ureia: 40, creatinina: 1, ureia_urinaria: 400, creatinina_urinaria: 100 };
    expect(find('fe-ureia').calcular(dados).valor).toBeCloseTo(((400 * 1) / (40 * 100)) * 100, 1);
  });

  it('RCRI soma cada critério presente exatamente uma vez', () => {
    const dados = {
      creatinina: 1,
      rcri_cirurgia_alto_risco: true,
      rcri_doenca_isquemica: true,
      rcri_insuficiencia_cardiaca: false,
      rcri_doenca_cerebrovascular: true,
      rcri_diabetes_insulina: false,
    };
    expect(find('rcri').calcular(dados).valor).toBe(3);
    expect(find('rcri').calcular({ ...dados, creatinina: 2.0 }).valor).toBe(4);
    expect(find('rcri').calcular({ creatinina: 1 }).valor).toBe(0);
  });

  // ALBI (Johnson 2015): grau 1 ≤ −2,60; grau 2 > −2,60 a ≤ −1,39; grau 3 > −1,39.
  function albiGrauEsperado(bilirrubinaMgDl: number, albuminaGdl: number): number {
    const score = 0.66 * Math.log10(bilirrubinaMgDl * 17.104) - 0.0852 * (albuminaGdl * 10);
    return score <= -2.6 ? 1 : score <= -1.39 ? 2 : 3;
  }

  it.each([
    [0.5, 4.5],
    [1, 4],
    [2, 3.5],
    [5, 3],
    [10, 2.5],
    [20, 2],
  ])('ALBI classifica grau corretamente (bili %s, alb %s)', (bilirrubina, albumina) => {
    const resultado = find('albi').calcular({ bilirrubina, albumina });
    expect(resultado.resumo).toContain(`G${albiGrauEsperado(bilirrubina, albumina)}`);
  });

  it('ALBI rejeita bilirrubina/albumina ausentes, NaN ou não positivas', () => {
    expect(find('albi').validar?.({})).toHaveLength(2);
    expect(find('albi').validar?.({ bilirrubina: Number.NaN, albumina: 4 })).toHaveLength(1);
    expect(find('albi').validar?.({ bilirrubina: 0, albumina: 4 })).toHaveLength(1);
    expect(find('albi').validar?.({ bilirrubina: 1, albumina: 4 })).toEqual([]);
  });

  it('ânion gap classifica elevado e baixo', () => {
    const alto = find('anion-gap').calcular({ sodio: 145, cloro: 100, hco3: 10 }); // 35
    expect(alto.nivelGravidade).toBe('alerta');
    const moderado = find('anion-gap').calcular({ sodio: 140, cloro: 110, hco3: 14 }); // 16
    expect(moderado.nivelGravidade).toBe('atencao');
    const baixo = find('anion-gap').calcular({ sodio: 130, cloro: 110, hco3: 14 }); // 6
    expect(baixo.nivelGravidade).toBe('atencao');
  });

  it.each([
    [{ sodio: 140, glicemia: 90 }, 'normal'], // 285
    [{ sodio: 150, glicemia: 90 }, 'atencao'], // 305
    [{ sodio: 165, glicemia: 360 }, 'critico'], // 350
    [{ sodio: 120, glicemia: 90 }, 'atencao'], // 245
  ])('faixa da osmolaridade efetiva %o → %s', (dados, gravidade) => {
    expect(find('osmolaridade-efetiva').calcular(dados).nivelGravidade).toBe(gravidade);
  });

  it.each([
    [{ sodio: 140, glicemia: 90, ureia: 30 }, 'normal'], // 290
    [{ sodio: 150, glicemia: 90, ureia: 30 }, 'atencao'], // 310
    [{ sodio: 165, glicemia: 360, ureia: 60 }, 'critico'], // 360
    [{ sodio: 120, glicemia: 90, ureia: 30 }, 'critico'], // 250
    [{ sodio: 130, glicemia: 90, ureia: 30 }, 'atencao'], // 270
  ])('faixa da osmolaridade plasmática %o → %s', (dados, gravidade) => {
    expect(find('osmolaridade-plasmatica').calcular(dados).nivelGravidade).toBe(gravidade);
  });

  it.each([
    [{ sodio: 140, glicemia: 100 }, 'normal'],
    [{ sodio: 124, glicemia: 100 }, 'critico'],
    [{ sodio: 128, glicemia: 100 }, 'alerta'],
    [{ sodio: 133, glicemia: 100 }, 'atencao'],
    [{ sodio: 150, glicemia: 100 }, 'alerta'],
    [{ sodio: 157, glicemia: 100 }, 'critico'],
  ])('faixa do sódio corrigido %o → %s', (dados, gravidade) => {
    expect(find('sodio-corrigido-glicemia').calcular(dados).nivelGravidade).toBe(gravidade);
  });
});

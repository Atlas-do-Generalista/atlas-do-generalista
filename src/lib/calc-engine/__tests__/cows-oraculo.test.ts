import { describe, expect, it } from 'vitest';
import { cows } from '../calculadoras/cows';

/**
 * COWS (Wesson & Ling, 2003): soma direta de 11 itens. As faixas publicadas de
 * gravidade são 5–12 (leve), 13–24 (moderada), 25–36 (moderadamente grave) e
 * ≥37 (grave).
 */
const ZERO = {
  cows_pulso: 0,
  cows_sudorese: 0,
  cows_inquietacao: 0,
  cows_pupilas: 0,
  cows_mialgia: 0,
  cows_rinorreia: 0,
  cows_gastro: 0,
  cows_tremor: 0,
  cows_yawning: 0,
  cows_ansiedade: 0,
  cows_piloerecao: 0,
};

const MAXIMOS = {
  cows_pulso: 4,
  cows_sudorese: 4,
  cows_inquietacao: 5,
  cows_pupilas: 5,
  cows_mialgia: 4,
  cows_rinorreia: 4,
  cows_gastro: 5,
  cows_tremor: 4,
  cows_yawning: 4,
  cows_ansiedade: 4,
  cows_piloerecao: 5,
};

function soma(dados: Record<string, number>): number {
  return Object.values(dados).reduce((total, valor) => total + valor, 0);
}

describe('COWS — oráculo de soma e faixas', () => {
  it('sem itens alterados = 0 (ausente/mínima)', () => {
    const resultado = cows.calcular(ZERO);
    expect(resultado.valor).toBe(0);
    expect(resultado.nivelGravidade).toBe('normal');
  });

  it.each([
    [{ ...ZERO, cows_pulso: 4, cows_sudorese: 1 }, 'atencao'],
    [{ ...ZERO, cows_pulso: 4, cows_sudorese: 4, cows_inquietacao: 5 }, 'alerta'],
    [{ ...ZERO, cows_pulso: 4, cows_sudorese: 4, cows_inquietacao: 5, cows_pupilas: 5, cows_mialgia: 4, cows_rinorreia: 3 }, 'alerta'],
    [{ ...ZERO, cows_pulso: 4, cows_sudorese: 4, cows_inquietacao: 5, cows_pupilas: 5, cows_mialgia: 4, cows_rinorreia: 4, cows_gastro: 5, cows_tremor: 4, cows_yawning: 2 }, 'critico'],
    [MAXIMOS, 'critico'],
  ])('soma os itens e classifica pela faixa publicada: %o', (dados, gravidade) => {
    const resultado = cows.calcular(dados);
    expect(resultado.valor).toBe(soma(dados));
    expect(resultado.nivelGravidade).toBe(gravidade);
  });

  it('soma máxima = 48 pontos', () => {
    expect(cows.calcular(MAXIMOS).valor).toBe(48);
  });

  it('validar exige inteiro dentro do máximo de cada item', () => {
    expect(cows.validar?.({})?.length).toBe(11);
    expect(cows.validar?.({ ...MAXIMOS, cows_pulso: 5 })?.length).toBe(1);
    expect(cows.validar?.({ ...MAXIMOS, cows_pulso: -1 })?.length).toBe(1);
    expect(cows.validar?.({ ...MAXIMOS, cows_pulso: 1.5 })?.length).toBe(1);
    expect(cows.validar?.(MAXIMOS)).toEqual([]);
  });

  it.each([
    [0, /ausente\/mínima/],
    [5, /leve/],
    [13, /moderada/],
    [25, /moderadamente grave/],
    [37, /grave/],
  ])('interpretar %s pontos', (total, esperado) => {
    const texto = cows.interpretar?.({
      valor: total,
      resumo: '',
      detalhamento: [],
    });
    expect(texto).toMatch(esperado);
    expect(texto).toContain('COWS');
  });
});

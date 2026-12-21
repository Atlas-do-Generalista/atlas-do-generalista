import { describe, expect, it } from 'vitest';
import { EGPA_ITEMS, PHQ9_ITEMS, scoreEgpa, scorePhq9 } from '../psychiatry';

/**
 * Oráculos das escalas psiquiátricas.
 * PHQ-9 (Kroenke 2001): 9 itens de 0–3 (máx. 27); gravidade 0–4 mínima,
 * 5–9 leve, 10–14 moderada, 15–19 moderadamente grave, 20–27 grave.
 * EGPA: 5 itens de 0–4 (máx. 20).
 */

function respostas(valor: number | null, tamanho: number): Array<number | null> {
  return Array.from({ length: tamanho }, () => valor);
}

describe('PHQ-9', () => {
  it('tem exatamente 9 itens', () => {
    expect(PHQ9_ITEMS).toHaveLength(9);
  });

  it.each([
    [0, 'mínima'],
    [4, 'mínima'],
    [5, 'leve'],
    [9, 'leve'],
    [10, 'moderada'],
    [14, 'moderada'],
    [15, 'moderadamente grave'],
    [19, 'moderadamente grave'],
    [20, 'grave'],
    [27, 'grave'],
  ] as const)('soma %s → %s', (esperado, gravidade) => {
    // Distribui a soma em itens válidos (cada um no máximo 3).
    const respostasItens: number[] = [];
    let restante = esperado;
    for (let i = 0; i < 9; i += 1) {
      const valor = Math.min(3, restante);
      respostasItens.push(valor);
      restante -= valor;
    }
    const score = scorePhq9(respostasItens);
    expect(score.score).toBe(esperado);
    expect(score.severity).toBe(gravidade);
    expect(score.maximum).toBe(27);
  });

  it('rastreio positivo a partir de 9 pontos (ponto de corte documentado do Atlas)', () => {
    expect(scorePhq9([1, 1, 1, 1, 1, 1, 1, 1, 1]).positiveScreen).toBe(true); // 9
    expect(scorePhq9([1, 1, 1, 1, 1, 1, 1, 0, 0]).positiveScreen).toBe(false); // 7
  });

  it('item 9 positivo exige atenção independentemente do total', () => {
    const score = scorePhq9([0, 0, 0, 0, 0, 0, 0, 0, 2]);
    expect(score.score).toBe(2);
    expect(score.severity).toBe('mínima');
    expect(score.suicideItemPositive).toBe(true);
    expect(scorePhq9([0, 0, 0, 0, 0, 0, 0, 0, 0]).suicideItemPositive).toBe(false);
  });

  it('incompleto quando falta item ou há valor inválido', () => {
    const parcial = scorePhq9([0, 0, 0, 0, 0, 0, 0, 0]);
    expect(parcial.complete).toBe(false);
    expect(parcial.answered).toBe(8);
    expect(parcial.score).toBeUndefined();

    const invalido = scorePhq9([0, 0, 0, 0, 0, 0, 0, 0, 4]);
    expect(invalido.complete).toBe(false);

    const fracionario = scorePhq9([0, 0, 0, 0, 0, 0, 0, 0, 1.5]);
    expect(fracionario.complete).toBe(false);
  });

  it('aceita respostas numéricas em string vindas de <select>', () => {
    const score = scorePhq9(['0', '1', '2', '3', '0', '1', '2', '3', '0']);
    expect(score.complete).toBe(true);
    expect(score.score).toBe(12);
  });
});

describe('EGPA', () => {
  it('tem exatamente 5 itens de 0–4', () => {
    expect(EGPA_ITEMS).toHaveLength(5);
    for (const item of EGPA_ITEMS) expect(item.options).toHaveLength(5);
  });

  it('soma os itens válidos até 20', () => {
    expect(scoreEgpa([0, 0, 0, 0, 0])).toMatchObject({ complete: true, score: 0, maximum: 20 });
    expect(scoreEgpa([4, 4, 4, 4, 4])).toMatchObject({ complete: true, score: 20 });
    expect(scoreEgpa([1, 2, 3, 4, 0])).toMatchObject({ complete: true, score: 10 });
  });

  it('incompleto quando falta item ou há valor acima de 4', () => {
    expect(scoreEgpa([0, 0, 0, 0])).toMatchObject({ complete: false, answered: 4 });
    expect(scoreEgpa([0, 0, 0, 0, 5]).complete).toBe(false);
  });
});

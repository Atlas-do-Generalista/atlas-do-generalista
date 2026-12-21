import { describe, expect, it } from 'vitest';
import { deltaGap } from '../calculadoras/delta-gap';

/**
 * Delta gap (ΔAG − ΔHCO₃⁻), com AG corrigido por albumina:
 * AGc = AG + 2,5 × (4 − albumina); ΔAG = AGc − 12; ΔHCO₃ = 24 − HCO₃.
 * > +6 → alcalose metabólica associada; < −6 → acidose hiperclorêmica.
 */
function calcular(sodio: number, cloro: number, hco3: number, albumina: number) {
  return deltaGap.calcular({ sodio, cloro, hco3, albumina });
}

describe('Delta gap — oráculo', () => {
  it('acidose de AG elevado pura não sugere distúrbio misto', () => {
    const resultado = calcular(140, 104, 24, 4);
    expect(resultado.valor).toBeCloseTo(0, 1);
    expect(resultado.nivelGravidade).toBe('normal');
    expect(resultado.resumo).toContain('pura');
  });

  it.each([
    [140, 95, 10, 4, 9],
    [140, 115, 10, 4, -11],
    [140, 104, 24, 2, 5],
    [140, 104, 24, 1, 7.5],
  ])('Na %s Cl %s HCO3 %s alb %s → delta gap %s', (na, cl, hco3, alb, esperado) => {
    expect(calcular(na, cl, hco3, alb).valor).toBeCloseTo(esperado, 1);
  });

  it('valor > 6 sugere alcalose metabólica associada', () => {
    const resultado = calcular(140, 95, 10, 4);
    expect(resultado.valor).toBeGreaterThan(6);
    expect(resultado.nivelGravidade).toBe('atencao');
    expect(resultado.resumo).toContain('alcalose metabólica');
  });

  it('valor < −6 sugere acidose hiperclorêmica associada', () => {
    const resultado = calcular(140, 115, 10, 4);
    expect(resultado.valor).toBeLessThan(-6);
    expect(resultado.nivelGravidade).toBe('atencao');
    expect(resultado.resumo).toContain('hiperclorêmica');
  });

  it('limite exato de ±6 permanece na faixa intermediária', () => {
    // ΔAG = 6 e ΔHCO₃ = 0 → delta gap = 6
    expect(calcular(140, 98, 24, 4).valor).toBeCloseTo(6, 1);
    expect(calcular(140, 98, 24, 4).nivelGravidade).toBe('normal');
    // ΔAG = 6 e ΔHCO₃ = 12 → delta gap = −6 (com albumina 4, Δgap = Na − Cl − 36)
    expect(calcular(140, 110, 12, 4).valor).toBeCloseTo(-6, 1);
    expect(calcular(140, 110, 12, 4).nivelGravidade).toBe('normal');
  });

  it('detalha AG corrigido, ΔAG e ΔHCO₃', () => {
    const detalhes = calcular(140, 104, 20, 2).detalhamento!;
    const porCampo = Object.fromEntries(detalhes.map((d) => [d.campo, d.valor]));
    expect(porCampo.ag_corrigido).toBeCloseTo(21, 1); // AG 16 + 2,5×2
    expect(porCampo.delta_ag).toBeCloseTo(9, 1);
    expect(porCampo.delta_hco3).toBeCloseTo(4, 1);
  });

  it('interpretar distingue as três faixas', () => {
    expect(deltaGap.interpretar?.(calcular(140, 95, 10, 4))).toContain('alcalose metabólica');
    expect(deltaGap.interpretar?.(calcular(140, 115, 10, 4))).toContain('hiperclorêmica');
    expect(deltaGap.interpretar?.(calcular(140, 104, 24, 4))).toContain('intermediária');
  });

  it('valida os quatro campos obrigatórios', () => {
    expect(deltaGap.validar?.({})?.length).toBe(4);
    expect(deltaGap.validar?.({ sodio: 140, cloro: 104, hco3: 24, albumina: 4 })).toEqual([]);
    expect(deltaGap.validar?.({ sodio: 140, cloro: 104, hco3: 24 })?.length).toBe(1);
  });
});

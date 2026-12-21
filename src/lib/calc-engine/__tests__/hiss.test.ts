import { describe, expect, it } from 'vitest';
import { hiss } from '../calculadoras/hiss';

/**
 * HISS (Stein & Spettell, 1995): gravidade por GCS pós-ressuscitação e
 * modificadores (perda de consciência ≥5 min, amnésia, alerta lentificado,
 * déficit focal). Faixas: mínima, leve, moderada (GCS 9–13 ou LOC ≥5 ou
 * focal), grave (GCS 5–8) e crítica (GCS 3–4).
 */
function avaliar(overrides: Record<string, unknown>) {
  return hiss.calcular({
    hiss_gcs_inicial: 15,
    hiss_perda_consciencia_minutos: 0,
    hiss_amnesia: false,
    hiss_reacao_lenta: false,
    hiss_deficit_focal: false,
    ...overrides,
  } as never);
}

describe('HISS — classificação de gravidade', () => {
  it.each([
    [3, 'crítica', 'critico'],
    [4, 'crítica', 'critico'],
    [5, 'grave', 'critico'],
    [8, 'grave', 'critico'],
    [9, 'moderada', 'alerta'],
    [13, 'moderada', 'alerta'],
    [14, 'leve', 'atencao'],
  ] as const)('GCS %s → %s', (gcs, categoria, gravidade) => {
    const resultado = avaliar({ hiss_gcs_inicial: gcs });
    expect(resultado.resumo).toContain(categoria);
    expect(resultado.nivelGravidade).toBe(gravidade);
  });

  it('GCS 15 sem modificadores = mínima', () => {
    expect(avaliar({}).resumo).toContain('mínima');
  });

  it.each([
    [{ hiss_perda_consciencia_minutos: 1 }, 'leve'],
    [{ hiss_amnesia: true }, 'leve'],
    [{ hiss_reacao_lenta: true }, 'leve'],
    [{ hiss_perda_consciencia_minutos: 5 }, 'moderada'],
    [{ hiss_deficit_focal: true }, 'moderada'],
  ] as const)('GCS 15 com modificador %o → %s', (overrides, categoria) => {
    expect(avaliar(overrides).resumo).toContain(categoria);
  });

  it('déficit focal eleva GCS 10 para moderada', () => {
    expect(avaliar({ hiss_gcs_inicial: 10, hiss_deficit_focal: true }).resumo).toContain('moderada');
  });

  it('GCS crítico prevalece sobre modificadores', () => {
    expect(avaliar({ hiss_gcs_inicial: 3, hiss_deficit_focal: true }).resumo).toContain('crítica');
  });

  it('validar rejeita GCS fora de 3–15 e LOC ausente, não finita ou negativa', () => {
    expect(hiss.validar?.({ hiss_gcs_inicial: 2, hiss_perda_consciencia_minutos: 0 }) ?? []).not.toEqual([]);
    expect(hiss.validar?.({ hiss_gcs_inicial: 16, hiss_perda_consciencia_minutos: 0 }) ?? []).not.toEqual([]);
    expect(hiss.validar?.({ hiss_gcs_inicial: 15, hiss_perda_consciencia_minutos: -1 }) ?? []).not.toEqual([]);
    expect(hiss.validar?.({ hiss_gcs_inicial: 15 }) ?? []).not.toEqual([]);
    expect(hiss.validar?.({ hiss_gcs_inicial: 15, hiss_perda_consciencia_minutos: Number.NaN }) ?? []).not.toEqual([]);
    expect(hiss.validar?.({ hiss_gcs_inicial: 15, hiss_perda_consciencia_minutos: 0 }) ?? []).toEqual([]);
  });
});

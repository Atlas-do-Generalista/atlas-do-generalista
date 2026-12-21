import { describe, expect, it } from 'vitest';
import { canOverwriteClinicalField } from '../session-store';
import type { MetadadoCampoClinico, OrigemDadoClinico } from '../../calc-engine/types';

function meta(origem: OrigemDadoClinico, timestamp: string, valor: MetadadoCampoClinico['valor'] = 1): MetadadoCampoClinico {
  return { valor, origem, estado: 'avaliado', timestamp };
}

const T0 = '2026-12-20T10:00:00.000Z';
const T1 = '2026-12-20T11:00:00.000Z';

describe('canOverwriteClinicalField — precedência e recência', () => {
  it('força sempre permite (uso explícito do usuário)', () => {
    expect(canOverwriteClinicalField(meta('manual', T1), meta('legado', T0), true).allowed).toBe(true);
  });

  it('campo atual vazio aceita qualquer entrada', () => {
    expect(canOverwriteClinicalField(meta('manual', T1, null), meta('legado', T0)).allowed).toBe(true);
    expect(canOverwriteClinicalField(undefined, meta('legado', T0)).allowed).toBe(true);
  });

  it('dado mais recente prevalece sobre origem, independentemente da precedência', () => {
    expect(canOverwriteClinicalField(meta('manual', T0), meta('importado', T1)).allowed).toBe(true);
    expect(canOverwriteClinicalField(meta('legado', T0), meta('derivado', T1)).allowed).toBe(true);
  });

  it('dado mais antigo nunca sobrescreve', () => {
    const resultado = canOverwriteClinicalField(meta('importado', T1), meta('manual', T0));
    expect(resultado.allowed).toBe(false);
    expect(resultado.reason).toContain('mais antigo');
  });

  const ordem: OrigemDadoClinico[] = ['legado', 'importado', 'derivado', 'manual'];
  it.each(
    ordem.flatMap((atual, i) =>
      ordem.map((entrada, j) => ({ atual, entrada, devePermitir: j >= i })),
    ),
  )('timestamp igual: $entrada sobre $atual → permitido=$devePermitir', ({ atual, entrada, devePermitir }) => {
    expect(canOverwriteClinicalField(meta(atual, T0), meta(entrada, T0)).allowed).toBe(devePermitir);
  });

  it('timestamp da entrada inválido bloqueia quando o atual é válido', () => {
    expect(canOverwriteClinicalField(meta('importado', T1), meta('manual', 'inválido')).allowed).toBe(false);
  });

  it('timestamp atual inválido permite entrada com timestamp válido', () => {
    expect(canOverwriteClinicalField(meta('manual', 'inválido'), meta('legado', T0)).allowed).toBe(true);
  });

  it('ambos os timestamps inválidos caem na precedência de origem', () => {
    expect(canOverwriteClinicalField(meta('manual', 'x'), meta('legado', 'y')).allowed).toBe(false);
    expect(canOverwriteClinicalField(meta('legado', 'x'), meta('manual', 'y')).allowed).toBe(true);
  });
});

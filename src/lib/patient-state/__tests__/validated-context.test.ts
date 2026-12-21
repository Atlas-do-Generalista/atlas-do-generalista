import { describe, expect, it } from 'vitest';
import { getValidatedGeneralContext } from '../session-store';
import type { MetadadoCampoClinico } from '../../calc-engine/types';
import type { PatientSessionState } from '../types';

const T0 = '2026-12-20T10:00:00.000Z';
const T1 = '2026-12-20T11:00:00.000Z';

function meta(valor: MetadadoCampoClinico['valor'], overrides: Partial<MetadadoCampoClinico> = {}): MetadadoCampoClinico {
  return { valor, origem: 'manual', estado: 'avaliado', timestamp: T0, ...overrides };
}

function contexto(general: Record<string, unknown>): ReturnType<typeof getValidatedGeneralContext> {
  return getValidatedGeneralContext({ general } as unknown as PatientSessionState);
}

describe('getValidatedGeneralContext', () => {
  it('inclui campo avaliado com metadado coerente', () => {
    const { data, metadata } = contexto({ peso: 70, _meta: { peso: meta(70, { unidadeCanonica: 'kg' }) } });
    expect(data).toEqual({ peso: 70 });
    expect(metadata.peso.origem).toBe('manual');
  });

  it.each([
    ['sem metadado', { peso: 70, _meta: {} }],
    ['valor divergente do metadado', { peso: 70, _meta: { peso: meta(80) } }],
    ['estado não avaliado', { peso: 70, _meta: { peso: meta(70, { estado: 'desconhecido' }) } }],
    ['timestamp inválido', { peso: 70, _meta: { peso: meta(70, { timestamp: 'inválido' }) } }],
    ['valor NaN', { peso: Number.NaN, _meta: { peso: meta(Number.NaN) } }],
    ['string vazia', { peso: '   ', _meta: { peso: meta('   ') } }],
    ['valor nulo', { peso: null, _meta: { peso: meta(null) } }],
    ['objeto como valor', { peso: { x: 1 }, _meta: { peso: meta({ x: 1 } as never) } }],
    ['unidade canônica divergente', { peso: 70, _meta: { peso: meta(70, { unidadeCanonica: 'cm' }) } }],
  ])('exclui campo inválido: %s', (_caso, general) => {
    expect(contexto(general as Record<string, unknown>).data).toEqual({});
  });

  it('nunca devolve _meta como dado clínico', () => {
    const { data } = contexto({ peso: 70, _meta: { peso: meta(70, { unidadeCanonica: 'kg' }) } });
    expect(data._meta).toBeUndefined();
  });

  it('aceita origem importado e legado quando o restante é coerente', () => {
    const { data } = contexto({
      pas: 120,
      fc: 80,
      _meta: {
        pas: meta(120, { origem: 'importado', unidadeCanonica: 'mmHg' }),
        fc: meta(80, { origem: 'legado', estado: 'avaliado', unidadeCanonica: 'bpm' }),
      },
    });
    expect(data).toEqual({ pas: 120, fc: 80 });
  });

  describe('campos derivados', () => {
    const derivacao = (camposBase: string[], executadoEm = T0) => ({
      origem: 'form-sync',
      formulaOuVersao: 'form-sync-v1',
      camposBase,
      executadoEm,
    });

    it('inclui derivado cuja base é válida e anterior à derivação', () => {
      const { data } = contexto({
        peso: 70,
        imc: 24.2,
        _meta: {
          peso: meta(70, { timestamp: T0, unidadeCanonica: 'kg' }),
          imc: meta(24.2, { origem: 'derivado', timestamp: T0, derivacao: derivacao(['peso']) }),
        },
      });
      expect(data).toEqual({ peso: 70, imc: 24.2 });
    });

    it.each([
      ['sem derivação', meta(24.2, { origem: 'derivado' })],
      ['camposBase vazio', meta(24.2, { origem: 'derivado', derivacao: derivacao([]) })],
      ['executadoEm inválido', meta(24.2, { origem: 'derivado', derivacao: derivacao(['peso'], 'inválido') })],
      ['executadoEm diferente do timestamp', meta(24.2, { origem: 'derivado', derivacao: derivacao(['peso'], T1) })],
      ['base inexistente', meta(24.2, { origem: 'derivado', derivacao: derivacao(['altura']) })],
    ])('exclui derivado inválido: %s', (_caso, imcMeta) => {
      const { data } = contexto({ peso: 70, imc: 24.2, _meta: { peso: meta(70, { unidadeCanonica: 'kg' }), imc: imcMeta } });
      expect(data.imc).toBeUndefined();
      expect(data.peso).toBe(70);
    });

    it('exclui derivado quando a base é mais recente que a derivação', () => {
      const { data } = contexto({
        peso: 70,
        imc: 24.2,
        _meta: {
          peso: meta(70, { timestamp: T1, unidadeCanonica: 'kg' }),
          imc: meta(24.2, { origem: 'derivado', timestamp: T0, derivacao: derivacao(['peso'], T0) }),
        },
      });
      expect(data.imc).toBeUndefined();
    });

    it('exclui base inválida (não avalia derivado sobre dado inconsistente)', () => {
      const { data } = contexto({
        peso: 70,
        imc: 24.2,
        _meta: {
          peso: meta(80, { unidadeCanonica: 'kg' }), // metadado não corresponde ao valor 70
          imc: meta(24.2, { origem: 'derivado', timestamp: T0, derivacao: derivacao(['peso']) }),
        },
      });
      expect(data).toEqual({});
    });

    it('interrompe ciclos de dependência entre derivados', () => {
      const { data } = contexto({
        a: 1,
        b: 2,
        _meta: {
          a: meta(1, { origem: 'derivado', timestamp: T0, derivacao: derivacao(['b']) }),
          b: meta(2, { origem: 'derivado', timestamp: T0, derivacao: derivacao(['a']) }),
        },
      });
      expect(data).toEqual({});
    });
  });

  it('devolve cópia dos metadados (mutação não afeta a sessão)', () => {
    const general = { peso: 70, _meta: { peso: meta(70, { unidadeCanonica: 'kg', derivacao: { camposBase: ['x'] } }) } };
    const sessao = { general } as unknown as PatientSessionState;
    const { metadata } = getValidatedGeneralContext(sessao);
    metadata.peso.derivacao!.camposBase!.push('mutado');
    expect(general._meta.peso.derivacao?.camposBase).toEqual(['x']);
  });
});

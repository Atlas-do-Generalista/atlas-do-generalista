import { describe, expect, it } from 'vitest';
import { sofa2 } from '../calculadoras/sofa-2';
import { calcularDisponiveis } from '../engine';

const COMPLETO = {
  pas: 120,
  pad: 80,
  creatinina: 1,
  bilirrubina: 1,
  plaquetas: 200,
  peso: 70,
  gcs: 15,
  delirium_tratamento: false,
  pao2: 95,
  fio2: 0.21,
  suporte_ventilatorio_avancado: false,
  ecmo_respiratorio: false,
  vasoativos_em_uso: false,
};

describe('SOFA-2 — contratos de entrada', () => {
  it('lista os campos obrigatórios quando nada foi informado', () => {
    const faltando = sofa2.obterEntradasFaltantes?.({}) ?? [];
    expect(faltando).toEqual(
      expect.arrayContaining(['pas', 'pad', 'creatinina', 'bilirrubina', 'plaquetas', 'peso', 'gcs', 'delirium_tratamento']),
    );
  });

  it('com ECMO não exige oxigenação', () => {
    const faltando = sofa2.obterEntradasFaltantes?.({ ...COMPLETO, pao2: undefined, ecmo_respiratorio: true }) ?? [];
    expect(faltando).not.toContain('pao2');
    expect(faltando).not.toContain('pao2 ou spo2<98');
  });

  it('SpO₂ ≥98 sem PaO₂ exige PaO₂ por causa do platô da curva', () => {
    const faltando = sofa2.obterEntradasFaltantes?.({ ...COMPLETO, pao2: undefined, spo2: 99 }) ?? [];
    expect(faltando.some((campo) => campo.startsWith('pao2'))).toBe(true);
  });

  it('SpO₂ <98 permite dispensar a PaO₂', () => {
    const faltando = sofa2.obterEntradasFaltantes?.({ ...COMPLETO, pao2: undefined, spo2: 97 }) ?? [];
    expect(faltando).not.toContain('pao2');
  });

  it('em oxigenoterapia exige FiO₂', () => {
    const faltando = sofa2.obterEntradasFaltantes?.({ ...COMPLETO, fio2: undefined, o2_suplementar: true }) ?? [];
    expect(faltando).toContain('fio2');
  });

  it('valida dados clínicos completos', () => {
    expect(sofa2.validar?.(COMPLETO) ?? []).toEqual([]);
  });

  it.each([
    [{ creatinina: Number.NaN }],
    [{ plaquetas: -1 }],
    [{ gcs: 16 }],
    [{ gcs: 2 }],
    [{ fio2: 1.5 }],
    [{ fio2: 0.1 }],
    [{ pas: 0 }],
  ])('rejeita dado inválido %o', (override) => {
    expect(sofa2.validar?.({ ...COMPLETO, ...override }) ?? []).not.toEqual([]);
  });

  it('o motor declara incompleto (não zero) quando faltam dados', () => {
    const [resultado] = calcularDisponiveis({}, [sofa2]);
    expect(resultado.status).toBe('incompleto');
  });
});

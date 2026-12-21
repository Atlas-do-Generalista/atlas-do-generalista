import { describe, it, expect } from 'vitest';
import { createEmptyPatientSession } from '../../patient-state/validator';
import { avaliarModulosEspecializados } from '../module-adapters';
import { estruturarProximosPassos } from '../../idg/engine/next-steps';
import type { IDGState } from '../../idg/types';

describe('Etapas 7 e 8 — Módulos Especializados e Próximos Passos Clínicos', () => {
  it('isola pesoPreGestacionalKg de general.peso e desativa NEWS2 na gestação', () => {
    const session = createEmptyPatientSession();
    session.general = { idade: 29, _meta: {} };
    session.obstetric = { dum: '2026-01-10', pesoPreGestacionalKg: 62 };

    const res = avaliarModulosEspecializados(session);
    expect(res.gestacao.ativa).toBe(true);
    expect(res.gestacao.pesoPreGestacionalKg).toBe(62);
    expect(session.general.peso).toBeUndefined();

    const news2 = res.resumoMotor.ferramentas.find((f) => f.ferramentaId === 'news2');
    expect(news2?.categoria).toBe('nao_elegivel');
  });

  it('não ativa módulos especializados quando os únicos campos são null', () => {
    const session = createEmptyPatientSession();
    session.obstetric = {
      dum: '   ',
      pesoPreGestacionalKg: null,
      pesoAtualKg: null,
    };
    session.pediatric = {
      pesoNascerGramas: null,
      perimetroCefalicoCm: null,
    };

    const contexto = avaliarModulosEspecializados(session);

    expect(contexto.gestacao.ativa).toBe(false);
    expect(contexto.pediatria.ativa).toBe(false);
  });

  it('estrutura próximos passos com exames marcados como sugerido e separação Eixo 1 / Eixo 2', () => {
    const state: IDGState = {
      presentations: [],
      findings: {},
      testResults: {},
      freeTextDescription: '',
      userInitialHypotheses: [],
      importedPatientContext: {},
    };
    const passos = estruturarProximosPassos(state, [], [], [], [
      { id: 'troponina', name: 'Troponina I', purpose: 'descartar_iam' } as any,
    ]);

    expect(passos.dadosFaltantes.length).toBeGreaterThan(0);
    expect(passos.examesSugeridos).toEqual([
      { id: 'troponina', nome: 'Troponina I', status: 'sugerido' },
    ]);
    expect(passos.limitacoes.length).toBeGreaterThan(0);
  });
});

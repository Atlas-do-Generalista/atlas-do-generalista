import { describe, it, expect } from 'vitest';
import { avaliarContextoClinico } from '../index';
import { createEmptyPatientSession } from '../../patient-state/validator';

describe('Motor de Contexto e Seleção Automática (Etapa 5)', () => {
  it('não marca ferramentas como elegíveis/calculadas quando o Patient State está vazio', () => {
    const session = createEmptyPatientSession();
    const resumo = avaliarContextoClinico(session);

    expect(resumo.elegiveisCalculadas).toHaveLength(0);
    expect(resumo.pendentesDados.length).toBeGreaterThan(0);
    expect(resumo.indeterminadas.length).toBeGreaterThan(0);
  });

  it('classifica ferramenta elegível e completa em elegiveisCalculadas', () => {
    const session = createEmptyPatientSession();
    session.general = {
      idade: 45,
      fr: 22,
      pas: 95,
      gcs: 14,
      _meta: {},
    };

    const resumo = avaliarContextoClinico(session);
    const qsofa = resumo.ferramentas.find((f) => f.ferramentaId === 'qsofa');
    expect(qsofa).toBeDefined();
    expect(qsofa!.categoria).toBe('elegivel_calculada');
    expect(qsofa!.resultado?.status).toBe('ok');
  });

  it('move NEWS2 para naoElegiveis quando gestante=true', () => {
    const session = createEmptyPatientSession();
    session.general = { idade: 28, _meta: {} };
    session.obstetric = { dum: '2026-01-01' };

    const resumo = avaliarContextoClinico(session);
    const news2 = resumo.ferramentas.find((f) => f.ferramentaId === 'news2');
    expect(news2).toBeDefined();
    expect(news2!.categoria).toBe('nao_elegivel');
    expect(news2!.resultado).toBeUndefined();
  });
});

import { describe, it, expect } from 'vitest';
import { avaliarContextoClinico } from '../index';
import { createEmptyPatientSession } from '../../patient-state/validator';
import { UNIDADES_CANONICAS } from '../../calc-engine/types';

function evaluatedGeneral(data: Record<string, unknown>, overrides: Record<string, Record<string, unknown>> = {}) {
  const timestamp = '2026-12-01T10:00:00.000Z';
  return {
    ...data,
    _meta: Object.fromEntries(
      Object.entries(data).map(([campo, valor]) => [
        campo,
        {
          valor,
          unidadeCanonica: UNIDADES_CANONICAS[campo],
          origem: 'manual',
          estado: 'avaliado',
          timestamp,
          ...overrides[campo],
        },
      ]),
    ),
  };
}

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
    session.general = evaluatedGeneral({ idade: 45, fr: 22, pas: 95, gcs: 14 });

    const resumo = avaliarContextoClinico(session);
    const qsofa = resumo.ferramentas.find((f) => f.ferramentaId === 'qsofa');
    expect(qsofa).toBeDefined();
    expect(qsofa!.categoria).toBe('elegivel_calculada');
    expect(qsofa!.resultado?.status).toBe('ok');
  });

  it('expõe o domínio clínico declarado da calculadora, nunca undefined', () => {
    const resumo = avaliarContextoClinico(createEmptyPatientSession());

    for (const ferramenta of resumo.ferramentas) {
      expect(typeof ferramenta.dominio).toBe('string');
      expect(ferramenta.dominio.length).toBeGreaterThan(0);
      expect(ferramenta.dominio).not.toBe('undefined');
    }
    expect(resumo.ferramentas.find((f) => f.ferramentaId === 'qsofa')?.dominio).toBe('gravidade');
  });

  it('não calcula ferramenta quando o valor diverge da unidade registrada', () => {
    const session = createEmptyPatientSession();
    const dados = { idade: 45, fr: 22, pas: 95, gcs: 14 };
    session.general = evaluatedGeneral(dados, { pas: { unidadeCanonica: 'cm' } });

    const resumo = avaliarContextoClinico(session);
    const qsofa = resumo.ferramentas.find((f) => f.ferramentaId === 'qsofa');

    expect(qsofa?.categoria).toBe('pendente_dados');
    expect(qsofa?.resultado).toBeUndefined();
  });

  it('não trata dado com estado desconhecido como valor avaliado', () => {
    const session = createEmptyPatientSession();
    const dados = { idade: 45, fr: 22, pas: 95, gcs: 14 };
    session.general = evaluatedGeneral(dados, { pas: { estado: 'desconhecido' } });

    const resumo = avaliarContextoClinico(session);
    const qsofa = resumo.ferramentas.find((f) => f.ferramentaId === 'qsofa');

    expect(qsofa?.categoria).toBe('pendente_dados');
    expect(qsofa?.resultado).toBeUndefined();
  });

  it('não calcula resultados a partir de valores sem metadados de avaliação', () => {
    const session = createEmptyPatientSession();
    session.general = { idade: 45, fr: 22, pas: 95, gcs: 14, _meta: {} };

    const resumo = avaliarContextoClinico(session);
    const qsofa = resumo.ferramentas.find((f) => f.ferramentaId === 'qsofa');

    expect(qsofa?.categoria).toBe('pendente_dados');
    expect(qsofa?.resultado).toBeUndefined();
  });

  it('não utiliza o valor quando ele diverge do valor registrado nos metadados', () => {
    const session = createEmptyPatientSession();
    session.general = evaluatedGeneral(
      { idade: 45, fr: 22, pas: 95, gcs: 14 },
      { pas: { valor: 120 } },
    );

    const resumo = avaliarContextoClinico(session);
    const qsofa = resumo.ferramentas.find((f) => f.ferramentaId === 'qsofa');

    expect(qsofa?.categoria).toBe('pendente_dados');
    expect(qsofa?.resultado).toBeUndefined();
  });

  it('aceita dado calculado apenas quando sua derivação é posterior às entradas', () => {
    const session = createEmptyPatientSession();
    const timestampBase = '2026-12-01T10:00:00.000Z';
    const timestampDerivacaoAntiga = '2026-12-01T09:00:00.000Z';
    const dados = {
      idade: 45,
      fr: 22,
      pas: 95,
      glasgow_ocular: 4,
      glasgow_verbal: 5,
      glasgow_motor: 5,
      gcs: 14,
    };
    const meta = Object.fromEntries(
      Object.entries(dados).map(([campo, valor]) => [
        campo,
        campo === 'gcs'
          ? {
              valor,
              unidadeCanonica: UNIDADES_CANONICAS[campo],
              origem: 'derivado',
              estado: 'avaliado',
              timestamp: timestampDerivacaoAntiga,
              derivacao: {
                origem: 'form-sync',
                formulaOuVersao: '1',
                camposBase: ['glasgow_ocular', 'glasgow_verbal', 'glasgow_motor'],
                executadoEm: timestampDerivacaoAntiga,
              },
            }
          : {
              valor,
              unidadeCanonica: UNIDADES_CANONICAS[campo],
              origem: 'manual',
              estado: 'avaliado',
              timestamp: timestampBase,
            },
      ]),
    );
    session.general = { ...dados, _meta: meta };

    const resumoObsoleto = avaliarContextoClinico(session);
    expect(resumoObsoleto.pendentesDados.some((f) => f.ferramentaId === 'qsofa')).toBe(true);

    const gcsMeta = meta.gcs as Record<string, unknown>;
    gcsMeta.timestamp = '2026-12-01T10:01:00.000Z';
    gcsMeta.derivacao = {
      origem: 'form-sync',
      formulaOuVersao: '1',
      camposBase: ['glasgow_ocular', 'glasgow_verbal', 'glasgow_motor'],
      executadoEm: '2026-12-01T10:01:00.000Z',
    };

    const resumoAtualizado = avaliarContextoClinico(session);
    expect(resumoAtualizado.elegiveisCalculadas.some((f) => f.ferramentaId === 'qsofa')).toBe(true);
  });

  it('move NEWS2 para naoElegiveis quando gestante=true', () => {
    const session = createEmptyPatientSession();
    session.general = evaluatedGeneral({ idade: 28 });
    session.obstetric = { dum: '2026-01-01' };

    const resumo = avaliarContextoClinico(session);
    const news2 = resumo.ferramentas.find((f) => f.ferramentaId === 'news2');
    expect(news2).toBeDefined();
    expect(news2!.categoria).toBe('nao_elegivel');
    expect(news2!.resultado).toBeUndefined();
  });
});

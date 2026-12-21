import type { MetadadoCampoClinico } from '../../calc-engine/types';
import { describe, it, expect } from 'vitest';
import { avaliarContextoClinico } from '../index';
import { createEmptyPatientSession } from '../../patient-state/validator';
import { getValidatedGeneralContext } from '../../patient-state/session-store';
import { UNIDADES_CANONICAS } from '../../calc-engine/types';

const DADOS_RCRI = {
  idade: 45,
  creatinina: 1.0,
  rcri_cirurgia_alto_risco: false,
  rcri_doenca_isquemica: false,
  rcri_insuficiencia_cardiaca: false,
  rcri_doenca_cerebrovascular: false,
  rcri_diabetes_insulina: false,
};

function evaluatedGeneral(data: Record<string, unknown>, overrides: Record<string, Record<string, unknown>> = {}) {
  const timestamp = '2026-12-01T10:00:00.000Z';
  return {
    ...data,
    _meta: Object.fromEntries(
      Object.entries(data).map(([campo, valor]) => [
        campo,
        {
          valor: valor as never,
          unidadeCanonica: UNIDADES_CANONICAS[campo],
          origem: 'manual',
          estado: 'avaliado',
          timestamp,
          ...overrides[campo],
        } as MetadadoCampoClinico,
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
    session.general = evaluatedGeneral(DADOS_RCRI);

    const resumo = avaliarContextoClinico(session);
    const rcri = resumo.ferramentas.find((f) => f.ferramentaId === 'rcri');
    expect(rcri).toBeDefined();
    expect(rcri!.categoria).toBe('elegivel_calculada');
    expect(rcri!.resultado?.status).toBe('ok');
  });

  it('expõe o domínio clínico declarado da calculadora, nunca undefined', () => {
    const resumo = avaliarContextoClinico(createEmptyPatientSession());

    for (const ferramenta of resumo.ferramentas) {
      expect(typeof ferramenta.dominio).toBe('string');
      expect(ferramenta.dominio.length).toBeGreaterThan(0);
      expect(ferramenta.dominio).not.toBe('undefined');
    }
    expect(resumo.ferramentas.find((f) => f.ferramentaId === 'rcri')?.dominio).toBe('especificas');
  });

  it('não calcula ferramenta quando o valor diverge da unidade registrada', () => {
    const session = createEmptyPatientSession();
    session.general = evaluatedGeneral(DADOS_RCRI, { creatinina: { unidadeCanonica: 'cm' } });

    const resumo = avaliarContextoClinico(session);
    const rcri = resumo.ferramentas.find((f) => f.ferramentaId === 'rcri');

    expect(rcri?.categoria).toBe('pendente_dados');
    expect(rcri?.resultado).toBeUndefined();
  });

  it('não trata dado com estado desconhecido como valor avaliado', () => {
    const session = createEmptyPatientSession();
    session.general = evaluatedGeneral(DADOS_RCRI, { creatinina: { estado: 'desconhecido' } });

    const resumo = avaliarContextoClinico(session);
    const rcri = resumo.ferramentas.find((f) => f.ferramentaId === 'rcri');

    expect(rcri?.categoria).toBe('pendente_dados');
    expect(rcri?.resultado).toBeUndefined();
  });

  it('não calcula resultados a partir de valores sem metadados de avaliação', () => {
    const session = createEmptyPatientSession();
    session.general = { ...DADOS_RCRI, _meta: {} };

    const resumo = avaliarContextoClinico(session);
    const rcri = resumo.ferramentas.find((f) => f.ferramentaId === 'rcri');

    expect(rcri?.categoria).toBe('pendente_dados');
    expect(rcri?.resultado).toBeUndefined();
  });

  it('não utiliza o valor quando ele diverge do valor registrado nos metadados', () => {
    const session = createEmptyPatientSession();
    session.general = evaluatedGeneral(
      DADOS_RCRI,
      { creatinina: { valor: 2.0 } },
    );

    const resumo = avaliarContextoClinico(session);
    const rcri = resumo.ferramentas.find((f) => f.ferramentaId === 'rcri');

    expect(rcri?.categoria).toBe('pendente_dados');
    expect(rcri?.resultado).toBeUndefined();
  });

  it('aceita dado calculado apenas quando sua derivação é posterior às entradas', () => {
    const timestampBase = '2026-12-01T10:00:00.000Z';
    const timestampDerivacaoAntiga = '2026-12-01T09:00:00.000Z';
    const session = createEmptyPatientSession();
    session.general = {
      pas: 95,
      pad: 60,
      pam: 71.7,
      _meta: {
        pas: {
          valor: 95,
          unidadeCanonica: UNIDADES_CANONICAS.pas,
          origem: 'manual',
          estado: 'avaliado',
          timestamp: timestampBase,
        },
        pad: {
          valor: 60,
          unidadeCanonica: UNIDADES_CANONICAS.pad,
          origem: 'manual',
          estado: 'avaliado',
          timestamp: timestampBase,
        },
        pam: {
          valor: 71.7,
          unidadeCanonica: UNIDADES_CANONICAS.pam,
          origem: 'derivado',
          estado: 'avaliado',
          timestamp: timestampDerivacaoAntiga,
          derivacao: {
            origem: 'form-sync',
            formulaOuVersao: '1',
            camposBase: ['pas', 'pad'],
            executadoEm: timestampDerivacaoAntiga,
          },
        },
      },
    };

    const contextoObsoleto = getValidatedGeneralContext(session);
    expect(contextoObsoleto.data.pam).toBeUndefined();

    const pamMeta = session.general._meta as Record<string, { timestamp: string; derivacao?: Record<string, unknown> }>;
    pamMeta.pam.timestamp = '2026-12-01T10:01:00.000Z';
    pamMeta.pam.derivacao = {
      origem: 'form-sync',
      formulaOuVersao: '1',
      camposBase: ['pas', 'pad'],
      executadoEm: '2026-12-01T10:01:00.000Z',
    };

    const contextoAtualizado = getValidatedGeneralContext(session);
    expect(contextoAtualizado.data.pam).toBe(71.7);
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

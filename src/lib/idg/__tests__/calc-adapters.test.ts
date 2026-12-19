import { describe, expect, it } from 'vitest';
import { InMemoryIDGStore } from '../state/in-memory-store';
import type { ScoreAdapterResult } from '../types';

const SINAIS_VITAIS_VALIDOS = {
  fr: 16,
  spo2: 98,
  pas: 120,
  fc: 80,
  temperatura: 37,
  consciencia: 'alerta',
  o2_suplementar: false,
};

function news2DaAvaliacao(importedPatientContext: Record<string, unknown>): ScoreAdapterResult {
  const store = new InMemoryIDGStore(['febre']);
  store.initializeCase({ importedPatientContext });
  const news2 = store.getEvaluation().integratedScores.find((score) => score.scoreId === 'news2');
  if (!news2) throw new Error('NEWS2 não avaliado');
  return news2;
}

describe('IDG: adaptadores de escores clínicos', () => {
  it('usa o mesmo contrato do motor e preenche metadados reais da calculadora', () => {
    const news2 = news2DaAvaliacao(SINAIS_VITAIS_VALIDOS);

    expect(news2.status).toBe('ok');
    expect(typeof news2.value).toBe('number');
    expect(news2.summary).toBeTruthy();
    expect(news2.clinicalInterpretation).not.toContain('undefined');
    expect(news2.reference).toContain('Royal College of Physicians');
    expect(news2.validationPopulation).toContain('Adultos');
    expect(news2.limitations.length).toBeGreaterThan(0);
  });

  it('mantém escore incompleto quando faltam dados e lista os campos pendentes', () => {
    const news2 = news2DaAvaliacao({ fc: 90 });

    expect(news2.status).toBe('incompleto');
    expect(news2.value).toBeUndefined();
    expect(news2.missingFields).toContain('fr');
    expect(news2.clinicalInterpretation).toContain('Aguardando preenchimento');
  });

  it('rejeita entrada não finita sem produzir valor', () => {
    const news2 = news2DaAvaliacao({ ...SINAIS_VITAIS_VALIDOS, fr: Number.NaN });

    expect(news2.status).toBe('incompleto');
    expect(news2.value).toBeUndefined();
    expect(news2.missingFields).toContain('fr');
  });

  it('não expõe metadados indefinidos quando não há referência', () => {
    const news2 = news2DaAvaliacao(SINAIS_VITAIS_VALIDOS);

    expect(news2.reference).not.toContain('undefined');
    expect(news2.validationPopulation).not.toContain('undefined');
  });
});

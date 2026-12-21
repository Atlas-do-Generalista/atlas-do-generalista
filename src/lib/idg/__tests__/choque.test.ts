import { describe, it, expect } from 'vitest';
import { evaluateIDGState } from '../engine/evaluator';
import { IDGKnowledgeRegistry } from '../knowledge/registry';
import type { IDGState } from '../types';

function state(findings: IDGState['findings'] = {}): IDGState {
  return {
    presentations: ['choque'],
    freeTextDescription: '',
    userInitialHypotheses: [],
    findings,
    testResults: {},
    importedPatientContext: {},
  };
}

describe('IDG — Choque', () => {
  it('tem fluxo funcional: hipóteses, perguntas e exames próprios', () => {
    expect(IDGKnowledgeRegistry.hasFunctionalFlow('choque')).toBe(true);
    const ids = IDGKnowledgeRegistry.getHypothesesForPresentations(['choque']).map((h) => h.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        'choque_septico',
        'choque_cardiogenico',
        'choque_hipovolemico_hemorragico',
        'choque_obstrutivo_tep_tamponamento',
        'choque_anafilatico',
      ]),
    );
    expect(IDGKnowledgeRegistry.getQuestionsForHypotheses(ids).length).toBeGreaterThan(0);
    expect(IDGKnowledgeRegistry.getTestsForHypotheses(ids).length).toBeGreaterThan(0);
  });

  it('entrada incompleta: não confirma e mantém causas perigosas no Eixo 2', () => {
    const evaluation = evaluateIDGState(state());
    for (const h of [...evaluation.axis1Probable, ...evaluation.axis2Critical]) {
      expect(h.status).not.toBe('confirmada');
    }
    const critical = evaluation.axis2Critical.map((h) => h.def.id);
    expect(critical).toEqual(expect.arrayContaining(['choque_obstrutivo_tep_tamponamento', 'choque_anafilatico']));
    expect(evaluation.activeSafetyAlerts).toHaveLength(0);
  });

  it('ausência de dado não vira evidência negativa', () => {
    const evaluation = evaluateIDGState(state());
    for (const h of [...evaluation.axis1Probable, ...evaluation.axis2Critical]) {
      expect(h.matchedContraryFindings).toHaveLength(0);
      expect(h.status).not.toBe('evidencia_contraria');
    }
  });

  it('hipoperfusão + lactato elevado dispara alerta crítico de choque', () => {
    const evaluation = evaluateIDGState(
      state({ choque_hipoperfusao_hipotensao: 'presente', choque_lactato_elevado: 'presente' }),
    );
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_choque_hipoperfusao_lactato')).toBe(true);
  });

  it('alérgeno + broncoespasmo/urticária dispara alerta de anafilaxia', () => {
    const evaluation = evaluateIDGState(
      state({
        choque_exposicao_alergeno: 'presente',
        choque_urticaria_angioedema_broncoespasmo: 'presente',
      }),
    );
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_choque_anafilaxia')).toBe(true);
  });

  it('turgência jugular + dispneia súbita dispara alerta de choque obstrutivo', () => {
    const evaluation = evaluateIDGState(
      state({ choque_turgencia_jugular: 'presente', choque_dispneia_hipoxemia: 'presente' }),
    );
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_choque_obstrutivo')).toBe(true);
  });

  it('sangramento + hipoperfusão dispara alerta hemorrágico', () => {
    const evaluation = evaluateIDGState(
      state({ choque_sangramento_visivel: 'presente', choque_hipoperfusao_hipotensao: 'presente' }),
    );
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_choque_hemorragia')).toBe(true);
  });

  it('dados contraditórios não confirmam hipótese', () => {
    const evaluation = evaluateIDGState(
      state({
        choque_estase_pulmonar: 'presente',
        choque_sangramento_visivel: 'presente',
        choque_hipoperfusao_hipotensao: 'presente',
      }),
    );
    const hipovolemico = evaluation.axis1Probable.find((h) => h.def.id === 'choque_hipovolemico_hemorragico');
    const cardiogenico = evaluation.axis1Probable.find((h) => h.def.id === 'choque_cardiogenico');
    expect(hipovolemico?.status).not.toBe('confirmada');
    expect(cardiogenico?.status).not.toBe('confirmada');
    expect([hipovolemico?.status, cardiogenico?.status]).toContain('indeterminada');
  });
});

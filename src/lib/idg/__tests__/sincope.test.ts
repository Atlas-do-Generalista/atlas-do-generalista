import { describe, it, expect } from 'vitest';
import { evaluateIDGState } from '../engine/evaluator';
import { IDGKnowledgeRegistry } from '../knowledge/registry';
import type { IDGState } from '../types';

function state(findings: IDGState['findings'] = {}): IDGState {
  return {
    presentations: ['sincope'],
    freeTextDescription: '',
    userInitialHypotheses: [],
    findings,
    testResults: {},
    importedPatientContext: {},
  };
}

describe('IDG — Síncope', () => {
  it('tem fluxo funcional: hipóteses, perguntas e exames próprios', () => {
    expect(IDGKnowledgeRegistry.hasFunctionalFlow('sincope')).toBe(true);
    const ids = IDGKnowledgeRegistry.getHypothesesForPresentations(['sincope']).map((h) => h.id);
    expect(ids).toContain('arritmia_grave_sincope');
    expect(IDGKnowledgeRegistry.getQuestionsForHypotheses(ids).length).toBeGreaterThan(0);
    expect(IDGKnowledgeRegistry.getTestsForHypotheses(ids).length).toBeGreaterThan(0);
  });

  it('entrada incompleta: sem achados não confirma e mantém perigosos no Eixo 2', () => {
    const evaluation = evaluateIDGState(state());
    const todas = [...evaluation.axis1Probable, ...evaluation.axis2Critical];
    for (const h of todas) expect(h.status).not.toBe('confirmada');
    expect(evaluation.axis2Critical.map((h) => h.def.id)).toContain('arritmia_grave_sincope');
    expect(evaluation.activeSafetyAlerts).toHaveLength(0);
  });

  it('ausência de dado não vira evidência negativa', () => {
    const evaluation = evaluateIDGState(state());
    for (const h of [...evaluation.axis1Probable, ...evaluation.axis2Critical]) {
      expect(h.matchedContraryFindings).toHaveLength(0);
      expect(h.status).not.toBe('evidencia_contraria');
    }
  });

  it('sinal de gravidade: síncope sem pródromo + cardiopatia dispara alerta', () => {
    const evaluation = evaluateIDGState(
      state({
        sincope_sem_prodromo_ou_esforco: 'presente',
        cardiopatia_estrutural: 'presente',
      }),
    );
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_sincope_esforco_cardiopatia')).toBe(true);
  });

  it('dados contraditórios: pródromo reflexo e ECG alterado não confirmam vasovagal', () => {
    const evaluation = evaluateIDGState(
      state({
        sincope_prodromo_reflexo: 'presente',
        sincope_ecg_alterado: 'presente',
      }),
    );
    const vasovagal = evaluation.axis1Probable.find((h) => h.def.id === 'sincope_reflexa_vasovagal');
    expect(vasovagal!.status).not.toBe('confirmada');
    expect(vasovagal!.status).toBe('indeterminada');
  });

  it('hemorragia + ortostase dispara alerta de choque hemorrágico', () => {
    const evaluation = evaluateIDGState(
      state({
        sincope_sinais_hemorragia: 'presente',
        sincope_ortostase: 'presente',
      }),
    );
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_sincope_hemorragia_choque')).toBe(true);
  });
});

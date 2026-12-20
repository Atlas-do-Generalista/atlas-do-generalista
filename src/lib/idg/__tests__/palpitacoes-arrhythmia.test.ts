import { describe, it, expect } from 'vitest';
import { evaluateIDGState } from '../engine/evaluator';
import { IDGKnowledgeRegistry } from '../knowledge/registry';
import type { IDGState } from '../types';

function state(findings: IDGState['findings'] = {}): IDGState {
  return {
    presentations: ['palpitacoes'],
    freeTextDescription: '',
    userInitialHypotheses: [],
    findings,
    testResults: {},
    importedPatientContext: {},
  };
}

describe('IDG — Palpitações / Taquiarritmias', () => {
  it('tem fluxo funcional: hipóteses, perguntas e exames próprios', () => {
    expect(IDGKnowledgeRegistry.hasFunctionalFlow('palpitacoes')).toBe(true);
    const hypotheses = IDGKnowledgeRegistry.getHypothesesForPresentations(['palpitacoes']);
    const ids = hypotheses.map((h) => h.id);
    expect(ids).toContain('taquicardia_ventricular');
    expect(ids).toContain('fibrilacao_atrial_alta_resposta');
    expect(IDGKnowledgeRegistry.getQuestionsForHypotheses(ids).length).toBeGreaterThan(0);
    expect(IDGKnowledgeRegistry.getTestsForHypotheses(ids).length).toBeGreaterThan(0);
  });

  it('entrada válida: ritmo irregular sem P favorece FA sem confirmar diagnóstico', () => {
    const evaluation = evaluateIDGState(state({ ritmo_irregularmente_irregular: 'presente' }));
    const fa = evaluation.axis1Probable.find((h) => h.def.id === 'fibrilacao_atrial_alta_resposta');
    expect(fa).toBeDefined();
    expect(fa!.status).not.toBe('confirmada');
    expect(fa!.matchedFavorableFindings.length).toBeGreaterThan(0);
  });

  it('entrada incompleta: sem achados não confirma nada e lista pendências críticas', () => {
    const evaluation = evaluateIDGState(state());
    const todas = [...evaluation.axis1Probable, ...evaluation.axis2Critical];
    expect(todas.length).toBeGreaterThan(0);
    for (const h of todas) expect(h.status).not.toBe('confirmada');
    const tv = evaluation.axis2Critical.find((h) => h.def.id === 'taquicardia_ventricular');
    expect(tv!.missingCriticalFindings.length).toBeGreaterThan(0);
  });

  it('ausência de dados nunca vira evidência negativa', () => {
    const evaluation = evaluateIDGState(state());
    for (const h of [...evaluation.axis1Probable, ...evaluation.axis2Critical]) {
      expect(h.matchedContraryFindings).toHaveLength(0);
      expect(h.status).not.toBe('evidencia_contraria');
    }
  });

  it('dados contraditórios: QRS largo e taquicardia estreita simultâneos tornam a hipótese indeterminada', () => {
    const evaluation = evaluateIDGState(
      state({
        ecg_qrs_largo_no_episodio: 'presente',
        ecg_taquicardia_regular_estreita: 'presente',
      }),
    );
    const tv = evaluation.axis1Probable.find((h) => h.def.id === 'taquicardia_ventricular');
    expect(tv!.status).toBe('indeterminada');
    expect(tv!.status).not.toBe('confirmada');
  });

  it('sinal de gravidade: QRS largo + instabilidade dispara alerta crítico de TV instável', () => {
    const evaluation = evaluateIDGState(
      state({
        ecg_qrs_largo_no_episodio: 'presente',
        instabilidade_no_episodio: 'presente',
      }),
    );
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_tv_instavel')).toBe(true);
    expect(evaluation.unconsideredDangerous.some((h) => h.def.id === 'taquicardia_ventricular')).toBe(true);
  });

  it('diagnóstico perigoso permanece no Eixo 2 mesmo sem achados', () => {
    const evaluation = evaluateIDGState(state());
    const ids = evaluation.axis2Critical.map((h) => h.def.id);
    expect(ids).toContain('taquicardia_ventricular');
    expect(ids).toContain('bloqueio_av_avancado');
  });

  it('pré-excitação + ritmo irregular dispara alerta de FA pré-excitada', () => {
    const evaluation = evaluateIDGState(
      state({
        preexcitacao_delta: 'presente',
        ritmo_irregularmente_irregular: 'presente',
      }),
    );
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_fa_preexcitada')).toBe(true);
  });
});

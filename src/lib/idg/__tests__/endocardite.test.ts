import { describe, it, expect } from 'vitest';
import { evaluateIDGState } from '../engine/evaluator';
import { IDGKnowledgeRegistry } from '../knowledge/registry';
import type { IDGState } from '../types';

function state(findings: IDGState['findings'] = {}): IDGState {
  return {
    presentations: ['febre'],
    freeTextDescription: '',
    userInitialHypotheses: [],
    findings,
    testResults: {},
    importedPatientContext: {},
  };
}

describe('IDG — Endocardite infecciosa', () => {
  it('existe como hipótese perigosa da apresentação febre', () => {
    expect(IDGKnowledgeRegistry.getHypothesisById('endocardite_infecciosa')).toBeDefined();
    expect(IDGKnowledgeRegistry.hasFunctionalFlow('febre')).toBe(true);
  });

  it('sem achados não confirma e não dispara alerta', () => {
    const evaluation = evaluateIDGState(state());
    for (const h of [...evaluation.axis1Probable, ...evaluation.axis2Critical]) {
      expect(h.status).not.toBe('confirmada');
    }
    expect(evaluation.activeSafetyAlerts).toHaveLength(0);
  });

  it('sopro novo + fatores de risco tornam a hipótese evidente, sem confirmar', () => {
    const evaluation = evaluateIDGState(
      state({ endocardite_sopro_novo: 'presente', endocardite_fatores_risco: 'presente' }),
    );
    const hipotese = [...evaluation.axis1Probable, ...evaluation.axis2Critical].find((h) => h.def.id === 'endocardite_infecciosa');
    expect(hipotese).toBeDefined();
    expect(hipotese!.status).not.toBe('confirmada');
    expect(hipotese!.matchedFavorableFindings.length).toBeGreaterThanOrEqual(2);
  });
});

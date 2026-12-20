import { describe, it, expect } from 'vitest';
import { evaluateIDGState } from '../engine/evaluator';
import { IDGKnowledgeRegistry } from '../knowledge/registry';
import type { IDGState } from '../types';

function state(findings: IDGState['findings'] = {}): IDGState {
  return {
    presentations: ['cefaleia_aguda'],
    freeTextDescription: '',
    userInitialHypotheses: [],
    findings,
    testResults: {},
    importedPatientContext: {},
  };
}

describe('IDG — Cefaleia aguda', () => {
  it('tem fluxo funcional e cobre HSA, dissecção e HIC', () => {
    expect(IDGKnowledgeRegistry.hasFunctionalFlow('cefaleia_aguda')).toBe(true);
    for (const id of ['hemorragia_subaracnoidea', 'disseccao_arterial_cervical', 'cefaleia_hipertensao_intracraniana']) {
      expect(IDGKnowledgeRegistry.getHypothesisById(id), id).toBeDefined();
    }
  });

  it('sem achados não confirma e não dispara alerta', () => {
    const evaluation = evaluateIDGState(state());
    for (const h of [...evaluation.axis1Probable, ...evaluation.axis2Critical]) {
      expect(h.status).not.toBe('confirmada');
    }
    expect(evaluation.activeSafetyAlerts).toHaveLength(0);
  });

  it('trovoada + meningismo dispara alerta de HSA', () => {
    const evaluation = evaluateIDGState(
      state({ cefaleia_trovoada_subita: 'presente', cefaleia_rigidez_nuca: 'presente' }),
    );
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_cefaleia_trovoada_hsa')).toBe(true);
  });

  it('suspeita de arterite dispara alerta de ameaça visual', () => {
    const evaluation = evaluateIDGState(state({ cefaleia_arterite_suspeita: 'presente' }));
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_cefaleia_arterite')).toBe(true);
  });

  it('olho vermelho com dor ocular dispara alerta de glaucoma', () => {
    const evaluation = evaluateIDGState(state({ cefaleia_olho_vermelho_dor_ocular: 'presente' }));
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_cefaleia_glaucoma')).toBe(true);
  });

  it('trovoada é evidência contrária à cefaleia primária', () => {
    const evaluation = evaluateIDGState(
      state({ cefaleia_trovoada_subita: 'presente', cefaleia_padrao_recorrente_conhecido: 'presente' }),
    );
    const primaria = evaluation.axis1Probable.find((h) => h.def.id === 'cefaleia_primaria_migranea_tensional');
    expect(primaria).toBeDefined();
    expect(primaria!.status).not.toBe('confirmada');
    expect(primaria!.matchedContraryFindings.length).toBeGreaterThan(0);
  });

  it('trovoada isolada já dispara alerta de HSA (sangramento sentinela)', () => {
    const evaluation = evaluateIDGState(state({ cefaleia_trovoada_subita: 'presente' }));
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_cefaleia_trovoada_hsa')).toBe(true);
  });
});

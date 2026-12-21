import { describe, it, expect } from 'vitest';
import { evaluateIDGState } from '../engine/evaluator';
import { IDGKnowledgeRegistry } from '../knowledge/registry';
import type { IDGState } from '../types';

function state(findings: IDGState['findings'] = {}): IDGState {
  return {
    presentations: ['sangramento'],
    freeTextDescription: '',
    userInitialHypotheses: [],
    findings,
    testResults: {},
    importedPatientContext: {},
  };
}

describe('IDG — Sangramento', () => {
  it('tem fluxo funcional e hipóteses perigosas primárias', () => {
    expect(IDGKnowledgeRegistry.hasFunctionalFlow('sangramento')).toBe(true);
    for (const id of ['choque_hemorragico', 'hemorragia_digestiva_alta_macica']) {
      expect(IDGKnowledgeRegistry.getHypothesisById(id), id).toBeDefined();
    }
  });

  it('sem achados não confirma e não dispara alertas', () => {
    const evaluation = evaluateIDGState(state());
    for (const h of [...evaluation.axis1Probable, ...evaluation.axis2Critical]) {
      expect(h.status).not.toBe('confirmada');
      expect(h.matchedContraryFindings).toHaveLength(0);
    }
    expect(evaluation.activeSafetyAlerts).toHaveLength(0);
  });

  it('instabilidade + sangramento volumoso dispara alerta de choque hemorrágico', () => {
    const evaluation = evaluateIDGState(
      state({ sangramento_instabilidade: 'presente', sangramento_visivel_volumoso: 'presente' }),
    );
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_sangramento_choque')).toBe(true);
  });

  it('hematêmese em cirrótico dispara alerta varicoso', () => {
    const evaluation = evaluateIDGState(
      state({ sangramento_hematemese_melena: 'presente', sangramento_cirrose_hipertensao_portal: 'presente' }),
    );
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_sangramento_varicoso')).toBe(true);
  });

  it('sangramento vaginal volumoso com gestação possível dispara alerta obstétrico', () => {
    const evaluation = evaluateIDGState(
      state({ sangramento_vaginal_volumoso: 'presente', sangramento_gestacao_possivel: 'presente' }),
    );
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_sangramento_obstetrico')).toBe(true);
  });

  it('hemoptise com via aérea comprometida dispara alerta de asfixia', () => {
    const evaluation = evaluateIDGState(
      state({ sangramento_hemoptise: 'presente', sangramento_via_aerea_comprometida: 'presente' }),
    );
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_sangramento_via_aerea')).toBe(true);
  });

  it('instabilidade isolada com sangramento suspeito dispara alerta de choque', () => {
    const evaluation = evaluateIDGState(state({ sangramento_instabilidade: 'presente' }));
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_sangramento_choque')).toBe(true);
  });
});

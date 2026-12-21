import { describe, it, expect } from 'vitest';
import { evaluateIDGState } from '../engine/evaluator';
import { IDGKnowledgeRegistry } from '../knowledge/registry';
import type { IDGState } from '../types';

function state(findings: IDGState['findings'] = {}): IDGState {
  return {
    presentations: ['alteracao_consciencia'],
    freeTextDescription: '',
    userInitialHypotheses: [],
    findings,
    testResults: {},
    importedPatientContext: {},
  };
}

describe('IDG — Alteração de consciência', () => {
  it('tem fluxo funcional e cobre as hipóteses perigosas primárias', () => {
    expect(IDGKnowledgeRegistry.hasFunctionalFlow('alteracao_consciencia')).toBe(true);
    for (const id of [
      'hipoglicemia_grave',
      'hemorragia_intracraniana',
      'meningite_encefalite',
      'intoxicacao_exogena',
    ]) {
      expect(IDGKnowledgeRegistry.getHypothesisById(id), id).toBeDefined();
    }
  });

  it('sem achados não confirma nada e mantém condições perigosas no Eixo 2', () => {
    const evaluation = evaluateIDGState(state());
    for (const h of [...evaluation.axis1Probable, ...evaluation.axis2Critical]) {
      expect(h.status).not.toBe('confirmada');
      expect(h.matchedContraryFindings).toHaveLength(0);
    }
    expect(evaluation.axis2Critical.map((h) => h.def.id)).toEqual(
      expect.arrayContaining(['hipoglicemia_grave', 'hemorragia_intracraniana', 'meningite_encefalite']),
    );
    expect(evaluation.activeSafetyAlerts).toHaveLength(0);
  });

  it('hipoglicemia com rebaixamento dispara alerta imediato', () => {
    const evaluation = evaluateIDGState(
      state({ consciencia_hipoglicemia: 'presente', consciencia_glasgow_rebaixado: 'presente' }),
    );
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_consciencia_hipoglicemia')).toBe(true);
  });

  it('déficit focal com rebaixamento dispara alerta de herniação', () => {
    const evaluation = evaluateIDGState(
      state({ consciencia_deficit_focal_pupila: 'presente', consciencia_glasgow_rebaixado: 'presente' }),
    );
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_consciencia_herniacao')).toBe(true);
  });

  it('meningismo com rebaixamento dispara alerta de meningite', () => {
    const evaluation = evaluateIDGState(
      state({ consciencia_rigidez_nuca_febre: 'presente', consciencia_glasgow_rebaixado: 'presente' }),
    );
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_consciencia_meningite')).toBe(true);
  });

  it('sedativos com instabilidade vital disparam alerta de opioide', () => {
    const evaluation = evaluateIDGState(
      state({ consciencia_uso_sedativos: 'presente', consciencia_instabilidade_vital: 'presente' }),
    );
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_consciencia_opioide')).toBe(true);
  });

  it('evidência favorável não é apresentada como confirmação', () => {
    const evaluation = evaluateIDGState(state({ consciencia_hipoglicemia: 'presente' }));
    const hipoglicemia = evaluation.axis2Critical.find((h) => h.def.id === 'hipoglicemia_grave');
    expect(hipoglicemia).toBeDefined();
    expect(hipoglicemia!.status).not.toBe('confirmada');
    expect(['evidencia_favoravel', 'indeterminada']).toContain(hipoglicemia!.status);
  });

  it('hipoglicemia isolada dispara alerta imediato', () => {
    const evaluation = evaluateIDGState(state({ consciencia_hipoglicemia: 'presente' }));
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_consciencia_hipoglicemia')).toBe(true);
  });

  it('anisocoria isolada dispara alerta de herniação', () => {
    const evaluation = evaluateIDGState(state({ consciencia_deficit_focal_pupila: 'presente' }));
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_consciencia_herniacao')).toBe(true);
  });
});

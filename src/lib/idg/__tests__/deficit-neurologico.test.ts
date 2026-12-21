import { describe, it, expect } from 'vitest';
import { evaluateIDGState } from '../engine/evaluator';
import { IDGKnowledgeRegistry } from '../knowledge/registry';
import type { IDGState } from '../types';

function state(findings: IDGState['findings'] = {}): IDGState {
  return {
    presentations: ['deficit_neurologico'],
    freeTextDescription: '',
    userInitialHypotheses: [],
    findings,
    testResults: {},
    importedPatientContext: {},
  };
}

describe('IDG — Déficit neurológico focal', () => {
  it('tem fluxo funcional e cobre as hipóteses perigosas primárias', () => {
    expect(IDGKnowledgeRegistry.hasFunctionalFlow('deficit_neurologico')).toBe(true);
    for (const id of ['avc_isquemico_agudo', 'avc_hemorragico', 'trombose_venosa_cerebral']) {
      expect(IDGKnowledgeRegistry.getHypothesisById(id), id).toBeDefined();
    }
  });

  it('sem achados não confirma nada e mantém AVC/TVC no Eixo 2', () => {
    const evaluation = evaluateIDGState(state());
    for (const h of [...evaluation.axis1Probable, ...evaluation.axis2Critical]) {
      expect(h.status).not.toBe('confirmada');
      expect(h.matchedContraryFindings).toHaveLength(0);
    }
    expect(evaluation.axis2Critical.map((h) => h.def.id)).toEqual(
      expect.arrayContaining(['avc_isquemico_agudo', 'avc_hemorragico', 'trombose_venosa_cerebral']),
    );
    expect(evaluation.activeSafetyAlerts).toHaveLength(0);
  });

  it('início súbito + déficit focal dispara alerta tempo-cérebro', () => {
    const evaluation = evaluateIDGState(
      state({ deficit_inicio_subito_horario: 'presente', deficit_focal_motor_linguagem: 'presente' }),
    );
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_deficit_tempo_cerebro')).toBe(true);
  });

  it('hipoglicemia + déficit focal dispara alerta de mimetizador antes de concluir AVC', () => {
    const evaluation = evaluateIDGState(
      state({ deficit_hipoglicemia: 'presente', deficit_focal_motor_linguagem: 'presente' }),
    );
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_deficit_hipoglicemia')).toBe(true);
  });

  it('anisocoria/rebaixamento com cefaleia dispara alerta de herniação', () => {
    const evaluation = evaluateIDGState(
      state({ deficit_pupila_glasgow: 'presente', deficit_cefaleia_vomito_rebaixamento: 'presente' }),
    );
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_deficit_herniacao')).toBe(true);
  });

  it('fatores trombóticos com cefaleia progressiva disparam alerta de TVC', () => {
    const evaluation = evaluateIDGState(
      state({ deficit_fatores_trombose: 'presente', deficit_cefaleia_vomito_rebaixamento: 'presente' }),
    );
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_deficit_trombose_venosa')).toBe(true);
  });

  it('hipoglicemia é evidência contrária ao AVC e não o confirma', () => {
    const evaluation = evaluateIDGState(
      state({ deficit_hipoglicemia: 'presente', deficit_focal_motor_linguagem: 'presente' }),
    );
    const avc = evaluation.axis1Probable.find((h) => h.def.id === 'avc_isquemico_agudo');
    expect(avc).toBeDefined();
    expect(avc!.status).not.toBe('confirmada');
    expect(avc!.matchedContraryFindings.length).toBeGreaterThan(0);
  });

  it('déficit focal isolado dispara alerta tempo-cérebro (AVC ao despertar)', () => {
    const evaluation = evaluateIDGState(state({ deficit_focal_motor_linguagem: 'presente' }));
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_deficit_tempo_cerebro')).toBe(true);
  });
});

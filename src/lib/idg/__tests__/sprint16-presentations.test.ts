import { describe, it, expect } from 'vitest';
import { IDGKnowledgeRegistry } from '../knowledge/registry';
import { CLINICAL_PRESENTATIONS } from '../knowledge/presentations';
import { evaluateIDGState } from '../engine/evaluator';
import type { ClinicalPresentationId, IDGState } from '../types';

function baseState(presentations: ClinicalPresentationId[]): IDGState {
  return {
    presentations,
    freeTextDescription: '',
    userInitialHypotheses: [],
    findings: {},
    testResults: {},
    importedPatientContext: {},
  };
}

const TODAS = Object.keys(CLINICAL_PRESENTATIONS) as ClinicalPresentationId[];

describe('Sprint 16 / A3 — Contrato das 13 apresentações do IDG', () => {
  it('inventário de fluxo funcional (evidência por apresentação)', () => {
    const funcional = TODAS.filter((id) => IDGKnowledgeRegistry.hasFunctionalFlow(id));
    const semFluxo = TODAS.filter((id) => !IDGKnowledgeRegistry.hasFunctionalFlow(id));
    // Registro esperado após auditoria: apenas módulos com base de conhecimento completa.
    expect(funcional.sort()).toEqual(
      ['dor_abdominal', 'dor_toracica', 'dor_vertebral', 'febre', 'obstipacao'].sort(),
    );
    expect(semFluxo.sort()).toEqual(
      [
        'alteracao_consciencia',
        'cefaleia_aguda',
        'choque',
        'deficit_neurologico',
        'dispneia',
        'palpitacoes',
        'sangramento',
        'sincope',
      ].sort(),
    );
  });

  it.each(TODAS)(
    'apresentação "%s": avaliação sem achados não lança e nunca confirma hipótese',
    (id) => {
      const evaluation = evaluateIDGState(baseState([id]));
      const todas = [...evaluation.axis1Probable, ...evaluation.axis2Critical];
      for (const h of todas) {
        expect(h.def.id).toBeTruthy();
        expect(h.status).not.toBe('confirmada');
        expect(h.matchedFavorableFindings).toHaveLength(0);
        expect(h.matchedContraryFindings).toHaveLength(0);
      }
      // Ausência de dado nunca dispara alerta crítico.
      expect(evaluation.activeSafetyAlerts).toHaveLength(0);
    },
  );

  it.each(TODAS)(
    'apresentação "%s": ausência de dados essenciais aparece como pendência, não como resultado negativo',
    (id) => {
      const evaluation = evaluateIDGState(baseState([id]));
      for (const h of evaluation.axis2Critical) {
        expect(h.status).not.toBe('evidencia_contraria');
        if (h.def.favorableFindings.some((f) => f.impact === 'forte_favoravel')) {
          expect(h.missingCriticalFindings.length).toBeGreaterThan(0);
        }
      }
    },
  );

  it.each(TODAS.filter((id) => IDGKnowledgeRegistry.hasFunctionalFlow(id)))(
    'apresentação funcional "%s": diagnósticos perigosos classificados aparecem no Eixo 2',
    (id) => {
      const def = CLINICAL_PRESENTATIONS[id];
      const evaluation = evaluateIDGState(baseState([id]));
      for (const hipoteseId of def.primaryDangerousHypothesisIds) {
        const hipotese = IDGKnowledgeRegistry.getHypothesisById(hipoteseId);
        if (!hipotese) continue;
        const classificadaComoPerigosa =
          hipotese.dangerLevel === 'critico' ||
          hipotese.dangerLevel === 'alto' ||
          hipotese.isTimeSensitive;
        if (!classificadaComoPerigosa) continue;
        expect(
          evaluation.axis2Critical.some((h) => h.def.id === hipoteseId),
          `${id}: ${hipoteseId} deveria estar no Eixo 2`,
        ).toBe(true);
      }
    },
  );

  it('documenta inconsistência: fecaloma é declarado perigoso primário, mas dangerLevel "moderado" o exclui do Eixo 2', () => {
    const def = CLINICAL_PRESENTATIONS.obstipacao;
    expect(def.primaryDangerousHypothesisIds).toContain('fecaloma_impactacao_fecal');
    const hipotese = IDGKnowledgeRegistry.getHypothesisById('fecaloma_impactacao_fecal');
    expect(hipotese?.dangerLevel).toBe('moderado');
    expect(hipotese?.isTimeSensitive).toBe(false);
    const evaluation = evaluateIDGState(baseState(['obstipacao']));
    // Comportamento atual: NÃO aparece no Eixo 2 apesar de ser perigoso primário.
    // Requer revisão clínica (não alterado nesta sprint sem referência).
    expect(evaluation.axis2Critical.some((h) => h.def.id === 'fecaloma_impactacao_fecal')).toBe(false);
  });

  it('dados contraditórios (achado presente e depois ausente) não são interpretados como confirmação', () => {
    const state = baseState(['dor_toracica']);
    state.findings = {
      dor_subita_intensidade_maxima: 'presente',
      assimetria_pulsos_ou_pa: 'ausente',
    };
    const evaluation = evaluateIDGState(state);
    const aorta = evaluation.axis2Critical.find((h) => h.def.id === 'disseccao_aorta');
    expect(aorta).toBeDefined();
    expect(aorta!.status).not.toBe('confirmada');
    expect(aorta!.matchedFavorableFindings.length).toBeGreaterThan(0);
  });

  it('sinal de gravidade presente dispara alerta crítico e cognitive forcing', () => {
    const state = baseState(['dor_toracica']);
    state.findings = {
      dor_subita_intensidade_maxima: 'presente',
      assimetria_pulsos_ou_pa: 'presente',
    };
    const evaluation = evaluateIDGState(state);
    expect(evaluation.activeSafetyAlerts.some((a) => a.id === 'alerta_disseccao_dor_maxima_pulsos')).toBe(true);
    expect(evaluation.unconsideredDangerous.some((h) => h.def.id === 'disseccao_aorta')).toBe(true);
  });

  it('hipótese perigosa cogitada pelo médico sai do cognitive forcing', () => {
    const state = baseState(['dor_toracica']);
    state.userInitialHypotheses = ['dissecção de aorta'];
    state.findings = {
      dor_subita_intensidade_maxima: 'presente',
      assimetria_pulsos_ou_pa: 'presente',
    };
    const evaluation = evaluateIDGState(state);
    expect(evaluation.unconsideredDangerous.some((h) => h.def.id === 'disseccao_aorta')).toBe(false);
  });

  it('apresentação sem fluxo funcional: UI desabilita e não há hipótese específica da apresentação', () => {
    expect(IDGKnowledgeRegistry.hasFunctionalFlow('dispneia')).toBe(false);
    const evaluation = evaluateIDGState(baseState(['dispneia']));
    // O motor ainda pode exibir hipóteses perigosas compartilhadas (segurança),
    // mas nenhuma hipótese é própria da apresentação sem módulo.
    const todas = [...evaluation.axis1Probable, ...evaluation.axis2Critical];
    expect(todas.every((h) => h.def.presentationId !== 'dispneia')).toBe(true);
  });
});

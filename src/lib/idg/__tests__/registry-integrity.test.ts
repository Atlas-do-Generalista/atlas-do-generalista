import { describe, expect, it } from 'vitest';
import { IDGKnowledgeRegistry } from '../knowledge/registry';

/**
 * Integridade do registro de conhecimento: o registry concatena módulos.
 * IDs duplicados no mesmo tipo fazem o motor resolver apenas um deles e
 * podem duplicar itens na interface.
 */
describe('IDG — integridade do registro de conhecimento', () => {
  it.each([
    ['hipóteses', IDGKnowledgeRegistry.getAllHypotheses()],
    ['perguntas', IDGKnowledgeRegistry.getAllQuestions()],
    ['exames', IDGKnowledgeRegistry.getAllTests()],
    ['alertas', IDGKnowledgeRegistry.getAllAlerts()],
  ])('%s têm IDs únicos', (_tipo, items) => {
    const ids = items.map((item) => item.id);
    const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
    expect([...new Set(duplicates)]).toEqual([]);
  });

  it('módulos novos referenciam perguntas e exames existentes', () => {
    const questionIds = new Set(IDGKnowledgeRegistry.getAllQuestions().map((q) => q.id));
    const testIds = new Set(IDGKnowledgeRegistry.getAllTests().map((t) => t.id));
    const hypotheses = IDGKnowledgeRegistry.getAllHypotheses().filter((h) =>
      ['choque', 'dispneia', 'alteracao_consciencia', 'deficit_neurologico', 'sangramento', 'cefaleia_aguda'].includes(h.presentationId),
    );
    expect(hypotheses.length).toBeGreaterThan(0);
    for (const hypothesis of hypotheses) {
      for (const id of hypothesis.relevantQuestionIds) {
        expect(questionIds.has(id), `${hypothesis.id}: pergunta ausente ${id}`).toBe(true);
      }
      for (const id of hypothesis.relevantTestIds) {
        expect(testIds.has(id), `${hypothesis.id}: exame ausente ${id}`).toBe(true);
      }
    }
  });

  it('todo achado que dispara alerta de segurança é alcançável pela UI', () => {
    const collectable = new Set(IDGKnowledgeRegistry.getAllQuestions().map((q) => q.targetFindingId));
    const unreachable = IDGKnowledgeRegistry.getAllAlerts().flatMap((alert) => {
      const missing = alert.triggeredByFindings.filter((findingId) => !collectable.has(findingId));
      // Em 'any' basta um gatilho alcançável; em 'all' todos precisam ser.
      if (alert.triggerMode === 'any' && missing.length < alert.triggeredByFindings.length) return [];
      return missing.map((findingId) => `${alert.id} → ${findingId}`);
    });
    expect(unreachable).toEqual([]);
  });

  // Dívida legada conhecida: outras apresentações ainda referenciam hipóteses
  // ausentes (registrado em NIGHT_SHIFT.md). Módulos novos são exigidos íntegros.
  it('hipóteses perigosas primárias de choque e dispneia existem no registro', () => {
    for (const presentation of IDGKnowledgeRegistry.getAllPresentations().filter((p) =>
      ['choque', 'dispneia', 'alteracao_consciencia', 'deficit_neurologico', 'sangramento', 'cefaleia_aguda'].includes(p.id),
    )) {
      for (const hypothesisId of presentation.primaryDangerousHypothesisIds) {
        expect(
          IDGKnowledgeRegistry.getHypothesisById(hypothesisId),
          `${presentation.id}: hipótese perigosa ausente ${hypothesisId}`,
        ).toBeDefined();
      }
    }
  });

  it('todo achado das hipóteses novas é coletável por alguma pergunta', () => {
    const collectable = new Set(IDGKnowledgeRegistry.getAllQuestions().map((q) => q.targetFindingId));
    const hypotheses = IDGKnowledgeRegistry.getAllHypotheses().filter((h) =>
      ['choque', 'dispneia', 'alteracao_consciencia', 'deficit_neurologico', 'sangramento', 'cefaleia_aguda'].includes(h.presentationId),
    );
    const orphans = hypotheses.flatMap((h) =>
      [...h.favorableFindings, ...h.contraryFindings]
        .map((f) => f.findingId)
        .filter((id) => !collectable.has(id))
        .map((id) => `${h.id} → ${id}`),
    );
    expect(orphans).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { detectContradictions } from '../engine/contradictions';
import { evaluateIDGState } from '../engine/evaluator';
import { CONTRADICTION_PAIRS } from '../knowledge/contradictions';
import { IDGKnowledgeRegistry } from '../knowledge/registry';
import type { IDGState } from '../types';

describe('Contradições nos achados', () => {
  it('detecta par mutuamente exclusivo quando ambos estão presentes', () => {
    const encontradas = detectContradictions({
      beta_hcg_positivo: 'presente',
      beta_hcg_negativo: 'presente',
    });
    expect(encontradas).toHaveLength(1);
    expect(encontradas[0].message).toContain('Beta-hCG positivo');
    expect(encontradas[0].message).toContain('Beta-hCG negativo');
  });

  it.each([
    [{ beta_hcg_positivo: 'presente', beta_hcg_negativo: 'ausente' }],
    [{ beta_hcg_positivo: 'presente', beta_hcg_negativo: 'desconhecido' }],
    [{ beta_hcg_positivo: 'presente' }],
    [{ beta_hcg_positivo: 'ausente', beta_hcg_negativo: 'ausente' }],
  ])('não detecta quando falta um lado presente: %o', (findings) => {
    expect(detectContradictions(findings as IDGState['findings'])).toHaveLength(0);
  });

  it('detecta múltiplos pares independentes', () => {
    const encontradas = detectContradictions({
      beta_hcg_positivo: 'presente',
      beta_hcg_negativo: 'presente',
      d_dimero_elevado: 'presente',
      d_dimero_normal_em_baixo_risco: 'presente',
    });
    expect(encontradas).toHaveLength(2);
  });

  it('todo ID de par contraditório é um achado conhecido do conhecimento', () => {
    const conhecidos = new Set<string>();
    for (const hypothesis of IDGKnowledgeRegistry.getAllHypotheses()) {
      for (const finding of [...hypothesis.favorableFindings, ...hypothesis.contraryFindings]) {
        conhecidos.add(finding.findingId);
      }
      for (const criterion of hypothesis.exclusionCriteria) conhecidos.add(criterion.requiresFindingId);
    }
    for (const question of IDGKnowledgeRegistry.getAllQuestions()) conhecidos.add(question.targetFindingId);

    const desconhecidos = CONTRADICTION_PAIRS.flatMap((par) => [par.a, par.b]).filter((id) => !conhecidos.has(id));
    expect([...new Set(desconhecidos)]).toEqual([]);
  });

  it('a síntese SOAP expõe os dados contraditórios sem removê-los do registro', () => {
    const state: IDGState = {
      presentations: ['dor_abdominal'],
      freeTextDescription: '',
      userInitialHypotheses: [],
      findings: { beta_hcg_positivo: 'presente', beta_hcg_negativo: 'presente' },
      testResults: {},
      importedPatientContext: {},
    };
    const evaluation = evaluateIDGState(state);
    expect(evaluation.soap.assessment.contradictions).toHaveLength(1);
    expect(evaluation.soap.formattedMarkdown).toContain('Dados contraditórios');
  });

  it('sem contradição a síntese informa explicitamente que não há par', () => {
    const state: IDGState = {
      presentations: ['dor_abdominal'],
      freeTextDescription: '',
      userInitialHypotheses: [],
      findings: {},
      testResults: {},
      importedPatientContext: {},
    };
    expect(evaluateIDGState(state).soap.assessment.contradictions).toEqual([]);
  });
});

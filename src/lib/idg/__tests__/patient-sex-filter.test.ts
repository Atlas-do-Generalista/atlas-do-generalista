import { describe, expect, it } from 'vitest';
import { InMemoryIDGStore } from '../state/in-memory-store';

describe('IDG — filtro de hipóteses por sexo informado', () => {
  it('não sugere gravidez ectópica quando o sexo masculino está no contexto estruturado', () => {
    const store = new InMemoryIDGStore(['dor_abdominal']);
    store.setPatientDemographics({ sexo: 'masculino' });
    store.setFreeTextDescription('Paciente do sexo masculino, 55 anos, com dor abdominal.');
    store.setFinding('sangramento_vaginal_com_dor_pelvica', 'presente');
    store.setFinding('beta_hcg_positivo', 'presente');

    const evaluation = store.getEvaluation();
    const activeHypotheses = [...evaluation.axis1Probable, ...evaluation.axis2Critical];

    expect(activeHypotheses.some((hypothesis) => hypothesis.def.id === 'gravidez_ectopica_rota')).toBe(false);
    expect(evaluation.suggestedTests.some((test) => test.id === 'beta_hcg_quantitativo')).toBe(false);
    expect(evaluation.suggestedQuestions.some((question) => question.targetFindingId === 'sangramento_vaginal_com_dor_pelvica')).toBe(false);
    expect(evaluation.activeSafetyAlerts.some((alert) => alert.relatedHypothesisId === 'gravidez_ectopica_rota')).toBe(false);
    expect(evaluation.soap.subjective).toContain('55 anos, sexo masculino');
  });

  it('texto livre mencionando "homem" não elimina hipótese perigosa sem dado estruturado', () => {
    const store = new InMemoryIDGStore(['dor_abdominal']);
    store.setFreeTextDescription('Paciente acompanhado pelo marido, homem, 40 anos.');
    store.setFinding('sangramento_vaginal_com_dor_pelvica', 'presente');
    store.setFinding('beta_hcg_positivo', 'presente');

    const evaluation = store.getEvaluation();
    const activeHypotheses = [...evaluation.axis1Probable, ...evaluation.axis2Critical];

    expect(activeHypotheses.some((hypothesis) => hypothesis.def.id === 'gravidez_ectopica_rota')).toBe(true);
    expect(evaluation.activeSafetyAlerts.some((alert) => alert.relatedHypothesisId === 'gravidez_ectopica_rota')).toBe(true);
  });

  it('mantém gravidez ectópica no diferencial quando o sexo feminino está informado', () => {
    const store = new InMemoryIDGStore(['dor_abdominal']);
    store.setPatientDemographics({ sexo: 'feminino' });
    store.setFinding('sangramento_vaginal_com_dor_pelvica', 'presente');
    store.setFinding('beta_hcg_positivo', 'presente');

    const evaluation = store.getEvaluation();

    expect(
      [...evaluation.axis1Probable, ...evaluation.axis2Critical]
        .some((hypothesis) => hypothesis.def.id === 'gravidez_ectopica_rota'),
    ).toBe(true);
    expect(evaluation.activeSafetyAlerts.some((alert) => alert.relatedHypothesisId === 'gravidez_ectopica_rota')).toBe(true);
  });

  it('não exclui hipóteses relacionadas à gestação quando o sexo não foi informado', () => {
    const store = new InMemoryIDGStore(['dor_abdominal']);
    const evaluation = store.getEvaluation();

    expect(
      [...evaluation.axis1Probable, ...evaluation.axis2Critical]
        .some((hypothesis) => hypothesis.def.id === 'gravidez_ectopica_rota'),
    ).toBe(true);
  });

  it('marca dados demográficos digitados na IDG como manuais e avaliados', () => {
    const store = new InMemoryIDGStore();
    store.setPatientDemographics({ sexo: 'feminino', idade: 0 });

    expect(store.getState().importedPatientContextMetadata).toMatchObject({
      sexo: { valor: 'feminino', origem: 'manual', estado: 'avaliado' },
      idade: { valor: 0, unidadeCanonica: 'anos', origem: 'manual', estado: 'avaliado' },
    });

    store.setPatientDemographics({ idade: null });
    expect(store.getState().importedPatientContextMetadata?.idade).toBeUndefined();
    expect(store.getState().importedPatientContext.idade).toBeUndefined();
  });

  it('suprime hemorragia obstétrica apenas com sexo masculino estruturado', () => {
    const store = new InMemoryIDGStore(['sangramento']);
    store.setPatientDemographics({ sexo: 'masculino' });
    store.setFinding('sangramento_vaginal_volumoso', 'presente');
    store.setFinding('sangramento_gestacao_possivel', 'presente');

    const evaluation = store.getEvaluation();
    const hypotheses = [...evaluation.axis1Probable, ...evaluation.axis2Critical];
    expect(hypotheses.some((h) => h.def.id === 'hemorragia_obstetrica_grave')).toBe(false);
    expect(evaluation.suggestedQuestions.some((q) => q.targetFindingId === 'sangramento_vaginal_volumoso')).toBe(false);
  });
});

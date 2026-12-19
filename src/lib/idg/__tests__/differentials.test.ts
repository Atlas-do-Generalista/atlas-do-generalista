import { describe, it, expect } from 'vitest';
import { InMemoryIDGStore } from '../state/in-memory-store';
import { IDGKnowledgeRegistry } from '../knowledge/registry';
import type { ClinicalPresentationId } from '../types';

describe('IDG — Geração e Atualização de Diagnósticos Diferenciais', () => {
  it('resolve apresentações novas apenas para hipóteses já cadastradas e com fluxo', () => {
    const expectedHypotheses: Array<{ presentationId: ClinicalPresentationId; hypothesisIds: string[] }> = [
      {
        presentationId: 'dispneia',
        hypothesisIds: ['tep', 'pneumotorax_hipertensivo', 'tamponamento_cardiaco', 'anafilaxia_mimetizador_sepse'],
      },
      { presentationId: 'alteracao_consciencia', hypothesisIds: ['sepse_choque_septico', 'meningite_bacteriana_aguda'] },
      { presentationId: 'deficit_neurologico', hypothesisIds: ['compressao_medular_metastatica'] },
      { presentationId: 'cefaleia_aguda', hypothesisIds: ['meningite_bacteriana_aguda'] },
      { presentationId: 'sincope', hypothesisIds: ['disseccao_aorta', 'tep', 'tamponamento_cardiaco'] },
      { presentationId: 'sangramento', hypothesisIds: ['gravidez_ectopica_rota'] },
      {
        presentationId: 'choque',
        hypothesisIds: ['sepse_choque_septico', 'tep', 'tamponamento_cardiaco', 'anafilaxia_mimetizador_sepse'],
      },
      { presentationId: 'palpitacoes', hypothesisIds: ['sca', 'tep'] },
    ];

    for (const { presentationId, hypothesisIds: expectedIds } of expectedHypotheses) {
      const hypotheses = IDGKnowledgeRegistry.getHypothesesForPresentations([presentationId]);
      const hypothesisIds = hypotheses.map((hypothesis) => hypothesis.id);

      expect(hypothesisIds).toEqual(expect.arrayContaining(expectedIds));
      expect(new Set(hypothesisIds).size).toBe(hypothesisIds.length);
      expect(IDGKnowledgeRegistry.getQuestionsForHypotheses(hypothesisIds).length).toBeGreaterThan(0);
      expect(IDGKnowledgeRegistry.getTestsForHypotheses(hypothesisIds).length).toBeGreaterThan(0);
    }
  });

  it('combina febre, dispneia e alteração de consciência sem duplicar hipóteses', () => {
    const store = new InMemoryIDGStore(['febre', 'dispneia', 'alteracao_consciencia']);
    store.setFinding('foco_infeccioso_identificado_ou_suspeito', 'presente');
    store.setFinding('disfuncao_organica_aguda', 'presente');
    store.setFinding('tempo_enchimento_capilar_aumentado', 'presente');

    const evaluation = store.getEvaluation();
    const hypotheses = evaluation.axis1Probable.map((hypothesis) => hypothesis.def.id);

    expect(hypotheses).toContain('sepse_choque_septico');
    expect(hypotheses).toContain('tep');
    expect(hypotheses).toContain('meningite_bacteriana_aguda');
    expect(hypotheses.filter((id) => id === 'sepse_choque_septico')).toHaveLength(1);
    expect(evaluation.suggestedQuestions.length).toBeGreaterThan(0);
    expect(evaluation.suggestedTests.length).toBeGreaterThan(0);
    expect(evaluation.activeSafetyAlerts.some((alert) => alert.id === 'alerta_sepse_tempo_dependente')).toBe(true);
  });

  it('não aumenta a pontuação de uma hipótese por aparecer em várias apresentações', () => {
    const single = new InMemoryIDGStore(['dispneia']).getEvaluation();
    const combined = new InMemoryIDGStore(['dispneia', 'sincope']).getEvaluation();
    const singleTep = single.axis1Probable.find((hypothesis) => hypothesis.def.id === 'tep');
    const combinedTep = combined.axis1Probable.find((hypothesis) => hypothesis.def.id === 'tep');

    expect(singleTep?.scoreProbable).toBe(combinedTep?.scoreProbable);
  });

  it('informa indisponibilidade quando um identificador não possui fluxo cadastrado', () => {
    expect(IDGKnowledgeRegistry.hasFunctionalFlow('apresentacao_sem_conhecimento')).toBe(false);
  });

  it('mantém hipóteses sem achados no estado não investigada', () => {
    const store = new InMemoryIDGStore(['dor_toracica']);
    const disseccao = store.getEvaluation().axis1Probable.find((h) => h.def.id === 'disseccao_aorta');

    expect(disseccao?.status).toBe('nao_investigada');
  });

  it('marca como em investigação achado desconhecido sem convertê-lo em negativo', () => {
    const store = new InMemoryIDGStore(['dor_toracica']);
    store.setFinding('dor_subita_intensidade_maxima', 'desconhecido');

    const evaluation = store.getEvaluation();
    const disseccao = evaluation.axis1Probable.find((h) => h.def.id === 'disseccao_aorta');

    expect(disseccao?.status).toBe('em_investigacao');
    expect(disseccao?.exclusionStatus?.excluded).not.toBe(true);
    expect(evaluation.axis2Critical.some((h) => h.def.id === 'disseccao_aorta')).toBe(true);
  });

  it('marca evidências favoráveis e contrárias coexistentes como indeterminadas', () => {
    const store = new InMemoryIDGStore(['dor_toracica']);
    store.setFinding('dor_subita_intensidade_maxima', 'presente');
    store.setFinding('dor_inicio_gradual_horas', 'presente');

    const disseccao = store.getEvaluation().axis1Probable.find((h) => h.def.id === 'disseccao_aorta');

    expect(disseccao?.status).toBe('indeterminada');
    expect(disseccao?.matchedFavorableFindings.length).toBeGreaterThan(0);
    expect(disseccao?.matchedContraryFindings.length).toBeGreaterThan(0);
  });

  it('mantém uma condição crítica no eixo de segurança apesar de evidência contrária', () => {
    const store = new InMemoryIDGStore(['dor_toracica']);
    store.setFinding('d_dimero_normal_em_baixo_risco', 'presente');

    const evaluation = store.getEvaluation();
    const tep = evaluation.axis2Critical.find((h) => h.def.id === 'tep');

    expect(tep?.status).toBe('evidencia_contraria');
    expect(tep?.exclusionStatus?.excluded).not.toBe(true);
  });

  it('usa somente RV negativa documentada para achado favorável explicitamente ausente', () => {
    const store = new InMemoryIDGStore(['dor_toracica']);
    store.setFinding('dor_subita_intensidade_maxima', 'ausente');

    const disseccao = store.getEvaluation().axis1Probable.find((h) => h.def.id === 'disseccao_aorta');

    expect(disseccao?.bayesianEvidence).toEqual(expect.arrayContaining([
      expect.objectContaining({
        findingId: 'dor_subita_intensidade_maxima',
        observedState: 'absent',
        likelihoodRatio: 0.23,
      }),
    ]));
    expect(disseccao?.bayesianCalculation).toBeUndefined();
  });

  it('não estima pós-teste usando prevalência padrão quando só existe uma RV documentada', () => {
    const store = new InMemoryIDGStore(['dor_toracica']);
    store.setFinding('dor_subita_intensidade_maxima', 'presente');

    const disseccao = store.getEvaluation().axis1Probable.find((h) => h.def.id === 'disseccao_aorta');

    expect(disseccao?.bayesianCalculation).toBeUndefined();
    expect(disseccao?.bayesianCaution).toContain('pré-teste');
    expect(disseccao?.bayesianCaution).toContain('prevalência da coorte de validação');
    expect(disseccao?.bayesianEvidence).toEqual(expect.arrayContaining([
      expect.objectContaining({
        findingId: 'dor_subita_intensidade_maxima',
        observedState: 'present',
        likelihoodRatio: 2.4,
        sourceReference: 'Hagan CA, et al. JAMA. 2000;283(7):897-903.',
      }),
    ]));
  });

  it('não multiplica RVs de múltiplos achados sem independência demonstrada', () => {
    const store = new InMemoryIDGStore(['dor_toracica']);
    store.setFinding('dor_subita_intensidade_maxima', 'presente');
    store.setFinding('dor_lancinante_rasgando_dorso', 'presente');

    const disseccao = store.getEvaluation().axis1Probable.find((h) => h.def.id === 'disseccao_aorta');

    expect(disseccao?.bayesianEvidence.length).toBeGreaterThanOrEqual(2);
    expect(disseccao?.bayesianCalculation).toBeUndefined();
    expect(disseccao?.bayesianCaution).toContain('RV não combinada');
    expect(disseccao?.bayesianCaution).toContain('independência condicional');
  });

  it('preserva o alerta de condição perigosa mesmo com evidência contrária e sem pós-teste', () => {
    const store = new InMemoryIDGStore(['dor_toracica']);
    store.setFinding('d_dimero_normal_em_baixo_risco', 'presente');

    const evaluation = store.getEvaluation();
    const tep = evaluation.axis2Critical.find((h) => h.def.id === 'tep');

    expect(tep).toBeDefined();
    expect(tep?.bayesianCalculation).toBeUndefined();
    expect(tep?.status).toBe('evidencia_contraria');
    expect(tep?.exclusionStatus?.excluded).not.toBe(true);
  });

  it('usa o texto livre para ativar hipóteses quando contém apresentações reconhecidas', () => {
    const store = new InMemoryIDGStore();
    store.setFreeTextDescription('Paciente com febre alta e 14 dias sem evacuar.');

    const evaluation = store.getEvaluation();
    expect(evaluation.problemIntegration).toBeDefined();
    expect(evaluation.axis1Probable.some((h) => h.def.id === 'fecaloma_impactacao_fecal')).toBe(true);
    expect(evaluation.axis2Critical.some((h) => h.def.id === 'colite_estercoral')).toBe(true);
  });

  it('incorpora hipóteses manuais quando há correspondência na base de conhecimento', () => {
    const store = new InMemoryIDGStore(['febre']);
    store.setUserInitialHypotheses(['Fecaloma / Impactação Fecal Grave']);

    const evaluation = store.getEvaluation();
    expect(evaluation.axis1Probable.some((h) => h.def.id === 'fecaloma_impactacao_fecal')).toBe(true);
  });

  it('gera hipóteses automaticamente a partir da apresentação sem depender de hipótese do médico', () => {
    // Médico abre tela apenas com "Dor torácica", sem sugerir nenhuma doença
    const store = new InMemoryIDGStore(['dor_toracica']);
    const evalState = store.getEvaluation();

    // Deve conter automaticamente SCA, Dissecção de Aorta, TEP, Pneumotórax, etc.
    const hypIds = evalState.axis1Probable.map((h) => h.def.id);
    expect(hypIds).toContain('sca');
    expect(hypIds).toContain('disseccao_aorta');
    expect(hypIds).toContain('tep');
    expect(hypIds).toContain('pneumotorax_hipertensivo');
  });

  it('identifica hipóteses perigosas não consideradas pelo médico (Cognitive Forcing)', () => {
    const store = new InMemoryIDGStore(['dor_toracica']);

    // O médico declara que está pensando apenas em "infarto" ou "SCA"
    store.setUserInitialHypotheses(['SCA', 'infarto']);

    const evalState = store.getEvaluation();

    // Dissecção de aorta e TEP devem aparecer na lista de unconsideredDangerous
    const unconsideredIds = evalState.unconsideredDangerous.map((h) => h.def.id);
    expect(unconsideredIds).toContain('disseccao_aorta');
    expect(unconsideredIds).toContain('tep');
    expect(unconsideredIds).toContain('pneumotorax_hipertensivo');

    // SCA não deve ser considerada "esquecida" pois o médico a citou
    expect(unconsideredIds).not.toContain('sca');
  });

  it('atualiza continuamente as prioridades e suporte das hipóteses conforme achados são adicionados', () => {
    const store = new InMemoryIDGStore(['dor_toracica']);

    // Paciente relata dor que piora ao deitar e melhora ao sentar para frente + atrito pericárdico
    store.setFinding('dor_piora_decubito_alivia_frente', 'presente');
    store.setFinding('atrito_pericardico_ausculta', 'presente');

    const evalState = store.getEvaluation();

    // Pericardite deve ascender ao topo do Eixo 1 como sustentada
    const topEixo1 = evalState.axis1Probable[0];
    expect(topEixo1.def.id).toBe('pericardite_aguda');
    expect(topEixo1.status).toBe('evidencia_favoravel');

    // Mas no Eixo 2, SCA e Dissecção continuam listadas como condições a não deixar passar
    expect(evalState.axis2Critical.some((h) => h.def.id === 'disseccao_aorta')).toBe(true);
    expect(evalState.axis2Critical.some((h) => h.def.id === 'sca')).toBe(true);
  });
});

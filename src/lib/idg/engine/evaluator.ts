import type { IDGState, IDGEvaluation, SOAPTag } from '../types';
import { evaluateHypotheses, structuredPatientSex } from './differentials';
import { evaluateSafetyAlerts } from './safety';
import { selectAdaptiveQuestions } from './adaptive-questions';
import { recommendDiagnosticTests } from './test-recommender';
import { evaluateIntegratedScores } from './calc-adapters';
import { generateSynthesis } from './synthesis';
import { analyzeProblemGroups } from './cross-synthesis';

export function evaluateIDGState(state: IDGState): IDGEvaluation {
  // 1. Agrupamento de problemas e etiologia unificadora (Problema A + B -> C)
  const problemIntegration = analyzeProblemGroups(state);

  // 2. Gera e avalia hipóteses nos dois eixos com matriz quadridimensional
  const { axis1Probable, axis2Critical, unconsideredDangerous } = evaluateHypotheses(state);

  // 3. Avalia alertas críticos de segurança imediatos
  // Supressão por sexo usa apenas contexto estruturado; texto livre não elimina achados.
  const patientSex = structuredPatientSex(state);
  const hipotesesExclusivasGestacao = new Set([
    'gravidez_ectopica_rota',
    'hemorragia_obstetrica_grave',
  ]);
  const achadosExclusivosGestacao = new Set([
    'sangramento_vaginal_com_dor_pelvica',
    'sangramento_vaginal_volumoso',
    'sangramento_gestacao_possivel',
  ]);
  const activeSafetyAlerts = evaluateSafetyAlerts(state).filter(
    (alert) => !(
      patientSex === 'masculino' &&
      alert.relatedHypothesisId !== undefined &&
      hipotesesExclusivasGestacao.has(alert.relatedHypothesisId)
    ),
  );

  // 4. Seleciona perguntas adaptativas discriminatórias
  const suggestedQuestions = selectAdaptiveQuestions(state, axis1Probable, axis2Critical).filter(
    (question) => !(patientSex === 'masculino' && achadosExclusivosGestacao.has(question.targetFindingId)),
  );

  // 5. Recomenda exames com limitações e especificidades
  const suggestedTests = recommendDiagnosticTests(state, axis1Probable, axis2Critical);

  // 6. Integra escores do calc-engine
  const integratedScores = evaluateIntegratedScores(state, axis1Probable, axis2Critical);

  // 7. Determina tag de versão da sessão SOAP
  const tag: SOAPTag = state.currentTag || '[Inicial]';

  // 8. Produz a síntese clínica estruturada e modelo SOAP
  const synthesis = generateSynthesis(
    state,
    axis1Probable,
    axis2Critical,
    activeSafetyAlerts,
    suggestedTests,
    problemIntegration,
    tag,
  );

  return {
    axis1Probable,
    axis2Critical,
    unconsideredDangerous,
    problemIntegration,
    activeSafetyAlerts,
    suggestedQuestions,
    suggestedTests,
    integratedScores,
    synthesis,
    soap: synthesis.soap,
  };
}

import type {
  IDGState,
  ClinicalHypothesisDef,
  DiagnosticFindingAssociation,
  EvaluatedHypothesis,
  EvaluatedBayesianEvidence,
  HypothesisStatus,
  FindingStatus,
  MultidimensionalScores,
  ProblemGroupIntegration,
} from '../types';
import { normalizeFindingStatus } from '../types';
import { IDGKnowledgeRegistry } from '../knowledge/registry';
import { calculatePostTest, calculatePredictiveValues, combineLikelihoodRatios } from '../bayesian/calculator';
import { analyzeProblemGroups } from './cross-synthesis';

/**
 * Identifica o sexo informado no contexto estruturado ou explicitamente descrito.
 * Não infere sexo a partir de pronomes, nome ou aparência; dado ausente permanece desconhecido.
 */
export function inferPatientSex(state: IDGState): 'masculino' | 'feminino' | 'outro' | 'desconhecido' {
  const normalize = (value: unknown) =>
    String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

  const structured = normalize(state.importedPatientContext?.sexo);
  if (/^(masculino|m|male)$/.test(structured)) return 'masculino';
  if (/^(feminino|f|female)$/.test(structured)) return 'feminino';
  if (/^(outro|intersexo|nao aplicavel)$/.test(structured)) return 'outro';

  const description = normalize(state.freeTextDescription);
  if (/\bsexo\s*(?:biologico\s*)?masculin[oa]\b|\bpaciente\s+masculin[oa]\b|\bhomem\b/.test(description)) {
    return 'masculino';
  }
  if (/\bsexo\s*(?:biologico\s*)?feminin[oa]\b|\bpaciente\s+feminin[oa]\b|\bmulher\b/.test(description)) {
    return 'feminino';
  }
  return 'desconhecido';
}

export function evaluateHypotheses(state: IDGState): {
  axis1Probable: EvaluatedHypothesis[];
  axis2Critical: EvaluatedHypothesis[];
  unconsideredDangerous: EvaluatedHypothesis[];
} {
  // 1. Identifica se há agrupamento de problemas e etiologia unificadora (Problema A + B -> C)
  const problemIntegration = analyzeProblemGroups(state);
  const extraSharedIds = problemIntegration?.sharedHypotheses || [];

  // 2. Coleta definições candidatas considerando apresentações e hipóteses compartilhadas
  const candidateDefs = IDGKnowledgeRegistry.getHypothesesForPresentations(
    state.presentations,
    extraSharedIds,
    state.userInitialHypotheses || [],
  );
  const patientSex = inferPatientSex(state);
  const clinicallyApplicableDefs = patientSex === 'masculino'
    ? candidateDefs.filter((def) => def.id !== 'gravidez_ectopica_rota')
    : candidateDefs;

  const evaluated: EvaluatedHypothesis[] = clinicallyApplicableDefs.map((def) => {
    return evaluateSingleHypothesis(def, state, problemIntegration);
  });

  // Eixo 1: O que é mais provável / Diferenciais prioritários?
  // Ordenado por prioridade composta (compatibilidade + probabilidade diagnóstica)
  // Filtra hipóteses desconexas (compatibilidade muito baixa < 20) para não poluir o topo
  const axis1Probable = [...evaluated]
    .sort((a, b) => b.multidimensional.compositePriority - a.multidimensional.compositePriority);

  // Eixo 2: O que não posso deixar passar?
  // Condições com periculosidade alta ou crítica, ou tempo-dependentes,
  // que NÃO foram formalmente excluídas.
  const axis2Critical = [...evaluated]
    .filter((h) => {
      const isDangerous =
        h.def.dangerLevel === 'critico' ||
        h.def.dangerLevel === 'alto' ||
        h.def.isTimeSensitive;
      const isNotDefinitivelyExcluded = !h.exclusionStatus?.excluded;
      return isDangerous && isNotDefinitivelyExcluded;
    })
    .sort((a, b) => {
      // Prioriza condições compatíveis e com maior urgência/gravidade
      const scoreA = (h: EvaluatedHypothesis) =>
        (h.def.dangerLevel === 'critico' ? 50 : 25) +
        (h.def.isTimeSensitive ? 25 : 0) +
        h.multidimensional.compatibility * 0.5;
      return scoreA(b) - scoreA(a);
    });

  // Cognitive Forcing: Hipóteses perigosas no Eixo 2 que NÃO foram cogitadas inicialmente pelo médico
  const userHypSet = new Set(
    (state.userInitialHypotheses || []).map((h) => h.toLowerCase().trim()),
  );
  const manuallyMatchedIds = new Set(
    IDGKnowledgeRegistry.findHypothesesByNames(state.userInitialHypotheses || []).map((h) => h.id),
  );

  const unconsideredDangerous = axis2Critical.filter((h) => {
    if (userHypSet.size === 0) return true;
    if (manuallyMatchedIds.has(h.def.id)) return false;
    const nameLower = h.def.name.toLowerCase();
    const idLower = h.def.id.toLowerCase();
    const isConsidered = Array.from(userHypSet).some((userH) =>
      nameLower.includes(userH) || userH.includes(nameLower) || idLower.includes(userH),
    );
    return !isConsidered;
  });

  return { axis1Probable, axis2Critical, unconsideredDangerous };
}

function evaluateSingleHypothesis(
  def: ClinicalHypothesisDef,
  state: IDGState,
  problemIntegration?: ProblemGroupIntegration,
): EvaluatedHypothesis {
  const matchedFavorable: Array<{ association: DiagnosticFindingAssociation; findingValue: FindingStatus }> = [];
  const matchedContrary: Array<{ association: DiagnosticFindingAssociation; findingValue: FindingStatus }> = [];
  const missingCriticalFindings: string[] = [];

  let scoreProbable = 20;
  let scoreCritical = def.dangerLevel === 'critico' ? 80 : def.dangerLevel === 'alto' ? 50 : 20;
  if (def.isTimeSensitive) scoreCritical += 15;

  const favorableImpactScore = (impact: DiagnosticFindingAssociation['impact']) =>
    impact === 'forte_favoravel' ? 30 : impact === 'moderado_favoravel' ? 15 : 8;
  const contraryImpactScore = (impact: DiagnosticFindingAssociation['impact']) =>
    impact === 'forte_contrario' ? 35 : impact === 'moderado_contrario' ? 18 : 8;

  // 1. Avalia achados favoráveis (apenas achados estruturados e confirmados)
  for (const fav of def.favorableFindings) {
    const rawVal = state.findings[fav.findingId];
    const normVal = normalizeFindingStatus(rawVal);
    const expectedNorm = normalizeFindingStatus(fav.expectedState);

    if (normVal === expectedNorm && normVal !== 'not_assessed' && normVal !== 'unknown') {
      matchedFavorable.push({ association: fav, findingValue: rawVal! });
      scoreProbable += favorableImpactScore(fav.impact);
    } else if (
      normVal === 'absent' &&
      expectedNorm === 'present' &&
      typeof fav.bayesian?.lrNegative === 'number' &&
      Number.isFinite(fav.bayesian.lrNegative) &&
      fav.bayesian.lrNegative >= 0
    ) {
      matchedContrary.push({ association: fav, findingValue: rawVal! });
      scoreProbable -= favorableImpactScore(fav.impact);
    } else if (normVal === 'not_assessed' || normVal === 'unknown') {
      if (fav.impact === 'forte_favoravel') {
        missingCriticalFindings.push(fav.findingLabel);
      }
    }
  }

  // 2. Avalia achados contrários
  for (const con of def.contraryFindings) {
    const rawVal = state.findings[con.findingId];
    const normVal = normalizeFindingStatus(rawVal);
    const expectedNorm = normalizeFindingStatus(con.expectedState);

    if (normVal === expectedNorm && normVal !== 'not_assessed' && normVal !== 'unknown') {
      matchedContrary.push({ association: con, findingValue: rawVal! });
      scoreProbable -= contraryImpactScore(con.impact);
    }
  }

  // 3. Avalia critérios de exclusão formais, preservando a diferença entre
  // critérios definitivos e achados que apenas reduzem a suspeita.
  let exclusionStatus: { excluded: boolean; reason?: string; caveats?: string } | undefined;

  for (const exc of def.exclusionCriteria) {
    const rawVal = state.findings[exc.requiresFindingId];
    const normVal = normalizeFindingStatus(rawVal);
    const expectedNorm = normalizeFindingStatus(exc.requiresFindingState);

    if (normVal === expectedNorm && normVal !== 'not_assessed' && normVal !== 'unknown') {
      if (exc.isDefinitive) {
        exclusionStatus = {
          excluded: true,
          reason: exc.description,
          caveats: exc.caveats,
        };
        scoreProbable = 0;
        break;
      } else if (!exclusionStatus) {
        exclusionStatus = {
          excluded: false,
          reason: exc.description,
          caveats: exc.caveats,
        };
      }
    }
  }

  const bayesianEvidence: EvaluatedBayesianEvidence[] = [];
  const evidenceAssociations = [...def.favorableFindings, ...def.contraryFindings];
  for (const association of evidenceAssociations) {
    const observedState = normalizeFindingStatus(state.findings[association.findingId]);
    const evidence = association.bayesian;
    if (
      !evidence ||
      (observedState !== 'present' && observedState !== 'absent') ||
      !evidence.validationPopulation.trim() ||
      !evidence.sourceReference.trim()
    ) {
      continue;
    }

    const likelihoodRatio = observedState === 'present' ? evidence.lrPositive : evidence.lrNegative;
    if (typeof likelihoodRatio !== 'number' || !Number.isFinite(likelihoodRatio) || likelihoodRatio < 0) {
      continue;
    }

    bayesianEvidence.push({
      findingId: association.findingId,
      findingLabel: association.findingLabel,
      observedState,
      likelihoodRatio,
      prevalenceValidationCohort: evidence.prevalenceValidationCohort,
      sensitivity: evidence.sensitivity,
      specificity: evidence.specificity,
      confidenceInterval95: evidence.confidenceInterval95,
      validationPopulation: evidence.validationPopulation,
      sourceReference: evidence.sourceReference,
      limitations: [evidence.clinicalNotes, def.knownLimitations].filter(
        (limitation): limitation is string => Boolean(limitation?.trim()),
      ),
    });
  }

  // 4. Matriz de Priorização Multidimensional (4 eixos independentes)
  // Eixo A: Compatibilidade com achados atuais (0 a 100)
  let compatibility = 30; // base neutra

  // Bônus se a hipótese pertence às hipóteses compartilhadas da síntese integradora (Problema C)
  if (problemIntegration && problemIntegration.sharedHypotheses.includes(def.id)) {
    compatibility += 45;
  }

  // Bônus por achados favoráveis compatíveis
  compatibility += matchedFavorable.length * 20;
  compatibility -= matchedContrary.length * 25;

  // Penalidade de compatibilidade para hipóteses sem qualquer gatilho clínico específico
  // Ex.: Meningite ou Anafilaxia quando o paciente tem febre + obstipação 14d sem sinais meníngeos ou alérgeno
  const hasSpecificTrigger =
    def.id.includes('meningite')
      ? normalizeFindingStatus(state.findings['rigidez_de_nuca_kernig_brudzinski']) === 'present'
      : def.id.includes('anafilaxia')
        ? normalizeFindingStatus(state.findings['exposicao_alergeno_recente_minutos']) === 'present'
        : true;

  if (!hasSpecificTrigger && problemIntegration) {
    compatibility = Math.min(compatibility, 15); // reduz para < 20 para não poluir o topo
  }

  compatibility = Math.max(0, Math.min(100, compatibility));

  // Eixo B: Probabilidade Diagnóstica Clínica (0 a 100)
  const diagnosticProbability = Math.max(0, Math.min(100, scoreProbable));

  // Eixo C: Gravidade Potencial (0 a 100)
  const severity =
    def.dangerLevel === 'critico' ? 95 : def.dangerLevel === 'alto' ? 75 : def.dangerLevel === 'moderado' ? 45 : 15;

  // Eixo D: Urgência de Intervenção (0 a 100)
  const urgency = def.isTimeSensitive ? 95 : def.dangerLevel === 'critico' ? 80 : 35;

  // Prioridade Composta para Eixo 1 (Ponderação: Compatibilidade * 0.6 + Probabilidade * 0.4)
  const compositePriority =
    exclusionStatus?.excluded
      ? 0
      : Math.round(compatibility * 0.6 + diagnosticProbability * 0.4);

  const multidimensional: MultidimensionalScores = {
    compatibility,
    diagnosticProbability,
    severity,
    urgency,
    compositePriority,
  };

  // 5. Determinação de Status: ausência de registro não é evidência negativa.
  const hasRelevantFinding = [
    ...def.favorableFindings,
    ...def.contraryFindings,
    ...def.exclusionCriteria,
  ].some((item) => Object.prototype.hasOwnProperty.call(state.findings, 'findingId' in item ? item.findingId : item.requiresFindingId));

  let status: HypothesisStatus;
  if (exclusionStatus?.excluded) {
    status = 'afastada_criterio_validado';
  } else if (matchedFavorable.length > 0 && matchedContrary.length > 0) {
    status = 'indeterminada';
  } else if (exclusionStatus) {
    status = 'parcialmente_afastada';
  } else if (matchedFavorable.length > 0) {
    status = 'evidencia_favoravel';
  } else if (matchedContrary.length > 0) {
    status = 'evidencia_contraria';
  } else {
    status = hasRelevantFinding ? 'em_investigacao' : 'nao_investigada';
  }

  // 6. Cálculo Bayesiano (quando parâmetros válidos existirem)
  let bayesianCalc: EvaluatedHypothesis['bayesianCalculation'];
  let bayesianCaution: string | undefined;
  const singleEvidence = bayesianEvidence.length === 1 ? bayesianEvidence[0] : undefined;
  if (singleEvidence && singleEvidence.prevalenceValidationCohort !== undefined) {
    const { combinedLR, cautionNote } = combineLikelihoodRatios([singleEvidence.likelihoodRatio]);
    const postTest = combinedLR === undefined
      ? undefined
      : calculatePostTest(singleEvidence.prevalenceValidationCohort, combinedLR);

    if (postTest?.isValid && combinedLR !== undefined) {
      const predictiveValues =
        singleEvidence.sensitivity !== undefined && singleEvidence.specificity !== undefined
          ? calculatePredictiveValues(
              singleEvidence.sensitivity,
              singleEvidence.specificity,
              singleEvidence.prevalenceValidationCohort,
            )
          : undefined;
      bayesianCalc = {
        preTestProb: singleEvidence.prevalenceValidationCohort,
        combinedLR,
        postTestProb: postTest.postTestProbability,
        interpretation: 'Estimativa condicionada à população de validação e ao achado documentado.',
        isEstimateReliable: true,
        cautionNote,
        sourceReference: singleEvidence.sourceReference,
        validationPopulation: singleEvidence.validationPopulation,
        limitations: singleEvidence.limitations,
        positivePredictiveValue: predictiveValues?.isValid
          ? predictiveValues.positivePredictiveValue
          : undefined,
        negativePredictiveValue: predictiveValues?.isValid
          ? predictiveValues.negativePredictiveValue
          : undefined,
      };
    }
  } else if (bayesianEvidence.length > 1) {
    bayesianCaution = combineLikelihoodRatios(bayesianEvidence.map((item) => item.likelihoodRatio)).cautionNote;
  } else if (singleEvidence) {
    bayesianCaution = 'Probabilidade pós-teste não calculada: prevalência da população de validação não informada.';
  }

  let investigationGuidance = '';
  if (status === 'evidencia_favoravel') {
    investigationGuidance = `Hipótese apoiada por ${matchedFavorable.length} achado(s) documentado(s); ainda requer correlação clínica e confirmação apropriada.`;
  } else if (def.dangerLevel === 'critico' && !exclusionStatus?.excluded) {
    investigationGuidance = `Condição crítica ativa. Exige busca ativa de sinais de alarme e propedêutica confirmatória antes de descartar.`;
  } else if (status === 'evidencia_contraria' || status === 'parcialmente_afastada') {
    investigationGuidance = `Há evidência que reduz a suspeita, mas a hipótese não foi afastada por critério validado.`;
  } else if (status === 'indeterminada') {
    investigationGuidance = 'Há achados favoráveis e contrários; manter a incerteza e considerar investigação adicional.';
  } else {
    investigationGuidance = `Investigar com anamnese focada e exames pertinentes conforme o contexto clínico.`;
  }

  return {
    def,
    status,
    scoreProbable: diagnosticProbability,
    scoreCritical,
    multidimensional,
    matchedFavorableFindings: matchedFavorable,
    matchedContraryFindings: matchedContrary,
    missingCriticalFindings,
    exclusionStatus,
    bayesianEvidence,
    bayesianCaution,
    isUnconsideredDangerous: false,
    investigationGuidance,
    bayesianCalculation: bayesianCalc,
  };
}

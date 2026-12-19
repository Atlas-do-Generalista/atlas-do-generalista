/**
 * Módulo de Raciocínio Bayesiano e Evidência Diagnóstica
 * Atlas do Generalista — IDG
 *
 * Regras estritas:
 * 1. Não inventar parâmetros ou razões de verossimilhança.
 * 2. Ausência de parâmetro resulta em avaliação qualitativa explicável, nunca número simulado.
 * 3. Proteger contra divisão por zero e limites de probabilidade (0 a 1).
 * 4. Não multiplicar cegamente achados dependentes como se fossem estatisticamente independentes.
 */

import type { PreTestProbability, PreTestProbabilitySource } from '../types';

export interface BayesCalculationResult {
  preTestProbability: number;
  preTestOdds: number;
  likelihoodRatio: number;
  postTestOdds: number;
  postTestProbability: number;
  isValid: boolean;
  warnings: string[];
  preTestSource?: PreTestProbabilitySource;
  preTestWarning?: string;
  isPreTestClinicallyValidated?: boolean;
}

export interface PreTestAssessment {
  source: PreTestProbabilitySource;
  probability?: number;
  canCalculatePostTest: boolean;
  isClinicallyValidated: boolean;
  label: string;
  warning?: string;
  reason?: string;
}

export interface PredictiveValuesResult {
  prevalence: number;
  sensitivity: number;
  specificity: number;
  positivePredictiveValue: number;
  negativePredictiveValue: number;
  positiveLikelihoodRatio: number;
  negativeLikelihoodRatio: number;
  isValid: boolean;
  error?: string;
}

/**
 * Converte probabilidade [0, 1] em odds [0, Infinity).
 */
export function probabilityToOdds(probability: number): number {
  if (probability < 0 || probability > 1 || !Number.isFinite(probability)) {
    throw new Error(`Probabilidade inválida: ${probability}. Deve estar entre 0 e 1.`);
  }
  if (probability >= 1) return Infinity;
  return probability / (1 - probability);
}

/**
 * Converte odds [0, Infinity) em probabilidade [0, 1].
 */
export function oddsToProbability(odds: number): number {
  if (odds < 0 || !Number.isFinite(odds)) {
    if (odds === Infinity) return 1.0;
    throw new Error(`Odds inválido: ${odds}. Deve ser maior ou igual a zero.`);
  }
  return odds / (1 + odds);
}

/**
 * Calcula a probabilidade e odds pós-teste a partir da probabilidade pré-teste e da razão de verossimilhança.
 */
export function calculatePostTest(
  preTestProbability: number,
  likelihoodRatio: number,
): BayesCalculationResult {
  const warnings: string[] = [];

  if (!Number.isFinite(preTestProbability) || preTestProbability <= 0 || preTestProbability >= 1) {
    return {
      preTestProbability,
      preTestOdds: Number.isFinite(preTestProbability) ? probabilityToOdds(preTestProbability) : NaN,
      likelihoodRatio,
      postTestOdds: NaN,
      postTestProbability: NaN,
      isValid: false,
      warnings: [
        Number.isFinite(preTestProbability)
          ? 'Probabilidade pré-teste extrema (0 ou 1) inviabiliza raciocínio bayesiano.'
          : 'Probabilidade pré-teste inválida (não finita).',
      ],
    };
  }

  if (likelihoodRatio < 0 || !Number.isFinite(likelihoodRatio)) {
    return {
      preTestProbability,
      preTestOdds: probabilityToOdds(preTestProbability),
      likelihoodRatio,
      postTestOdds: NaN,
      postTestProbability: NaN,
      isValid: false,
      warnings: ['Razão de verossimilhança inválida ou indefinida.'],
    };
  }

  const preOdds = probabilityToOdds(preTestProbability);
  const postOdds = preOdds * likelihoodRatio;
  const postProb = oddsToProbability(postOdds);

  if (likelihoodRatio === 1) {
    warnings.push('RV = 1,0: o achado não altera a probabilidade pré-teste.');
  }

  return {
    preTestProbability,
    preTestOdds: preOdds,
    likelihoodRatio,
    postTestOdds: postOdds,
    postTestProbability: postProb,
    isValid: true,
    warnings,
  };
}

/**
 * Classifica a origem e a validade de uma probabilidade pré-teste antes de
 * qualquer cálculo pós-teste. Prevalência de coorte de validação não é aceita
 * como probabilidade pré-teste individual.
 */
export function assessPreTestProbability(input?: PreTestProbability): PreTestAssessment {
  if (!input || input.source === 'unknown') {
    return {
      source: 'unknown',
      canCalculatePostTest: false,
      isClinicallyValidated: false,
      label: 'Probabilidade pré-teste desconhecida',
      reason:
        'Probabilidade pré-teste individual desconhecida: probabilidade pós-teste, VPP e VPN não podem ser calculadas. A prevalência da coorte de validação não é usada como substituto. Informe explicitamente uma estimativa pré-teste individual e justificada, se apropriado.',
    };
  }

  if (input.value === undefined) {
    return {
      source: input.source,
      canCalculatePostTest: false,
      isClinicallyValidated: false,
      label: 'Probabilidade pré-teste ausente',
      reason:
        'A origem da probabilidade foi declarada, mas nenhum valor foi informado; não há cálculo pós-teste.',
    };
  }

  if (!Number.isFinite(input.value) || input.value <= 0 || input.value >= 1) {
    return {
      source: input.source,
      canCalculatePostTest: false,
      isClinicallyValidated: false,
      label: 'Probabilidade pré-teste inválida',
      reason: 'Probabilidade pré-teste deve ser finita e estar estritamente entre 0 e 1 (exclusive).',
    };
  }

  if (input.source === 'validated_source') {
    if (!input.reference?.trim() || !input.population?.trim()) {
      return {
        source: input.source,
        probability: input.value,
        canCalculatePostTest: false,
        isClinicallyValidated: false,
        label: 'Probabilidade pré-teste de fonte não documentada',
        reason:
          'Fonte classificada como validada sem referência e população documentadas; não trate como probabilidade validada.',
      };
    }
    return {
      source: input.source,
      probability: input.value,
      canCalculatePostTest: true,
      isClinicallyValidated: true,
      label: 'Probabilidade pré-teste de fonte validada',
    };
  }

  if (input.source === 'clinician_estimate') {
    return {
      source: input.source,
      probability: input.value,
      canCalculatePostTest: true,
      isClinicallyValidated: false,
      label: 'Estimativa profissional informada manualmente',
      warning:
        'Estimativa profissional informada manualmente; não é prevalência epidemiológica validada nem probabilidade individual calibrada.',
    };
  }

  return {
    source: 'contextual_estimate',
    probability: input.value,
    canCalculatePostTest: true,
    isClinicallyValidated: false,
    label: 'Estimativa contextual',
    warning:
      'Estimativa contextual derivada de dados do caso; não é probabilidade validada nem substitui julgamento clínico explícito.',
  };
}

/**
 * Calcula pós-teste somente quando a probabilidade pré-teste foi explicitamente
 * classificada como adequada (fonte validada, estimativa profissional ou contextual).
 */
export function calculatePostTestFromAssessment(
  assessment: PreTestAssessment,
  likelihoodRatio: number,
): BayesCalculationResult | undefined {
  if (!assessment.canCalculatePostTest || assessment.probability === undefined) {
    return undefined;
  }

  const result = calculatePostTest(assessment.probability, likelihoodRatio);
  return {
    ...result,
    preTestSource: assessment.source,
    preTestWarning: assessment.warning,
    isPreTestClinicallyValidated: assessment.isClinicallyValidated,
  };
}

/**
 * Calcula VPP e VPN para uma prevalência dada, com sensibilidade e especificidade.
 * Permite recalibrar os valores preditivos para prevalências distintas da coorte original.
 *
 * A "prevalência" aqui é uma probabilidade pré-teste explícita e justificada para
 * o paciente/contexto; nunca deve ser preenchida automaticamente com a prevalência
 * da coorte de validação de um achado.
 */
export function calculatePredictiveValues(
  sensitivity: number,
  specificity: number,
  prevalence: number,
): PredictiveValuesResult {
  if (
    !Number.isFinite(sensitivity) ||
    !Number.isFinite(specificity) ||
    !Number.isFinite(prevalence) ||
    sensitivity < 0 || sensitivity > 1 ||
    specificity < 0 || specificity > 1 ||
    prevalence <= 0 || prevalence >= 1
  ) {
    return {
      prevalence,
      sensitivity,
      specificity,
      positivePredictiveValue: NaN,
      negativePredictiveValue: NaN,
      positiveLikelihoodRatio: NaN,
      negativeLikelihoodRatio: NaN,
      isValid: false,
      error: 'Parâmetros fora da faixa biológica válida [0, 1].',
    };
  }

  const lrPos = specificity === 1
    ? (sensitivity === 0 ? NaN : Infinity)
    : sensitivity / (1 - specificity);
  const lrNeg = specificity === 0
    ? (sensitivity === 1 ? NaN : Infinity)
    : (1 - sensitivity) / specificity;

  const truePos = sensitivity * prevalence;
  const falsePos = (1 - specificity) * (1 - prevalence);
  const trueNeg = specificity * (1 - prevalence);
  const falseNeg = (1 - sensitivity) * prevalence;

  const ppvDenom = truePos + falsePos;
  const ppv = ppvDenom > 0 ? truePos / ppvDenom : 0;

  const npvDenom = trueNeg + falseNeg;
  const npv = npvDenom > 0 ? trueNeg / npvDenom : 0;

  return {
    prevalence,
    sensitivity,
    specificity,
    positivePredictiveValue: ppv,
    negativePredictiveValue: npv,
    positiveLikelihoodRatio: lrPos,
    negativeLikelihoodRatio: lrNeg,
    isValid: true,
  };
}

/**
 * Combina com segurança achados diagnósticos com cautela sobre dependência condicional.
 * Quando múltiplos achados apontam na mesma direção, aplica atenuação conservadora
 * para evitar inflação artificial de probabilidade devida à suposição ingênua de independência.
 */
export function combineLikelihoodRatios(
  lrs: number[],
): { combinedLR?: number; cautionNote: string } {
  if (lrs.length === 1 && Number.isFinite(lrs[0]) && lrs[0] >= 0) {
    return {
      combinedLR: lrs[0],
      cautionNote: 'Baseado em achado único com razão de verossimilhança validada.',
    };
  }

  return {
    cautionNote: lrs.length === 0
      ? 'Nenhum achado com RV documentada.'
      : 'RV não combinada: não há independência condicional validada para estes achados.',
  };
}

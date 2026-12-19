import type { ClinicalResult } from '../../assessment';
import { calculatePostnatalAgeHours } from './age';
import { selectAapCurve, THRESHOLD_BLOCK_REASON } from './curves-aap-2022';
import { evaluatePretermPath } from './preterm-sbp';
import { summarizeHyperbilirubinemiaRisk, summarizeNeurotoxicity } from './risk-factors';
import { BLOCKED_AAP_2022_PROVIDER } from './thresholds';
import {
  DIRECT_ALERT_MG_DL,
  HAZARDOUS_BILIRUBIN_MG_DL,
  classifyGestationalAge,
  isValidSampleType,
  isValidUnit,
  toMgDl,
  validateBilirubinValue,
  validateDirectBilirubin,
} from './validation';
import type {
  BilirubinAlert,
  BilirubinAssessment,
  BilirubinPriority,
  NeonatalBilirubinInput,
} from './types';

const DIRECT_FRACTION_BLOCK = 0.5;
const PERSISTENT_JAUNDICE_HOURS = 14 * 24;
const RATE_FIRST_24H = 0.3;
const RATE_AFTER_24H = 0.2;

const PRIORITY_ORDER: Record<BilirubinPriority, number> = { critical: 0, attention: 1, informational: 2 };

function sortedAlerts(alerts: BilirubinAlert[]): BilirubinAlert[] {
  return [...alerts].sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
}

/**
 * Avalia bilirrubina neonatal sem calcular limiares terapêuticos.
 *
 * Produz idade em horas, seleção explícita de população/curva, resumo de
 * fatores, alertas de segurança e estado de bloqueio. Nunca emite "normal",
 * "baixo risco" ou indicação terapêutica.
 */
export function assessNeonatalBilirubin(input: NeonatalBilirubinInput): ClinicalResult<BilirubinAssessment> {
  if (!isValidUnit(input.unit)) {
    return { status: 'error', reason: 'Unidade inválida para bilirrubina. Use mg/dL ou µmol/L.' };
  }
  if (!isValidSampleType(input.sampleType)) {
    return { status: 'error', reason: 'Tipo de amostra inválido. Use sérica, transcutânea ou desconhecida.' };
  }
  if (input.hyperbilirubinemiaRisk.weightLossPercent !== undefined &&
    (!Number.isFinite(input.hyperbilirubinemiaRisk.weightLossPercent) ||
      input.hyperbilirubinemiaRisk.weightLossPercent < 0 ||
      input.hyperbilirubinemiaRisk.weightLossPercent > 30)) {
    return { status: 'error', reason: 'A perda ponderal deve estar entre 0 e 30%.' };
  }

  const age = calculatePostnatalAgeHours(input.birthDateTime, input.collectionDateTime);
  if (age.status !== 'determined') return age;

  const gestationalAge = classifyGestationalAge(input.gestationalAgeWeeks, input.gestationalAgeDays);
  if (gestationalAge.status !== 'determined') return gestationalAge;

  const total = validateBilirubinValue(input.totalBilirubin, input.unit, 'Bilirrubina total');
  if (total.status !== 'determined') return total;

  const direct = validateDirectBilirubin(input.directBilirubin, total.value, input.unit);
  if (direct.status !== 'determined') return direct;

  const totalMgDl = total.value;
  const directMgDl = direct.value;
  const directFraction = directMgDl === undefined ? undefined : directMgDl / totalMgDl;

  let rateOfRiseMgDlPerHour: number | undefined;
  let previousAgeHours: number | undefined;
  if (input.previousMeasurement) {
    const previousTotal = validateBilirubinValue(
      input.previousMeasurement.totalBilirubin,
      input.previousMeasurement.unit,
      'Bilirrubina total anterior',
    );
    if (previousTotal.status !== 'determined') return previousTotal;
    const previousAge = calculatePostnatalAgeHours(input.birthDateTime, input.previousMeasurement.collectionDateTime);
    if (previousAge.status !== 'determined') return previousAge;
    if (previousAge.value.exactHours >= age.value.exactHours) {
      return { status: 'error', reason: 'A medida anterior deve ter coleta anterior à coleta atual.' };
    }
    previousAgeHours = previousAge.value.exactHours;
    rateOfRiseMgDlPerHour = (totalMgDl - previousTotal.value) / (age.value.exactHours - previousAge.value.exactHours);
  }

  const neurotoxicity = summarizeNeurotoxicity(
    input.neurotoxicity,
    gestationalAge.value.totalDays < 38 * 7,
  );
  const riskFactors = summarizeHyperbilirubinemiaRisk(input.hyperbilirubinemiaRisk);

  const alerts: BilirubinAlert[] = [];
  const notes: string[] = [];

  if (input.sampleType === 'transcutaneous') {
    alerts.push({
      priority: 'attention',
      code: 'TCB_NOT_THERAPEUTIC',
      title: 'Bilirrubina transcutânea',
      detail: 'TcB é rastreamento e não substitui a bilirrubina total sérica para decisões terapêuticas. Confirme com TSB quando indicado.',
      blocksInterpretation: true,
    });
  } else if (input.sampleType === 'unknown') {
    alerts.push({
      priority: 'attention',
      code: 'SAMPLE_TYPE_UNKNOWN',
      title: 'Tipo de amostra não informado',
      detail: 'Não é possível afirmar que o valor é sérico. Identifique a amostra antes de qualquer decisão.',
      blocksInterpretation: true,
    });
  }

  if (input.hyperbilirubinemiaRisk.jaundiceBefore24Hours === 'present') {
    alerts.push({
      priority: 'critical',
      code: 'EARLY_JAUNDICE',
      title: 'Icterícia antes de 24 horas',
      detail: 'Icterícia nas primeiras 24 horas é sinal de avaliação imediata (possível hemólise ou outra causa patológica). Não aguarde o resultado do formulário.',
      blocksInterpretation: true,
    });
  } else if (input.hyperbilirubinemiaRisk.jaundiceBefore24Hours === 'unknown' && age.value.exactHours < 24) {
    notes.push('Icterícia antes de 24 horas não foi avaliada explicitamente; campo desconhecido não é ausência de sinal.');
  }

  if (directMgDl !== undefined && directMgDl > DIRECT_ALERT_MG_DL) {
    alerts.push({
      priority: 'attention',
      code: 'DIRECT_HYPERBILIRUBINEMIA',
      title: 'Bilirrubina direta elevada',
      detail: `BD ${directMgDl.toFixed(2)} mg/dL acima de ${DIRECT_ALERT_MG_DL} mg/dL. Investigar colestase independentemente da BT; não subtrair a direta da total.`,
      blocksInterpretation: false,
    });
  }

  if (directFraction !== undefined && directFraction > DIRECT_FRACTION_BLOCK) {
    alerts.push({
      priority: 'attention',
      code: 'DIRECT_FRACTION_HIGH',
      title: 'Fração direta superior a 50% da total',
      detail: 'Interpretação automática interrompida. Avaliação especializada é necessária; a direta não deve ser subtraída da total para selecionar curvas.',
      blocksInterpretation: true,
    });
  }

  if (age.value.exactHours > PERSISTENT_JAUNDICE_HOURS) {
    alerts.push({
      priority: 'attention',
      code: 'PERSISTENT_JAUNDICE',
      title: 'Icterícia persistente por mais de 14 dias',
      detail: 'Investigar colestase e outras causas conforme idade gestacional e contexto. Não atribua a icterícia do aleitamento sem investigação.',
      blocksInterpretation: false,
    });
  }

  if (rateOfRiseMgDlPerHour !== undefined && rateOfRiseMgDlPerHour > (age.value.exactHours < 24 ? RATE_FIRST_24H : RATE_AFTER_24H)) {
    const cutoff = age.value.exactHours < 24 ? RATE_FIRST_24H : RATE_AFTER_24H;
    alerts.push({
      priority: 'attention',
      code: 'RAPID_RISE',
      title: 'Elevação rápida da bilirrubina',
      detail: `Aumento de ${rateOfRiseMgDlPerHour.toFixed(2)} mg/dL/h entre ${previousAgeHours?.toFixed(1)} h e ${age.value.exactHours.toFixed(1)} h, acima de ${cutoff} mg/dL/h. Sugere avaliação para hemólise; a ferramenta não determina a etiologia.`,
      blocksInterpretation: false,
    });
  }

  if (input.clinical.suspectedAcuteEncephalopathy) {
    alerts.push({
      priority: 'critical',
      code: 'ACUTE_ENCEPHALOPATHY',
      title: 'Sinais compatíveis com encefalopatia bilirrubínica aguda',
      detail: 'Encaminhamento neonatal urgente. Nenhum valor isolado de bilirrubina descarta encefalopatia; a avaliação clínica prevalece.',
      blocksInterpretation: true,
    });
  }
  if (input.clinical.apneaOrSeizure) {
    alerts.push({
      priority: 'critical',
      code: 'APNEA_OR_SEIZURE',
      title: 'Apneia ou convulsão',
      detail: 'Sinal neurológico grave. Acione avaliação neonatal imediata; não aguarde cálculo.',
      blocksInterpretation: true,
    });
  } else if (input.clinical.lethargyOrPoorFeeding) {
    alerts.push({
      priority: 'attention',
      code: 'LETHARGY_POOR_FEEDING',
      title: 'Letargia ou dificuldade de alimentação',
      detail: 'Inespecífico, mas pode acompanhar hiperbilirrubinemia grave, sepse ou hipoglicemia. Avalie clinicamente.',
      blocksInterpretation: false,
    });
  }

  if (totalMgDl >= HAZARDOUS_BILIRUBIN_MG_DL) {
    alerts.push({
      priority: 'critical',
      code: 'HAZARDOUS_BILIRUBIN',
      title: 'Bilirrubina em faixa de risco elevado (≥30 mg/dL)',
      detail: 'Resultado extremo: acione avaliação neonatal imediata e verifique a medida. Não extrapole limiares.',
      blocksInterpretation: true,
    });
  }

  const curveSelection = gestationalAge.value.band === 'preterm-lt-35'
    ? evaluatePretermPath()
    : selectAapCurve(gestationalAge.value, neurotoxicity);

  const thresholds = gestationalAge.value.band === 'preterm-lt-35'
    ? {
        status: 'blocked' as const,
        reason: 'Cálculo bloqueado para <35 semanas: use o caminho SBP separado, sem reutilizar a curva AAP.',
        dataset: BLOCKED_AAP_2022_PROVIDER.metadata,
      }
    : BLOCKED_AAP_2022_PROVIDER.lookup({
        ageHours: age.value.exactHours,
        gestationalAgeWeeks: gestationalAge.value.weeks,
        neurotoxicityRiskCurve: curveSelection.kind === 'aap-2022' &&
          curveSelection.riskCurve === 'additional-risk-factors',
      });

  const blockReasons = [
    ...alerts.filter((alert) => alert.blocksInterpretation).map((alert) => alert.title),
    ...(thresholds.status === 'blocked' ? ['Limiares terapêuticos não habilitados'] : []),
    ...(curveSelection.kind === 'aap-2022' && curveSelection.status === 'indeterminate'
      ? ['Curva AAP não selecionada por fatores desconhecidos']
      : []),
  ];
  const uniqueBlockReasons = [...new Set(blockReasons)];

  const highestPriority: BilirubinPriority = alerts.some((alert) => alert.priority === 'critical')
    ? 'critical'
    : alerts.some((alert) => alert.priority === 'attention')
      ? 'attention'
      : 'informational';

  if (input.measurementMethod) {
    notes.push(`Método de medida informado: ${input.measurementMethod}.`);
  }
  notes.push(`Bilirrubina total convertida para ${totalMgDl.toFixed(2)} mg/dL (1 mg/dL = 17,1 µmol/L).`);
  if (neurotoxicity.unknown.length) {
    notes.push(`Fatores de neurotoxicidade não avaliados: ${neurotoxicity.unknown.join('; ')}.`);
  }
  if (riskFactors.unknown.length) {
    notes.push(`Fatores de risco de hiperbilirrubinemia não avaliados: ${riskFactors.unknown.join('; ')}.`);
  }
  notes.push('A AAP 2022 ressalta que seus limiares podem não se aplicar a contextos com recursos insuficientes de rastreamento, seguimento e tratamento. Não há equivalência automática com protocolos brasileiros.');

  return {
    status: 'determined',
    value: {
      age: age.value,
      gestationalAge: gestationalAge.value,
      totalBilirubinMgDl: totalMgDl,
      totalBilirubinInput: { value: input.totalBilirubin, unit: input.unit },
      directBilirubinMgDl: directMgDl,
      directFraction,
      curveSelection,
      neurotoxicity,
      riskFactors,
      alerts: sortedAlerts(alerts),
      thresholds,
      followUp: {
        status: 'blocked',
        reason: 'Seguimento depende de limiares validados, idade, fatores de risco e avaliação clínica. Consulte a diretriz vigente e o serviço de referência.',
      },
      highestPriority,
      interpretationBlocked: uniqueBlockReasons.length > 0,
      blockReasons: uniqueBlockReasons,
      notes,
      disclaimer: 'Apoio documental. Não substitui avaliação neonatal presencial, julgamento clínico, protocolos institucionais ou tratamento. Nenhum limiar terapêutico está habilitado nesta versão.',
    },
  };
}

export { THRESHOLD_BLOCK_REASON };

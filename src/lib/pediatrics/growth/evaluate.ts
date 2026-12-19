import type { ClinicalResult } from '../assessment';
import {
  DAYS_PER_MONTH,
  lmsAt,
  lmsZScore,
  percentileFromZ,
} from './lms';
import type {
  GrowthAssessment,
  GrowthClassification,
  GrowthIndicatorId,
  GrowthIndicatorResult,
  GrowthInput,
  GrowthReferenceId,
  GrowthSex,
  LmsRow,
} from './types';
import {
  WHO_2006_WEIGHT_FOR_AGE_BOYS,
  WHO_2006_WEIGHT_FOR_AGE_GIRLS,
} from './data/who-2006-weight-for-age';
import {
  WHO_2006_LENGTH_HEIGHT_FOR_AGE_BOYS,
  WHO_2006_LENGTH_HEIGHT_FOR_AGE_GIRLS,
} from './data/who-2006-length-height-for-age';
import {
  WHO_2006_WEIGHT_FOR_HEIGHT_BOYS,
  WHO_2006_WEIGHT_FOR_HEIGHT_GIRLS,
  WHO_2006_WEIGHT_FOR_LENGTH_BOYS,
  WHO_2006_WEIGHT_FOR_LENGTH_GIRLS,
} from './data/who-2006-weight-for-length-height';
import {
  WHO_2006_BMI_FOR_AGE_BOYS,
  WHO_2006_BMI_FOR_AGE_GIRLS,
} from './data/who-2006-bmi-for-age';
import {
  WHO_2006_HEAD_CIRCUMFERENCE_FOR_AGE_BOYS,
  WHO_2006_HEAD_CIRCUMFERENCE_FOR_AGE_GIRLS,
} from './data/who-2006-head-circumference-for-age';
import {
  WHO_2006_ARM_CIRCUMFERENCE_FOR_AGE_BOYS,
  WHO_2006_ARM_CIRCUMFERENCE_FOR_AGE_GIRLS,
} from './data/who-2006-arm-circumference-for-age';
import {
  WHO_2007_HEIGHT_FOR_AGE_BOYS,
  WHO_2007_HEIGHT_FOR_AGE_GIRLS,
} from './data/who-2007-height-for-age';
import {
  WHO_2007_BMI_FOR_AGE_BOYS,
  WHO_2007_BMI_FOR_AGE_GIRLS,
} from './data/who-2007-bmi-for-age';
import {
  WHO_2007_WEIGHT_FOR_AGE_5_10_BOYS,
  WHO_2007_WEIGHT_FOR_AGE_5_10_GIRLS,
} from './data/who-2007-weight-for-age-5-10';

const PENDING_NOTE = 'Ponto de corte importado de referência oficial; classificação pendente de revisão clínica independente.';

const SOURCES: Record<GrowthIndicatorId, string> = {
  'weight-for-age-0-5': 'https://www.who.int/tools/child-growth-standards/standards/weight-for-age',
  'length-height-for-age-0-5': 'https://www.who.int/tools/child-growth-standards/standards/length-height-for-age',
  'weight-for-length-0-2': 'https://www.who.int/tools/child-growth-standards/standards/weight-for-length-height',
  'weight-for-height-2-5': 'https://www.who.int/tools/child-growth-standards/standards/weight-for-length-height',
  'bmi-for-age-0-5': 'https://www.who.int/toolkits/child-growth-standards/standards/body-mass-index-for-age-bmi-for-age',
  'head-circumference-for-age-0-5': 'https://www.who.int/tools/child-growth-standards/standards/head-circumference-for-age',
  'arm-circumference-for-age-3-5': 'https://www.who.int/tools/child-growth-standards/standards/arm-circumference-for-age',
  'height-for-age-5-19': 'https://www.who.int/tools/growth-reference-data-for-5to19-years/indicators/height-for-age',
  'bmi-for-age-5-19': 'https://www.who.int/tools/growth-reference-data-for-5to19-years/indicators/bmi-for-age',
  'weight-for-age-5-10': 'https://www.who.int/tools/growth-reference-data-for-5to19-years/indicators/weight-for-age-5to10-years',
};

interface TableDefinition {
  id: GrowthIndicatorId;
  label: string;
  reference: GrowthReferenceId;
  referenceLabel: string;
  unit: GrowthIndicatorResult['unit'];
  xUnit: GrowthIndicatorResult['xUnit'];
  rows: Record<GrowthSex, readonly LmsRow[]>;
}

const TABLES: Record<GrowthIndicatorId, TableDefinition> = {
  'weight-for-age-0-5': {
    id: 'weight-for-age-0-5',
    label: 'Peso para idade (0–5 anos)',
    reference: 'who-2006',
    referenceLabel: 'OMS 2006 — Child Growth Standards',
    unit: 'kg',
    xUnit: 'month',
    rows: { male: WHO_2006_WEIGHT_FOR_AGE_BOYS, female: WHO_2006_WEIGHT_FOR_AGE_GIRLS },
  },
  'length-height-for-age-0-5': {
    id: 'length-height-for-age-0-5',
    label: 'Comprimento/estatura para idade (0–5 anos)',
    reference: 'who-2006',
    referenceLabel: 'OMS 2006 — Child Growth Standards',
    unit: 'cm',
    xUnit: 'month',
    rows: { male: WHO_2006_LENGTH_HEIGHT_FOR_AGE_BOYS, female: WHO_2006_LENGTH_HEIGHT_FOR_AGE_GIRLS },
  },
  'weight-for-length-0-2': {
    id: 'weight-for-length-0-2',
    label: 'Peso para comprimento (0–2 anos)',
    reference: 'who-2006',
    referenceLabel: 'OMS 2006 — Child Growth Standards',
    unit: 'kg',
    xUnit: 'cm',
    rows: { male: WHO_2006_WEIGHT_FOR_LENGTH_BOYS, female: WHO_2006_WEIGHT_FOR_LENGTH_GIRLS },
  },
  'weight-for-height-2-5': {
    id: 'weight-for-height-2-5',
    label: 'Peso para estatura (2–5 anos)',
    reference: 'who-2006',
    referenceLabel: 'OMS 2006 — Child Growth Standards',
    unit: 'kg',
    xUnit: 'cm',
    rows: { male: WHO_2006_WEIGHT_FOR_HEIGHT_BOYS, female: WHO_2006_WEIGHT_FOR_HEIGHT_GIRLS },
  },
  'bmi-for-age-0-5': {
    id: 'bmi-for-age-0-5',
    label: 'IMC para idade (0–5 anos)',
    reference: 'who-2006',
    referenceLabel: 'OMS 2006 — Child Growth Standards',
    unit: 'kg/m²',
    xUnit: 'month',
    rows: { male: WHO_2006_BMI_FOR_AGE_BOYS, female: WHO_2006_BMI_FOR_AGE_GIRLS },
  },
  'head-circumference-for-age-0-5': {
    id: 'head-circumference-for-age-0-5',
    label: 'Perímetro cefálico para idade (0–5 anos)',
    reference: 'who-2006',
    referenceLabel: 'OMS 2006 — Child Growth Standards',
    unit: 'cm',
    xUnit: 'month',
    rows: { male: WHO_2006_HEAD_CIRCUMFERENCE_FOR_AGE_BOYS, female: WHO_2006_HEAD_CIRCUMFERENCE_FOR_AGE_GIRLS },
  },
  'arm-circumference-for-age-3-5': {
    id: 'arm-circumference-for-age-3-5',
    label: 'Circunferência braquial para idade (3–60 meses)',
    reference: 'who-2006',
    referenceLabel: 'OMS 2006 — Child Growth Standards',
    unit: 'cm',
    xUnit: 'day',
    rows: { male: WHO_2006_ARM_CIRCUMFERENCE_FOR_AGE_BOYS, female: WHO_2006_ARM_CIRCUMFERENCE_FOR_AGE_GIRLS },
  },
  'height-for-age-5-19': {
    id: 'height-for-age-5-19',
    label: 'Estatura para idade (5–19 anos)',
    reference: 'who-2007',
    referenceLabel: 'OMS 2007 — Growth Reference 5–19 anos',
    unit: 'cm',
    xUnit: 'month',
    rows: { male: WHO_2007_HEIGHT_FOR_AGE_BOYS, female: WHO_2007_HEIGHT_FOR_AGE_GIRLS },
  },
  'bmi-for-age-5-19': {
    id: 'bmi-for-age-5-19',
    label: 'IMC para idade (5–19 anos)',
    reference: 'who-2007',
    referenceLabel: 'OMS 2007 — Growth Reference 5–19 anos',
    unit: 'kg/m²',
    xUnit: 'month',
    rows: { male: WHO_2007_BMI_FOR_AGE_BOYS, female: WHO_2007_BMI_FOR_AGE_GIRLS },
  },
  'weight-for-age-5-10': {
    id: 'weight-for-age-5-10',
    label: 'Peso para idade (5–10 anos)',
    reference: 'who-2007',
    referenceLabel: 'OMS 2007 — Growth Reference 5–19 anos',
    unit: 'kg',
    xUnit: 'month',
    rows: { male: WHO_2007_WEIGHT_FOR_AGE_5_10_BOYS, female: WHO_2007_WEIGHT_FOR_AGE_5_10_GIRLS },
  },
};

function classification(
  label: string,
  level: GrowthClassification['level'],
  note = PENDING_NOTE,
): GrowthClassification {
  return { label, level, pendingReview: true, note };
}

function noAlteration(indicator: string): GrowthClassification {
  return classification(
    'Sem critério de classificação alterada',
    'sem-alteracao-identificada',
    `${PENDING_NOTE} A ausência de critério não exclui doença nem substitui avaliação clínica (${indicator}).`,
  );
}

function classifyUnderFive(indicator: GrowthIndicatorId, z: number, value: number, ageDays: number): GrowthClassification {
  switch (indicator) {
    case 'weight-for-age-0-5':
      if (z < -3) return classification('Peso muito baixo para a idade', 'critico');
      if (z < -2) return classification('Peso baixo para a idade', 'alerta');
      return noAlteration('peso para idade não distingue magreza de baixa estatura');
    case 'length-height-for-age-0-5':
      if (z < -3) return classification('Muito baixa estatura para a idade', 'critico');
      if (z < -2) return classification('Baixa estatura para a idade', 'alerta');
      return noAlteration('estatura para idade');
    case 'weight-for-length-0-2':
    case 'weight-for-height-2-5':
      if (z < -3) return classification('Magreza acentuada', 'critico');
      if (z < -2) return classification('Magreza', 'alerta');
      if (z > 3) return classification('Obesidade', 'alerta');
      if (z > 2) return classification('Sobrepeso', 'atencao');
      return noAlteration('peso para comprimento/estatura');
    case 'bmi-for-age-0-5':
      if (z > 3) return classification('Obesidade', 'alerta');
      if (z > 2) return classification('Sobrepeso', 'atencao');
      if (z < -3) return classification('IMC muito baixo para a idade', 'alerta', `${PENDING_NOTE} Para magreza, a OMS recomenda peso para comprimento/estatura.`);
      if (z < -2) return classification('IMC baixo para a idade', 'atencao', `${PENDING_NOTE} Para magreza, a OMS recomenda peso para comprimento/estatura.`);
      return noAlteration('IMC para idade');
    case 'head-circumference-for-age-0-5':
      if (z < -3 || z > 3) return classification('Perímetro cefálico além de ±3 DP', 'alerta', `${PENDING_NOTE} Não é diagnóstico de microcefalia ou macrocefalia; requer reavaliação, medida dos pais e encaminhamento conforme quadro clínico.`);
      if (z < -2) return classification('Perímetro cefálico abaixo de −2 DP', 'atencao', `${PENDING_NOTE} Triagem, não diagnóstico.`);
      if (z > 2) return classification('Perímetro cefálico acima de +2 DP', 'atencao', `${PENDING_NOTE} Triagem, não diagnóstico.`);
      return noAlteration('perímetro cefálico');
    case 'arm-circumference-for-age-3-5':
      if (ageDays < 6 * DAYS_PER_MONTH) {
        return classification(
          'Sem ponto de corte de desnutrição aguda para menores de 6 meses',
          'atencao',
          'A referência de circunferência braquial inicia aos 3 meses, mas os pontos de corte de 11,5/12,5 cm são estabelecidos para 6–60 meses. O z-score é informativo; avalie clinicamente.',
        );
      }
      if (value < 11.5) return classification('Desnutrição aguda grave provável (MUAC <11,5 cm)', 'critico', `${PENDING_NOTE} Confirmar edema e avaliação clínica; MUAC isolado não fecha diagnóstico.`);
      if (value < 12.5) return classification('Desnutrição aguda moderada provável (MUAC 11,5–12,4 cm)', 'alerta', `${PENDING_NOTE} Confirmar avaliação clínica.`);
      return noAlteration('circunferência braquial');
    default:
      return noAlteration('indicador');
  }
}

function classifyFiveToNineteen(indicator: GrowthIndicatorId, z: number): GrowthClassification {
  switch (indicator) {
    case 'height-for-age-5-19':
      if (z < -3) return classification('Muito baixa estatura para a idade', 'critico');
      if (z < -2) return classification('Baixa estatura para a idade', 'alerta');
      return noAlteration('estatura para idade');
    case 'bmi-for-age-5-19':
      if (z < -3) return classification('Magreza acentuada', 'critico');
      if (z < -2) return classification('Magreza', 'alerta');
      if (z > 2) return classification('Obesidade', 'alerta');
      if (z > 1) return classification('Sobrepeso', 'atencao');
      return noAlteration('IMC para idade');
    case 'weight-for-age-5-10':
      if (z < -3) return classification('Muito baixo peso para a idade', 'critico');
      if (z < -2) return classification('Baixo peso para a idade', 'alerta');
      return noAlteration('peso para idade');
    default:
      return noAlteration('indicador');
  }
}

function classify(indicator: GrowthIndicatorId, z: number, value: number, ageDays: number): GrowthClassification {
  const table = TABLES[indicator];
  return table.reference === 'who-2006'
    ? classifyUnderFive(indicator, z, value, ageDays)
    : classifyFiveToNineteen(indicator, z);
}

function buildResult(
  indicator: GrowthIndicatorId,
  sex: GrowthSex,
  value: number,
  x: number,
  ageDays: number,
): GrowthIndicatorResult | undefined {
  const table = TABLES[indicator];
  const point = lmsAt(table.rows[sex], x);
  if (!point) return undefined;
  const z = lmsZScore(value, point);
  return {
    indicator,
    label: table.label,
    reference: table.reference,
    referenceLabel: table.referenceLabel,
    value,
    unit: table.unit,
    xUsed: x,
    xUnit: table.xUnit,
    lms: point,
    zScore: z,
    percentile: percentileFromZ(z),
    classification: classify(indicator, z, value, ageDays),
    sourceUrl: SOURCES[indicator],
  };
}

/**
 * Avalia antropometria contra as referências oficiais da OMS.
 *
 * Regras de faixa:
 * - Menores de 24 meses: comprimento deitado para estatura e peso/comprimento.
 * - 24 meses ou mais: estatura em pé e peso/estatura.
 * - 0–60 meses: referência OMS 2006.
 * - 61–228 meses: referência OMS 2007.
 * - 60–61 meses: fase de transição; a referência 0–5 é aplicada no limite de 60 meses.
 *
 * Não mistura referências: cada componente informa qual tabela foi usada.
 */
export function evaluateGrowth(input: GrowthInput): ClinicalResult<GrowthAssessment> {
  const { sex, ageDays } = input;
  if (sex !== 'male' && sex !== 'female') {
    return { status: 'error', reason: 'Informe o sexo biológico de referência (masculino ou feminino) para selecionar a curva.' };
  }
  if (!Number.isFinite(ageDays) || ageDays < 0) {
    return { status: 'error', reason: 'A idade em dias deve ser válida e não negativa.' };
  }

  const ageMonths = ageDays / DAYS_PER_MONTH;
  if (ageMonths > 228) {
    return { status: 'indeterminate', reason: 'A referência OMS 2007 para estatura e IMC cobre até 19 anos (228 meses).' };
  }

  const notes: string[] = [
    'Z-scores e percentis são calculados por LMS a partir das tabelas oficiais da OMS, com interpolação linear entre linhas publicadas.',
    'Classificações estão pendente_revisao: não substituem diagnóstico nem avaliação clínica.',
  ];
  const adjustments: GrowthAssessment['adjustments'] = [];

  const cleanMeasurement = (
    value: number | undefined,
    minimum: number,
    maximum: number,
    label: string,
  ): number | undefined => {
    if (value === undefined) return undefined;
    if (!Number.isFinite(value) || value < minimum || value > maximum) {
      notes.push(`${label} fora da faixa aceita (${minimum}–${maximum}); o indicador dependente não foi calculado.`);
      return undefined;
    }
    return value;
  };

  const weightKg = cleanMeasurement(input.weightKg, 0.1, 300, 'Peso (kg)');
  let heightCm = cleanMeasurement(input.lengthHeightCm, 20, 250, 'Comprimento/estatura (cm)');
  const headCircumferenceCm = cleanMeasurement(input.headCircumferenceCm, 10, 100, 'Perímetro cefálico (cm)');
  const armCircumferenceCm = cleanMeasurement(input.armCircumferenceCm, 5, 30, 'Circunferência braquial (cm)');

  if (heightCm !== undefined) {
    const position = input.measurementPosition ?? 'unspecified';
    const expectedPosition = ageDays < 730.5 ? 'lying' : 'standing';
    if (position !== 'unspecified' && position !== expectedPosition) {
      const informed = heightCm;
      if (expectedPosition === 'lying') {
        heightCm = informed + 0.7;
        adjustments.push({
          field: 'lengthHeightCm',
          informedCm: informed,
          adjustedCm: heightCm,
          reason: 'Criança menor de 2 anos medida em pé: soma de 0,7 cm para converter para comprimento deitado.',
        });
      } else {
        heightCm = informed - 0.7;
        adjustments.push({
          field: 'lengthHeightCm',
          informedCm: informed,
          adjustedCm: heightCm,
          reason: 'Criança de 2 anos ou mais medida deitada: subtração de 0,7 cm para converter para estatura em pé.',
        });
      }
    } else if (position === 'unspecified') {
      notes.push(`Posição da medida não informada. A referência assume ${expectedPosition === 'lying' ? 'comprimento deitado' : 'estatura em pé'} para esta idade; nenhum ajuste de 0,7 cm foi aplicado.`);
    }
  }

  const indicators: GrowthIndicatorResult[] = [];
  const add = (id: GrowthIndicatorId, value: number | undefined, x: number | undefined): void => {
    if (value === undefined || x === undefined) return;
    if (!Number.isFinite(value) || !Number.isFinite(x)) return;
    const result = buildResult(id, sex, value, x, ageDays);
    if (result) indicators.push(result);
  };

  if (ageMonths < 61) {
    const x = Math.min(ageMonths, 60);
    if (ageMonths > 60) {
      notes.push('Idade entre 60 e 61 meses: referência OMS 2006 aplicada no limite de 60 meses; a referência OMS 2007 inicia aos 61 meses.');
    }
    add('weight-for-age-0-5', weightKg, x);
    add('length-height-for-age-0-5', heightCm, x);
    if (ageMonths < 24) {
      add('weight-for-length-0-2', weightKg, heightCm);
    } else {
      add('weight-for-height-2-5', weightKg, heightCm);
    }
    if (weightKg !== undefined && heightCm !== undefined) {
      add('bmi-for-age-0-5', weightKg / Math.pow(heightCm / 100, 2), x);
    }
    add('head-circumference-for-age-0-5', headCircumferenceCm, x);
    add('arm-circumference-for-age-3-5', armCircumferenceCm, ageDays);
  } else {
    add('height-for-age-5-19', heightCm, ageMonths);
    add('bmi-for-age-5-19', weightKg !== undefined && heightCm !== undefined
      ? weightKg / Math.pow(heightCm / 100, 2)
      : undefined, ageMonths);
    if (ageMonths <= 120) add('weight-for-age-5-10', weightKg, ageMonths);
    if (ageMonths > 120 && weightKg !== undefined) {
      notes.push('Acima de 10 anos não há referência OMS de peso para idade; use IMC para idade.');
    }
  }

  if (indicators.length === 0) {
    return {
      status: 'indeterminate',
      reason: 'Nenhum indicador pôde ser avaliado: informe peso, comprimento/estatura, perímetro cefálico ou circunferência braquial compatíveis com a idade.',
    };
  }

  return {
    status: 'determined',
    value: {
      ageDays,
      ageMonths,
      referenceBand: ageMonths < 61 ? 'who-2006' : 'who-2007',
      indicators,
      adjustments,
      notes,
    },
  };
}

export const GROWTH_INDICATORS = TABLES;

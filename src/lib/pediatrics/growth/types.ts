/**
 * Contratos do núcleo de antropometria pediátrica.
 *
 * Os dados de referência são as tabelas LMS oficiais da OMS:
 * - OMS 2006 (Child Growth Standards): 0–60 meses.
 * - OMS 2007 (Growth Reference 5–19 anos): 61–228 meses.
 *
 * Estas regras são importadas e permanecem `pendente_revisao` até revisão
 * clínica independente documentada.
 */

export type GrowthSex = 'male' | 'female';

/**
 * Linha LMS: [x, L, M, S].
 * Para indicadores por idade, x = idade em meses (30,4375 dias/padrão OMS).
 * Para peso/comprimento e peso/estatura, x = comprimento/estatura em cm.
 */
export type LmsRow = readonly [x: number, l: number, m: number, s: number];

export type GrowthReferenceId = 'who-2006' | 'who-2007';

export type GrowthIndicatorId =
  | 'weight-for-age-0-5'
  | 'length-height-for-age-0-5'
  | 'weight-for-length-0-2'
  | 'weight-for-height-2-5'
  | 'bmi-for-age-0-5'
  | 'head-circumference-for-age-0-5'
  | 'arm-circumference-for-age-3-5'
  | 'height-for-age-5-19'
  | 'bmi-for-age-5-19'
  | 'weight-for-age-5-10';

export type GrowthReviewStatus = 'pendente_revisao' | 'revisado';

export type GrowthMeasurementPosition = 'lying' | 'standing' | 'unspecified';

export interface GrowthLmsPoint {
  x: number;
  l: number;
  m: number;
  s: number;
}

export interface GrowthClassification {
  label: string;
  level: 'sem-alteracao-identificada' | 'atencao' | 'alerta' | 'critico';
  pendingReview: true;
  note: string;
}

export interface GrowthIndicatorResult {
  indicator: GrowthIndicatorId;
  label: string;
  reference: GrowthReferenceId;
  referenceLabel: string;
  value: number;
  unit: 'kg' | 'cm' | 'kg/m²';
  xUsed: number;
  xUnit: 'month' | 'cm' | 'day';
  lms: GrowthLmsPoint;
  zScore: number;
  percentile: number;
  classification: GrowthClassification;
  sourceUrl: string;
}

export interface GrowthAdjustment {
  field: 'lengthHeightCm';
  informedCm: number;
  adjustedCm: number;
  reason: string;
}

export interface GrowthAssessment {
  ageDays: number;
  ageMonths: number;
  referenceBand: 'who-2006' | 'who-2007' | 'transicao';
  indicators: GrowthIndicatorResult[];
  adjustments: GrowthAdjustment[];
  notes: string[];
}

export interface GrowthInput {
  sex: GrowthSex;
  ageDays: number;
  weightKg?: number;
  lengthHeightCm?: number;
  headCircumferenceCm?: number;
  armCircumferenceCm?: number;
  measurementPosition?: GrowthMeasurementPosition;
}

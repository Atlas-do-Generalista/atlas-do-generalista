/**
 * Contratos da avaliação de bilirrubina neonatal.
 *
 * Nenhum limiar terapêutico é habilitado enquanto as tabelas oficiais não
 * estiverem transcritas, conferidas e aprovadas por neonatologista.
 */

export type BilirubinUnit = 'mg/dL' | 'µmol/L';
export type BilirubinSampleType = 'serum' | 'transcutaneous' | 'unknown';
export type FactorState = 'present' | 'absent' | 'unknown';
export type ReviewStatus = 'pendente_revisao' | 'revisado';
export type ClinicalApproval = 'nao_aprovado' | 'aprovado';

export const UMOL_PER_MG_DL = 17.1;

export interface PostnatalAge {
  exactHours: number;
  days: number;
  hours: number;
  minutes: number;
  totalMinutes: number;
}

export interface NeurotoxicityFactors {
  albuminBelow3: FactorState;
  isoimmuneHemolyticDisease: FactorState;
  datPositive: FactorState;
  g6pdDeficiency: FactorState;
  otherHemolyticCondition: FactorState;
  sepsis: FactorState;
  clinicalInstability24h: FactorState;
}

export interface HyperbilirubinemiaRiskFactors {
  jaundiceBefore24Hours: FactorState;
  siblingPhototherapy: FactorState;
  cephalohematoma: FactorState;
  breastfeedingInsufficientIntake: FactorState;
  weightLossPercent?: number;
  g6pdFamilyHistory: FactorState;
}

export interface ClinicalSigns {
  /** Sinais compatíveis com encefalopatia bilirrubínica aguda. */
  suspectedAcuteEncephalopathy: boolean;
  lethargyOrPoorFeeding: boolean;
  apneaOrSeizure: boolean;
}

export interface PreviousBilirubinMeasurement {
  totalBilirubin: number;
  unit: BilirubinUnit;
  collectionDateTime: string;
}

export interface NeonatalBilirubinInput {
  /** Timestamp ISO 8601 com fuso horário explícito. */
  birthDateTime: string;
  /** Timestamp ISO 8601 com fuso horário explícito. */
  collectionDateTime: string;
  gestationalAgeWeeks: number;
  gestationalAgeDays: number;
  totalBilirubin: number;
  unit: BilirubinUnit;
  sampleType: BilirubinSampleType;
  directBilirubin?: number;
  measurementMethod?: string;
  previousMeasurement?: PreviousBilirubinMeasurement;
  neurotoxicity: NeurotoxicityFactors;
  hyperbilirubinemiaRisk: HyperbilirubinemiaRiskFactors;
  clinical: ClinicalSigns;
}

export type BilirubinPriority = 'critical' | 'attention' | 'informational';

export interface BilirubinAlert {
  priority: BilirubinPriority;
  code: string;
  title: string;
  detail: string;
  /** Impede qualquer conclusão tranquilizadora enquanto estiver ativo. */
  blocksInterpretation: boolean;
}

export interface GestationalAge {
  weeks: number;
  days: number;
  totalDays: number;
  band: 'preterm-lt-35' | '35-37+6' | '38-plus';
}

export interface ThresholdDatasetMetadata {
  id: string;
  version: string;
  source: string;
  sourceUrl: string;
  unit: 'mg/dL';
  population: string;
  reviewStatus: ReviewStatus;
  clinicalApproval: ClinicalApproval;
  validationMethod: string;
  lastReviewedAt: string;
}

export interface ThresholdLookup {
  status: 'blocked' | 'determined';
  reason?: string;
  dataset?: ThresholdDatasetMetadata;
  phototherapyMgDl?: number;
  escalationMgDl?: number;
  exchangeMgDl?: number;
}

export interface AapCurveSelection {
  kind: 'aap-2022';
  status: 'selected' | 'indeterminate' | 'not-applicable';
  riskCurve: 'standard' | 'additional-risk-factors' | undefined;
  gestationalAgeBand: '35-37+6' | '38+' | undefined;
  justification: string;
  missingFactors: string[];
  thresholdComputation: 'blocked';
  thresholdBlockReason: string;
}

export interface PretermPath {
  kind: 'sbp-2021-preterm';
  applicable: true;
  thresholdComputation: 'blocked';
  reason: string;
  source: string;
}

export interface BilirubinAssessment {
  age: PostnatalAge;
  gestationalAge: GestationalAge;
  totalBilirubinMgDl: number;
  totalBilirubinInput: { value: number; unit: BilirubinUnit };
  directBilirubinMgDl?: number;
  directFraction?: number;
  curveSelection: AapCurveSelection | PretermPath;
  neurotoxicity: {
    present: string[];
    unknown: string[];
    /** Fatores além da idade gestacional, que determinam a curva de risco adicional. */
    additionalBeyondGestationalAge: boolean;
  };
  riskFactors: {
    present: string[];
    unknown: string[];
  };
  alerts: BilirubinAlert[];
  thresholds: ThresholdLookup;
  followUp: { status: 'blocked'; reason: string };
  highestPriority: BilirubinPriority;
  interpretationBlocked: boolean;
  blockReasons: string[];
  notes: string[];
  disclaimer: string;
}

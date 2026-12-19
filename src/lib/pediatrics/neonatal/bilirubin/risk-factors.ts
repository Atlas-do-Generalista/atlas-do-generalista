import type { FactorState, HyperbilirubinemiaRiskFactors, NeurotoxicityFactors } from './types';

export interface FactorSummary {
  present: string[];
  unknown: string[];
}

const NEUROTOXICITY_LABELS: Record<keyof NeurotoxicityFactors, string> = {
  albuminBelow3: 'Albumina <3,0 g/dL',
  isoimmuneHemolyticDisease: 'Doença hemolítica isoimune',
  datPositive: 'Teste de antiglobulina direta (DAT) positivo',
  g6pdDeficiency: 'Deficiência de G6PD',
  otherHemolyticCondition: 'Outra condição hemolítica',
  sepsis: 'Sepse',
  clinicalInstability24h: 'Instabilidade clínica significativa nas últimas 24 h',
};

const HYPERBILIRRUBINEMIA_LABELS: Record<keyof HyperbilirubinemiaRiskFactors, string> = {
  jaundiceBefore24Hours: 'Icterícia antes de 24 horas',
  siblingPhototherapy: 'Irmão com fototerapia prévia',
  cephalohematoma: 'Cefaloematoma ou hematoma significativo',
  breastfeedingInsufficientIntake: 'Aleitamento com ingestão insuficiente',
  weightLossPercent: 'Perda ponderal',
  g6pdFamilyHistory: 'História familiar de deficiência de G6PD',
};

export function summarizeNeurotoxicity(
  factors: NeurotoxicityFactors,
  gestationalAgeBelow38Weeks: boolean,
): FactorSummary & { additionalBeyondGestationalAge: boolean } {
  const present: string[] = gestationalAgeBelow38Weeks ? ['Idade gestacional <38 semanas'] : [];
  const unknown: string[] = [];
  for (const key of Object.keys(NEUROTOXICITY_LABELS) as (keyof NeurotoxicityFactors)[]) {
    const state: FactorState = factors[key];
    if (state === 'present') present.push(NEUROTOXICITY_LABELS[key]);
    else if (state === 'unknown') unknown.push(NEUROTOXICITY_LABELS[key]);
  }
  const additionalBeyondGestationalAge = present.some((label) => label !== 'Idade gestacional <38 semanas');
  return { present, unknown, additionalBeyondGestationalAge };
}

export function summarizeHyperbilirubinemiaRisk(factors: HyperbilirubinemiaRiskFactors): FactorSummary {
  const present: string[] = [];
  const unknown: string[] = [];
  for (const key of Object.keys(HYPERBILIRRUBINEMIA_LABELS) as (keyof HyperbilirubinemiaRiskFactors)[]) {
    if (key === 'weightLossPercent') {
      if (factors.weightLossPercent !== undefined) present.push(`Perda ponderal ${factors.weightLossPercent}%`);
      continue;
    }
    const state = factors[key] as FactorState;
    if (state === 'present') present.push(HYPERBILIRRUBINEMIA_LABELS[key]);
    else if (state === 'unknown') unknown.push(HYPERBILIRRUBINEMIA_LABELS[key]);
  }
  return { present, unknown };
}

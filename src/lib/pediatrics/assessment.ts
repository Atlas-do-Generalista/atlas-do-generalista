export type ClinicalResult<T> =
  | { status: 'determined'; value: T }
  | { status: 'indeterminate'; reason: string }
  | { status: 'error'; reason: string };

export interface PediatricAge {
  totalDays: number;
  years: number;
  months: number;
  days: number;
  display: string;
}

export interface CorrectedAge {
  gestationalAgeAtBirthDays: number;
  prematurityCorrectionDays: number;
  correctedAgeDays: number;
}

export interface HollidaySegarCalculation {
  weightKg: number;
  first10KgMlPerDay: number;
  next10KgMlPerDay: number;
  remainingKgMlPerDay: number;
  totalMlPerDay: number;
  hourlyMl: number;
}

export interface HollidaySegarApplicability {
  ageInCompletedMonths?: number;
  unableToReceiveEnteralFluids?: boolean;
  specializedFluidContext?: boolean;
}

export type PediatricRedFlag =
  | 'suspected-sepsis'
  | 'severe-dehydration'
  | 'respiratory-distress'
  | 'meningeal-signs';

export type RedFlagState = 'present' | 'absent' | 'not-assessed';

export interface PediatricAlert {
  priority: 'critical' | 'attention' | 'informational';
  title: string;
  detail: string;
}

export type UnderFiveFeverSign =
  | 'pale-mottled-or-blue'
  | 'no-social-response'
  | 'appears-ill'
  | 'does-not-wake'
  | 'weak-high-pitched-or-continuous-cry'
  | 'grunting'
  | 'moderate-severe-chest-indrawing'
  | 'reduced-skin-turgor'
  | 'pallor-reported'
  | 'abnormal-social-response'
  | 'no-smile'
  | 'wakes-only-with-stimulation'
  | 'decreased-activity'
  | 'nasal-flaring'
  | 'crackles'
  | 'dry-mucous-membranes'
  | 'poor-infant-feeding'
  | 'reduced-urine-output'
  | 'rigors'
  | 'non-blanching-rash'
  | 'bulging-fontanelle'
  | 'neck-stiffness'
  | 'status-epilepticus'
  | 'focal-neurological-signs-or-seizures';

export interface UnderFiveFeverAssessment {
  ageInCompletedMonths: number;
  ageDaysAfterCompletedMonth?: number;
  febrileIllness: boolean;
  temperatureC?: number;
  heartRate?: number;
  respiratoryRate?: number;
  spo2PercentInRoomAir?: number;
  capillaryRefillSeconds?: number;
  signs?: Partial<Record<UnderFiveFeverSign, RedFlagState>>;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function parseDateOnly(value: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return undefined;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return undefined;
  }

  return date;
}

function daysInPreviousMonth(year: number, monthIndex: number): number {
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, monthIndex, 0);
  return date.getUTCDate();
}

function formatAge(age: Pick<PediatricAge, 'totalDays' | 'years' | 'months' | 'days'>): string {
  if (age.totalDays < 28) {
    return `${age.totalDays} ${age.totalDays === 1 ? 'dia' : 'dias'} de vida`;
  }

  if (age.years < 2) {
    const completedMonths = age.years * 12 + age.months;
    const monthsText = `${completedMonths} ${completedMonths === 1 ? 'mês' : 'meses'}`;
    return age.days > 0 ? `${monthsText} e ${age.days} ${age.days === 1 ? 'dia' : 'dias'}` : monthsText;
  }

  return `${age.years} ${age.years === 1 ? 'ano' : 'anos'} e ${age.months} ${age.months === 1 ? 'mês' : 'meses'}`;
}

export function calculatePediatricAge(
  birthDate: string,
  referenceDate: string,
): ClinicalResult<PediatricAge> {
  const birth = parseDateOnly(birthDate);
  const reference = parseDateOnly(referenceDate);

  if (!birthDate || !referenceDate) {
    return { status: 'indeterminate', reason: 'Informe a data de nascimento e a data da avaliação.' };
  }
  if (!birth || !reference) {
    return { status: 'error', reason: 'Uma das datas informadas é inválida.' };
  }
  if (birth.getTime() > reference.getTime()) {
    return { status: 'error', reason: 'A data de nascimento não pode ser posterior à data da avaliação.' };
  }

  const totalDays = Math.floor((reference.getTime() - birth.getTime()) / DAY_MS);
  let years = reference.getUTCFullYear() - birth.getUTCFullYear();
  let months = reference.getUTCMonth() - birth.getUTCMonth();
  let days = reference.getUTCDate() - birth.getUTCDate();

  if (days < 0) {
    months -= 1;
    days += daysInPreviousMonth(reference.getUTCFullYear(), reference.getUTCMonth());
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const age = { totalDays, years, months, days, display: '' };
  age.display = formatAge(age);
  return { status: 'determined', value: age };
}

export function calculateCorrectedAge(
  chronologicalAgeDays: number,
  gestationalAgeWeeks: number,
  gestationalAgeDays: number,
): ClinicalResult<CorrectedAge> {
  if (!Number.isFinite(chronologicalAgeDays) || chronologicalAgeDays < 0) {
    return { status: 'error', reason: 'A idade cronológica em dias deve ser válida e não negativa.' };
  }
  if (
    !Number.isInteger(gestationalAgeWeeks) ||
    gestationalAgeWeeks <= 0 ||
    gestationalAgeWeeks >= 37 ||
    !Number.isInteger(gestationalAgeDays) ||
    gestationalAgeDays < 0 ||
    gestationalAgeDays > 6
  ) {
    return { status: 'error', reason: 'Informe a idade gestacional ao nascer em semanas completas e dias (0–6), abaixo de 37 semanas.' };
  }

  const gestationalAgeAtBirthDays = gestationalAgeWeeks * 7 + gestationalAgeDays;
  const prematurityCorrectionDays = 40 * 7 - gestationalAgeAtBirthDays;
  return {
    status: 'determined',
    value: {
      gestationalAgeAtBirthDays,
      prematurityCorrectionDays,
      correctedAgeDays: chronologicalAgeDays - prematurityCorrectionDays,
    },
  };
}

export function calculateBmi(weightKg: number, heightCm: number): ClinicalResult<number> {
  if (!Number.isFinite(weightKg) || weightKg < 0.1 || weightKg > 300) {
    return { status: 'error', reason: 'O peso deve estar entre 0,1 e 300 kg.' };
  }
  if (!Number.isFinite(heightCm) || heightCm < 20 || heightCm > 250) {
    return { status: 'error', reason: 'O comprimento/estatura deve estar entre 20 e 250 cm.' };
  }

  const bmi = weightKg / (heightCm / 100) ** 2;
  if (!Number.isFinite(bmi)) {
    return { status: 'error', reason: 'Não foi possível calcular o IMC com as medidas informadas.' };
  }
  return { status: 'determined', value: Number(bmi.toFixed(2)) };
}

export function calculateHollidaySegar(weightKg: number): ClinicalResult<HollidaySegarCalculation> {
  if (!Number.isFinite(weightKg) || weightKg < 0.1 || weightKg > 300) {
    return { status: 'error', reason: 'O peso deve estar entre 0,1 e 300 kg.' };
  }

  const first10KgMlPerDay = Math.min(weightKg, 10) * 100;
  const next10KgMlPerDay = Math.min(Math.max(weightKg - 10, 0), 10) * 50;
  let remainingKgMlPerDay = Math.max(weightKg - 20, 0) * 20;
  let totalMlPerDay = first10KgMlPerDay + next10KgMlPerDay + remainingKgMlPerDay;

  // Aplica o teto de manutenção de 2.400 mL/dia para pesos acima de 60 kg (ou quando o cálculo exceder o teto)
  if (totalMlPerDay > 2400) {
    totalMlPerDay = 2400;
    remainingKgMlPerDay = 2400 - first10KgMlPerDay - next10KgMlPerDay;
  }

  return {
    status: 'determined',
    value: {
      weightKg,
      first10KgMlPerDay,
      next10KgMlPerDay,
      remainingKgMlPerDay,
      totalMlPerDay,
      hourlyMl: Number((totalMlPerDay / 24).toFixed(2)),
    },
  };
}

export function evaluateHollidaySegarApplicability(
  context: HollidaySegarApplicability,
): ClinicalResult<true> {
  const { ageInCompletedMonths, unableToReceiveEnteralFluids, specializedFluidContext } = context;
  if (ageInCompletedMonths === undefined) {
    return { status: 'indeterminate', reason: 'Informe a idade cronológica para avaliar a faixa de aplicação.' };
  }
  if (!Number.isInteger(ageInCompletedMonths) || ageInCompletedMonths < 0) {
    return { status: 'error', reason: 'A idade em meses completos deve ser um número inteiro não negativo.' };
  }
  if (ageInCompletedMonths < 1) {
    return {
      status: 'indeterminate',
      reason: 'Neonatos e menores de 1 mês exigem orientação específica; Holliday-Segar não será estimado.',
    };
  }
  if (ageInCompletedMonths >= 216) {
    return {
      status: 'indeterminate',
      reason: 'A faixa consultada aplica-se a crianças de 1 mês a menores de 18 anos.',
    };
  }
  if (typeof unableToReceiveEnteralFluids !== 'boolean' || typeof specializedFluidContext !== 'boolean') {
    return { status: 'indeterminate', reason: 'Confirme a via enteral e a ausência de condição que exija manejo hídrico especializado.' };
  }
  if (!unableToReceiveEnteralFluids) {
    return {
      status: 'indeterminate',
      reason: 'A referência consultada é para manutenção intravenosa quando a via enteral não é possível.',
    };
  }
  if (specializedFluidContext) {
    return {
      status: 'indeterminate',
      reason: 'Distúrbio hidroeletrolítico, doença aguda ou condição com manejo hídrico especializado requer protocolo específico.',
    };
  }
  return { status: 'determined', value: true };
}

const RED_FLAG_LABELS: Record<PediatricRedFlag, string> = {
  'suspected-sepsis': 'Suspeita clínica de sepse',
  'severe-dehydration': 'Sinais de desidratação grave',
  'respiratory-distress': 'Desconforto respiratório',
  'meningeal-signs': 'Sinais meníngeos',
};

export function evaluatePediatricRedFlags(
  flags: Partial<Record<PediatricRedFlag, RedFlagState>>,
): PediatricAlert[] {
  const alerts: PediatricAlert[] = [];

  for (const [key, state] of Object.entries(flags) as [PediatricRedFlag, RedFlagState][]) {
    if (state === 'present') {
      alerts.push({
        priority: 'critical',
        title: RED_FLAG_LABELS[key],
        detail: 'Sinal marcado como presente pelo profissional. Requer avaliação clínica imediata conforme protocolo local; o sistema não confirma diagnóstico.',
      });
    }
  }

  if (alerts.length > 0) return alerts;

  const allFlagsRecordedAbsent = (Object.keys(RED_FLAG_LABELS) as PediatricRedFlag[])
    .every((flag) => flags[flag] === 'absent');
  if (!allFlagsRecordedAbsent) {
    return [{
      priority: 'informational',
      title: 'Triagem incompleta',
      detail: 'Há sinais de alerta não avaliados. Ausência de marcação não significa ausência de risco.',
    }];
  }

  return [{
    priority: 'informational',
    title: 'Sinais de alerta registrados como ausentes',
    detail: 'Este registro não exclui gravidade nem substitui avaliação clínica.',
  }];
}

const UNDER_FIVE_RED_SIGNS: Record<UnderFiveFeverSign, string> = {
  'pale-mottled-or-blue': 'pele, lábios ou língua pálidos, mosqueados, acinzentados ou azulados',
  'no-social-response': 'não responde a estímulos sociais',
  'appears-ill': 'aparência considerada doente pelo profissional',
  'does-not-wake': 'não desperta ou não permanece desperta quando estimulada',
  'weak-high-pitched-or-continuous-cry': 'choro fraco, agudo ou contínuo',
  grunting: 'gemência',
  'moderate-severe-chest-indrawing': 'tiragem torácica moderada ou grave',
  'reduced-skin-turgor': 'turgor cutâneo reduzido',
  'non-blanching-rash': 'exantema não branqueável',
  'bulging-fontanelle': 'fontanela abaulada',
  'neck-stiffness': 'rigidez de nuca',
  'status-epilepticus': 'estado de mal epiléptico',
  'focal-neurological-signs-or-seizures': 'sinais neurológicos focais ou convulsões focais',
  'pallor-reported': 'palidez relatada por cuidador',
  'abnormal-social-response': 'resposta social diferente do habitual',
  'no-smile': 'não sorri',
  'wakes-only-with-stimulation': 'desperta somente após estímulo prolongado',
  'decreased-activity': 'atividade reduzida',
  'nasal-flaring': 'batimento de asa nasal',
  crackles: 'crepitações à ausculta',
  'dry-mucous-membranes': 'mucosas secas',
  'poor-infant-feeding': 'dificuldade de alimentação em lactente',
  'reduced-urine-output': 'redução do débito urinário',
  rigors: 'calafrios intensos',
};

const UNDER_FIVE_RED_SIGN_KEYS: UnderFiveFeverSign[] = [
  'pale-mottled-or-blue',
  'no-social-response',
  'appears-ill',
  'does-not-wake',
  'weak-high-pitched-or-continuous-cry',
  'grunting',
  'moderate-severe-chest-indrawing',
  'reduced-skin-turgor',
  'non-blanching-rash',
  'bulging-fontanelle',
  'neck-stiffness',
  'status-epilepticus',
  'focal-neurological-signs-or-seizures',
];

const UNDER_FIVE_ATTENTION_SIGN_KEYS: UnderFiveFeverSign[] = [
  'pallor-reported',
  'abnormal-social-response',
  'no-smile',
  'wakes-only-with-stimulation',
  'decreased-activity',
  'nasal-flaring',
  'crackles',
  'dry-mucous-membranes',
  'poor-infant-feeding',
  'reduced-urine-output',
  'rigors',
];

function isValidOptionalMeasurement(
  value: number | undefined,
  minimum: number,
  maximum: number,
): boolean {
  return value === undefined || (Number.isFinite(value) && value >= minimum && value <= maximum);
}

export function evaluateUnderFiveFeverAssessment(
  assessment: UnderFiveFeverAssessment,
): ClinicalResult<PediatricAlert[]> {
  const { ageInCompletedMonths: ageMonths, febrileIllness } = assessment;
  if (!Number.isInteger(ageMonths) || ageMonths < 0) {
    return { status: 'error', reason: 'A idade em meses completos deve ser um número inteiro não negativo.' };
  }
  if (ageMonths >= 60) {
    return {
      status: 'indeterminate',
      reason: 'Os critérios NICE NG143 usados aqui aplicam-se somente a crianças menores de 5 anos com doença febril.',
    };
  }
  const ageDays = assessment.ageDaysAfterCompletedMonth ?? 0;
  if (!Number.isInteger(ageDays) || ageDays < 0 || ageDays > 30) {
    return { status: 'error', reason: 'Os dias após o mês completo devem ser um número inteiro entre 0 e 30.' };
  }
  if (typeof febrileIllness !== 'boolean') {
    return { status: 'error', reason: 'Informe explicitamente se a avaliação é de uma doença febril.' };
  }
  if (!febrileIllness) {
    return {
      status: 'indeterminate',
      reason: 'Os critérios NICE NG143 usados aqui aplicam-se somente a crianças menores de 5 anos com doença febril.',
    };
  }

  const signs = assessment.signs ?? {};
  const invalidSign = Object.entries(signs).find(([, state]) =>
    state !== 'present' && state !== 'absent' && state !== 'not-assessed');
  if (invalidSign) {
    return { status: 'error', reason: `O estado do sinal ${invalidSign[0]} é inválido.` };
  }
  const redFindings: string[] = [];
  for (const sign of UNDER_FIVE_RED_SIGN_KEYS) {
    if (signs[sign] === 'present') redFindings.push(UNDER_FIVE_RED_SIGNS[sign]);
  }

  const measurements: [number | undefined, number, number, string][] = [
    [assessment.temperatureC, 25, 45, 'temperatura'],
    [assessment.heartRate, 0, 350, 'frequência cardíaca'],
    [assessment.respiratoryRate, 0, 150, 'frequência respiratória'],
    [assessment.spo2PercentInRoomAir, 0, 100, 'SpO₂ em ar ambiente'],
    [assessment.capillaryRefillSeconds, 0, 120, 'tempo de enchimento capilar'],
  ];
  const invalidMeasurement = measurements.find(([value, minimum, maximum]) =>
    !isValidOptionalMeasurement(value, minimum, maximum));
  if (invalidMeasurement) {
    if (redFindings.length > 0) {
      return {
        status: 'determined',
        value: [{
          priority: 'critical',
          title: 'Critério de alto risco',
          detail: `Critério(s) NICE NG143 presente(s): ${redFindings.join('; ')}. Também há valor de ${invalidMeasurement[3]} fora do limite de entrada aceito; revise sem desconsiderar o sinal de alto risco.`,
        }],
      };
    }
    return { status: 'error', reason: `O valor de ${invalidMeasurement[3]} está fora do limite de entrada aceito.` };
  }

  const attentionFindings: string[] = [];
  for (const sign of UNDER_FIVE_ATTENTION_SIGN_KEYS) {
    if (signs[sign] === 'present') attentionFindings.push(UNDER_FIVE_RED_SIGNS[sign]);
  }

  const { temperatureC, heartRate, respiratoryRate, spo2PercentInRoomAir, capillaryRefillSeconds } = assessment;
  if (ageMonths < 3 && temperatureC !== undefined && temperatureC >= 38) {
    redFindings.push('temperatura ≥38 °C em criança menor de 3 meses');
  }
  if (respiratoryRate !== undefined && respiratoryRate > 60) {
    redFindings.push('frequência respiratória >60 irpm');
  }
  if (
    ageMonths >= 3 && (ageMonths < 6 || (ageMonths === 6 && ageDays === 0)) &&
    temperatureC !== undefined && temperatureC >= 39
  ) {
    attentionFindings.push('temperatura ≥39 °C entre 3 e 6 meses');
  }
  if (
    respiratoryRate !== undefined &&
    ((ageMonths >= 6 &&
      (ageMonths < 12 || (ageMonths === 12 && ageDays === 0)) &&
      respiratoryRate > 50) ||
      ((ageMonths > 12 || (ageMonths === 12 && ageDays > 0)) && respiratoryRate > 40))
  ) {
    attentionFindings.push('frequência respiratória acima do critério etário NICE');
  }
  if (
    heartRate !== undefined &&
    ((ageMonths < 12 && heartRate > 160) ||
      (ageMonths >= 12 && ageMonths < 24 && heartRate > 150) ||
      (ageMonths >= 24 && heartRate > 140))
  ) {
    attentionFindings.push('frequência cardíaca acima do critério etário APLS citado pelo NICE');
  }
  if (spo2PercentInRoomAir !== undefined && spo2PercentInRoomAir <= 95) {
    attentionFindings.push('SpO₂ ≤95% em ar ambiente');
  }
  if (capillaryRefillSeconds !== undefined && capillaryRefillSeconds >= 3) {
    attentionFindings.push('tempo de enchimento capilar ≥3 segundos');
  }

  if (redFindings.length > 0) {
    const additionalFindings = attentionFindings.length > 0
      ? ` Critérios intermediários também presentes: ${attentionFindings.join('; ')}.`
      : '';
    return {
      status: 'determined',
      value: [{
        priority: 'critical',
        title: 'Critério de alto risco',
        detail: `Critério(s) NICE NG143 presente(s): ${redFindings.join('; ')}.${additionalFindings} Requer avaliação clínica urgente; isto não é um diagnóstico.`,
      }],
    };
  }
  if (attentionFindings.length > 0) {
    return {
      status: 'determined',
      value: [{
        priority: 'attention',
        title: 'Critério de risco intermediário',
        detail: `Critério(s) NICE NG143 presente(s): ${attentionFindings.join('; ')}. Interpretar no contexto clínico; isto não é um diagnóstico.`,
      }],
    };
  }

  const measurementsComplete = temperatureC !== undefined &&
    heartRate !== undefined &&
    respiratoryRate !== undefined &&
    spo2PercentInRoomAir !== undefined &&
    capillaryRefillSeconds !== undefined;
  const signsComplete = [...UNDER_FIVE_RED_SIGN_KEYS, ...UNDER_FIVE_ATTENTION_SIGN_KEYS]
    .every((sign) => signs[sign] === 'absent' || signs[sign] === 'present');
  if (!measurementsComplete || !signsComplete) {
    return {
      status: 'determined',
      value: [{
        priority: 'informational',
        title: 'Avaliação incompleta',
        detail: 'Há dados clínicos não avaliados. A ausência de marcação não significa ausência de risco e não permite classificar como baixo risco.',
      }],
    };
  }
  return {
    status: 'determined',
    value: [{
      priority: 'informational',
      title: 'Nenhum critério de alerta identificado',
      detail: 'Os dados registrados não atingem os critérios NICE NG143 avaliados. Isto não classifica a criança como baixo risco nem exclui gravidade.',
    }],
  };
}

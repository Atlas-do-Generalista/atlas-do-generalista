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
  if (!Number.isFinite(weightKg) || weightKg <= 0) {
    return { status: 'error', reason: 'O peso deve ser um número maior que zero.' };
  }
  if (!Number.isFinite(heightCm) || heightCm <= 0) {
    return { status: 'error', reason: 'A estatura/comprimento deve ser um número maior que zero.' };
  }

  return { status: 'determined', value: Number((weightKg / (heightCm / 100) ** 2).toFixed(2)) };
}

export function calculateHollidaySegar(weightKg: number): ClinicalResult<HollidaySegarCalculation> {
  if (!Number.isFinite(weightKg) || weightKg <= 0) {
    return { status: 'error', reason: 'O peso deve ser um número maior que zero.' };
  }

  const first10KgMlPerDay = Math.min(weightKg, 10) * 100;
  const next10KgMlPerDay = Math.min(Math.max(weightKg - 10, 0), 10) * 50;
  const remainingKgMlPerDay = Math.max(weightKg - 20, 0) * 20;
  const totalMlPerDay = first10KgMlPerDay + next10KgMlPerDay + remainingKgMlPerDay;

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

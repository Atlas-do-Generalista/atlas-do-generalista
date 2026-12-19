import type { ClinicalResult } from '../../assessment';
import {
  UMOL_PER_MG_DL,
  type BilirubinSampleType,
  type BilirubinUnit,
  type GestationalAge,
} from './types';

export const MAX_TOTAL_BILIRUBIN_MG_DL = 50;
export const HAZARDOUS_BILIRUBIN_MG_DL = 30;
export const DIRECT_ALERT_MG_DL = 1;

export function toMgDl(value: number, unit: BilirubinUnit): number {
  return unit === 'mg/dL' ? value : value / UMOL_PER_MG_DL;
}

export function toUmolL(value: number, unit: BilirubinUnit): number {
  return unit === 'µmol/L' ? value : value * UMOL_PER_MG_DL;
}

export function classifyGestationalAge(
  weeks: number,
  days: number,
): ClinicalResult<GestationalAge> {
  if (!Number.isInteger(weeks) || !Number.isInteger(days)) {
    return { status: 'error', reason: 'Idade gestacional deve ser informada em semanas e dias inteiros.' };
  }
  if (days < 0 || days > 6) {
    return { status: 'error', reason: 'Os dias de idade gestacional devem estar entre 0 e 6.' };
  }
  if (weeks < 22 || weeks > 44) {
    return { status: 'error', reason: 'A idade gestacional deve estar entre 22 e 44 semanas.' };
  }
  const totalDays = weeks * 7 + days;
  const band: GestationalAge['band'] = totalDays < 35 * 7
    ? 'preterm-lt-35'
    : totalDays <= 37 * 7 + 6
      ? '35-37+6'
      : '38-plus';
  return { status: 'determined', value: { weeks, days, totalDays, band } };
}

export function validateBilirubinValue(
  value: number,
  unit: BilirubinUnit,
  label: string,
): ClinicalResult<number> {
  if (!Number.isFinite(value) || value <= 0) {
    return { status: 'error', reason: `${label} deve ser um número finito maior que zero.` };
  }
  const mgDl = toMgDl(value, unit);
  if (mgDl > MAX_TOTAL_BILIRUBIN_MG_DL) {
    return {
      status: 'error',
      reason: `${label} acima do limite de plausibilidade desta ferramenta (${MAX_TOTAL_BILIRUBIN_MG_DL} mg/dL). Confirme a unidade e o valor.`,
    };
  }
  return { status: 'determined', value: mgDl };
}

export function validateDirectBilirubin(
  directValue: number | undefined,
  totalMgDl: number,
  unit: BilirubinUnit,
): ClinicalResult<number | undefined> {
  if (directValue === undefined) return { status: 'determined', value: undefined };
  if (!Number.isFinite(directValue) || directValue < 0) {
    return { status: 'error', reason: 'A bilirrubina direta deve ser um número finito não negativo.' };
  }
  const directMgDl = toMgDl(directValue, unit);
  if (directMgDl > totalMgDl) {
    return { status: 'error', reason: 'A bilirrubina direta não pode ser maior que a bilirrubina total.' };
  }
  return { status: 'determined', value: directMgDl };
}

export function isValidSampleType(value: string): value is BilirubinSampleType {
  return value === 'serum' || value === 'transcutaneous' || value === 'unknown';
}

export function isValidUnit(value: string): value is BilirubinUnit {
  return value === 'mg/dL' || value === 'µmol/L';
}

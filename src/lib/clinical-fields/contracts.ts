import type { OrigemDadoClinico } from '../calc-engine/types';

export type { OrigemDadoClinico };

/**
 * Estados formais de resultado de uma ferramenta/calculadora clínica,
 * conforme a Especificação Normativa de Segurança Clínica (Seção 4.1).
 */
export type EstadoResultadoClinico =
  | 'determinado'
  | 'indeterminado'
  | 'nao_aplicavel'
  | 'erro';

/**
 * Estados formais de coleta/avaliação de um campo clínico,
 * estritamente isolados de valores clínicos reais (0, false, negativos).
 */
export type EstadoColetaCampo =
  | 'ausente'
  | 'nao_avaliado'
  | 'desconhecido'
  | 'invalido'
  | 'avaliado'
  | 'nao_aplicavel'
  | 'indisponivel'
  | 'recusado';

export type ResultadoClinicoContrato<T = unknown> =
  | {
      estado: 'determinado';
      valor: T;
      unidade?: string;
      observacoes?: string[];
    }
  | {
      estado: 'indeterminado';
      motivo: string;
      camposFaltantes?: string[];
    }
  | {
      estado: 'nao_aplicavel';
      motivo: string;
    }
  | {
      estado: 'erro';
      erro: string;
    };

/**
 * Verifica se um valor é ausente ou numericamente inválido (NaN/Infinity).
 * Preserva estritamente `0` e `false` como valores presentes.
 */
export function isAbsentClinicalValue(valor: unknown): boolean {
  return (
    valor === null ||
    valor === undefined ||
    valor === '' ||
    (typeof valor === 'number' && !Number.isFinite(valor))
  );
}

/**
 * Valida se um valor é um número finito dentro dos limites opcionais [min, max].
 */
export function isValidClinicalNumber(
  valor: unknown,
  min?: number,
  max?: number,
): valor is number {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return false;
  if (min !== undefined && valor < min) return false;
  if (max !== undefined && valor > max) return false;
  return true;
}

/** Número finito estritamente positivo (rejeita ausente, NaN, Infinity e zero). */
export function isPositiveClinicalNumber(valor: unknown): valor is number {
  return isValidClinicalNumber(valor) && valor > 0;
}

/** Número finito não negativo (rejeita ausente, NaN e Infinity; aceita zero). */
export function isNonNegativeClinicalNumber(valor: unknown): valor is number {
  return isValidClinicalNumber(valor, 0);
}

/**
 * Resolve o estado de coleta de um campo sem confundir 0 ou false com ausência.
 */
export function resolveCollectionState(
  valor: unknown,
  explicitState?: EstadoColetaCampo,
): EstadoColetaCampo {
  if (
    explicitState === 'nao_avaliado' ||
    explicitState === 'nao_aplicavel' ||
    explicitState === 'indisponivel' ||
    explicitState === 'recusado' ||
    explicitState === 'desconhecido'
  ) {
    return explicitState;
  }

  if (typeof valor === 'number' && !Number.isFinite(valor)) {
    return 'invalido';
  }

  if (valor === null || valor === undefined || valor === '') {
    return 'ausente';
  }

  return 'avaliado';
}

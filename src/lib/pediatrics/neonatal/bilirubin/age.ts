import type { ClinicalResult } from '../../assessment';
import type { PostnatalAge } from './types';

const ISO_WITH_ZONE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

/**
 * Converte um timestamp ISO 8601 em milissegundos somente se o fuso horário
 * estiver explícito. Timestamps sem fuso são recusados: a idade pós-natal em
 * horas não pode depender do fuso local do navegador.
 */
export function parseTimestamp(value: string | undefined): number | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!ISO_WITH_ZONE.test(trimmed)) return undefined;
  const milliseconds = Date.parse(trimmed);
  return Number.isNaN(milliseconds) ? undefined : milliseconds;
}

export function calculatePostnatalAgeHours(
  birthDateTime: string,
  collectionDateTime: string,
): ClinicalResult<PostnatalAge> {
  if (!birthDateTime?.trim() || !collectionDateTime?.trim()) {
    return { status: 'indeterminate', reason: 'Informe data e hora do nascimento e da coleta.' };
  }
  const birth = parseTimestamp(birthDateTime);
  const collection = parseTimestamp(collectionDateTime);
  if (birth === undefined || collection === undefined) {
    return {
      status: 'error',
      reason: 'Timestamp inválido ou sem fuso horário explícito. Use ISO 8601 com Z ou ±HH:MM (ex.: 2026-01-01T10:30:00-03:00).',
    };
  }
  if (collection < birth) {
    return { status: 'error', reason: 'A data e hora da coleta não podem ser anteriores ao nascimento.' };
  }

  const totalMinutesExact = (collection - birth) / 60000;
  const exactHours = totalMinutesExact / 60;
  const days = Math.floor(exactHours / 24);
  const hours = Math.floor(exactHours - days * 24);
  const minutes = Math.floor(totalMinutesExact - days * 1440 - hours * 60);

  return {
    status: 'determined',
    value: {
      exactHours,
      days,
      hours,
      minutes,
      totalMinutes: totalMinutesExact,
    },
  };
}

export function formatPostnatalAge(age: PostnatalAge): string {
  const exact = Math.round(age.exactHours * 100) / 100;
  return `${age.days} d ${age.hours} h ${age.minutes} min (${String(exact).replace('.', ',')} horas pós-natais)`;
}

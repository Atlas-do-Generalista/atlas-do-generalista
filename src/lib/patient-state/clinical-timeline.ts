import type {
  ClinicalTimelineRecord,
  NewClinicalTimelineRecord,
} from './types';

function clinicalTimestamp(record: ClinicalTimelineRecord): number {
  const clinicalAt = record.clinicalAt ? Date.parse(record.clinicalAt) : Number.NaN;
  return Number.isNaN(clinicalAt) ? Date.parse(record.recordedAt) : clinicalAt;
}

function valuesEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  return JSON.stringify(left) === JSON.stringify(right);
}

function flattenSnapshot(
  snapshot: Record<string, unknown>,
  prefix = '',
): Record<string, unknown> {
  const flattened: Record<string, unknown> = {};
  for (const [field, value] of Object.entries(snapshot)) {
    const path = prefix ? `${prefix}.${field}` : field;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const nested = flattenSnapshot(value as Record<string, unknown>, path);
      if (Object.keys(nested).length === 0) flattened[path] = value;
      else Object.assign(flattened, nested);
    } else {
      flattened[path] = value;
    }
  }
  return flattened;
}

export function sortClinicalTimelineRecords(
  records: ClinicalTimelineRecord[],
): ClinicalTimelineRecord[] {
  return [...records].sort((a, b) => {
    const timeDifference = clinicalTimestamp(a) - clinicalTimestamp(b);
    if (Number.isFinite(timeDifference) && timeDifference !== 0) return timeDifference;
    return Date.parse(a.recordedAt) - Date.parse(b.recordedAt);
  });
}

export interface ClinicalSnapshotDiff {
  field: string;
  status: 'added' | 'changed' | 'unchanged' | 'not_recorded';
  previous?: unknown;
  current?: unknown;
}

export function compareClinicalSnapshots(
  previous: Record<string, unknown>,
  current: Record<string, unknown>,
): ClinicalSnapshotDiff[] {
  const previousFields = flattenSnapshot(previous);
  const currentFields = flattenSnapshot(current);
  const fields = new Set([...Object.keys(previousFields), ...Object.keys(currentFields)]);

  return [...fields]
    .sort()
    .flatMap((field): ClinicalSnapshotDiff[] => {
      const hadPrevious = Object.prototype.hasOwnProperty.call(previousFields, field) && previousFields[field] !== undefined;
      const hasCurrent = Object.prototype.hasOwnProperty.call(currentFields, field) && currentFields[field] !== undefined;

      if (!hadPrevious && !hasCurrent) return [];
      if (!hadPrevious && hasCurrent) {
        return [{ field, status: 'added' as const, current: currentFields[field] }];
      }
      if (hadPrevious && !hasCurrent) {
        return [{ field, status: 'not_recorded' as const, previous: previousFields[field] }];
      }
      if (valuesEqual(previousFields[field], currentFields[field])) {
        return [{ field, status: 'unchanged' as const, previous: previousFields[field], current: currentFields[field] }];
      }
      return [{ field, status: 'changed' as const, previous: previousFields[field], current: currentFields[field] }];
    });
}

export function isClinicalTimelineRecordStale(
  record: ClinicalTimelineRecord,
  records: ClinicalTimelineRecord[],
): boolean {
  if (record.status !== 'active') return false;
  const recordTime = clinicalTimestamp(record);
  if (Number.isNaN(recordTime)) return false;

  return records.some((candidate) => {
    if (candidate.id === record.id || candidate.status !== 'active') return false;
    const candidateTime = clinicalTimestamp(candidate);
    if (Number.isNaN(candidateTime) || candidateTime <= recordTime) return false;

    return Object.entries(record.data).some(([field, value]) => {
      if (
        candidate.category === 'data_removed' &&
        Array.isArray(candidate.data.removedFields) &&
        candidate.data.removedFields.includes(field)
      ) return true;

      return Object.prototype.hasOwnProperty.call(candidate.data, field) &&
        candidate.data[field] !== undefined &&
        !valuesEqual(value, candidate.data[field]);
    });
  });
}

export function createClinicalTimelineRecord(
  input: NewClinicalTimelineRecord,
): ClinicalTimelineRecord {
  if (!input.title.trim()) throw new Error('O título do registro clínico é obrigatório.');
  if (!input.source.trim()) throw new Error('A origem do registro clínico é obrigatória.');

  return {
    ...input,
    id: `timeline_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    recordedAt: input.recordedAt ?? new Date().toISOString(),
    data: { ...input.data },
    status: 'active',
  };
}

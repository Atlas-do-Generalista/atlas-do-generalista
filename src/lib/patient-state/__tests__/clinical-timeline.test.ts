import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addClinicalTimelineRecord,
  compareClinicalSnapshots,
  getClinicalTimeline,
  isClinicalTimelineRecordStale,
  removeGeneralFields,
  removeClinicalTimelineRecord,
  recordCurrentClinicalAssessment,
  reviseClinicalTimelineRecord,
  updateGeneralData,
} from '../session-store';

function createMockSessionStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key) => store.get(key) ?? null,
    key: (index) => Array.from(store.keys())[index] ?? null,
    removeItem: (key) => store.delete(key),
    setItem: (key, value) => store.set(key, value),
  };
}

describe('Patient State — linha do tempo clínica', () => {
  beforeEach(() => {
    const sessionStorage = createMockSessionStorage();
    vi.stubGlobal('window', {
      sessionStorage,
      dispatchEvent: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('ordena registros pela data clínica e preserva origem e horário de registro', () => {
    addClinicalTimelineRecord({
      category: 'vital_sign',
      nature: 'observed',
      title: 'Pressão arterial',
      source: 'formulário manual',
      provenance: 'manual',
      clinicalAt: '2026-12-16T10:00:00.000Z',
      recordedAt: '2026-12-16T10:05:00.000Z',
      data: { pas: 82 },
    });
    addClinicalTimelineRecord({
      category: 'vital_sign',
      nature: 'observed',
      title: 'Pressão arterial',
      source: 'formulário manual',
      provenance: 'manual',
      clinicalAt: '2026-12-16T10:20:00.000Z',
      recordedAt: '2026-12-16T10:21:00.000Z',
      data: { pas: 104 },
    });

    const [initial, reassessment] = getClinicalTimeline();
    expect(initial.data.pas).toBe(82);
    expect(initial.provenance).toBe('manual');
    expect(initial.recordedAt).toBe('2026-12-16T10:05:00.000Z');
    expect(reassessment.data.pas).toBe(104);
  });

  it('mantém a versão anterior ao revisar e remove explicitamente sem convertê-la em resultado negativo', () => {
    const original = addClinicalTimelineRecord({
      category: 'clinical_finding',
      nature: 'observed',
      title: 'Achado',
      source: 'manual',
      data: { dispneia: 'presente' },
      recordedAt: '2026-12-16T10:00:00.000Z',
    });

    const revised = reviseClinicalTimelineRecord(original.id, {
      title: 'Achado corrigido',
      data: { dispneia: 'não avaliada' },
      recordedAt: '2026-12-16T10:02:00.000Z',
    });
    expect(revised.supersedesId).toBe(original.id);
    expect(getClinicalTimeline({ includeRemoved: true })).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: original.id, status: 'revised', data: { dispneia: 'presente' } }),
        expect.objectContaining({ id: revised.id, status: 'active', data: { dispneia: 'não avaliada' } }),
      ]),
    );

    removeClinicalTimelineRecord(revised.id, '2026-12-16T10:03:00.000Z');
    expect(getClinicalTimeline()).toEqual([
      expect.objectContaining({ id: original.id, status: 'revised' }),
    ]);
    expect(getClinicalTimeline({ includeRemoved: true })).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: revised.id, status: 'removed' })]),
    );
  });

  it('compara avaliações sem interpretar um campo ausente como achado negativo', () => {
    expect(compareClinicalSnapshots(
      { pas: 82, fc: 118 },
      { pas: 104, spo2: 97 },
    )).toEqual([
      { field: 'fc', status: 'not_recorded', previous: 118 },
      { field: 'pas', status: 'changed', previous: 82, current: 104 },
      { field: 'spo2', status: 'added', current: 97 },
    ]);
  });

  it('compara campos aninhados de reavaliações da IDG individualmente', () => {
    expect(compareClinicalSnapshots(
      { findings: { hipotensao: 'presente', edema: 'não avaliado' } },
      { findings: { hipotensao: 'ausente' } },
    )).toEqual([
      { field: 'findings.edema', status: 'not_recorded', previous: 'não avaliado' },
      { field: 'findings.hipotensao', status: 'changed', previous: 'presente', current: 'ausente' },
    ]);
  });

  it('marca como desatualizado apenas o dado substituído por registro clínico posterior', () => {
    const previous = addClinicalTimelineRecord({
      category: 'vital_sign',
      nature: 'observed',
      title: 'Pressão arterial',
      source: 'manual',
      data: { pas: 82 },
      clinicalAt: '2026-12-16T10:00:00.000Z',
      recordedAt: '2026-12-16T10:00:00.000Z',
    });
    const current = addClinicalTimelineRecord({
      category: 'vital_sign',
      nature: 'observed',
      title: 'Pressão arterial',
      source: 'manual',
      data: { pas: 104 },
      clinicalAt: '2026-12-16T10:20:00.000Z',
      recordedAt: '2026-12-16T10:20:00.000Z',
    });

    expect(isClinicalTimelineRecordStale(previous, getClinicalTimeline())).toBe(true);
    expect(isClinicalTimelineRecordStale(current, getClinicalTimeline())).toBe(false);
  });

  it('registra uma atualização de Patient State e a remoção como eventos explícitos', () => {
    updateGeneralData({ pas: 82 }, { timestamp: '2026-12-15T10:00:00.000Z' });
    updateGeneralData({ pas: 104 }, { timestamp: '2026-12-16T10:20:00.000Z' });

    const records = getClinicalTimeline();
    expect(records).toHaveLength(2);
    expect(records[0].data).toMatchObject({ pas: 82 });
    expect(records[1].data).toMatchObject({ pas: 104 });
    expect(records[0].provenance).toBe('manual');
  });

  it('registra snapshots explícitos sem preencher campos ausentes', () => {
    expect(recordCurrentClinicalAssessment('2026-12-16T10:00:00.000Z')).toBeNull();
    updateGeneralData({ pas: 82 }, { timestamp: '2026-12-16T09:55:00.000Z' });

    const snapshot = recordCurrentClinicalAssessment('2026-12-16T10:00:00.000Z');

    expect(snapshot?.category).toBe('assessment');
    expect(snapshot?.data).toEqual({ pas: 82 });
    expect(snapshot?.metadata?.pas).toMatchObject({ origem: 'manual', timestamp: '2026-12-16T09:55:00.000Z' });
    expect(Object.hasOwn(snapshot?.data ?? {}, 'fc')).toBe(false);
  });

  it('não presume horário clínico quando só há horário de registro', () => {
    updateGeneralData({ pas: 82 });

    const [record] = getClinicalTimeline();

    expect(record.clinicalAt).toBeUndefined();
    expect(Number.isNaN(Date.parse(record.recordedAt))).toBe(false);
  });

  it('informa falha de persistência em vez de retornar sucesso para um registro não salvo', () => {
    updateGeneralData({ pas: 82 });
    vi.spyOn(window.sessionStorage, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded');
    });

    expect(() => addClinicalTimelineRecord({
      category: 'intervention',
      nature: 'performed',
      title: 'Intervenção realizada',
      source: 'manual',
      data: { description: 'Intervenção executada' },
    })).toThrow('Falha ao persistir');
  });

  it('marca o dado anterior como desatualizado quando o campo é removido explicitamente', () => {
    updateGeneralData({ pas: 82 }, { timestamp: '2026-12-15T10:00:00.000Z' });
    const previous = getClinicalTimeline()[0];

    removeGeneralFields(['pas']);

    const records = getClinicalTimeline();
    expect(records.some((record) =>
      record.category === 'data_removed' &&
      Array.isArray(record.data.removedFields) &&
      record.data.removedFields.includes('pas'),
    )).toBe(true);
    expect(isClinicalTimelineRecordStale(previous, records)).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import {
  compareClinicalSnapshots,
  createClinicalTimelineRecord,
  isClinicalTimelineRecordStale,
  sortClinicalTimelineRecords,
} from '../clinical-timeline';
import type { ClinicalTimelineRecord } from '../types';

function record(overrides: Partial<ClinicalTimelineRecord> = {}): ClinicalTimelineRecord {
  return {
    id: 'r1',
    category: 'vital_sign',
    nature: 'observed',
    title: 'PA',
    source: 'form',
    data: { pas: 120 },
    recordedAt: '2026-01-01T10:00:00.000Z',
    status: 'active',
    ...overrides,
  };
}

describe('Linha do tempo clínica — unidades', () => {
  describe('sortClinicalTimelineRecords', () => {
    it('ordena por horário clínico e usa recordedAt como desempate', () => {
      const a = record({ id: 'a', clinicalAt: '2026-01-01T12:00:00.000Z', recordedAt: '2026-01-01T12:05:00.000Z' });
      const b = record({ id: 'b', clinicalAt: '2026-01-01T12:00:00.000Z', recordedAt: '2026-01-01T12:01:00.000Z' });
      const c = record({ id: 'c', clinicalAt: '2026-01-01T09:00:00.000Z' });
      expect(sortClinicalTimelineRecords([a, b, c]).map((r) => r.id)).toEqual(['c', 'b', 'a']);
    });

    it('usa recordedAt quando clinicalAt é inválido', () => {
      const invalido = record({ id: 'x', clinicalAt: 'data-ruim', recordedAt: '2026-01-02T00:00:00.000Z' });
      const anterior = record({ id: 'y', clinicalAt: '2026-01-01T00:00:00.000Z' });
      expect(sortClinicalTimelineRecords([invalido, anterior]).map((r) => r.id)).toEqual(['y', 'x']);
    });

    it('não muta a lista original', () => {
      const original = [record({ id: 'a' }), record({ id: 'b', clinicalAt: '2025-01-01T00:00:00.000Z' })];
      const copia = [...original];
      sortClinicalTimelineRecords(original);
      expect(original).toEqual(copia);
    });
  });

  describe('compareClinicalSnapshots', () => {
    it('classifica adicionado, alterado, igual e não registrado', () => {
      const anterior = { pas: 120, fc: 80, peso: 70 };
      const atual = { pas: 130, fc: 80, altura: 170 };
      const mapa = Object.fromEntries(
        compareClinicalSnapshots(anterior, atual).map((item) => [item.field, item.status]),
      );
      expect(mapa).toEqual({
        altura: 'added',
        fc: 'unchanged',
        pas: 'changed',
        peso: 'not_recorded',
      });
    });

    it('achata objetos aninhados em caminhos pontuados', () => {
      const diff = compareClinicalSnapshots(
        { exame: { cardio: { sopro: false } } } as Record<string, unknown>,
        { exame: { cardio: { sopro: true } } } as Record<string, unknown>,
      );
      expect(diff).toEqual([
        { field: 'exame.cardio.sopro', status: 'changed', previous: false, current: true },
      ]);
    });

    it('trata arrays como folha e preserva objeto vazio como caminho', () => {
      const anterior = { lista: [1, 2], vazio: {} };
      const atual = { lista: [1, 3], vazio: {} };
      const diff = compareClinicalSnapshots(anterior, atual);
      expect(diff.find((d) => d.field === 'lista')?.status).toBe('changed');
      expect(diff.find((d) => d.field === 'vazio')?.status).toBe('unchanged');
    });

    it('ignora campos undefined dos dois lados', () => {
      expect(compareClinicalSnapshots({ a: undefined }, { b: undefined })).toEqual([]);
    });
  });

  describe('isClinicalTimelineRecordStale', () => {
    it('registro não ativo nunca é obsoleto', () => {
      const base = record({ status: 'removed' });
      expect(isClinicalTimelineRecordStale(base, [record({ id: 'novo', data: { pas: 140 }, recordedAt: '2026-02-01T00:00:00.000Z' })])).toBe(false);
    });

    it('é obsoleto quando registro posterior altera o mesmo campo', () => {
      const base = record({ id: 'antigo' });
      const novo = record({ id: 'novo', data: { pas: 140 }, recordedAt: '2026-02-01T00:00:00.000Z' });
      expect(isClinicalTimelineRecordStale(base, [base, novo])).toBe(true);
    });

    it('não é obsoleto quando o valor é igual ou o registro é mais antigo', () => {
      const base = record({ id: 'antigo', recordedAt: '2026-02-01T00:00:00.000Z' });
      const igual = record({ id: 'igual', data: { pas: 120 }, recordedAt: '2026-03-01T00:00:00.000Z' });
      const antigo = record({ id: 'antigo2', data: { pas: 100 }, recordedAt: '2026-01-01T00:00:00.000Z' });
      expect(isClinicalTimelineRecordStale(base, [base, igual, antigo])).toBe(false);
    });

    it('é obsoleto quando houve remoção explícita do campo', () => {
      const base = record({ id: 'antigo' });
      const remocao = record({
        id: 'remocao',
        category: 'data_removed',
        data: { removedFields: ['pas'] },
        recordedAt: '2026-02-01T00:00:00.000Z',
      });
      expect(isClinicalTimelineRecordStale(base, [base, remocao])).toBe(true);
    });
  });

  describe('createClinicalTimelineRecord', () => {
    it('exige título e origem não vazios', () => {
      expect(() => createClinicalTimelineRecord({ ...base(), title: '   ' })).toThrow(/título/);
      expect(() => createClinicalTimelineRecord({ ...base(), source: '' })).toThrow(/origem/);
    });

    it('gera id, recordedAt padrão, status ativo e copia os dados', () => {
      const dados = { pas: 120 };
      const criado = createClinicalTimelineRecord({ ...base(), data: dados });
      expect(criado.id).toMatch(/^timeline_/);
      expect(criado.status).toBe('active');
      expect(criado.recordedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
      dados.pas = 999;
      expect(criado.data.pas).toBe(120);
    });
  });
});

function base() {
  return {
    category: 'vital_sign' as const,
    nature: 'observed' as const,
    title: 'PA aferida',
    source: 'form',
    data: { pas: 120 },
  };
}

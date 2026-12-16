import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  createFormSyncController,
  getPatientSession,
  updateGeneralData,
  clearPatientSession,
  PATIENT_SESSION_STORAGE_KEY,
  PATIENT_SESSION_BACKUP_KEY_PREFIX,
} from '../index';
import { UNIDADES_CANONICAS } from '../../calc-engine/types';

function createMockSessionStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('Patient State — Form Sync, Exclusão em Cascata, Limpeza e Unidades', () => {
  const originalWindow = (globalThis as Record<string, unknown>).window;

  beforeEach(() => {
    const mockStorage = createMockSessionStorage();
    (globalThis as Record<string, unknown>).window = {
      sessionStorage: mockStorage,
      dispatchEvent: () => true,
      addEventListener: () => {},
      removeEventListener: () => {},
    };
    clearPatientSession();
  });

  afterEach(() => {
    vi.useRealTimers();
    if (originalWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = originalWindow;
    }
  });

  it('bloqueia gravações durante a hidratação e preserva proveniência importado/legado/desconhecido', () => {
    updateGeneralData(
      { pas: 120 },
      { origem: 'importado', timestamp: '2026-12-01T10:00:00.000Z' },
    );
    updateGeneralData(
      { fc: 80 },
      { origem: 'legado', estado: 'desconhecido', timestamp: '2026-12-01T09:00:00.000Z' },
    );

    const controller = createFormSyncController();
    let hydratedSession: ReturnType<typeof getPatientSession> | null = null;

    controller.hydrate((session) => {
      hydratedSession = session;
      expect(controller.isHydrating()).toBe(true);
      // Tentativa de sync durante hidratação deve ser ignorada
      controller.syncChanges({ pas: 120, fc: 80 });
    });

    expect(controller.isHydrating()).toBe(false);
    expect(hydratedSession).not.toBeNull();

    const after = getPatientSession();
    const meta = after.general._meta as Record<string, any>;
    expect(meta.pas.origem).toBe('importado');
    expect(meta.pas.timestamp).toBe('2026-12-01T10:00:00.000Z');
    expect(meta.fc.origem).toBe('legado');
    expect(meta.fc.estado).toBe('desconhecido');
  });

  it('não remove dados desconhecidos apenas por não os hidratar no formulário', () => {
    updateGeneralData(
      { pas: 120 },
      { origem: 'importado', estado: 'desconhecido', timestamp: '2026-12-01T10:00:00.000Z' },
    );
    const controller = createFormSyncController();
    controller.hydrate(() => {});

    controller.syncChanges({});

    const session = getPatientSession();
    expect(session.general.pas).toBe(120);
    expect((session.general._meta as Record<string, any>).pas.estado).toBe('desconhecido');
  });

  it('grava apenas alterações reais e evita duplicidade entre eventos input e change', () => {
    updateGeneralData(
      { pas: 120 },
      { origem: 'importado', timestamp: '2026-12-01T10:00:00.000Z' },
    );

    const controller = createFormSyncController();
    controller.hydrate(() => {});

    // Evento 'input' altera apenas 'fc'; 'pas' não mudou e deve manter origem 'importado'
    controller.syncChanges({ pas: 120, fc: 88 });
    const afterInput = getPatientSession();
    const metaAfterInput = afterInput.general._meta as Record<string, any>;
    expect(metaAfterInput.pas.origem).toBe('importado');
    expect(metaAfterInput.pas.timestamp).toBe('2026-12-01T10:00:00.000Z');
    expect(metaAfterInput.fc.origem).toBe('manual');
    const fcTimestamp = metaAfterInput.fc.timestamp;

    // Evento 'change' subsequente com os mesmos valores não deve alterar timestamp nem updatedAt
    const updatedAtBefore = afterInput.updatedAt;
    controller.syncChanges({ pas: 120, fc: 88 });
    const afterChange = getPatientSession();
    const metaAfterChange = afterChange.general._meta as Record<string, any>;
    expect(metaAfterChange.fc.timestamp).toBe(fcTimestamp);
    expect(afterChange.updatedAt).toBe(updatedAtBefore);
  });

  it('remove campo apagado, limpa metadados e invalida derivados dependentes em cascata', () => {
    const controller = createFormSyncController();
    controller.hydrate(() => {});

    // Preenche Glasgow completo + derivado 'gcs' + campo independente 'pas'
    controller.syncChanges(
      {
        pas: 130,
        glasgow_ocular: 4,
        glasgow_verbal: 5,
        glasgow_motor: 6,
        gcs: 15,
      },
      new Set(['gcs']),
    );

    let session = getPatientSession();
    expect(session.general.gcs).toBe(15);
    expect(session.general.pas).toBe(130);

    // Usuário apaga 'glasgow_ocular' (e portanto 'gcs' não é mais derivável)
    controller.syncChanges(
      {
        pas: 130,
        glasgow_verbal: 5,
        glasgow_motor: 6,
      },
      new Set(['gcs']),
    );

    session = getPatientSession();
    const meta = session.general._meta as Record<string, any>;
    expect('glasgow_ocular' in session.general).toBe(false);
    expect('glasgow_ocular' in meta).toBe(false);
    expect('gcs' in session.general).toBe(false);
    expect('gcs' in meta).toBe(false);
    // Campo independente permanece intacto
    expect(session.general.pas).toBe(130);
    expect(meta.pas.valor).toBe(130);
  });

  it('renova a derivação quando uma entrada muda mesmo que o resultado continue igual', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));
    const controller = createFormSyncController();
    controller.hydrate(() => {});
    controller.syncChanges(
      {
        glasgow_ocular: 4,
        glasgow_verbal: 5,
        glasgow_motor: 5,
        glasgow_avaliacao_limitada: false,
        glasgow_pre_sedacao: false,
        gcs: 14,
      },
      new Set(['gcs']),
    );
    const derivacaoInicial = (getPatientSession().general._meta as Record<string, any>).gcs.derivacao;

    vi.setSystemTime(new Date('2026-12-01T10:00:01.000Z'));
    controller.syncChanges(
      {
        glasgow_ocular: 3,
        glasgow_verbal: 5,
        glasgow_motor: 6,
        glasgow_avaliacao_limitada: false,
        glasgow_pre_sedacao: false,
        gcs: 14,
      },
      new Set(['gcs']),
    );

    const gcsMeta = (getPatientSession().general._meta as Record<string, any>).gcs;
    expect(gcsMeta.origem).toBe('derivado');
    expect(gcsMeta.derivacao.camposBase).toEqual([
      'glasgow_ocular',
      'glasgow_verbal',
      'glasgow_motor',
      'glasgow_avaliacao_limitada',
      'glasgow_pre_sedacao',
    ]);
    expect(Date.parse(gcsMeta.timestamp)).toBeGreaterThan(Date.parse(derivacaoInicial?.executadoEm ?? ''));
    expect(gcsMeta.derivacao.executadoEm).toBe(gcsMeta.timestamp);
  });

  it('limpa estado ativo e backups do Patient State sem apagar dados de outros módulos', () => {
    const storage = window.sessionStorage;
    storage.setItem(`${PATIENT_SESSION_BACKUP_KEY_PREFIX}v1_pre_migration`, '{"old":true}');
    storage.setItem('atlas_psiquiatria_historico', '{"notas":"preservadas"}');

    updateGeneralData({ pas: 140 });
    expect(storage.getItem(PATIENT_SESSION_STORAGE_KEY)).not.toBeNull();

    clearPatientSession();

    expect(storage.getItem(`${PATIENT_SESSION_BACKUP_KEY_PREFIX}v1_pre_migration`)).toBeNull();
    expect(storage.getItem('atlas_psiquiatria_historico')).toBe('{"notas":"preservadas"}');
    const fresh = getPatientSession();
    expect(fresh.general.pas).toBeUndefined();
  });

  it('padroniza unidades canônicas de plaquetas e leucócitos em ×10³/µL', () => {
    expect(UNIDADES_CANONICAS.plaquetas).toBe('×10³/µL');
    expect(UNIDADES_CANONICAS.leucocitos).toBe('×10³/µL');
  });
});

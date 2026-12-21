import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { validateAndSanitizeSessionState, migrateSessionV1ToV2 } from '../validator';
import { CURRENT_SCHEMA_VERSION, PATIENT_SESSION_BACKUP_KEY_PREFIX } from '../types';

function mockStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => void store.delete(key),
    setItem: (key: string, value: string) => void store.set(key, value),
  };
}

describe('Validação e saneamento da sessão do paciente', () => {
  const originalWindow = (globalThis as Record<string, unknown>).window;

  beforeEach(() => {
    (globalThis as Record<string, unknown>).window = {
      sessionStorage: mockStorage(),
      dispatchEvent: () => true,
      addEventListener: () => {},
      removeEventListener: () => {},
    };
  });

  afterEach(() => {
    if (originalWindow === undefined) delete (globalThis as Record<string, unknown>).window;
    else (globalThis as Record<string, unknown>).window = originalWindow;
  });

  it.each([null, undefined, 'texto', 42, []])('entrada não objeto (%s) reinicia vazio', (raw) => {
    const sessao = validateAndSanitizeSessionState(raw);
    expect(sessao.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(sessao.general._meta).toEqual({});
  });

  it('migra v1 preservando valores e marcando origem legado/desconhecido', () => {
    const v1 = {
      schemaVersion: 1,
      sessionId: 'antiga',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-02-01T00:00:00.000Z',
      general: { pas: 120, fc: 88, _meta: { ignorado: true } },
      obstetric: { dum: '2026-01-10' },
    };
    const sessao = validateAndSanitizeSessionState(v1);
    expect(sessao.sessionId).toBe('antiga');
    expect(sessao.general.pas).toBe(120);
    expect(sessao.general._meta?.pas).toMatchObject({
      origem: 'legado',
      estado: 'desconhecido',
      timestamp: '2026-02-01T00:00:00.000Z',
    });
    expect(sessao.obstetric?.dum).toBe('2026-01-10');
  });

  it('v1 sem sessionId válido gera um novo e ignora general não objeto', () => {
    const sessao = validateAndSanitizeSessionState({ schemaVersion: 1, sessionId: '  ', general: ['x'], updatedAt: 'inválido' });
    expect(sessao.sessionId).toMatch(/^session_/);
    expect(sessao.general.pas).toBeUndefined();
  });

  it('versão futura/desconhecida faz backup e reinicia com segurança', () => {
    const sessao = validateAndSanitizeSessionState({ schemaVersion: 99, general: { pas: 120 } });
    expect(sessao.general.pas).toBeUndefined();
    const backup = window.sessionStorage.getItem(`${PATIENT_SESSION_BACKUP_KEY_PREFIX}incompatible_v99`);
    expect(backup).toContain('"pas":120');
  });

  it('gera metadados legado para campos sem _meta no esquema atual', () => {
    const sessao = validateAndSanitizeSessionState({
      schemaVersion: CURRENT_SCHEMA_VERSION,
      updatedAt: '2026-03-01T00:00:00.000Z',
      general: { peso: 70 },
    });
    expect(sessao.general._meta?.peso).toMatchObject({
      valor: 70,
      origem: 'legado',
      estado: 'desconhecido',
      unidadeCanonica: 'kg',
    });
  });

  it('preserva origem válida importada e normaliza origem/estado inválidos', () => {
    const sessao = validateAndSanitizeSessionState({
      schemaVersion: CURRENT_SCHEMA_VERSION,
      general: {
        _meta: {
          pas: { valor: 120, origem: 'importado', estado: 'avaliado', timestamp: '2026-01-01T00:00:00.000Z' },
          fc: { valor: 80, origem: 'hacker', estado: 'inventado' },
        },
      },
    });
    expect(sessao.general._meta?.pas.origem).toBe('importado');
    expect(sessao.general._meta?.fc).toMatchObject({ origem: 'legado', estado: 'desconhecido' });
  });

  it('filtra conflitos clínicos inválidos e mantém os bem formados', () => {
    const meta = { valor: 1, origem: 'manual', estado: 'avaliado', timestamp: '2026-01-01T00:00:00.000Z' };
    const sessao = validateAndSanitizeSessionState({
      schemaVersion: CURRENT_SCHEMA_VERSION,
      clinicalConflicts: [
        { id: 'c1', campo: 'pas', status: 'pendente', metadadoAtual: meta, metadadoRecebido: meta },
        { id: 'c2', campo: 'fc', status: 'inventado', metadadoAtual: meta, metadadoRecebido: meta },
        { sem: 'id' },
        'texto',
      ],
    });
    expect(sessao.clinicalConflicts?.map((c) => c.id)).toEqual(['c1']);
  });

  it('filtra a linha do tempo inválida e preserva registros válidos', () => {
    const valido = {
      id: 't1',
      title: 'PA aferida',
      source: 'form',
      category: 'vital_sign',
      nature: 'observed',
      data: { pas: 120 },
      recordedAt: '2026-01-01T00:00:00.000Z',
    };
    const sessao = validateAndSanitizeSessionState({
      schemaVersion: CURRENT_SCHEMA_VERSION,
      updatedAt: '2026-05-01T00:00:00.000Z',
      clinicalTimeline: [
        valido,
        { ...valido, id: 't2', category: 'categoria_invalida' },
        { ...valido, id: 't3', data: ['array'] },
        null,
        { ...valido, id: 't4', recordedAt: 'data-invalida' },
      ],
    });
    expect(sessao.clinicalTimeline?.map((r) => r.id)).toEqual(['t1', 't4']);
    expect(sessao.clinicalTimeline?.find((r) => r.id === 't4')?.recordedAt).toBe('2026-05-01T00:00:00.000Z');
  });

  it('módulos com tipo inválido (array) não contaminam a sessão', () => {
    const sessao = validateAndSanitizeSessionState({
      schemaVersion: CURRENT_SCHEMA_VERSION,
      obstetric: ['x'],
      pediatric: 'texto',
      specificAssessments: 1,
      mentalState: null,
    });
    expect(sessao.obstetric).toEqual({});
    expect(sessao.pediatric).toEqual({});
    expect(sessao.specificAssessments).toEqual({});
    expect(sessao.mentalState).toEqual({});
  });

  it('migrateSessionV1ToV2 não promove dados legados a manual', () => {
    const migrado = migrateSessionV1ToV2({ general: { pas: 120 } });
    expect(migrado.general._meta?.pas.origem).toBe('legado');
  });
});

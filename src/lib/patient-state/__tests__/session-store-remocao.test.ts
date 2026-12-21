import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  clearPatientSession,
  getPatientSession,
  removeGeneralFields,
  updateGeneralData,
} from '../session-store';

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

const T0 = '2026-12-20T10:00:00.000Z';

describe('removeGeneralFields', () => {
  const originalWindow = (globalThis as Record<string, unknown>).window;

  beforeEach(() => {
    (globalThis as Record<string, unknown>).window = {
      sessionStorage: mockStorage(),
      dispatchEvent: () => true,
      addEventListener: () => {},
      removeEventListener: () => {},
    };
    clearPatientSession();
  });

  afterEach(() => {
    if (originalWindow === undefined) delete (globalThis as Record<string, unknown>).window;
    else (globalThis as Record<string, unknown>).window = originalWindow;
  });

  it('lista vazia não altera a sessão nem cria registro na linha do tempo', () => {
    updateGeneralData({ peso: 70 }, { timestamp: T0 });
    const antes = getPatientSession();
    const depois = removeGeneralFields([]);
    expect(depois.general.peso).toBe(70);
    expect(depois.clinicalTimeline).toHaveLength(antes.clinicalTimeline?.length ?? 0);
  });

  it('remove valor e metadado e registra a remoção na linha do tempo', () => {
    updateGeneralData({ peso: 70 }, { timestamp: T0 });
    updateGeneralData({ fc: 80 }, { timestamp: T0 });

    const sessao = removeGeneralFields(['peso']);

    expect(sessao.general.peso).toBeUndefined();
    expect(sessao.general._meta?.peso).toBeUndefined();
    expect(sessao.general.fc).toBe(80);
    const registro = sessao.clinicalTimeline?.at(-1);
    expect(registro?.category).toBe('data_removed');
    expect(registro?.data.removedFields).toEqual(['peso']);
    expect(registro?.provenance).toBe('manual');
  });

  it('invalida derivado quando a base é removida', () => {
    updateGeneralData({ peso: 70 }, { timestamp: T0 });
    updateGeneralData(
      { imc: 24.2 },
      {
        origem: 'derivado',
        timestamp: T0,
        derivacoes: { imc: { camposBase: ['peso'], executadoEm: T0 } },
      },
    );

    const sessao = removeGeneralFields(['peso']);
    expect(sessao.general.imc).toBeUndefined();
    expect(sessao.general._meta?.imc).toBeUndefined();
  });

  it('campo inexistente não muda nada nem gera registro', () => {
    updateGeneralData({ peso: 70 }, { timestamp: T0 });
    const antes = getPatientSession();
    const depois = removeGeneralFields(['nao_existe']);
    expect(depois.general).toEqual(antes.general);
    expect(depois.clinicalTimeline).toHaveLength(antes.clinicalTimeline?.length ?? 0);
  });

  it('ignora _meta: nada é removido e nenhum registro é criado', () => {
    updateGeneralData({ peso: 70 }, { timestamp: T0 });
    const antes = getPatientSession();
    const sessao = removeGeneralFields(['_meta']);
    expect(sessao.general._meta?.peso).toBeDefined();
    expect(sessao.clinicalTimeline).toHaveLength(antes.clinicalTimeline?.length ?? 0);
  });
});

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  clearPatientSession,
  createFormSyncController,
  getPatientSession,
} from '../index';

function mockSessionStorage(): Storage {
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

const DERIVADOS = new Set(['imc']);

describe('Form Sync — cascata de derivados e hidratação', () => {
  const originalWindow = (globalThis as Record<string, unknown>).window;

  beforeEach(() => {
    (globalThis as Record<string, unknown>).window = {
      sessionStorage: mockSessionStorage(),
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

  it('grava base como manual e derivado como derivado', () => {
    const controller = createFormSyncController();
    controller.hydrate(() => {});
    controller.syncChanges({ peso: 70, altura: 170, imc: 24.2 }, DERIVADOS);

    const meta = getPatientSession().general._meta!;
    expect(meta.peso.origem).toBe('manual');
    expect(meta.imc.origem).toBe('derivado');
    expect(meta.imc.derivacao).toMatchObject({ origem: 'form-sync', formulaOuVersao: 'form-sync-v1' });
  });

  it('renova derivado quando a base muda', () => {
    const controller = createFormSyncController();
    controller.hydrate(() => {});
    controller.syncChanges({ peso: 70, altura: 170, imc: 24.2 }, DERIVADOS);
    controller.syncChanges({ peso: 80, altura: 170, imc: 27.7 }, DERIVADOS);

    const sessao = getPatientSession();
    expect(sessao.general.imc).toBe(27.7);
    expect(sessao.general._meta!.imc.origem).toBe('derivado');
  });

  it('remove derivado que perdeu a entrada', () => {
    const controller = createFormSyncController();
    controller.hydrate(() => {});
    controller.syncChanges({ peso: 70, altura: 170, imc: 24.2 }, DERIVADOS);
    controller.syncChanges({ peso: 70, altura: 170 }, DERIVADOS);

    expect(getPatientSession().general.imc).toBeUndefined();
  });

  it('exclusão da base remove a base e invalida o derivado em cascata', () => {
    const controller = createFormSyncController();
    controller.hydrate(() => {});
    controller.syncChanges({ peso: 70, altura: 170, imc: 24.2 }, DERIVADOS);
    controller.syncChanges({ altura: 170 }, DERIVADOS);

    const sessao = getPatientSession();
    expect(sessao.general.peso).toBeUndefined();
    expect(sessao.general.imc).toBeUndefined();
  });

  it('bloqueia gravações durante a hidratação', () => {
    const controller = createFormSyncController();
    controller.hydrate(() => {
      expect(controller.isHydrating()).toBe(true);
      controller.syncChanges({ peso: 55 }, DERIVADOS);
    });
    expect(controller.isHydrating()).toBe(false);
    expect(getPatientSession().general.peso).toBeUndefined();
  });

  it('reset() impede que dados já sincronizados sejam interpretados como exclusão', () => {
    const controller = createFormSyncController();
    controller.hydrate(() => {});
    controller.syncChanges({ altura: 170 }, DERIVADOS);
    controller.reset();
    controller.syncChanges({}, DERIVADOS);

    expect(getPatientSession().general.altura).toBe(170);
  });

  it('ignora a chave _meta vinda do formulário', () => {
    const controller = createFormSyncController();
    controller.hydrate(() => {});
    controller.syncChanges({ _meta: { qualquer: 'coisa' } }, DERIVADOS);
    expect(getPatientSession().general._meta?.qualquer).toBeUndefined();
  });

  it('remove derivado ainda presente no formulário quando a base é excluída', () => {
    const controller = createFormSyncController();
    controller.hydrate(() => {});
    controller.syncChanges({ peso: 70, altura: 170, imc: 24.2 }, DERIVADOS);
    controller.syncChanges({ altura: 170, imc: 24.2 }, DERIVADOS);

    expect(getPatientSession().general.peso).toBeUndefined();
    expect(getPatientSession().general.imc).toBeUndefined();
  });
});

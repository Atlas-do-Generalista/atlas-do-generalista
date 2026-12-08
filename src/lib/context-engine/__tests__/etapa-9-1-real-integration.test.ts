import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  clearPatientSession,
  updateGeneralData,
  removeGeneralFields,
  getPatientSession,
} from '../../patient-state';
import { avaliarContextoClinico } from '../context-engine';
import { evaluateSafetyAlerts } from '../../idg/engine/safety';
import { estruturarProximosPassos } from '../../idg/engine/next-steps';
import { composeSOAPSummary } from '../../idg/engine/soap-composer';
import type { IDGState } from '../../idg/types';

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

describe('Etapa 9.1 — Validação da Integração Clínica Real (Cenários Evolutivos A–D)', () => {
  const originalWindow = (globalThis as Record<string, unknown>).window;

  beforeEach(() => {
    (globalThis as Record<string, unknown>).window = {
      sessionStorage: createMockSessionStorage(),
      dispatchEvent: () => true,
      addEventListener: () => {},
      removeEventListener: () => {},
    };
    clearPatientSession();
  });

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = originalWindow;
    }
  });

  it('Cenário A (Alteração): recalcula valor exato após edição de sinal vital no Patient State', () => {
    updateGeneralData({ idade: 50, fr: 18, pas: 120, gcs: 15 });
    let resumo = avaliarContextoClinico(getPatientSession());
    let qsofa = resumo.elegiveisCalculadas.find((f) => f.ferramentaId === 'qsofa');
    expect(qsofa?.resultado?.status).toBe('ok');
    if (qsofa?.resultado?.status === 'ok') {
      expect(qsofa.resultado.resultado.valor).toBe(0);
    }

    // Alteração pós-cálculo: PAS cai para 90 mmHg
    updateGeneralData({ pas: 90 });
    resumo = avaliarContextoClinico(getPatientSession());
    qsofa = resumo.elegiveisCalculadas.find((f) => f.ferramentaId === 'qsofa');
    expect(qsofa?.resultado?.status).toBe('ok');
    if (qsofa?.resultado?.status === 'ok') {
      expect(qsofa.resultado.resultado.valor).toBe(1);
    }
  });

  it('Cenário B (Remoção): remove dado essencial pós-cálculo e descarta resultado do contexto', () => {
    updateGeneralData({ idade: 50, fr: 22, pas: 95, gcs: 14 });
    let resumo = avaliarContextoClinico(getPatientSession());
    expect(resumo.elegiveisCalculadas.some((f) => f.ferramentaId === 'qsofa')).toBe(true);

    removeGeneralFields(['pas']);
    resumo = avaliarContextoClinico(getPatientSession());
    expect(resumo.elegiveisCalculadas.some((f) => f.ferramentaId === 'qsofa')).toBe(false);
    const qsofaPend = resumo.pendentesDados.find((f) => f.ferramentaId === 'qsofa');
    expect(qsofaPend).toBeDefined();
    expect(qsofaPend!.resultado).toBeUndefined();
  });

  it('Cenário C (Inválido): bloqueia NaN pós-cálculo e impede resultado obsoleto', () => {
    updateGeneralData({ idade: 50, fr: 22, pas: 95, gcs: 14 });
    updateGeneralData({ pas: Number.NaN });

    const resumo = avaliarContextoClinico(getPatientSession());
    expect(resumo.elegiveisCalculadas.some((f) => f.ferramentaId === 'qsofa')).toBe(false);
    expect(resumo.pendentesDados.some((f) => f.ferramentaId === 'qsofa')).toBe(true);
  });

  it('Cenário D (Negativo explícito vs Não avaliado): alertas e SOAP preservam distinção', () => {
    const idgState: IDGState = {
      presentations: ['dor_toracica'],
      findings: {
        dor_toracica: 'absent',
        sudorese: 'not_assessed',
        dispneia: 'unknown',
      },
      testResults: {},
      clinicalContext: {},
    };

    const alerts = evaluateSafetyAlerts(idgState);
    expect(alerts).toEqual([]);

    const passos = estruturarProximosPassos(idgState, [], [], alerts, []);
    expect(passos.riscosImediatos).toEqual([]);

    const soap = composeSOAPSummary(idgState, [], [], undefined, alerts, []);
    expect(soap.subjective).toContain('Paciente (idade e sexo não informados)');
  });
});

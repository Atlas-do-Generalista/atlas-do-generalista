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
import { InMemoryIDGStore } from '../../idg/state/in-memory-store';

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
    updateGeneralData({
      idade: 50,
      creatinina: 1.0,
      rcri_cirurgia_alto_risco: false,
      rcri_doenca_isquemica: false,
      rcri_insuficiencia_cardiaca: false,
      rcri_doenca_cerebrovascular: false,
      rcri_diabetes_insulina: false,
    });
    let resumo = avaliarContextoClinico(getPatientSession());
    let rcri = resumo.elegiveisCalculadas.find((f) => f.ferramentaId === 'rcri');
    expect(rcri?.resultado?.status).toBe('ok');
    if (rcri?.resultado?.status === 'ok') {
      expect(rcri.resultado.resultado.valor).toBe(0);
    }

    // Alteração pós-cálculo: creatinina sobe para faixa de risco (≥2,0 mg/dL)
    updateGeneralData({ creatinina: 2.5 });
    resumo = avaliarContextoClinico(getPatientSession());
    rcri = resumo.elegiveisCalculadas.find((f) => f.ferramentaId === 'rcri');
    expect(rcri?.resultado?.status).toBe('ok');
    if (rcri?.resultado?.status === 'ok') {
      expect(rcri.resultado.resultado.valor).toBe(1);
    }
  });

  it('Cenário B (Remoção): remove dado essencial pós-cálculo e descarta resultado do contexto', () => {
    updateGeneralData({
      idade: 50,
      creatinina: 1.0,
      rcri_cirurgia_alto_risco: false,
      rcri_doenca_isquemica: false,
      rcri_insuficiencia_cardiaca: false,
      rcri_doenca_cerebrovascular: false,
      rcri_diabetes_insulina: false,
    });
    let resumo = avaliarContextoClinico(getPatientSession());
    expect(resumo.elegiveisCalculadas.some((f) => f.ferramentaId === 'rcri')).toBe(true);

    removeGeneralFields(['creatinina']);
    resumo = avaliarContextoClinico(getPatientSession());
    expect(resumo.elegiveisCalculadas.some((f) => f.ferramentaId === 'rcri')).toBe(false);
    const rcriPend = resumo.pendentesDados.find((f) => f.ferramentaId === 'rcri');
    expect(rcriPend).toBeDefined();
    expect(rcriPend!.resultado).toBeUndefined();
  });

  it('Cenário C (Inválido): bloqueia NaN pós-cálculo e impede resultado obsoleto', () => {
    updateGeneralData({
      idade: 50,
      creatinina: 1.0,
      rcri_cirurgia_alto_risco: false,
      rcri_doenca_isquemica: false,
      rcri_insuficiencia_cardiaca: false,
      rcri_doenca_cerebrovascular: false,
      rcri_diabetes_insulina: false,
    });
    updateGeneralData({ creatinina: Number.NaN });

    const resumo = avaliarContextoClinico(getPatientSession());
    expect(resumo.elegiveisCalculadas.some((f) => f.ferramentaId === 'rcri')).toBe(false);
    expect(resumo.pendentesDados.some((f) => f.ferramentaId === 'rcri')).toBe(true);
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
      freeTextDescription: '',
      userInitialHypotheses: [],
      importedPatientContext: {},
    };

    const alerts = evaluateSafetyAlerts(idgState);
    expect(alerts).toEqual([]);

    const passos = estruturarProximosPassos(idgState, [], [], alerts, []);
    expect(passos.riscosImediatos).toEqual([]);

    const soap = composeSOAPSummary(idgState, [], [], undefined, alerts, []);
    expect(soap.subjective).toContain('Paciente (idade e sexo não informados)');
  });

  it('transmite dados avaliados à IDG e invalida achado derivado após alteração e remoção', () => {
    updateGeneralData(
      { idade: 45, lactato: 3 },
      { timestamp: '2026-12-01T10:00:00.000Z' },
    );
    const store = new InMemoryIDGStore(['febre']);

    expect(store.importContextoPaciente().importedCount).toBe(2);
    let state = store.getState();
    expect(state.importedPatientContext).not.toHaveProperty('_meta');
    expect(state.importedPatientContextMetadata?.idade).toMatchObject({
      valor: 45,
      origem: 'manual',
      estado: 'avaliado',
    });
    expect(state.findings.lactato_serico_elevado).toBe('presente');
    expect(state.derivedFindingSources?.lactato_serico_elevado?.fields).toEqual(['lactato']);

    updateGeneralData(
      { lactato: 1 },
      { timestamp: '2026-12-01T10:01:00.000Z' },
    );
    store.importContextoPaciente();
    state = store.getState();
    expect(state.importedPatientContext.lactato).toBe(1);
    expect(state.findings.lactato_serico_elevado).toBeUndefined();
    expect(state.derivedFindingSources?.lactato_serico_elevado).toBeUndefined();

    removeGeneralFields(['lactato']);
    store.importContextoPaciente();
    state = store.getState();
    expect(state.importedPatientContext).not.toHaveProperty('lactato');
    expect(state.importedPatientContextMetadata?.lactato).toBeUndefined();
    expect(state.findings.lactato_serico_elevado).toBeUndefined();
  });

  it('preserva proveniência calculada e não sobrescreve achado informado na IDG', () => {
    const timestampBase = '2026-12-01T10:00:00.000Z';
    const timestampDerivacao = '2026-12-01T10:01:00.000Z';
    updateGeneralData(
      { glasgow_ocular: 4, glasgow_verbal: 5, glasgow_motor: 5, lactato: 3 },
      { timestamp: timestampBase },
    );
    updateGeneralData(
      { gcs: 14 },
      {
        origem: 'derivado',
        timestamp: timestampDerivacao,
        derivacao: {
          origem: 'form-sync',
          formulaOuVersao: 'form-sync-v1',
          camposBase: ['glasgow_ocular', 'glasgow_verbal', 'glasgow_motor'],
          executadoEm: timestampDerivacao,
        },
      },
    );
    const store = new InMemoryIDGStore(['febre']);
    store.importContextoPaciente();

    expect(store.getState().importedPatientContextMetadata?.gcs).toMatchObject({
      valor: 14,
      origem: 'derivado',
      estado: 'avaliado',
    });

    store.setFinding('lactato_serico_elevado', 'ausente');
    store.importContextoPaciente();
    expect(store.getState().findings.lactato_serico_elevado).toBe('ausente');
    expect(store.getState().derivedFindingSources?.lactato_serico_elevado).toBeUndefined();
  });
});

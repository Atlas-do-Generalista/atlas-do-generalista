import {
  getPatientSession,
  updateGeneralData,
  removeGeneralFields,
} from './session-store';
import type { PatientSessionState } from './types';

/**
 * Mapa de dependências entre campos derivados e seus campos-base.
 * Quando um campo-base é apagado, os campos derivados dependentes
 * são invalidados em cascata, a menos que continuem presentes na coleta atual.
 */
export const DERIVED_FIELD_DEPENDENCIES: Record<string, readonly string[]> = {
  gcs: ['glasgow_ocular', 'glasgow_verbal', 'glasgow_motor', 'glasgow_avaliacao_limitada', 'glasgow_pre_sedacao'],
  fio2: ['fio2_percent', 'o2_suplementar'],
  suporte_ventilatorio_avancado: ['suporte_ventilatorio_tipo'],
  sofa2_suporte_ventilatorio: ['suporte_ventilatorio_tipo'],
  sofa2_diurese_ml_hora: ['diurese_ml', 'diurese_horas'],
  sofa2_diurese_horas: ['diurese_horas'],
  sofa2_delirium_tratamento: ['delirium_tratamento'],
  sofa2_norepinefrina: ['norepinefrina'],
  sofa2_epinefrina: ['epinefrina'],
  sofa2_ecmo: ['ecmo_respiratorio'],
  sofa2_suporte_mecanico_cardiovascular: ['suporte_mecanico_cardiovascular'],
  sofa2_trs: ['terapia_renal_substitutiva'],
  sofa2_outro_vasoativo: ['vasopressina', 'dobutamina', 'milrinona'],
  imc: ['peso', 'altura'],
  pam: ['pas', 'pad'],
  relacao_pao2_fio2: ['pao2', 'fio2_percent', 'o2_suplementar'],
};

export interface FormSyncController {
  /** Indica se o formulário está em processo de hidratação inicial */
  isHydrating(): boolean;
  /** Hidrata o formulário a partir da sessão sem disparar gravações */
  hydrate(populateFn: (session: PatientSessionState) => void): void;
  /** Sincroniza apenas alterações reais (adições, edições e exclusões + cascata) */
  syncChanges(currentData: Record<string, unknown>, derivedKeys?: ReadonlySet<string>): void;
  /** Reinicia o rastreamento local (ex.: após clearPatientSession) */
  reset(): void;
}

/**
 * Cria um controlador de sincronização granular entre formulário e Patient State.
 * - Bloqueia gravações durante a hidratação inicial.
 * - Grava apenas campos que realmente mudaram, preservando proveniência/timestamp dos demais.
 * - Diferencia campo nunca preenchido de campo explicitamente apagado, removendo-o e
 *   invalidando derivados dependentes em cascata.
 */
export function createFormSyncController(): FormSyncController {
  let hydrating = false;
  let lastSyncedValues: Record<string, unknown> = {};

  return {
    isHydrating(): boolean {
      return hydrating;
    },

    hydrate(populateFn: (session: PatientSessionState) => void): void {
      hydrating = true;
      try {
        const session = getPatientSession();
        const general = session?.general || {};
        const snapshot: Record<string, unknown> = {};
        for (const [key, val] of Object.entries(general)) {
          if (key === '_meta' || val === null || val === undefined) continue;
          snapshot[key] = val;
        }
        lastSyncedValues = snapshot;
        populateFn(session);
      } finally {
        hydrating = false;
      }
    },

    syncChanges(currentData: Record<string, unknown>, derivedKeys?: ReadonlySet<string>): void {
      if (hydrating) return;

      const patchBase: Record<string, unknown> = {};
      const patchDerived: Record<string, unknown> = {};
      const removedFields = new Set<string>();

      // 1. Detectar adições e modificações reais
      for (const [key, val] of Object.entries(currentData)) {
        if (key === '_meta' || val === undefined || val === null) continue;
        if (!Object.is(lastSyncedValues[key], val)) {
          if (derivedKeys?.has(key)) {
            patchDerived[key] = val;
          } else {
            patchBase[key] = val;
          }
        }
      }

      // 2. Detectar exclusões explícitas (estava sincronizado antes e agora sumiu)
      for (const prevKey of Object.keys(lastSyncedValues)) {
        const currentVal = currentData[prevKey];
        if (currentVal === undefined || currentVal === null) {
          removedFields.add(prevKey);
        }
      }

      // 3. Invalidação em cascata de derivados cujos campos-base foram removidos
      if (removedFields.size > 0) {
        for (const [derivedField, baseDeps] of Object.entries(DERIVED_FIELD_DEPENDENCIES)) {
          const anyBaseRemoved = baseDeps.some((dep) => removedFields.has(dep));
          const stillPresentInCurrent =
            currentData[derivedField] !== undefined && currentData[derivedField] !== null;
          if (anyBaseRemoved && !stillPresentInCurrent) {
            removedFields.add(derivedField);
          }
        }
      }

      // 4. Persistir apenas o que mudou
      if (Object.keys(patchBase).length > 0) {
        updateGeneralData(patchBase, { origem: 'manual' });
      }
      if (Object.keys(patchDerived).length > 0) {
        updateGeneralData(patchDerived, { origem: 'derivado' });
      }
      if (removedFields.size > 0) {
        removeGeneralFields(Array.from(removedFields));
      }

      // 5. Atualizar snapshot local
      const nextSnapshot: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(currentData)) {
        if (key === '_meta' || val === undefined || val === null) continue;
        nextSnapshot[key] = val;
      }
      lastSyncedValues = nextSnapshot;
    },

    reset(): void {
      lastSyncedValues = {};
    },
  };
}

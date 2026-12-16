import {
  getPatientSession,
  getValidatedGeneralContext,
  updateGeneralData,
  removeGeneralFields,
} from './session-store';
import type { PatientSessionState } from './types';
import { DERIVED_FIELD_DEPENDENCIES } from './derived-dependencies';

export { DERIVED_FIELD_DEPENDENCIES } from './derived-dependencies';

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
        const { data: general } = getValidatedGeneralContext(session);
        const snapshot: Record<string, unknown> = {};
        for (const [key, val] of Object.entries(general)) {
          if (val === null || val === undefined) continue;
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

      // 3. Renova derivados após mudanças de base e invalida os que perderam entradas.
      const changedFields = new Set(Object.keys(patchBase));
      const pendingChanges = [...changedFields];
      const pendingRemovals = [...removedFields];
      const processedChanges = new Set<string>();
      const processedRemovals = new Set<string>();

      while (pendingChanges.length > 0 || pendingRemovals.length > 0) {
        while (pendingRemovals.length > 0) {
          const removedBase = pendingRemovals.shift()!;
          if (processedRemovals.has(removedBase)) continue;
          processedRemovals.add(removedBase);

          for (const [derivedField, baseDeps] of Object.entries(DERIVED_FIELD_DEPENDENCIES)) {
            if (!derivedKeys?.has(derivedField) || !baseDeps.includes(removedBase)) continue;
            patchDerived[derivedField] = undefined;
            changedFields.delete(derivedField);
            if (!removedFields.has(derivedField)) {
              removedFields.add(derivedField);
              pendingRemovals.push(derivedField);
            }
          }
        }

        if (pendingChanges.length === 0) continue;
        const changedBase = pendingChanges.shift()!;
        if (processedChanges.has(changedBase)) continue;
        processedChanges.add(changedBase);

        for (const [derivedField, baseDeps] of Object.entries(DERIVED_FIELD_DEPENDENCIES)) {
          if (!derivedKeys?.has(derivedField) || !baseDeps.includes(changedBase)) continue;

          if (
            baseDeps.some((dep) => removedFields.has(dep)) ||
            currentData[derivedField] === undefined ||
            currentData[derivedField] === null
          ) {
            if (!removedFields.has(derivedField)) {
              removedFields.add(derivedField);
              pendingRemovals.push(derivedField);
            }
            patchDerived[derivedField] = undefined;
            changedFields.delete(derivedField);
          } else {
            patchDerived[derivedField] = currentData[derivedField];
            if (!changedFields.has(derivedField)) {
              changedFields.add(derivedField);
              pendingChanges.push(derivedField);
            }
            removedFields.delete(derivedField);
          }
        }
      }

      // 4. Persistir apenas o que mudou
      if (Object.keys(patchBase).length > 0) {
        updateGeneralData(patchBase, { origem: 'manual' });
      }
      if (Object.keys(patchDerived).length > 0) {
        const derivationTimestamp = new Date().toISOString();
        const derivacoes = Object.fromEntries(
          Object.keys(patchDerived)
            .filter((key) => patchDerived[key] !== undefined)
            .map((key) => [
              key,
              {
                origem: 'form-sync',
                formulaOuVersao: 'form-sync-v1',
                camposBase: [...(DERIVED_FIELD_DEPENDENCIES[key] || [])],
                executadoEm: derivationTimestamp,
              },
            ]),
        );
        const valuesToUpdate = Object.fromEntries(
          Object.entries(patchDerived).filter(([, value]) => value !== undefined),
        );
        if (Object.keys(valuesToUpdate).length > 0) {
          updateGeneralData(valuesToUpdate, {
            origem: 'derivado',
            timestamp: derivationTimestamp,
            derivacoes,
          });
        }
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

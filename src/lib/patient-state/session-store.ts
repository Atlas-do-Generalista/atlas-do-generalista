import {
  PATIENT_SESSION_STORAGE_KEY,
  PATIENT_SESSION_STORAGE_KEY_LEGACY_V1,
  PATIENT_STATE_CHANGE_EVENT,
  type PatientSessionState,
  type DadosObstetricos,
  type DadosPediatricos,
  type EstadoMentalState,
  type UpdateGeneralOptions,
} from './types';
import {
  UNIDADES_CANONICAS,
  type MetadadoCampoClinico,
  type RegistroMetadadosClinicos,
  type OrigemDadoClinico,
} from '../calc-engine/types';
import { createEmptyPatientSession, validateAndSanitizeSessionState } from './validator';

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.sessionStorage !== 'undefined';
}

let inMemoryFallback: PatientSessionState | null = null;

function notifyChange(state: PatientSessionState): void {
  if (isBrowser()) {
    try {
      window.dispatchEvent(
        new CustomEvent<PatientSessionState>(PATIENT_STATE_CHANGE_EVENT, {
          detail: state,
        }),
      );
    } catch {
      // Ignora falhas silenciosas de dispatch em ambientes restritos
    }
  }
}

const ORIGIN_PRECEDENCE: Record<OrigemDadoClinico, number> = {
  manual: 3,
  derivado: 2,
  importado: 1,
};

export function canOverwriteClinicalField(
  currentMeta: MetadadoCampoClinico | undefined,
  incomingMeta: MetadadoCampoClinico,
  force: boolean = false,
): { allowed: boolean; reason?: string } {
  if (force) return { allowed: true };
  if (!currentMeta || currentMeta.valor === undefined || currentMeta.valor === null || currentMeta.valor === '') {
    return { allowed: true };
  }

  const currentRank = ORIGIN_PRECEDENCE[currentMeta.origem] || 1;
  const incomingRank = ORIGIN_PRECEDENCE[incomingMeta.origem] || 1;

  // Origem de menor prioridade (ex: importado) não pode sobrescrever origem de maior prioridade (ex: manual)
  if (incomingRank < currentRank) {
    return {
      allowed: false,
      reason: `Dado de origem '${incomingMeta.origem}' não pode sobrescrever dado de origem prioritária '${currentMeta.origem}'.`,
    };
  }

  // Se a prioridade de origem for a mesma, o timestamp mais recente prevalece
  if (incomingRank === currentRank) {
    const curTime = Date.parse(currentMeta.timestamp);
    const inTime = Date.parse(incomingMeta.timestamp);
    if (!Number.isNaN(curTime) && !Number.isNaN(inTime) && inTime < curTime) {
      return {
        allowed: false,
        reason: `Dado com timestamp anterior (${incomingMeta.timestamp}) não pode sobrescrever dado mais recente (${currentMeta.timestamp}).`,
      };
    }
  }

  return { allowed: true };
}

/**
 * Recupera o estado atual da sessão do paciente.
 * Suporta migração automática da v1, seguro para SSR e resistente a JSON corrompido.
 */
export function getPatientSession(): PatientSessionState {
  if (!isBrowser()) {
    if (!inMemoryFallback) inMemoryFallback = createEmptyPatientSession();
    return inMemoryFallback;
  }

  try {
    let raw = window.sessionStorage.getItem(PATIENT_SESSION_STORAGE_KEY);
    let isFromLegacy = false;

    if (!raw) {
      // Tenta recuperar da chave da versão 1 legada para migração transparente
      const legacyRaw = window.sessionStorage.getItem(PATIENT_SESSION_STORAGE_KEY_LEGACY_V1);
      if (legacyRaw) {
        raw = legacyRaw;
        isFromLegacy = true;
      }
    }

    if (!raw) {
      const fresh = createEmptyPatientSession();
      savePatientSession(fresh);
      return fresh;
    }

    const parsed = JSON.parse(raw);
    const sanitized = validateAndSanitizeSessionState(parsed);

    // Se veio da v1 ou foi migrado, salva na chave v2 do storage
    if (isFromLegacy || parsed.schemaVersion === 1) {
      savePatientSession(sanitized);
    }

    return sanitized;
  } catch (error) {
    console.warn('[PatientState] Erro ao recuperar sessão do sessionStorage. Reinicializando.', error);
    const fresh = createEmptyPatientSession();
    savePatientSession(fresh);
    return fresh;
  }
}

/**
 * Salva integralmente o estado da sessão do paciente no sessionStorage.
 */
export function savePatientSession(state: PatientSessionState): void {
  const toSave: PatientSessionState = {
    ...state,
    updatedAt: new Date().toISOString(),
  };

  if (!isBrowser()) {
    inMemoryFallback = toSave;
    return;
  }

  try {
    window.sessionStorage.setItem(PATIENT_SESSION_STORAGE_KEY, JSON.stringify(toSave));
    notifyChange(toSave);
  } catch (error) {
    console.warn('[PatientState] Falha ao persistir no sessionStorage:', error);
  }
}

/**
 * Atualiza os dados clínicos gerais (sinais vitais, demografia, lab, UTI)
 * rastreando metadados clínicos completos (origem, estado, unidade, timestamp, derivação)
 * e impedindo sobrescritas silenciosas de dados mais recentes ou de maior precedência.
 */
export function updateGeneralData(
  patch: Record<string, unknown>,
  options?: UpdateGeneralOptions,
): PatientSessionState {
  const current = getPatientSession();
  const currentGeneral = { ...(current.general || {}) } as Record<string, unknown>;
  const currentMeta = { ...((currentGeneral._meta || {}) as RegistroMetadadosClinicos) };

  const now = options?.timestamp || new Date().toISOString();
  const defaultOrigem: OrigemDadoClinico = options?.origem || 'manual';

  for (const [key, val] of Object.entries(patch)) {
    if (key === '_meta') continue;

    const incomingMeta: MetadadoCampoClinico = {
      valor: val as any,
      unidadeCanonica: options?.unidadeCanonica || UNIDADES_CANONICAS[key] || currentMeta[key]?.unidadeCanonica,
      origem: defaultOrigem,
      estado: options?.estado || (val === null || val === undefined ? 'nao_avaliado' : 'avaliado'),
      timestamp: now,
      derivacao: options?.derivacao,
    };

    const check = canOverwriteClinicalField(currentMeta[key], incomingMeta, options?.force);
    if (check.allowed) {
      currentGeneral[key] = val;
      currentMeta[key] = incomingMeta;
    } else {
      console.warn(`[PatientState] Sobrescrita prevenida para o campo '${key}': ${check.reason}`);
    }
  }

  currentGeneral._meta = currentMeta;

  const updated: PatientSessionState = {
    ...current,
    general: currentGeneral,
  };

  savePatientSession(updated);
  return updated;
}

/**
 * Atualiza os dados obstétricos / pré-natal preservando os demais domínios.
 */
export function updateObstetricData(patch: Partial<DadosObstetricos>): PatientSessionState {
  const current = getPatientSession();
  const updated: PatientSessionState = {
    ...current,
    obstetric: {
      ...current.obstetric,
      ...patch,
    },
  };
  savePatientSession(updated);
  return updated;
}

/**
 * Atualiza os dados pediátricos / puericultura preservando os demais domínios.
 */
export function updatePediatricData(patch: Partial<DadosPediatricos>): PatientSessionState {
  const current = getPatientSession();
  const updated: PatientSessionState = {
    ...current,
    pediatric: {
      ...current.pediatric,
      ...patch,
    },
  };
  savePatientSession(updated);
  return updated;
}

/**
 * Atualiza um instrumento ou escore específico (ex.: rcri, padua, ciwa, cows, hiss).
 */
export function updateSpecificAssessment(key: string, data: unknown): PatientSessionState {
  const current = getPatientSession();
  const updated: PatientSessionState = {
    ...current,
    specificAssessments: {
      ...current.specificAssessments,
      [key]: data,
    },
  };
  savePatientSession(updated);
  return updated;
}

/**
 * Atualiza os achados e súmula textual do exame do estado mental.
 */
export function updateMentalState(patch: Partial<EstadoMentalState>): PatientSessionState {
  const current = getPatientSession();
  const updated: PatientSessionState = {
    ...current,
    mentalState: {
      ...current.mentalState,
      ...patch,
    },
  };
  savePatientSession(updated);
  return updated;
}

/**
 * Limpa explicitamente a sessão do paciente, gerando uma nova sessão limpa.
 */
export function clearPatientSession(): PatientSessionState {
  const fresh = createEmptyPatientSession();
  if (isBrowser()) {
    try {
      window.sessionStorage.removeItem(PATIENT_SESSION_STORAGE_KEY);
      window.sessionStorage.removeItem(PATIENT_SESSION_STORAGE_KEY_LEGACY_V1);
    } catch {
      // Ignora falhas de remoção
    }
  }
  savePatientSession(fresh);
  return fresh;
}

/**
 * Inscreve um listener para ser notificado sempre que o estado da sessão sofrer alteração.
 * Retorna uma função de desinscrição.
 */
export function subscribeToPatientSession(callback: (state: PatientSessionState) => void): () => void {
  if (!isBrowser()) {
    return () => {};
  }

  const handler = (event: Event) => {
    const custom = event as CustomEvent<PatientSessionState>;
    if (custom.detail) {
      callback(custom.detail);
    } else {
      callback(getPatientSession());
    }
  };

  window.addEventListener(PATIENT_STATE_CHANGE_EVENT, handler);
  return () => {
    window.removeEventListener(PATIENT_STATE_CHANGE_EVENT, handler);
  };
}

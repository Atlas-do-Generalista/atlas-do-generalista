import {
  CURRENT_SCHEMA_VERSION,
  PATIENT_SESSION_STORAGE_KEY,
  PATIENT_SESSION_STORAGE_KEY_LEGACY_V2,
  PATIENT_SESSION_STORAGE_KEY_LEGACY_V1,
  PATIENT_SESSION_BACKUP_KEY_PREFIX,
  PATIENT_STATE_CHANGE_EVENT,
  type PatientSessionState,
  type ClinicalTimelineRecord,
  type NewClinicalTimelineRecord,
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
  type ValorClinico,
} from '../calc-engine/types';
import { createEmptyPatientSession, validateAndSanitizeSessionState } from './validator';
import { DERIVED_FIELD_DEPENDENCIES } from './derived-dependencies';

function invalidateDerivedFields(
  general: Record<string, unknown>,
  metadata: RegistroMetadadosClinicos,
  changedFields: Iterable<string>,
  explicitlyUpdated: ReadonlySet<string> = new Set(),
): boolean {
  const pending = [...changedFields];
  const invalidated = new Set<string>();

  while (pending.length > 0) {
    const changedField = pending.pop()!;
    for (const [derivedField, dependencies] of Object.entries(DERIVED_FIELD_DEPENDENCIES)) {
      if (
        !dependencies.includes(changedField) ||
        explicitlyUpdated.has(derivedField) ||
        invalidated.has(derivedField) ||
        metadata[derivedField]?.origem !== 'derivado'
      ) {
        continue;
      }

      delete general[derivedField];
      delete metadata[derivedField];
      invalidated.add(derivedField);
      pending.push(derivedField);
    }
  }

  return invalidated.size > 0;
}
import {
  compareClinicalSnapshots,
  createClinicalTimelineRecord,
  isClinicalTimelineRecordStale,
  sortClinicalTimelineRecords,
} from './clinical-timeline';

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
  legado: 0,
  importado: 1,
  derivado: 2,
  manual: 3,
};

/**
 * A recência do dado prevalece sobre a origem. A origem só desempata
 * timestamps iguais; isso evita que um registro manual antigo bloqueie
 * indefinidamente uma observação importada mais recente.
 */
export function canOverwriteClinicalField(
  currentMeta: MetadadoCampoClinico | undefined,
  incomingMeta: MetadadoCampoClinico,
  force: boolean = false,
): { allowed: boolean; reason?: string } {
  if (force) return { allowed: true };
  if (!currentMeta || currentMeta.valor === undefined || currentMeta.valor === null || currentMeta.valor === '') {
    return { allowed: true };
  }

  const currentTime = Date.parse(currentMeta.timestamp);
  const incomingTime = Date.parse(incomingMeta.timestamp);

  if (!Number.isNaN(currentTime) && !Number.isNaN(incomingTime)) {
    if (incomingTime > currentTime) return { allowed: true };
    if (incomingTime < currentTime) {
      return {
        allowed: false,
        reason: `Dado recebido é mais antigo (${incomingMeta.timestamp}) que o valor atual (${currentMeta.timestamp}).`,
      };
    }
  } else if (!Number.isNaN(currentTime) && Number.isNaN(incomingTime)) {
    return { allowed: false, reason: 'Timestamp do dado recebido inválido; valor atual preservado.' };
  } else if (Number.isNaN(currentTime) && !Number.isNaN(incomingTime)) {
    return { allowed: true };
  }

  const currentRank = ORIGIN_PRECEDENCE[currentMeta.origem] ?? 0;
  const incomingRank = ORIGIN_PRECEDENCE[incomingMeta.origem] ?? 0;
  if (incomingRank < currentRank) {
    return {
      allowed: false,
      reason: `Com timestamps iguais ou indisponíveis, a origem '${incomingMeta.origem}' tem precedência inferior à origem '${currentMeta.origem}'.`,
    };
  }

  return { allowed: true };
}

export interface ValidatedGeneralContext {
  data: Record<string, unknown>;
  metadata: RegistroMetadadosClinicos;
}

/**
 * Retorna somente dados gerais avaliados e coerentes com seus metadados.
 * Derivações também precisam apontar para campos-base ainda válidos.
 */
export function getValidatedGeneralContext(session: PatientSessionState): ValidatedGeneralContext {
  const general = session.general || {};
  const metadata = (general._meta || {}) as RegistroMetadadosClinicos;
  const data: Record<string, unknown> = {};
  const validatedMetadata: RegistroMetadadosClinicos = {};
  const validOrigins = new Set<OrigemDadoClinico>(['manual', 'importado', 'derivado', 'legado']);

  const isValidField = (key: string, visiting = new Set<string>()): boolean => {
    const value = general[key];
    const meta = metadata[key];
    if (
      key === '_meta' ||
      value === undefined ||
      value === null ||
      (typeof value === 'string' && value.trim() === '') ||
      (typeof value === 'number' && !Number.isFinite(value)) ||
      typeof value === 'object' ||
      !meta ||
      meta.estado !== 'avaliado' ||
      !validOrigins.has(meta.origem) ||
      !Object.is(meta.valor, value) ||
      Number.isNaN(Date.parse(meta.timestamp))
    ) {
      return false;
    }

    const expectedUnit = UNIDADES_CANONICAS[key];
    if (expectedUnit && meta.unidadeCanonica !== expectedUnit) return false;
    if (meta.origem !== 'derivado') return true;

    const derivacao = meta.derivacao;
    if (
      !derivacao ||
      !Array.isArray(derivacao.camposBase) ||
      derivacao.camposBase.length === 0 ||
      !derivacao.executadoEm ||
      Number.isNaN(Date.parse(derivacao.executadoEm)) ||
      Date.parse(meta.timestamp) !== Date.parse(derivacao.executadoEm) ||
      visiting.has(key)
    ) {
      return false;
    }

    const nextVisiting = new Set(visiting);
    nextVisiting.add(key);
    const derivationTime = Date.parse(derivacao.executadoEm);
    return derivacao.camposBase.every((base) =>
      isValidField(base, nextVisiting) &&
      Date.parse(metadata[base].timestamp) <= derivationTime
    );
  };

  for (const key of Object.keys(general)) {
    if (!isValidField(key)) continue;
    data[key] = general[key];
    const meta = metadata[key];
    validatedMetadata[key] = {
      ...meta,
      derivacao: meta.derivacao
        ? { ...meta.derivacao, camposBase: meta.derivacao.camposBase ? [...meta.derivacao.camposBase] : undefined }
        : undefined,
    };
  }

  return { data, metadata: validatedMetadata };
}

export function getClinicalTimeline(options?: { includeRemoved?: boolean }): ClinicalTimelineRecord[] {
  const records = getPatientSession().clinicalTimeline ?? [];
  return sortClinicalTimelineRecords(
    options?.includeRemoved ? records : records.filter((record) => record.status !== 'removed'),
  );
}

export function addClinicalTimelineRecord(
  input: NewClinicalTimelineRecord,
): ClinicalTimelineRecord {
  const current = getPatientSession();
  const record = createClinicalTimelineRecord(input);
  savePatientSession({
    ...current,
    clinicalTimeline: [...(current.clinicalTimeline ?? []), record],
  });
  return record;
}

export function addClinicalTimelineRecords(
  inputs: NewClinicalTimelineRecord[],
): ClinicalTimelineRecord[] {
  if (inputs.length === 0) return [];
  const current = getPatientSession();
  const records = inputs.map(createClinicalTimelineRecord);
  savePatientSession({
    ...current,
    clinicalTimeline: [...(current.clinicalTimeline ?? []), ...records],
  });
  return records;
}

export function recordCurrentClinicalAssessment(
  recordedAt = new Date().toISOString(),
): ClinicalTimelineRecord | null {
  const session = getPatientSession();
  const general = session.general ?? {};
  const data = Object.fromEntries(
    Object.entries(general).filter(([field]) => field !== '_meta'),
  );
  if (Object.keys(data).length === 0) return null;

  const allMetadata = (general._meta ?? {}) as RegistroMetadadosClinicos;
  const metadata = Object.fromEntries(
    Object.entries(allMetadata).filter(([field]) => Object.hasOwn(data, field)),
  );
  return addClinicalTimelineRecord({
    category: 'assessment',
    nature: 'observed',
    title: 'Avaliação clínica atual',
    source: 'Interface unificada',
    provenance: 'manual',
    recordedAt,
    data,
    metadata,
  });
}

export function reviseClinicalTimelineRecord(
  id: string,
  patch: Partial<Pick<
    NewClinicalTimelineRecord,
    'category' | 'nature' | 'title' | 'source' | 'provenance' | 'clinicalAt' | 'recordedAt' | 'data'
    | 'metadata'
  >>,
): ClinicalTimelineRecord {
  const current = getPatientSession();
  const records = [...(current.clinicalTimeline ?? [])];
  const index = records.findIndex((record) => record.id === id);
  const previous = records[index];

  if (!previous || previous.status !== 'active') {
    throw new Error('O registro clínico não existe ou não está ativo.');
  }

  const revised = {
    ...createClinicalTimelineRecord({
    category: patch.category ?? previous.category,
    nature: patch.nature ?? previous.nature,
    title: patch.title ?? previous.title,
    source: patch.source ?? previous.source,
    provenance: patch.provenance ?? previous.provenance,
    metadata: patch.metadata ?? previous.metadata,
    clinicalAt: patch.clinicalAt ?? previous.clinicalAt,
    recordedAt: patch.recordedAt ?? new Date().toISOString(),
    data: patch.data ?? previous.data,
    }),
    supersedesId: previous.id,
  };
  records[index] = { ...previous, status: 'revised' };
  records.push(revised);
  savePatientSession({ ...current, clinicalTimeline: records });
  return revised;
}

export function removeClinicalTimelineRecord(
  id: string,
  removedAt = new Date().toISOString(),
  reason?: string,
): ClinicalTimelineRecord {
  const current = getPatientSession();
  const records = [...(current.clinicalTimeline ?? [])];
  const index = records.findIndex((record) => record.id === id);
  const record = records[index];

  if (!record || record.status !== 'active') {
    throw new Error('O registro clínico não existe ou não está ativo.');
  }

  const removed = { ...record, status: 'removed' as const, removedAt, removalReason: reason };
  records[index] = removed;
  savePatientSession({ ...current, clinicalTimeline: records });
  return removed;
}

export { compareClinicalSnapshots, isClinicalTimelineRecordStale };

/**
 * Recupera o estado atual da sessão do paciente.
 * Suporta migrações automáticas, é seguro para SSR e resistente a JSON corrompido.
 */
export function getPatientSession(): PatientSessionState {
  if (!isBrowser()) {
    if (!inMemoryFallback) inMemoryFallback = createEmptyPatientSession();
    return inMemoryFallback;
  }

  let raw: string | null;
  let isFromLegacy = false;
  let parsed: unknown;
  let sanitized: PatientSessionState;

  try {
    raw = window.sessionStorage.getItem(PATIENT_SESSION_STORAGE_KEY);
    if (!raw) {
      const legacyV2 = window.sessionStorage.getItem(PATIENT_SESSION_STORAGE_KEY_LEGACY_V2);
      if (legacyV2) {
        raw = legacyV2;
        isFromLegacy = true;
      } else {
        const legacyV1 = window.sessionStorage.getItem(PATIENT_SESSION_STORAGE_KEY_LEGACY_V1);
        if (legacyV1) {
          raw = legacyV1;
          isFromLegacy = true;
        }
      }
    }
  } catch (error) {
    console.warn('[PatientState] Erro ao recuperar sessão do sessionStorage. Reinicializando.', error);
    const fresh = createEmptyPatientSession();
    savePatientSession(fresh);
    return fresh;
  }

  if (!raw) {
    const fresh = createEmptyPatientSession();
    savePatientSession(fresh);
    return fresh;
  }

  try {
    parsed = JSON.parse(raw);
    sanitized = validateAndSanitizeSessionState(parsed);
  } catch (error) {
    // Não registrar o objeto de erro: mensagens de JSON.parse podem conter
    // trecho do conteúdo bruto, que inclui dados clínicos do paciente.
    console.warn(
      '[PatientState] Sessão do sessionStorage inválida. Reinicializando.',
      error instanceof Error ? error.name : 'erro desconhecido',
    );
    const fresh = createEmptyPatientSession();
    savePatientSession(fresh);
    return fresh;
  }

  const hasCurrentSchema = typeof parsed === 'object' &&
    parsed !== null &&
    'schemaVersion' in parsed &&
    parsed.schemaVersion === CURRENT_SCHEMA_VERSION;
  if (isFromLegacy || !hasCurrentSchema) {
    savePatientSession(sanitized);
  }
  return sanitized;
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
    throw new Error('Falha ao persistir os dados clínicos na sessão atual.');
  }
}

function categorizeGeneralField(field: string): ClinicalTimelineRecord['category'] {
  const vitalSigns = new Set([
    'fc', 'pas', 'pad', 'fr', 'temperatura', 'spo2', 'o2_suplementar',
    'vasoativos_em_uso', 'gcs', 'glasgow_ocular', 'glasgow_verbal', 'glasgow_motor',
  ]);
  const laboratory = new Set([
    'hemacias', 'hemoglobina', 'hematocrito', 'leucocitos', 'plaquetas',
    'ureia', 'creatinina', 'glicemia', 'sodio', 'cloro', 'potassio', 'calcio',
    'bilirrubina', 'albumina', 'inr', 'ast', 'alt', 'fosfatase_alcalina', 'ggt',
    'ph', 'pao2', 'paco2', 'hco3', 'excesso_base', 'lactato',
  ]);
  const scores = new Set(['news2', 'sofa2', 'apache2', 'rcri', 'padua', 'ciwa', 'cows', 'hiss']);

  if (vitalSigns.has(field)) return 'vital_sign';
  if (laboratory.has(field)) return 'laboratory';
  if (scores.has(field)) return 'score';
  return 'clinical_finding';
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
  let changed = false;
  const changedFields = new Set<string>();
  const acceptedFields = new Set<string>();
  let conflicts = [...(current.clinicalConflicts || [])];
  const acceptedValues: Record<string, unknown> = {};
  const acceptedMetadata: Record<string, MetadadoCampoClinico> = {};

  const now = options?.timestamp || new Date().toISOString();
  const defaultOrigem: OrigemDadoClinico = options?.origem || 'manual';

  for (const [key, val] of Object.entries(patch)) {
    if (key === '_meta') continue;

    const incomingMeta: MetadadoCampoClinico = {
      valor: val as ValorClinico,
      unidadeCanonica: options?.unidadeCanonica || UNIDADES_CANONICAS[key] || currentMeta[key]?.unidadeCanonica,
      origem: defaultOrigem,
      estado: options?.estado || (val === null || val === undefined ? 'nao_avaliado' : 'avaliado'),
      timestamp: now,
      derivacao: options?.derivacoes?.[key] || options?.derivacao,
    };

    const check = canOverwriteClinicalField(currentMeta[key], incomingMeta, options?.force);
    if (check.allowed) {
      acceptedFields.add(key);
      const sameValue = Object.is(currentGeneral[key], val);
      const sameMetadata = JSON.stringify(currentMeta[key]) === JSON.stringify(incomingMeta);
      if (!sameValue || !sameMetadata) {
        currentGeneral[key] = val;
        currentMeta[key] = incomingMeta;
        acceptedValues[key] = val;
        acceptedMetadata[key] = incomingMeta;
        changed = true;
        changedFields.add(key);
      }
      if (options?.force) {
        conflicts = conflicts.map((conflict) =>
          conflict.campo === key && conflict.status === 'pendente'
            ? { ...conflict, status: 'resolvido', resolvidoEm: now }
            : conflict,
        );
      }
    } else {
      const duplicate = conflicts.some((conflict) =>
        conflict.campo === key &&
        conflict.status === 'pendente' &&
        Object.is(conflict.valorAtual, currentGeneral[key]) &&
        Object.is(conflict.valorRecebido, val) &&
        conflict.metadadoRecebido.origem === incomingMeta.origem &&
        conflict.metadadoRecebido.timestamp === incomingMeta.timestamp
      );
      if (!duplicate) {
        conflicts.push({
          id: `conflict_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          campo: key,
          valorAtual: currentGeneral[key],
          valorRecebido: val,
          metadadoAtual: currentMeta[key]!,
          metadadoRecebido: incomingMeta,
          detectadoEm: now,
          motivo: check.reason || 'Conflito de proveniência ou temporalidade.',
          status: 'pendente',
        });
        changed = true;
      }
      console.warn(`[PatientState] Conflito registrado para o campo '${key}': ${check.reason}`);
    }
  }

  if (!changed) return current;

  changed = invalidateDerivedFields(
    currentGeneral,
    currentMeta,
    changedFields,
    acceptedFields,
  ) || changed;
  currentGeneral._meta = currentMeta;
  const timelineByCategory = new Map<ClinicalTimelineRecord['category'], Record<string, unknown>>();
  const metadataByCategory = new Map<ClinicalTimelineRecord['category'], Record<string, MetadadoCampoClinico>>();
  for (const [field, value] of Object.entries(acceptedValues)) {
    const category = categorizeGeneralField(field);
    const values = timelineByCategory.get(category) ?? {};
    values[field] = value;
    timelineByCategory.set(category, values);
    const metadata = metadataByCategory.get(category) ?? {};
    metadata[field] = acceptedMetadata[field];
    metadataByCategory.set(category, metadata);
  }
  const timelineRecords = [...timelineByCategory.entries()].map(([category, data]) =>
    createClinicalTimelineRecord({
      category,
      nature: defaultOrigem === 'derivado' ? 'calculated' : 'observed',
      title: 'Dados clínicos atualizados',
      source: options?.source || 'Patient State',
      provenance: defaultOrigem,
      clinicalAt: options?.timestamp,
      recordedAt: new Date().toISOString(),
      data,
      metadata: metadataByCategory.get(category),
    }),
  );
  const updated: PatientSessionState = {
    ...current,
    general: currentGeneral,
    clinicalConflicts: conflicts,
    clinicalTimeline: [...(current.clinicalTimeline ?? []), ...timelineRecords],
  };

  savePatientSession(updated);
  return updated;
}

/**
 * Atualiza os dados obstétricos / pré-natal preservando os demais domínios.
 */
export function updateObstetricData(patch: Partial<DadosObstetricos>): PatientSessionState {
  const current = getPatientSession();
  const changedEntries = Object.entries(patch).filter(([key, value]) =>
    !Object.is(current.obstetric[key], value)
  );
  if (changedEntries.length === 0) return current;

  const updated: PatientSessionState = {
    ...current,
    obstetric: {
      ...current.obstetric,
      ...Object.fromEntries(changedEntries),
    },
    clinicalTimeline: [
      ...(current.clinicalTimeline ?? []),
      createClinicalTimelineRecord({
        category: 'clinical_finding',
        nature: 'observed',
        title: 'Dados obstétricos atualizados',
        source: 'Patient State',
        provenance: 'manual',
        recordedAt: new Date().toISOString(),
        data: Object.fromEntries(changedEntries),
      }),
    ],
  };
  savePatientSession(updated);
  return updated;
}

/**
 * Atualiza os dados pediátricos / puericultura preservando os demais domínios.
 */
export function updatePediatricData(patch: Partial<DadosPediatricos>): PatientSessionState {
  const current = getPatientSession();
  const changedEntries = Object.entries(patch).filter(([key, value]) =>
    !Object.is(current.pediatric[key], value)
  );
  const clinicalTimeline = changedEntries.length > 0
    ? [
        ...(current.clinicalTimeline ?? []),
        createClinicalTimelineRecord({
          category: 'clinical_finding',
          nature: 'observed',
          title: 'Dados pediátricos atualizados',
          source: 'Patient State',
          provenance: 'manual',
          recordedAt: new Date().toISOString(),
          data: Object.fromEntries(changedEntries),
        }),
      ]
    : current.clinicalTimeline;

  const updated: PatientSessionState = {
    ...current,
    pediatric: {
      ...current.pediatric,
      ...patch,
    },
    clinicalTimeline,
  };
  savePatientSession(updated);
  return updated;
}

/**
 * Atualiza um instrumento ou escore específico (ex.: rcri, padua, ciwa, cows, hiss).
 */
export function updateSpecificAssessment(key: string, data: unknown): PatientSessionState {
  const current = getPatientSession();
  const isScore = ['rcri', 'padua', 'ciwa', 'cows', 'hiss'].includes(key);
  const updated: PatientSessionState = {
    ...current,
    specificAssessments: {
      ...current.specificAssessments,
      [key]: data,
    },
    clinicalTimeline: [
      ...(current.clinicalTimeline ?? []),
      createClinicalTimelineRecord({
        category: isScore ? 'score' : 'assessment',
        nature: isScore ? 'calculated' : 'observed',
        title: `Avaliação atualizada: ${key}`,
        source: 'Patient State',
        provenance: isScore ? 'derivado' : 'manual',
        recordedAt: new Date().toISOString(),
        data: { [key]: data },
      }),
    ],
  };
  savePatientSession(updated);
  return updated;
}

/**
 * Atualiza os achados e súmula textual do exame do estado mental.
 */
export function updateMentalState(patch: Partial<EstadoMentalState>): PatientSessionState {
  const current = getPatientSession();
  const changedEntries = Object.entries(patch).filter(([key, value]) =>
    !Object.is(current.mentalState[key as keyof EstadoMentalState], value)
  );
  const clinicalTimeline = changedEntries.length > 0
    ? [
        ...(current.clinicalTimeline ?? []),
        createClinicalTimelineRecord({
          category: 'clinical_finding',
          nature: 'narrative',
          title: 'Exame do estado mental atualizado',
          source: 'Patient State',
          provenance: 'manual',
          recordedAt: new Date().toISOString(),
          data: Object.fromEntries(changedEntries),
        }),
      ]
    : current.clinicalTimeline;

  const updated: PatientSessionState = {
    ...current,
    mentalState: {
      ...current.mentalState,
      ...patch,
    },
    clinicalTimeline,
  };
  savePatientSession(updated);
  return updated;
}

/**
 * Remove explicitamente campos dos dados gerais e seus respectivos metadados,
 * diferenciando um campo apagado de um campo nunca preenchido.
 */
export function removeGeneralFields(fields: string[]): PatientSessionState {
  if (fields.length === 0) return getPatientSession();

  const current = getPatientSession();
  const currentGeneral = { ...(current.general || {}) } as Record<string, unknown>;
  const currentMeta = { ...((currentGeneral._meta || {}) as RegistroMetadadosClinicos) };
  let changed = false;

  for (const field of fields) {
    if (field === '_meta') continue;
    if (field in currentGeneral) {
      delete currentGeneral[field];
      changed = true;
    }
    if (field in currentMeta) {
      delete currentMeta[field];
      changed = true;
    }
  }

  if (!changed) return current;

  changed = invalidateDerivedFields(currentGeneral, currentMeta, fields) || changed;
  currentGeneral._meta = currentMeta;
  const updated: PatientSessionState = {
    ...current,
    general: currentGeneral,
    clinicalTimeline: [
      ...(current.clinicalTimeline ?? []),
      createClinicalTimelineRecord({
        category: 'data_removed',
        nature: 'narrative',
        title: 'Campos removidos explicitamente do estado atual',
        source: 'Patient State',
        provenance: 'manual',
        recordedAt: new Date().toISOString(),
        data: { removedFields: fields.filter((field) => field !== '_meta') },
      }),
    ],
  };

  savePatientSession(updated);
  return updated;
}

/**
 * Limpa explicitamente a sessão do paciente, gerando uma nova sessão limpa.
 * Remove também backups do Patient State sem afetar chaves de outros módulos.
 */
export function clearPatientSession(): PatientSessionState {
  const fresh = createEmptyPatientSession();
  if (isBrowser()) {
    try {
      window.sessionStorage.removeItem(PATIENT_SESSION_STORAGE_KEY);
      window.sessionStorage.removeItem(PATIENT_SESSION_STORAGE_KEY_LEGACY_V2);
      window.sessionStorage.removeItem(PATIENT_SESSION_STORAGE_KEY_LEGACY_V1);

      const keysToRemove: string[] = [];
      for (let i = 0; i < window.sessionStorage.length; i += 1) {
        const key = window.sessionStorage.key(i);
        if (key && key.startsWith(PATIENT_SESSION_BACKUP_KEY_PREFIX)) {
          keysToRemove.push(key);
        }
      }
      for (const key of keysToRemove) {
        window.sessionStorage.removeItem(key);
      }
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

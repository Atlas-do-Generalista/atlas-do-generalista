import {
  CURRENT_SCHEMA_VERSION,
  PATIENT_SESSION_BACKUP_KEY_PREFIX,
  type PatientSessionState,
  type ClinicalTimelineRecord,
  type ClinicalTimelineCategory,
  type ClinicalTimelineNature,
  type ClinicalTimelineStatus,
  type ClinicalDataConflict,
} from './types';
import {
  UNIDADES_CANONICAS,
  type MetadadoCampoClinico,
  type RegistroMetadadosClinicos,
  type ValorClinico,
} from '../calc-engine/types';

function saveBackupIfBrowser(keySuffix: string, data: unknown): void {
  if (typeof window !== 'undefined' && typeof window.sessionStorage !== 'undefined') {
    try {
      const backupKey = `${PATIENT_SESSION_BACKUP_KEY_PREFIX}${keySuffix}`;
      window.sessionStorage.setItem(backupKey, JSON.stringify(data));
    } catch {
      // Ignora falhas de gravação de backup em ambientes restritos
    }
  }
}

export function createEmptyPatientSession(): PatientSessionState {
  const agora = new Date().toISOString();
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    sessionId: `session_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    createdAt: agora,
    updatedAt: agora,
    general: {
      _meta: {},
    },
    obstetric: {},
    pediatric: {},
    specificAssessments: {},
    mentalState: {},
    clinicalConflicts: [],
    clinicalTimeline: [],
  };
}

/**
 * Migração explícita e não-destrutiva do esquema v1 para v2.
 * Preserva os valores e registra proveniência desconhecida quando o esquema
 * anterior não permite determinar se a origem era manual, importada ou derivada.
 */
export function migrateSessionV1ToV2(
  v1: Record<string, unknown>,
): Omit<PatientSessionState, 'clinicalTimeline'> {
  const agora = new Date().toISOString();
  saveBackupIfBrowser('v1_pre_migration', v1);

  const rawGeneral = v1.general && typeof v1.general === 'object' && !Array.isArray(v1.general)
    ? (v1.general as Record<string, unknown>)
    : {};

  const meta: RegistroMetadadosClinicos = {};
  const cleanedGeneral: Record<string, unknown> = {};

  const timestampOrigem = typeof v1.updatedAt === 'string' && !Number.isNaN(Date.parse(v1.updatedAt))
    ? v1.updatedAt
    : agora;

  for (const [key, val] of Object.entries(rawGeneral)) {
    if (key === '_meta') continue;
    cleanedGeneral[key] = val;
    if (val !== undefined && val !== null && val !== '') {
      meta[key] = {
        valor: val as ValorClinico,
        unidadeCanonica: UNIDADES_CANONICAS[key] || undefined,
        origem: 'legado',
        estado: 'desconhecido',
        timestamp: timestampOrigem,
      };
    }
  }

  cleanedGeneral._meta = meta;

  const sessionId = typeof v1.sessionId === 'string' && v1.sessionId.trim() !== ''
    ? v1.sessionId
    : `session_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

  const createdAt = typeof v1.createdAt === 'string' && !Number.isNaN(Date.parse(v1.createdAt))
    ? v1.createdAt
    : agora;

  const obstetric = v1.obstetric && typeof v1.obstetric === 'object' && !Array.isArray(v1.obstetric)
    ? (v1.obstetric as Record<string, unknown>)
    : {};

  const pediatric = v1.pediatric && typeof v1.pediatric === 'object' && !Array.isArray(v1.pediatric)
    ? (v1.pediatric as Record<string, unknown>)
    : {};

  const specificAssessments = v1.specificAssessments && typeof v1.specificAssessments === 'object' && !Array.isArray(v1.specificAssessments)
    ? (v1.specificAssessments as Record<string, unknown>)
    : {};

  const mentalState = v1.mentalState && typeof v1.mentalState === 'object' && !Array.isArray(v1.mentalState)
    ? (v1.mentalState as Record<string, unknown>)
    : {};

  return {
    schemaVersion: 2,
    sessionId,
    createdAt,
    updatedAt: agora,
    general: cleanedGeneral,
    obstetric,
    pediatric,
    specificAssessments,
    mentalState,
  };
}

function sanitizeClinicalTimeline(raw: unknown, fallbackTimestamp: string): ClinicalTimelineRecord[] {
  if (!Array.isArray(raw)) return [];

  const categories = new Set<ClinicalTimelineCategory>([
    'vital_sign', 'clinical_finding', 'laboratory', 'imaging', 'score', 'hypothesis',
    'intervention', 'intervention_response', 'soap', 'recommendation', 'assessment', 'data_removed',
  ]);
  const natures = new Set<ClinicalTimelineNature>([
    'observed', 'calculated', 'performed', 'suggested', 'narrative',
  ]);
  const statuses = new Set<ClinicalTimelineStatus>(['active', 'revised', 'removed']);

  return raw.flatMap((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
    const record = item as Record<string, unknown>;
    if (
      typeof record.id !== 'string' ||
      typeof record.title !== 'string' ||
      typeof record.source !== 'string' ||
      !categories.has(record.category as ClinicalTimelineCategory) ||
      !natures.has(record.nature as ClinicalTimelineNature) ||
      !record.data || typeof record.data !== 'object' || Array.isArray(record.data)
    ) return [];

    return [{
      id: record.id,
      category: record.category as ClinicalTimelineCategory,
      nature: record.nature as ClinicalTimelineNature,
      title: record.title,
      source: record.source,
      provenance: record.provenance === 'manual' || record.provenance === 'importado' ||
        record.provenance === 'derivado' || record.provenance === 'legado'
        ? record.provenance
        : undefined,
      clinicalAt: typeof record.clinicalAt === 'string' ? record.clinicalAt : undefined,
      recordedAt: typeof record.recordedAt === 'string' && !Number.isNaN(Date.parse(record.recordedAt))
        ? record.recordedAt
        : fallbackTimestamp,
      metadata: record.metadata && typeof record.metadata === 'object' && !Array.isArray(record.metadata)
        ? record.metadata as ClinicalTimelineRecord['metadata']
        : undefined,
      data: record.data as Record<string, unknown>,
      status: statuses.has(record.status as ClinicalTimelineStatus)
        ? record.status as ClinicalTimelineStatus
        : 'active',
      supersedesId: typeof record.supersedesId === 'string' ? record.supersedesId : undefined,
      removedAt: typeof record.removedAt === 'string' ? record.removedAt : undefined,
      removalReason: typeof record.removalReason === 'string' ? record.removalReason : undefined,
    }];
  });
}

export function migrateSessionV2ToV3(v2: Record<string, unknown>): PatientSessionState {
  const fallback = typeof v2.updatedAt === 'string' && !Number.isNaN(Date.parse(v2.updatedAt))
    ? v2.updatedAt
    : new Date().toISOString();
  const migrated = {
    ...v2,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    clinicalTimeline: sanitizeClinicalTimeline(v2.clinicalTimeline, fallback),
  };
  return validateAndSanitizeSessionState(migrated);
}

export function validateAndSanitizeSessionState(raw: unknown): PatientSessionState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return createEmptyPatientSession();
  }

  const obj = raw as Record<string, unknown>;

  // As versões anteriores não possuíam o histórico cronológico.
  if (obj.schemaVersion === 1) {
    return migrateSessionV2ToV3(migrateSessionV1ToV2(obj));
  }
  if (obj.schemaVersion === 2) {
    return migrateSessionV2ToV3(obj);
  }

  // Se a versão for incompatível (versão futura desconhecida ou corrompida),
  // realiza backup de contingência e reinicia com segurança
  if (obj.schemaVersion !== CURRENT_SCHEMA_VERSION) {
    saveBackupIfBrowser(`incompatible_v${String(obj.schemaVersion)}`, obj);
    return createEmptyPatientSession();
  }

  const sessionId = typeof obj.sessionId === 'string' && obj.sessionId.trim() !== ''
    ? obj.sessionId
    : `session_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

  const createdAt = typeof obj.createdAt === 'string' && !Number.isNaN(Date.parse(obj.createdAt))
    ? obj.createdAt
    : new Date().toISOString();

  const updatedAt = typeof obj.updatedAt === 'string' && !Number.isNaN(Date.parse(obj.updatedAt))
    ? obj.updatedAt
    : new Date().toISOString();

  const generalObj = obj.general && typeof obj.general === 'object' && !Array.isArray(obj.general)
    ? (obj.general as Record<string, unknown>)
    : {};

  // Garante a integridade de _meta
  const rawMeta = generalObj._meta && typeof generalObj._meta === 'object' && !Array.isArray(generalObj._meta)
    ? (generalObj._meta as Record<string, unknown>)
    : {};

  const meta: RegistroMetadadosClinicos = {};
  for (const [key, val] of Object.entries(rawMeta)) {
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      const m = val as Record<string, unknown>;
      meta[key] = {
        valor: m.valor as ValorClinico,
        unidadeCanonica: typeof m.unidadeCanonica === 'string' ? m.unidadeCanonica : (UNIDADES_CANONICAS[key] || undefined),
        origem: (m.origem === 'manual' || m.origem === 'importado' || m.origem === 'derivado' || m.origem === 'legado') ? m.origem : 'legado',
        estado: (m.estado === 'avaliado' || m.estado === 'nao_avaliado' || m.estado === 'nao_aplicavel' || m.estado === 'indisponivel' || m.estado === 'recusado' || m.estado === 'desconhecido') ? m.estado : 'desconhecido',
        timestamp: typeof m.timestamp === 'string' ? m.timestamp : updatedAt,
        derivacao: m.derivacao && typeof m.derivacao === 'object' ? (m.derivacao as MetadadoCampoClinico['derivacao']) : undefined,
      };
    }
  }

  // Se houver campos em general sem metadados correspondentes, gera metadados para eles
  for (const [key, val] of Object.entries(generalObj)) {
    if (key === '_meta') continue;
    if (val !== undefined && val !== null && val !== '' && !meta[key]) {
      meta[key] = {
        valor: val as ValorClinico,
        unidadeCanonica: UNIDADES_CANONICAS[key] || undefined,
        origem: 'legado',
        estado: 'desconhecido',
        timestamp: updatedAt,
      };
    }
  }

  generalObj._meta = meta;

  const obstetric = obj.obstetric && typeof obj.obstetric === 'object' && !Array.isArray(obj.obstetric)
    ? (obj.obstetric as Record<string, unknown>)
    : {};

  const pediatric = obj.pediatric && typeof obj.pediatric === 'object' && !Array.isArray(obj.pediatric)
    ? (obj.pediatric as Record<string, unknown>)
    : {};

  const specificAssessments = obj.specificAssessments && typeof obj.specificAssessments === 'object' && !Array.isArray(obj.specificAssessments)
    ? (obj.specificAssessments as Record<string, unknown>)
    : {};

  const mentalState = obj.mentalState && typeof obj.mentalState === 'object' && !Array.isArray(obj.mentalState)
    ? (obj.mentalState as Record<string, unknown>)
    : {};

  const clinicalConflicts = Array.isArray(obj.clinicalConflicts)
    ? obj.clinicalConflicts.filter((item): item is ClinicalDataConflict => {
        if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
        const conflict = item as Record<string, unknown>;
        return typeof conflict.id === 'string' &&
          typeof conflict.campo === 'string' &&
          (conflict.status === 'pendente' || conflict.status === 'resolvido') &&
          !!conflict.metadadoAtual && typeof conflict.metadadoAtual === 'object' &&
          !!conflict.metadadoRecebido && typeof conflict.metadadoRecebido === 'object';
      })
    : [];
  const clinicalTimeline = sanitizeClinicalTimeline(obj.clinicalTimeline, updatedAt);

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    sessionId,
    createdAt,
    updatedAt,
    general: generalObj,
    obstetric,
    pediatric,
    specificAssessments,
    mentalState,
    clinicalConflicts,
    clinicalTimeline,
  };
}

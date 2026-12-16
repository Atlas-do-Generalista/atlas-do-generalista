import type {
  IDGState,
  FindingStatus,
  ClinicalPresentationId,
  IDGEvaluation,
} from '../types';
import { evaluateIDGState } from '../engine/evaluator';
import { getPatientSession, getValidatedGeneralContext } from '../../patient-state';
import { UNIDADES_CANONICAS } from '../../calc-engine/types';

/**
 * InMemoryIDGStore — Gerenciador de Estado 100% em Memória para a IDG.
 *
 * PRIVACIDADE E CONFORMIDADE:
 * - Nenhum dado clínico é escrito em localStorage, sessionStorage, IndexedDB ou cookies.
 * - Ao recarregar a página ou fechar a aba, todo o estado é destruído.
 * - Nenhuma telemetria ou transmissão de rede é realizada.
 */
export class InMemoryIDGStore {
  private state: IDGState;
  private listeners: Array<(evaluation: IDGEvaluation, state: IDGState) => void> = [];
  private hasInteracted = false;

  constructor(initialPresentations: ClinicalPresentationId[] = []) {
    this.hasInteracted = initialPresentations.length > 0;
    this.state = {
      presentations: initialPresentations,
      freeTextDescription: '',
      userInitialHypotheses: [],
      findings: {},
      testResults: {},
      importedPatientContext: {},
      interactionCount: 0,
      currentTag: '[Inicial]',
      importedPatientContextMetadata: {},
      derivedFindingSources: {},
    };
  }

  getState(): Readonly<IDGState> {
    return { ...this.state };
  }

  getEvaluation(): IDGEvaluation {
    return evaluateIDGState(this.state);
  }

  initializeCase(init: Partial<IDGState>): IDGEvaluation {
    this.state = {
      ...this.state,
      ...init,
      currentTag: '[Inicial]',
    };
    this.hasInteracted = true;
    const evaluation = evaluateIDGState(this.state);
    this.notify();
    return evaluation;
  }

  subscribe(listener: (evaluation: IDGEvaluation, state: IDGState) => void): () => void {
    this.listeners.push(listener);
    listener(this.getEvaluation(), this.getState());
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    const evaluation = this.getEvaluation();
    const currentState = this.getState();
    for (const listener of this.listeners) {
      try {
        listener(evaluation, currentState);
      } catch (err) {
        console.error('[IDG InMemoryStore] Erro ao notificar ouvinte:', err);
      }
    }
  }

  setPresentations(presentations: ClinicalPresentationId[]): void {
    this.state.presentations = [...presentations];
    this.state.currentTag = this.hasInteracted ? '[Atualizado]' : '[Inicial]';
    this.hasInteracted = true;
    this.notify();
  }

  togglePresentation(presentationId: ClinicalPresentationId): void {
    if (this.state.presentations.includes(presentationId)) {
      this.state.presentations = this.state.presentations.filter((p) => p !== presentationId);
    } else {
      this.state.presentations.push(presentationId);
    }
    this.state.currentTag = this.hasInteracted ? '[Atualizado]' : '[Inicial]';
    this.hasInteracted = true;
    this.notify();
  }

  setFreeTextDescription(description: string): void {
    this.state.freeTextDescription = description;
    this.state.currentTag = this.hasInteracted ? '[Atualizado]' : '[Inicial]';
    this.hasInteracted = true;
    this.notify();
  }

  setUserInitialHypotheses(hypotheses: string[]): void {
    this.state.userInitialHypotheses = [...hypotheses];
    this.state.currentTag = this.hasInteracted ? '[Atualizado]' : '[Inicial]';
    this.hasInteracted = true;
    this.notify();
  }

  setPatientDemographics(patch: { sexo?: string; idade?: number | null }): void {
    const context = { ...(this.state.importedPatientContext || {}) };
    const metadata = { ...(this.state.importedPatientContextMetadata || {}) };
    const timestamp = new Date().toISOString();
    if (patch.sexo !== undefined) {
      if (patch.sexo) {
        context.sexo = patch.sexo;
        metadata.sexo = {
          valor: patch.sexo,
          unidadeCanonica: UNIDADES_CANONICAS.sexo,
          origem: 'manual',
          estado: 'avaliado',
          timestamp,
        };
      } else {
        delete context.sexo;
        delete metadata.sexo;
      }
    }
    if (patch.idade !== undefined) {
      if (patch.idade !== null && Number.isFinite(patch.idade) && patch.idade >= 0) {
        context.idade = patch.idade;
        metadata.idade = {
          valor: patch.idade,
          unidadeCanonica: UNIDADES_CANONICAS.idade,
          origem: 'manual',
          estado: 'avaliado',
          timestamp,
        };
      } else {
        delete context.idade;
        delete metadata.idade;
      }
    }
    this.state.importedPatientContext = context;
    this.state.importedPatientContextMetadata = metadata;
    this.state.currentTag = this.hasInteracted ? '[Atualizado]' : '[Inicial]';
    this.hasInteracted = true;
    this.notify();
  }

  setFinding(findingId: string, status: FindingStatus): void {
    this.state.findings = {
      ...this.state.findings,
      [findingId]: status,
    };
    const derivedFindingSources = { ...(this.state.derivedFindingSources || {}) };
    delete derivedFindingSources[findingId];
    this.state.derivedFindingSources = derivedFindingSources;
    this.state.currentTag = this.hasInteracted ? '[Atualizado]' : '[Inicial]';
    this.hasInteracted = true;
    this.notify();
  }

  batchSetFindings(patch: Record<string, FindingStatus>): void {
    this.state.findings = {
      ...this.state.findings,
      ...patch,
    };
    const derivedFindingSources = { ...(this.state.derivedFindingSources || {}) };
    for (const findingId of Object.keys(patch)) delete derivedFindingSources[findingId];
    this.state.derivedFindingSources = derivedFindingSources;
    this.state.currentTag = this.hasInteracted ? '[Atualizado]' : '[Inicial]';
    this.hasInteracted = true;
    this.notify();
  }

  setTestResult(testId: string, result: string): void {
    const nextResults = { ...this.state.testResults };
    const normalizedResult = result.trim();
    if (normalizedResult) nextResults[testId] = normalizedResult;
    else delete nextResults[testId];
    this.state.testResults = nextResults;
    this.state.currentTag = normalizedResult ? '[Resultado]' : '[Atualizado]';
    this.hasInteracted = true;
    this.notify();
  }

  recordReassessment(timeOverride?: string): IDGEvaluation {
    const now = new Date();
    const hhmm = timeOverride || `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    this.state.currentTag = `[Reavaliação - ${hhmm}]`;
    const evaluation = evaluateIDGState(this.state);
    this.notify();
    return evaluation;
  }

  /**
   * Importa sob ação explícita do médico os dados gerais do ContextoPaciente
   * existentes no navegador para alimentar a IDG EM MEMÓRIA, sem reescrever
   * nenhum dado da investigação na sessão do navegador.
   */
  importContextoPaciente(): { importedCount: number } {
    const session = getPatientSession();
    const { data, metadata } = getValidatedGeneralContext(session);
    const findings = { ...this.state.findings };
    const derivedFindingSources: NonNullable<IDGState['derivedFindingSources']> = {};

    for (const findingId of Object.keys(this.state.derivedFindingSources || {})) {
      delete findings[findingId];
    }

    const addDerivedFinding = (findingId: string, field: string) => {
      if (Object.prototype.hasOwnProperty.call(findings, findingId)) return;
      const fieldMetadata = metadata[field];
      if (!fieldMetadata) return;
      findings[findingId] = 'presente';
      derivedFindingSources[findingId] = {
        fields: [field],
        timestamp: fieldMetadata.timestamp,
      };
    };

    if (typeof data.fc === 'number' && data.fc > 100) {
      addDerivedFinding('taquicardia_fc_maior_100', 'fc');
    }
    if (typeof data.lactato === 'number' && data.lactato > 2.0) {
      addDerivedFinding('lactato_serico_elevado', 'lactato');
    }
    if (typeof data.spo2 === 'number' && data.spo2 < 90) {
      addDerivedFinding('hipoxemia_grave', 'spo2');
    }

    this.state.importedPatientContext = data;
    this.state.importedPatientContextMetadata = metadata;
    this.state.findings = findings;
    this.state.derivedFindingSources = derivedFindingSources;
    this.state.currentTag = this.hasInteracted ? '[Atualizado]' : '[Inicial]';
    this.hasInteracted = true;

    this.notify();
    return { importedCount: Object.keys(data).length };
  }

  /**
   * Descarta e reinicializa completamente todo o estado em memória.
   */
  reset(): void {
    this.hasInteracted = false;
    this.state = {
      presentations: [],
      freeTextDescription: '',
      userInitialHypotheses: [],
      findings: {},
      testResults: {},
      importedPatientContext: {},
      importedPatientContextMetadata: {},
      derivedFindingSources: {},
    };
    this.notify();
  }
}

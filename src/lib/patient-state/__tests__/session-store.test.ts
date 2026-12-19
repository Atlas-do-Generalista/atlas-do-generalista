import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  getPatientSession,
  savePatientSession,
  updateGeneralData,
  updateObstetricData,
  updatePediatricData,
  updateSpecificAssessment,
  updateMentalState,
  removeGeneralFields,
  clearPatientSession,
} from '../session-store';
import {
  PATIENT_SESSION_STORAGE_KEY,
  PATIENT_SESSION_STORAGE_KEY_LEGACY_V1,
  PATIENT_SESSION_STORAGE_KEY_LEGACY_V2,
  CURRENT_SCHEMA_VERSION,
} from '../types';

describe('Patient State — Armazenamento e Compartilhamento de Sessão', () => {
  let mockStorage: Record<string, string> = {};

  beforeEach(() => {
    mockStorage = {};
    // Mock do sessionStorage no ambiente global do Vitest/Node
    const storageMock = {
      getItem: (key: string) => mockStorage[key] ?? null,
      setItem: (key: string, value: string) => {
        mockStorage[key] = value;
      },
      removeItem: (key: string) => {
        delete mockStorage[key];
      },
      clear: () => {
        mockStorage = {};
      },
    };

    vi.stubGlobal('sessionStorage', storageMock);
    vi.stubGlobal('window', {
      sessionStorage: storageMock,
      dispatchEvent: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('deve inicializar sessão limpa e versionada quando sessionStorage estiver vazio', () => {
    const session = getPatientSession();
    expect(session.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(typeof session.sessionId).toBe('string');
    expect(session.general).toEqual({ _meta: {} });
    expect(session.obstetric).toEqual({});
    expect(session.pediatric).toEqual({});
    expect(session.specificAssessments).toEqual({});
    expect(session.mentalState).toEqual({});
  });

  it('deve persistir dados no sessionStorage e recuperá-los fielmente', () => {
    updateGeneralData({
      idade: 52,
      sexo: 'masculino',
      pas: 130,
      pad: 80,
    });

    const sessionRecuperada = getPatientSession();
    expect(sessionRecuperada.general.idade).toBe(52);
    expect(sessionRecuperada.general.sexo).toBe('masculino');
    expect(sessionRecuperada.general.pas).toBe(130);
  });

  it('deve preservar o isolamento e não sobrescrever outros domínios ao atualizar um domínio específico', () => {
    // 1. Atualiza dados gerais
    updateGeneralData({ fc: 78, temperatura: 36.5 });

    // 2. Atualiza dados obstétricos
    updateObstetricData({ dum: '2026-04-10', dumConfiavel: true });

    // 3. Atualiza dados pediátricos
    updatePediatricData({ idadeMeses: 8, vacinacaoEmDia: true });

    // 4. Atualiza instrumento específico
    updateSpecificAssessment('ciwa', { total: 4 });

    // 5. Atualiza estado mental
    updateMentalState({ textoGerado: 'Paciente vigil e orientado.' });

    const finalState = getPatientSession();

    // Nenhum domínio foi perdido
    expect(finalState.general.fc).toBe(78);
    expect(finalState.obstetric.dum).toBe('2026-04-10');
    expect(finalState.pediatric.idadeMeses).toBe(8);
    expect((finalState.specificAssessments.ciwa as any)?.total).toBe(4);
    expect(finalState.mentalState.textoGerado).toBe('Paciente vigil e orientado.');
  });

  it('deve recuperar-se de JSON corrompido no sessionStorage criando nova sessão válida', () => {
    mockStorage[PATIENT_SESSION_STORAGE_KEY] = '{ formato invalido de json';

    const session = getPatientSession();
    expect(session.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(session.general).toEqual({ _meta: {} });
  });

  it('não substitui dados migráveis por uma sessão vazia quando falha a gravação da migração', () => {
    mockStorage[PATIENT_SESSION_STORAGE_KEY_LEGACY_V1] = JSON.stringify({
      schemaVersion: 1,
      sessionId: 'legacy-session',
      general: { idade: 48 },
    });
    let failedMainWrite = false;
    vi.spyOn(window.sessionStorage, 'setItem').mockImplementation((key, value) => {
      if (key === PATIENT_SESSION_STORAGE_KEY && !failedMainWrite) {
        failedMainWrite = true;
        throw new Error('temporary storage failure');
      }
      mockStorage[key] = value;
    });

    expect(() => getPatientSession()).toThrow('Falha ao persistir');
    expect(mockStorage[PATIENT_SESSION_STORAGE_KEY]).toBeUndefined();
    expect(mockStorage[PATIENT_SESSION_STORAGE_KEY_LEGACY_V1]).toContain('"idade":48');
  });

  it('deve reiniciar a sessão de forma segura se a versão do esquema no storage for incompatível', () => {
    const estadoAntigo = {
      schemaVersion: 999, // Versão futura ou incompatível
      sessionId: 'sessao_antiga',
      general: { dadoAntigo: 'teste' },
    };
    mockStorage[PATIENT_SESSION_STORAGE_KEY] = JSON.stringify(estadoAntigo);

    const session = getPatientSession();
    expect(session.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(session.general).toEqual({ _meta: {} });
    // Garante que houve backup de contingência do raw incompatível
    expect(mockStorage['atlas_generalista_patient_session_backup_incompatible_v999']).toBeDefined();
  });

  it('deve permitir limpeza explícita da sessão', () => {
    updateGeneralData({ idade: 40 });
    expect(getPatientSession().general.idade).toBe(40);

    const novaSessao = clearPatientSession();
    expect(novaSessao.general).toEqual({ _meta: {} });
    expect(getPatientSession().general).toEqual({ _meta: {} });
  });

  it('deve rastrear metadados completos por campo clínico (valor, unidade, origem, estado, timestamp)', () => {
    updateGeneralData({
      pas: 140,
      fc: 88,
      glicemia: 110,
    });

    const session = getPatientSession();
    const meta = (session.general as any)._meta;

    expect(meta).toBeDefined();
    expect(meta.pas).toMatchObject({
      valor: 140,
      unidadeCanonica: 'mmHg',
      origem: 'manual',
      estado: 'avaliado',
    });
    expect(meta.fc).toMatchObject({
      valor: 88,
      unidadeCanonica: 'bpm',
      origem: 'manual',
      estado: 'avaliado',
    });
    expect(meta.glicemia).toMatchObject({
      valor: 110,
      unidadeCanonica: 'mg/dL',
      origem: 'manual',
      estado: 'avaliado',
    });
    expect(typeof meta.pas.timestamp).toBe('string');
  });

  it('impede sobrescrita silenciosa de dado manual mais prioritário por dado importado', () => {
    // 1. Médico digitou dado manualmente
    const timestamp = '2026-11-29T20:00:00.000Z';
    updateGeneralData({ pas: 150 }, { origem: 'manual', timestamp });
    expect(getPatientSession().general.pas).toBe(150);

    // 2. Uma importação no mesmo instante não substitui a origem manual.
    updateGeneralData({ pas: 120 }, { origem: 'importado', timestamp });

    // 3. O valor manual de 150 é preservado e não foi substituído por 120
    expect(getPatientSession().general.pas).toBe(150);

    // 4. Com a flag force: true, a sobrescrita explícita é permitida
    updateGeneralData({ pas: 120 }, { origem: 'importado', timestamp, force: true });
    expect(getPatientSession().general.pas).toBe(120);
    expect((getPatientSession().general as any)._meta.pas.origem).toBe('importado');
  });

  it('permite que dado importado mais recente substitua dado manual antigo', () => {
    updateGeneralData({ pas: 150 }, { origem: 'manual', timestamp: '2026-11-29T18:00:00.000Z' });
    updateGeneralData({ pas: 120 }, { origem: 'importado', timestamp: '2026-11-29T20:00:00.000Z' });

    expect(getPatientSession().general.pas).toBe(120);
    expect((getPatientSession().general as any)._meta.pas.origem).toBe('importado');
  });

  it('registra conflito temporal/de proveniência e o mantém auditável até resolução explícita', () => {
    const timestamp = '2026-11-29T20:00:00.000Z';
    updateGeneralData({ pas: 150 }, { origem: 'manual', timestamp });
    updateGeneralData({ pas: 120 }, { origem: 'importado', timestamp });

    let session = getPatientSession();
    expect(session.general.pas).toBe(150);
    expect(session.clinicalConflicts).toHaveLength(1);
    expect(session.clinicalConflicts?.[0]).toMatchObject({
      campo: 'pas',
      valorAtual: 150,
      valorRecebido: 120,
      status: 'pendente',
    });

    updateGeneralData({ pas: 120 }, { origem: 'importado', timestamp, force: true });
    session = getPatientSession();
    expect(session.general.pas).toBe(120);
    expect(session.clinicalConflicts?.[0].status).toBe('resolvido');
    expect(session.clinicalConflicts?.[0].resolvidoEm).toBe(timestamp);
  });

  it('impede sobrescrita de dado mais recente por dado com timestamp anterior', () => {
    const tRecente = '2026-11-29T20:00:00.000Z';
    const tAntigo = '2026-11-29T18:00:00.000Z';

    updateGeneralData({ glicemia: 190 }, { timestamp: tRecente });
    expect(getPatientSession().general.glicemia).toBe(190);

    // Tentativa de gravar dado mais antigo de outra fonte
    updateGeneralData({ glicemia: 100 }, { timestamp: tAntigo });
    expect(getPatientSession().general.glicemia).toBe(190);
  });

  it('invalida dado derivado quando uma entrada-base é alterada diretamente', () => {
    updateGeneralData(
      { pas: 120, pad: 80 },
      { timestamp: '2026-11-29T18:00:00.000Z' },
    );
    updateGeneralData(
      { pam: 93 },
      {
        origem: 'derivado',
        timestamp: '2026-11-29T18:01:00.000Z',
        derivacao: {
          origem: 'test',
          formulaOuVersao: '1',
          camposBase: ['pas', 'pad'],
          executadoEm: '2026-11-29T18:01:00.000Z',
        },
      },
    );

    updateGeneralData(
      { pas: 130 },
      { timestamp: '2026-11-29T18:02:00.000Z' },
    );

    const session = getPatientSession();
    expect(session.general.pam).toBeUndefined();
    expect((session.general._meta as Record<string, any>).pam).toBeUndefined();
    expect(session.general.pad).toBe(80);
  });

  it('invalida dado derivado em cascata quando uma entrada-base é removida diretamente', () => {
    updateGeneralData(
      { peso: 70, altura: 175 },
      { timestamp: '2026-11-29T18:00:00.000Z' },
    );
    updateGeneralData(
      { imc: 22.9 },
      {
        origem: 'derivado',
        timestamp: '2026-11-29T18:01:00.000Z',
        derivacao: {
          origem: 'test',
          formulaOuVersao: '1',
          camposBase: ['peso', 'altura'],
          executadoEm: '2026-11-29T18:01:00.000Z',
        },
      },
    );

    removeGeneralFields(['altura']);

    const session = getPatientSession();
    expect(session.general.imc).toBeUndefined();
    expect((session.general._meta as Record<string, any>).imc).toBeUndefined();
    expect(session.general.peso).toBe(70);
  });

  it('realiza migração explícita e não-destrutiva de v1 para v3 preservando dados e criando metadados', () => {
    const estadoV1 = {
      schemaVersion: 1,
      sessionId: 'sessao_v1_existente',
      createdAt: '2026-11-28T10:00:00.000Z',
      updatedAt: '2026-11-28T12:00:00.000Z',
      general: {
        idade: 48,
        sexo: 'feminino',
        pas: 135,
        pad: 85,
        creatinina: 0.9,
      },
      obstetric: {
        dum: '2026-03-01',
      },
      pediatric: {},
      specificAssessments: {
        rcri: { score: 1 },
      },
      mentalState: {
        textoGerado: 'Orientada em tempo e espaço.',
      },
    };

    mockStorage[PATIENT_SESSION_STORAGE_KEY] = JSON.stringify(estadoV1);

    const session = getPatientSession();

    // Migrado para versão 3, sem inventar registros cronológicos históricos
    expect(session.schemaVersion).toBe(3);
    expect(session.clinicalTimeline).toEqual([]);
    expect(session.sessionId).toBe('sessao_v1_existente');
    expect(session.createdAt).toBe('2026-11-28T10:00:00.000Z');

    // Dados gerais preservados
    expect(session.general.idade).toBe(48);
    expect(session.general.sexo).toBe('feminino');
    expect(session.general.pas).toBe(135);
    expect(session.general.creatinina).toBe(0.9);

    // Metadados criados automaticamente com unidades canônicas
    const meta = (session.general as any)._meta;
    expect(meta.idade.unidadeCanonica).toBe('anos');
    expect(meta.pas.unidadeCanonica).toBe('mmHg');
    expect(meta.creatinina.unidadeCanonica).toBe('mg/dL');
    expect(meta.pas.origem).toBe('legado');
    expect(meta.pas.estado).toBe('desconhecido');

    // Demais domínios preservados intactos
    expect(session.obstetric.dum).toBe('2026-03-01');
    expect((session.specificAssessments.rcri as any)?.score).toBe(1);
    expect(session.mentalState.textoGerado).toBe('Orientada em tempo e espaço.');

    // Backup gerado com sucesso
    expect(mockStorage['atlas_generalista_patient_session_backup_v1_pre_migration']).toBeDefined();
  });

  it('classifica dados v2 sem metadados como legado com proveniência desconhecida', () => {
    mockStorage[PATIENT_SESSION_STORAGE_KEY] = JSON.stringify({
      schemaVersion: 2,
      sessionId: 'sessao_v2_sem_meta',
      createdAt: '2026-11-29T10:00:00.000Z',
      updatedAt: '2026-11-29T12:00:00.000Z',
      general: { pas: 135 },
      obstetric: {},
      pediatric: {},
      specificAssessments: {},
      mentalState: {},
    });

    const session = getPatientSession();
    expect(session.general.pas).toBe(135);
    expect((session.general as any)._meta.pas).toMatchObject({
      origem: 'legado',
      estado: 'desconhecido',
    });
  });

  it('migra a chave v2 para v3 preservando valores e sem inventar eventos anteriores', () => {
    mockStorage[PATIENT_SESSION_STORAGE_KEY_LEGACY_V2] = JSON.stringify({
      schemaVersion: 2,
      sessionId: 'sessao_v2',
      createdAt: '2026-12-15T10:00:00.000Z',
      updatedAt: '2026-12-15T11:00:00.000Z',
      general: { pas: 82 },
      obstetric: {},
      pediatric: {},
      specificAssessments: {},
      mentalState: {},
    });

    const session = getPatientSession();

    expect(session.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(session.sessionId).toBe('sessao_v2');
    expect(session.general.pas).toBe(82);
    expect(session.clinicalTimeline).toEqual([]);
    expect(mockStorage[PATIENT_SESSION_STORAGE_KEY]).toBeDefined();
  });

  it('migra de forma transparente quando há dados na chave legada v1 e a chave v2 está vazia', () => {
    const estadoV1 = {
      schemaVersion: 1,
      sessionId: 'sessao_legada_chave_antiga',
      general: { fc: 95, spo2: 98 },
      obstetric: {},
      pediatric: {},
      specificAssessments: {},
      mentalState: {},
    };

    // Apenas chave v1 preenchida no storage
    mockStorage['atlas_generalista_patient_session_v1'] = JSON.stringify(estadoV1);

    const session = getPatientSession();

    expect(session.schemaVersion).toBe(3);
    expect(session.general.fc).toBe(95);
    expect(session.general.spo2).toBe(98);
    // Deve ter gravado na nova chave v3
    expect(mockStorage[PATIENT_SESSION_STORAGE_KEY]).toBeDefined();
  });
});

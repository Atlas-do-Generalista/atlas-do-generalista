import { describe, it, expect } from 'vitest';
import { InMemoryIDGStore } from '../state/in-memory-store';

describe('IDG — Segurança de Dados, Semântica de Estado e Correção do SOAP (Etapa 1 / PR A)', () => {
  it('garante que texto livre com "170", "39", "febre" ou "taquicardia" sem aferição/dados estruturados NÃO gera sinais vitais numéricos', () => {
    const store = new InMemoryIDGStore(['dor_toracica']);
    store.setFreeTextDescription(
      'Paciente alega que sentiu febre de 39 ontem, palpitações com taquicardia e que a pressão deu 170 na farmácia, mas está em ar ambiente.',
    );

    const evaluation = store.getEvaluation();
    const soap = evaluation.soap;

    // Sinais vitais objetivos devem constar como não aferidos / não informados
    expect(soap.objective.vitalSigns).toBe('Não aferidos / não informados no momento');
    expect(soap.objective.vitalSigns).not.toContain('170');
    expect(soap.objective.vitalSigns).not.toContain('39');
    expect(soap.objective.vitalSigns).not.toContain('Taquicardia');
    expect(soap.objective.vitalSigns).not.toContain('SpO₂');

    // O relato livre permanece no Subjetivo, sem contaminação do Objetivo
    expect(soap.subjective).toContain('Paciente alega que sentiu febre de 39 ontem');
    expect(soap.formattedMarkdown).toContain('- **Relato do paciente:**');
    expect(soap.formattedMarkdown).toContain('- **Dados importados estruturados:**');
  });

  it('popula sinais vitais exclusivamente a partir de dados estruturados (ContextoPaciente)', () => {
    const store = new InMemoryIDGStore(['dor_toracica']);
    store.initializeCase({
      presentations: ['dor_toracica'],
      importedPatientContext: {
        pas: 170,
        pad: 95,
        fc: 118,
        temperatura: 39.1,
        fr: 22,
        spo2: 97,
      },
      freeTextDescription: 'Investigação em sala de emergência.',
    });

    const evaluation = store.getEvaluation();
    const vitals = evaluation.soap.objective.vitalSigns;

    expect(vitals).toContain('PA 170x95 mmHg');
    expect(vitals).toContain('FC 118 bpm');
    expect(vitals).toContain('Temp 39.1 °C');
    expect(vitals).toContain('FR 22 irpm');
    expect(vitals).toContain('SpO₂ 97%');
  });

  it('mantém dados ausentes estritamente como ausentes (sem inferência silenciosa)', () => {
    const store = new InMemoryIDGStore(['dor_abdominal']);
    store.initializeCase({
      presentations: ['dor_abdominal'],
      importedPatientContext: {
        pas: 130, // apenas PAS, sem PAD
        fc: 80,
      },
    });

    const evaluation = store.getEvaluation();
    const vitals = evaluation.soap.objective.vitalSigns;

    // PAD ausente não é inventada
    expect(vitals).toContain('PAS 130 mmHg (PAD não informada)');
    expect(vitals).not.toContain('x');
    // FR, Temp e SpO2 ausentes não aparecem como normais
    expect(vitals).not.toContain('Temp');
    expect(vitals).not.toContain('FR');
    expect(vitals).not.toContain('SpO₂');

    // Exame físico não avaliado não é assumido como normal
    const exam = evaluation.soap.objective.physicalExam;
    expect(exam).toContain('Palpação abdominal: não avaliada');
    expect(exam).toContain('Distensão abdominal: não avaliada');
    expect(exam).toContain('Toque retal: não realizado');
  });

  it('alerta com triggerMode: "any" dispara com qualquer um dos achados críticos definidos', () => {
    // Teste com alerta_perfuracao_viscera (triggerMode: 'any')
    const storePerfuracao = new InMemoryIDGStore(['dor_abdominal']);
    // Paciente tem abdome em tábua, mas ainda não fez exame de imagem (pneumoperitônio não avaliado)
    storePerfuracao.setFinding('abdome_em_tabua_rigidez', 'presente');

    const evalPerfuracao = storePerfuracao.getEvaluation();
    const alertaPerfuracao = evalPerfuracao.activeSafetyAlerts.find(
      (a) => a.id === 'alerta_perfuracao_viscera',
    );
    expect(alertaPerfuracao).toBeDefined();
    expect(alertaPerfuracao?.severity).toBe('critica');

    // Teste com alerta_cauda_equina_urgente (triggerMode: 'any')
    const storeCauda = new InMemoryIDGStore(['dor_vertebral']);
    // Paciente apresenta anestesia em sela, sem retenção documentada ainda
    storeCauda.setFinding('anestesia_em_sela', 'presente');

    const evalCauda = storeCauda.getEvaluation();
    const alertaCauda = evalCauda.activeSafetyAlerts.find(
      (a) => a.id === 'alerta_cauda_equina_urgente',
    );
    expect(alertaCauda).toBeDefined();
    expect(alertaCauda?.severity).toBe('critica');
  });

  it('alerta com triggerMode: "all" exige todos os achados compostos para disparar', () => {
    // Teste com alerta_disseccao_dor_maxima_pulsos (triggerMode: 'all')
    const storeDisseccao = new InMemoryIDGStore(['dor_toracica']);
    // Apenas dor máxima presente, sem déficit de pulsos/assimetria de PA
    storeDisseccao.setFinding('dor_subita_intensidade_maxima', 'presente');

    let evalDisseccao = storeDisseccao.getEvaluation();
    let alertaDisseccao = evalDisseccao.activeSafetyAlerts.find(
      (a) => a.id === 'alerta_disseccao_dor_maxima_pulsos',
    );
    // Não deve disparar com apenas 1 dos achados requeridos
    expect(alertaDisseccao).toBeUndefined();

    // Ao confirmar assimetria de pulsos/PA, agora sim dispara
    storeDisseccao.setFinding('assimetria_pulsos_ou_pa', 'presente');
    evalDisseccao = storeDisseccao.getEvaluation();
    alertaDisseccao = evalDisseccao.activeSafetyAlerts.find(
      (a) => a.id === 'alerta_disseccao_dor_maxima_pulsos',
    );
    expect(alertaDisseccao).toBeDefined();

    // Teste com alerta_sepse_tempo_dependente (triggerMode: 'all')
    const storeSepse = new InMemoryIDGStore(['febre']);
    storeSepse.setFinding('foco_infeccioso_identificado_ou_suspeito', 'presente');
    let evalSepse = storeSepse.getEvaluation();
    expect(
      evalSepse.activeSafetyAlerts.some((a) => a.id === 'alerta_sepse_tempo_dependente'),
    ).toBe(false);

    storeSepse.setFinding('disfuncao_organica_aguda', 'presente');
    evalSepse = storeSepse.getEvaluation();
    expect(
      evalSepse.activeSafetyAlerts.some((a) => a.id === 'alerta_sepse_tempo_dependente'),
    ).toBe(true);
  });

  it('separa explicitamente no Markdown do SOAP as 5 seções requeridas', () => {
    const store = new InMemoryIDGStore(['dor_toracica']);
    store.initializeCase({
      presentations: ['dor_toracica'],
      freeTextDescription: 'Dor retroesternal em aperto iniciada há 2 horas.',
      importedPatientContext: {
        pas: 140,
        pad: 90,
        fc: 88,
      },
      findings: {
        dor_retroesternal_opressiva: 'present',
      },
    });

    const md = store.getEvaluation().soap.formattedMarkdown;

    // (1) Relato do paciente
    expect(md).toContain('- **Relato do paciente:**');
    // (2) Dados importados estruturados
    expect(md).toContain('- **Dados importados estruturados:**');
    expect(md).toContain('Sinais vitais aferidos: PA 140x90 mmHg, FC 88 bpm');
    // (3) Achados registrados
    expect(md).toContain('- **Achados registrados (exame físico):**');
    // (4) Não avaliados
    expect(md).toContain('- **Não avaliados:**');
    // (5) Interpretações da ferramenta
    expect(md).toContain('- **Interpretação da ferramenta:**');
    expect(md).toContain('*Diferenciais prioritários:*');
    expect(md).toContain('*Graves não excluídos (não deixar passar):*');
    expect(md).toContain('**P — Plano / Conduta**');
  });
});

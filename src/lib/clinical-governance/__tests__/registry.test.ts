import { describe, expect, it } from 'vitest';
import { registry as calculatorRegistry } from '../../calc-engine/registry';
import { IDGKnowledgeRegistry } from '../../idg/knowledge/registry';
import {
  clinicalRuleRegistry,
  evidenceRegistry,
  getEvidenceForRule,
  validateEvidenceAssociations,
} from '../registry';

describe('Governança científica e rastreabilidade clínica', () => {
  it('não permite regras clínicas sem associação ou com evidências inexistentes', () => {
    expect(validateEvidenceAssociations()).toEqual([]);
    expect(Object.values(clinicalRuleRegistry).every((rule) => rule.statusRevisao === 'pendente_revisao')).toBe(true);

    const errors = validateEvidenceAssociations(
      {
        regra_sem_evidencia: {
          id: 'regra_sem_evidencia',
          nome: 'Regra sem evidência',
          tipo: 'recomendacao',
          criticidade: 'alta',
          evidenciaIds: [],
          statusRevisao: 'pendente_revisao',
          contextoClinico: 'Teste unitário',
          limitacoes: [],
          dataRevisao: '2026-12-16',
          versao: '1',
        },
        regra_inexistente: {
          id: 'regra_inexistente',
          nome: 'Regra inexistente',
          tipo: 'recomendacao',
          criticidade: 'alta',
          evidenciaIds: ['evidencia_nao_cadastrada'],
          statusRevisao: 'evidencia_insuficiente',
          contextoClinico: 'Teste unitário',
          limitacoes: [],
          dataRevisao: '2026-12-16',
          versao: '1',
        },
      },
      evidenceRegistry,
    );

    expect(errors).toContain('Regra "regra_sem_evidencia" não possui evidência associada.');
    expect(errors).toContain(
      'Regra "regra_inexistente" referencia evidência inexistente "evidencia_nao_cadastrada".',
    );
    const missingReviewTrail = validateEvidenceAssociations({
      regra_sem_trilha: {
        id: 'regra_sem_trilha',
        nome: 'Regra sem trilha de revisão',
        tipo: 'recomendacao',
        criticidade: 'alta',
        evidenciaIds: ['news2-rcp'],
        statusRevisao: 'revisado',
        contextoClinico: 'Teste unitário',
        limitacoes: [],
        dataCadastro: '2026-12-16',
        versao: '1',
      },
    });
    expect(missingReviewTrail).toContain('Regra "regra_sem_trilha" está marcada como revisada sem data e revisor registrados.');
  });

  it('resolve corretamente as evidências de regras críticas existentes', () => {
    expect(getEvidenceForRule('news2').map((record) => record.id)).toContain('news2-rcp');
    expect(getEvidenceForRule('sofa-2').map((record) => record.id)).toContain('sofa-2-consenso');
    expect(
      getEvidenceForRule('alerta_disseccao_dor_maxima_pulsos').map((record) => record.id),
    ).toContain('aha-aacc-aorta-2022');

    expect(clinicalRuleRegistry.news2.criticidade).toBe('critica');
    expect(clinicalRuleRegistry.news2.statusRevisao).toBe('pendente_revisao');
  });

  it('associa metadados das calculadoras a registros do catálogo', () => {
    for (const calculatorId of ['news2', 'qsofa', 'sofa-2', 'ciwa-ar']) {
      const calculator = calculatorRegistry.find((item) => item.id === calculatorId);
      expect(calculator).toBeDefined();
      expect(calculator?.evidenciaIds?.length).toBeGreaterThan(0);
      for (const evidenceId of calculator?.evidenciaIds ?? []) {
        expect(evidenceRegistry[evidenceId]).toBeDefined();
      }
    }
  });

  it('associa alertas críticos da IDG a evidências cadastradas', () => {
    const alertIds = [
      'alerta_disseccao_dor_maxima_pulsos',
      'alerta_isquemia_mesenterica_lactato',
      'alerta_sepse_tempo_dependente',
    ];

    for (const alertId of alertIds) {
      const alert = IDGKnowledgeRegistry.getAllAlerts().find((item) => item.id === alertId);
      expect(alert).toBeDefined();
      expect(alert?.evidenciaIds?.length).toBeGreaterThan(0);
      for (const evidenceId of alert?.evidenciaIds ?? []) {
        expect(evidenceRegistry[evidenceId]).toBeDefined();
      }
    }
  });

  it('cadastra CIWA-Ar e raciocínio bayesiano como pendentes de revisão, sem alegar aprovação', () => {
    for (const ruleId of ['ciwa-ar', 'idg-raciocinio-bayesiano']) {
      const rule = clinicalRuleRegistry[ruleId];

      expect(rule).toBeDefined();
      expect(rule?.statusRevisao).toBe('pendente_revisao');
      expect(rule?.revisor).toBeUndefined();
      expect(getEvidenceForRule(ruleId).length).toBeGreaterThan(0);
    }
  });

  it('não trata ausência de revisão como evidência de incorreção', () => {
    expect(clinicalRuleRegistry.news2.statusRevisao).not.toBe('evidencia_insuficiente');

    const pendingRule = {
      id: 'regra_pendente',
      nome: 'Regra pendente',
      tipo: 'recomendacao' as const,
      criticidade: 'alta' as const,
      evidenciaIds: ['news2-rcp'],
      statusRevisao: 'pendente_revisao' as const,
      contextoClinico: 'Exemplo de revisão pendente',
      limitacoes: [],
      dataRevisao: '2026-12-16',
      versao: '1',
    };

    expect(pendingRule.statusRevisao).toBe('pendente_revisao');
    expect(getEvidenceForRule('news2')).not.toHaveLength(0);
  });
});

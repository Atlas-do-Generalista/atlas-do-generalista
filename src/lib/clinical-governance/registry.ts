import type {
  RegistroEvidencia,
  RegistroRegraClinica,
  StatusRevisaoCientifica,
} from './types';

export const evidenceRegistry: Readonly<Record<string, RegistroEvidencia>> = {
  'news2-rcp': {
    id: 'news2-rcp',
    nome: 'National Early Warning Score 2',
    referenciaBibliografica:
      'Royal College of Physicians — National Early Warning Score (NEWS) 2',
    url: 'https://www.rcplondon.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf',
    populacaoValidacao:
      'Adultos com doença aguda; aplicabilidade condicionada aos protocolos locais.',
    contextoClinico: 'Detecção de deterioração clínica e estratificação de urgência.',
    limitacoes: [
      'A implementação usa NEWS2 Scale 1.',
      'Não substitui avaliação clínica individualizada.',
    ],
    dataCadastro: '2026-12-16',
    versao: 'NEWS2',
  },
  'sepsis-3-qsofa': {
    id: 'sepsis-3-qsofa',
    nome: 'Consensus de Sepse-3 / qSOFA',
    referenciaBibliografica:
      'Singer M, et al. The Third International Consensus Definitions for Sepsis and Septic Shock (Sepsis-3). JAMA. 2016;315(8):801-810.',
    doi: '10.1001/jama.2016.0287',
    url: 'https://doi.org/10.1001/jama.2016.0287',
    populacaoValidacao:
      'Adultos com suspeita ou confirmação de infecção fora da unidade de terapia intensiva.',
    contextoClinico:
      'Diagnóstico e triagem inicial de sepse; não usar o qSOFA isoladamente.',
    limitacoes: [
      'qSOFA isolado tem sensibilidade limitada.',
      'Não substitui SOFA completo ou reavaliação clínica seriada.',
    ],
    dataCadastro: '2026-12-16',
    versao: 'Sepsis-3 2016',
  },
  'sofa-2-consenso': {
    id: 'sofa-2-consenso',
    nome: 'SOFA-2',
    referenciaBibliografica:
      'Ranzani OT, et al. Development and Validation of SOFA-2. JAMA. 2025;333(10):869-880.',
    doi: '10.1001/jama.2025.20516',
    url: 'https://doi.org/10.1001/jama.2025.20516',
    populacaoValidacao:
      'Adultos criticamente enfermos, especialmente em unidades de terapia intensiva.',
    contextoClinico:
      'Avaliação de disfunção orgânica aguda em contexto crítico.',
    limitacoes: [
      'Não deve ser tratado como escore pediátrico.',
      'Validade fora da UTI ainda não estabelecida pelo estudo de desenvolvimento.',
    ],
    dataCadastro: '2026-12-16',
    versao: 'SOFA-2 consensual 2025',
  },
  'aha-aacc-aorta-2022': {
    id: 'aha-aacc-aorta-2022',
    nome: 'Diretrizes de dissecção aguda de aorta',
    referenciaBibliografica: 'AHA/ACC Aortic Guidelines 2022 / Protocolo ADD-RS.',
    populacaoValidacao:
      'Pacientes adultos com suspeita de síndrome aórtica aguda.',
    contextoClinico:
      'Dor torácica súbita, início em pico instantâneo e possível comprometimento vascular.',
    limitacoes: [
      'Aplicação exigente de julgamento clínico e confirmação por imagem.',
      'Achados negativos isolados não excluem dissecção.',
    ],
    dataCadastro: '2026-12-16',
    versao: 'AHA/ACC 2022',
  },
  'wses-mesenteric-2022': {
    id: 'wses-mesenteric-2022',
    nome: 'Diretrizes de isquemia mesentérica aguda',
    referenciaBibliografica:
      'WSES Mesenteric Ischemia Guidelines 2022 / Princípio de Segurança Diagnóstica IDG.',
    populacaoValidacao:
      'Pacientes adultos com suspeita de isquemia mesentérica aguda.',
    contextoClinico:
      'Dor desproporcional ao exame físico ou fator embólico associado.',
    limitacoes: [
      'Lactato normal não exclui a condição na fase inicial.',
      'Exige confirmação por AngioTC ou achado cirúrgico/vascular.',
    ],
    dataCadastro: '2026-12-16',
    versao: 'WSES 2022',
  },
  'ssc-sepsis-2021': {
    id: 'ssc-sepsis-2021',
    nome: 'Surviving Sepsis Campaign',
    referenciaBibliografica:
      'Evans L, et al. Surviving Sepsis Campaign: International Guidelines for Management of Sepsis and Septic Shock 2021.',
    populacaoValidacao:
      'Adultos com sepse ou choque séptico em ambiente agudo.',
    contextoClinico:
      'Infecção com disfunção orgânica, choque ou risco imediato de deterioração.',
    limitacoes: [
      'Protocolos locais devem governar doses e recursos.',
      'Não substitui reavaliação serial e julgamento clínico.',
    ],
    dataCadastro: '2026-12-16',
    versao: 'SSC 2021',
  },
};

export const clinicalRuleRegistry: Readonly<Record<string, RegistroRegraClinica>> = {
  news2: {
    id: 'news2',
    nome: 'NEWS2',
    tipo: 'criterio_gravidade',
    criticidade: 'critica',
    evidenciaIds: ['news2-rcp'],
    statusRevisao: 'pendente_revisao',
    contextoClinico: 'Deterioração clínica em adultos.',
    limitacoes: ['Escala 1 nesta implementação.'],
    dataCadastro: '2026-12-16',
    versao: 'NEWS2',
  },
  qsofa: {
    id: 'qsofa',
    nome: 'qSOFA',
    tipo: 'criterio_gravidade',
    criticidade: 'alta',
    evidenciaIds: ['sepsis-3-qsofa'],
    statusRevisao: 'pendente_revisao',
    contextoClinico: 'Triagem de provável sepse em adultos.',
    limitacoes: ['Não deve ser usado isoladamente para excluir sepse.'],
    dataCadastro: '2026-12-16',
    versao: 'Sepsis-3 2016',
  },
  'sofa-2': {
    id: 'sofa-2',
    nome: 'SOFA-2',
    tipo: 'criterio_gravidade',
    evidenciaIds: ['sofa-2-consenso'],
    statusRevisao: 'pendente_revisao',
    criticidade: 'critica',
    contextoClinico: 'Disfunção orgânica aguda em adultos criticamente enfermos.',
    limitacoes: ['Uso fora da UTI não é plenamente validado.'],
    dataCadastro: '2026-12-16',
    versao: 'SOFA-2 consensual 2025',
  },
  alerta_disseccao_dor_maxima_pulsos: {
    id: 'alerta_disseccao_dor_maxima_pulsos',
    nome: 'Alerta vermelho de dissecção aguda de aorta',
    tipo: 'alerta_emergencia',
    criticidade: 'critica',
    evidenciaIds: ['aha-aacc-aorta-2022'],
    statusRevisao: 'pendente_revisao',
    contextoClinico: 'Dor torácica súbita com assimetria vascular.',
    limitacoes: ['Alerta não substitui exame diagnóstico.'],
    dataCadastro: '2026-12-16',
    versao: 'AHA/ACC 2022',
  },
  alerta_isquemia_mesenterica_lactato: {
    id: 'alerta_isquemia_mesenterica_lactato',
    nome: 'Alerta cognitivo de isquemia mesentérica',
    tipo: 'alerta_emergencia',
    criticidade: 'critica',
    evidenciaIds: ['wses-mesenteric-2022'],
    statusRevisao: 'pendente_revisao',
    contextoClinico: 'Dor desproporcional ao exame físico.',
    limitacoes: ['Lactato normal não exclui isquemia inicial.'],
    dataCadastro: '2026-12-16',
    versao: 'WSES 2022',
  },
  alerta_sepse_tempo_dependente: {
    id: 'alerta_sepse_tempo_dependente',
    nome: 'Alerta de sepse tempo-dependente',
    tipo: 'alerta_emergencia',
    criticidade: 'critica',
    evidenciaIds: ['ssc-sepsis-2021', 'sepsis-3-qsofa'],
    statusRevisao: 'pendente_revisao',
    contextoClinico: 'Infecção suspeita com disfunção orgânica ou choque.',
    limitacoes: ['O protocolo local prevalece sobre doses e sequência operacional.'],
    dataCadastro: '2026-12-16',
    versao: 'SSC 2021 / Sepsis-3',
  },
};

export function getEvidenceById(id: string): RegistroEvidencia | undefined {
  return evidenceRegistry[id];
}

export function getClinicalRuleById(id: string): RegistroRegraClinica | undefined {
  return clinicalRuleRegistry[id];
}

export function getEvidenceForRule(id: string): RegistroEvidencia[] {
  const rule = getClinicalRuleById(id);
  if (!rule) return [];
  return rule.evidenciaIds
    .map((evidenceId) => getEvidenceById(evidenceId))
    .filter((record): record is RegistroEvidencia => record !== undefined);
}

export function validateEvidenceAssociations(
  rules: Readonly<Record<string, RegistroRegraClinica>> = clinicalRuleRegistry,
  evidence: Readonly<Record<string, RegistroEvidencia>> = evidenceRegistry,
): readonly string[] {
  const errors: string[] = [];
  for (const rule of Object.values(rules)) {
    if (rule.evidenciaIds.length === 0) {
      errors.push(`Regra "${rule.id}" não possui evidência associada.`);
    }
    for (const evidenceId of rule.evidenciaIds) {
      if (!evidence[evidenceId]) {
        errors.push(`Regra "${rule.id}" referencia evidência inexistente "${evidenceId}".`);
      }
    }
    if (rule.statusRevisao === 'revisado' && (!rule.dataRevisao || !rule.revisor)) {
      errors.push(`Regra "${rule.id}" está marcada como revisada sem data e revisor registrados.`);
    }
  }
  return errors;
}

export function isReviewStatus(
  status: StatusRevisaoCientifica,
  ruleId: string,
): boolean {
  const rule = getClinicalRuleById(ruleId);
  return rule?.statusRevisao === status;
}

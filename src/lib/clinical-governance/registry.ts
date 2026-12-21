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
    nome: 'Consensus de Sepse-3 (referência histórica do qSOFA)',
    referenciaBibliografica:
      'Singer M, et al. The Third International Consensus Definitions for Sepsis and Septic Shock (Sepsis-3). JAMA. 2016;315(8):801-810.',
    doi: '10.1001/jama.2016.0287',
    url: 'https://doi.org/10.1001/jama.2016.0287',
    populacaoValidacao:
      'Adultos com suspeita ou confirmação de infecção fora da unidade de terapia intensiva.',
    contextoClinico:
      'Referência histórica e científica. O qSOFA NÃO integra mais o catálogo operacional do Atlas; a Surviving Sepsis Campaign 2026 recomenda NEWS/NEWS2, MEWS ou SIRS em preferência ao qSOFA como ferramenta isolada de rastreamento.',
    limitacoes: [
      'qSOFA isolado tem sensibilidade limitada.',
      'Não substitui SOFA completo ou reavaliação clínica seriada.',
      'Ferramenta removida do produto em 2026; mantida apenas como registro histórico.',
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
  'ciwa-ar-sullivan-1989': {
    id: 'ciwa-ar-sullivan-1989',
    nome: 'CIWA-Ar',
    referenciaBibliografica:
      'Sullivan JT, Sykora K, Schneiderman J, Naranjo CA, Sellers EM. Assessment of alcohol withdrawal: the revised clinical institute withdrawal assessment for alcohol scale (CIWA-Ar). Br J Addict. 1989;84(11):1353-1357.',
    doi: '10.1111/j.1360-0443.1989.tb00737.x',
    url: 'https://doi.org/10.1111/j.1360-0443.1989.tb00737.x',
    populacaoValidacao:
      'Adultos com síndrome de abstinência alcoólica capazes de participar de avaliação clínica.',
    contextoClinico:
      'Monitorização da gravidade da abstinência alcoólica e apoio a terapia guiada por sintomas.',
    limitacoes: [
      'Depende de respostas subjetivas e observação clínica.',
      'Não é válida em pacientes sedados, com delirium, rebaixamento de consciência, ventilação mecânica ou impossibilidade de comunicação.',
      'Uma pontuação baixa em paciente não avaliável não exclui abstinência grave.',
      'Não substitui avaliação clínica nem diagnóstico.',
    ],
    dataCadastro: '2026-12-19',
    versao: 'CIWA-Ar 1989',
  },
  'asam-alcohol-withdrawal-2020': {
    id: 'asam-alcohol-withdrawal-2020',
    nome: 'ASAM Clinical Practice Guideline on Alcohol Withdrawal Management',
    referenciaBibliografica:
      'The ASAM Clinical Practice Guideline on Alcohol Withdrawal Management. J Addict Med. 2020;14(3S Suppl 1):1-72.',
    doi: '10.1097/ADM.0000000000000668',
    url: 'https://doi.org/10.1097/ADM.0000000000000668',
    populacaoValidacao:
      'Adultos com síndrome de abstinência alcoólica em diferentes níveis de cuidado.',
    contextoClinico:
      'Avaliação, monitorização e manejo da abstinência alcoólica; orienta quando escalas guiadas por sintomas são apropriadas.',
    limitacoes: [
      'Recomendações devem ser adaptadas ao contexto institucional e à disponibilidade de recursos.',
      'Não substitui julgamento clínico individualizado.',
    ],
    dataCadastro: '2026-12-19',
    versao: 'ASAM 2020',
  },
  'idg-bayes-metodologia': {
    id: 'idg-bayes-metodologia',
    nome: 'Raciocínio bayesiano diagnóstico',
    referenciaBibliografica:
      "Richardson WS, Wilson MC, Guyatt GH, Cook DJ, Nishikawa J. Users' guides to the medical literature: XV. How to use an article about disease probability for differential diagnosis. JAMA. 1999;281(13):1214-1219.",
    doi: '10.1001/jama.281.13.1214',
    url: 'https://doi.org/10.1001/jama.281.13.1214',
    populacaoValidacao:
      'Método geral de raciocínio diagnóstico; não é uma escala clínica de população específica.',
    contextoClinico:
      'Transformação entre probabilidade e odds, uso de razões de verossimilhança e limites da interpretação probabilística.',
    limitacoes: [
      'A validade depende da qualidade e da aplicabilidade das razões de verossimilhança às quais o método é aplicado.',
      'Probabilidade pós-teste não é um diagnóstico e não dispensa avaliação clínica.',
    ],
    dataCadastro: '2026-12-19',
    versao: 'JAMA Users’ Guides 1999',
  },
  'acls-2020': {
    id: 'acls-2020',
    nome: 'AHA Guidelines for CPR and Emergency Cardiovascular Care',
    referenciaBibliografica:
      'Panchal AR, et al. Part 3: Adult Basic and Advanced Life Support: 2020 AHA Guidelines for CPR and ECC. Circulation. 2020;142(16_suppl_2):S366-S468.',
    doi: '10.1161/CIR.0000000000000916',
    url: 'https://doi.org/10.1161/CIR.0000000000000916',
    populacaoValidacao: 'Adultos em parada cardiorrespiratória e emergências cardiovasculares.',
    contextoClinico: 'Suporte básico e avançado de vida, incluindo via aérea e ressuscitação.',
    limitacoes: ['Protocolos locais e disponibilidade de recursos devem orientar a execução.'],
    dataCadastro: '2026-12-20',
    versao: 'AHA 2020',
  },
  'esc-syncope-2018': {
    id: 'esc-syncope-2018',
    nome: 'Diretriz ESC de síncope',
    referenciaBibliografica:
      'Brignole M, et al. 2018 ESC Guidelines for the diagnosis and management of syncope. Eur Heart J. 2018;39(21):1883-1948.',
    doi: '10.1093/eurheartj/ehy037',
    url: 'https://doi.org/10.1093/eurheartj/ehy037',
    populacaoValidacao: 'Adultos com síncope ou perda transitória da consciência.',
    contextoClinico: 'Estratificação de risco, diagnóstico e manejo da síncope.',
    limitacoes: ['Estratificação de risco deve ser aplicada por clínico; não substitui monitorização.'],
    dataCadastro: '2026-12-20',
    versao: 'ESC 2018',
  },
  'esc-va-2022': {
    id: 'esc-va-2022',
    nome: 'Diretriz ESC de arritmias ventriculares',
    referenciaBibliografica:
      'Zeppenfeld K, et al. 2022 ESC Guidelines for the management of patients with ventricular arrhythmias and the prevention of sudden cardiac death. Eur Heart J. 2022;43(40):3997-4126.',
    doi: '10.1093/eurheartj/ehac262',
    url: 'https://doi.org/10.1093/eurheartj/ehac262',
    populacaoValidacao: 'Pacientes com arritmias ventriculares ou risco de morte súbita.',
    contextoClinico: 'Avaliação de taquicardia ventricular, pre-excitação e prevenção de morte súbita.',
    limitacoes: ['Decisões de desfibrilação e ablação dependem de avaliação especializada.'],
    dataCadastro: '2026-12-20',
    versao: 'ESC 2022',
  },
  'esc-svt-2019': {
    id: 'esc-svt-2019',
    nome: 'Diretriz ESC de taquicardia supraventricular',
    referenciaBibliografica:
      'Brugada J, et al. 2019 ESC Guidelines for the management of patients with supraventricular tachycardia. Eur Heart J. 2020;41(5):655-720.',
    doi: '10.1093/eurheartj/ehz467',
    url: 'https://doi.org/10.1093/eurheartj/ehz467',
    populacaoValidacao: 'Pacientes adultos com taquicardia supraventricular.',
    contextoClinico: 'Diagnóstico e tratamento das taquicardias supraventriculares.',
    limitacoes: ['Manejo depende de estabilidade hemodinâmica e contexto clínico.'],
    dataCadastro: '2026-12-20',
    versao: 'ESC 2019',
  },
  'esc-af-2020': {
    id: 'esc-af-2020',
    nome: 'Diretriz ESC de fibrilação atrial',
    referenciaBibliografica:
      'Hindricks G, et al. 2020 ESC Guidelines for the diagnosis and management of atrial fibrillation. Eur Heart J. 2021;42(5):373-498.',
    doi: '10.1093/eurheartj/ehaa612',
    url: 'https://doi.org/10.1093/eurheartj/ehaa612',
    populacaoValidacao: 'Adultos com fibrilação atrial ou suspeita.',
    contextoClinico: 'Diagnóstico, controle de frequência/ritmo e anticoagulação na FA.',
    limitacoes: ['Risco tromboembólico e anticoagulação exigem avaliação individual.'],
    dataCadastro: '2026-12-20',
    versao: 'ESC 2020',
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
  'ciwa-ar': {
    id: 'ciwa-ar',
    nome: 'CIWA-Ar',
    tipo: 'criterio_gravidade',
    criticidade: 'alta',
    evidenciaIds: ['ciwa-ar-sullivan-1989', 'asam-alcohol-withdrawal-2020'],
    statusRevisao: 'pendente_revisao',
    contextoClinico: 'Gravidade da abstinência alcoólica em adultos avaliáveis.',
    limitacoes: [
      'Não interpretar em paciente sedado, com delirium, rebaixamento de consciência, ventilação mecânica ou impossibilidade de comunicação.',
      'Pontuação baixa não exclui abstinência grave em paciente não avaliável.',
      'Protocolos institucionais definem pontos de corte e tratamento.',
    ],
    dataCadastro: '2026-12-19',
    versao: 'CIWA-Ar 1989',
  },
  'idg-raciocinio-bayesiano': {
    id: 'idg-raciocinio-bayesiano',
    nome: 'IDG — raciocínio bayesiano',
    tipo: 'calculo',
    criticidade: 'alta',
    evidenciaIds: ['idg-bayes-metodologia'],
    statusRevisao: 'pendente_revisao',
    contextoClinico:
      'Estimativa condicional de probabilidade diagnóstica a partir de razões de verossimilhança documentadas.',
    limitacoes: [
      'Só calcula probabilidade pós-teste com probabilidade pré-teste individual explícita e justificada.',
      'Não combina razões de verossimilhança sem independência condicional demonstrada.',
      'Probabilidade baixa não afasta doença potencialmente grave.',
      'Não substitui avaliação clínica nem confirmação diagnóstica.',
    ],
    dataCadastro: '2026-12-19',
    versao: 'IDG bayesiana 2026',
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

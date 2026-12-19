import type {
  Calculadora,
  ContextoPaciente,
  DetalheCalculo,
  ResultadoCalculadora,
} from '../types';

const itens = [
  ['ciwa_nausea', 'Náuseas/vômitos', 7],
  ['ciwa_tremor', 'Tremor', 7],
  ['ciwa_sudorese', 'Sudorese paroxística', 7],
  ['ciwa_ansiedade', 'Ansiedade', 7],
  ['ciwa_agitacao', 'Agitação', 7],
  ['ciwa_tatil', 'Alterações táteis', 7],
  ['ciwa_auditiva', 'Alterações auditivas', 7],
  ['ciwa_visual', 'Alterações visuais', 7],
  ['ciwa_cefaleia', 'Cefaleia/sensação de pressão na cabeça', 7],
  ['ciwa_orientacao', 'Orientação/obnubilação do sensório', 4],
] as const;

export type CiwaAplicabilidade =
  | 'aplicavel'
  | 'aplicavel_com_limitacoes'
  | 'nao_aplicavel'
  | 'desconhecida';

export interface CiwaAvaliacaoAplicabilidade {
  status: CiwaAplicabilidade;
  rotulo: string;
  motivos: string[];
  orientacao: string;
}

const FATORES_INVALIDANTES = [
  ['ciwa_sedacao_farmacologica', 'Sedação farmacológica'],
  ['ciwa_delirium', 'Delirium'],
  ['ciwa_alteracao_consciencia', 'Alteração do nível de consciência'],
  ['ciwa_ventilacao_mecanica', 'Ventilação mecânica'],
  ['ciwa_impossibilidade_comunicacao', 'Impossibilidade de comunicação'],
] as const;

const FATORES_LIMITANTES = [
  ['ciwa_barreira_linguistica_cognitiva', 'Barreira linguística ou cognitiva'],
  ['ciwa_outro_impedimento', 'Outro fator que impede avaliação confiável'],
] as const;

const ROTULOS_APLICABILIDADE: Record<CiwaAplicabilidade, string> = {
  aplicavel: 'aplicável',
  aplicavel_com_limitacoes: 'aplicável com limitações',
  nao_aplicavel: 'não aplicável',
  desconhecida: 'aplicabilidade desconhecida',
};

const ORIENTACAO_GERAL =
  'Realize avaliação clínica direta (estado mental, sinais vitais, sinais de delirium tremens, convulsões e outras causas de alteração do sensório) e siga o protocolo institucional. Não use a pontuação do CIWA-Ar para excluir abstinência alcoólica grave.';

function classificarFatores(
  fatores: ReadonlyArray<readonly [campo: string, rotulo: string]>,
  dados: ContextoPaciente,
): { presentes: string[]; naoAvaliados: string[] } {
  const presentes: string[] = [];
  const naoAvaliados: string[] = [];

  for (const [campo, rotulo] of fatores) {
    const valor = dados[campo];
    if (valor === true) presentes.push(rotulo);
    else if (valor !== false) naoAvaliados.push(rotulo);
  }

  return { presentes, naoAvaliados };
}

/**
 * Avalia se o CIWA-Ar pode ser interpretado com segurança.
 *
 * Regras explícitas:
 * - Qualquer fator invalidante presente (sedação, delirium, rebaixamento de
 *   consciência, ventilação mecânica, impossibilidade de comunicação) ou
 *   incapacidade declarada de responder → NÃO aplicável.
 * - Capacidade não confirmada, ou fatores invalidantes não avaliados → DESCONHECIDA.
 * - Capacidade preservada, nenhum fator invalidante e barreira linguística/
 *   cognitiva ou outro impedimento → APLICÁVEL COM LIMITAÇÕES.
 * - Capacidade preservada e todos os fatores explicitamente afastados → APLICÁVEL.
 *
 * Não há inferência automática a partir de GCS, RASS ou outros campos: a
 * avaliação precisa ser explícita para não converter ausência de dado em normalidade.
 */
export function avaliarAplicabilidadeCiwa(dados: ContextoPaciente): CiwaAvaliacaoAplicabilidade {
  const capacidade = dados.ciwa_capacidade_responder;
  const invalidantes = classificarFatores(FATORES_INVALIDANTES, dados);
  const limitantes = classificarFatores(FATORES_LIMITANTES, dados);

  const motivosInvalidantes = [
    ...(capacidade === 'nao' ? ['Paciente declarado incapaz de responder'] : []),
    ...invalidantes.presentes,
  ];

  if (motivosInvalidantes.length > 0) {
    return {
      status: 'nao_aplicavel',
      rotulo: ROTULOS_APLICABILIDADE.nao_aplicavel,
      motivos: motivosInvalidantes,
      orientacao: ORIENTACAO_GERAL,
    };
  }

  if (capacidade !== 'sim') {
    return {
      status: 'desconhecida',
      rotulo: ROTULOS_APLICABILIDADE.desconhecida,
      motivos: [
        'Capacidade de resposta não confirmada como preservada',
        ...(invalidantes.naoAvaliados.length > 0
          ? [`Fatores invalidantes não avaliados: ${invalidantes.naoAvaliados.join(', ')}`]
          : []),
      ],
      orientacao: ORIENTACAO_GERAL,
    };
  }

  if (invalidantes.naoAvaliados.length > 0) {
    return {
      status: 'desconhecida',
      rotulo: ROTULOS_APLICABILIDADE.desconhecida,
      motivos: [`Fatores invalidantes não avaliados: ${invalidantes.naoAvaliados.join(', ')}`],
      orientacao: ORIENTACAO_GERAL,
    };
  }

  if (limitantes.presentes.length > 0) {
    return {
      status: 'aplicavel_com_limitacoes',
      rotulo: ROTULOS_APLICABILIDADE.aplicavel_com_limitacoes,
      motivos: limitantes.presentes,
      orientacao:
        'Interprete a pontuação com cautela: a escala pode subestimar a gravidade. Correlacione com exame clínico e protocolo institucional.',
    };
  }

  if (limitantes.naoAvaliados.length > 0) {
    return {
      status: 'desconhecida',
      rotulo: ROTULOS_APLICABILIDADE.desconhecida,
      motivos: [`Fatores limitantes não avaliados: ${limitantes.naoAvaliados.join(', ')}`],
      orientacao: ORIENTACAO_GERAL,
    };
  }

  return {
    status: 'aplicavel',
    rotulo: ROTULOS_APLICABILIDADE.aplicavel,
    motivos: [],
    orientacao: 'Escala aplicável; interprete junto ao exame clínico e ao protocolo institucional.',
  };
}

function classificarPorEscore(valor: number): {
  gravidade: string;
  nivel: 'normal' | 'atencao' | 'alerta' | 'critico';
} {
  if (valor >= 21) return { gravidade: 'grave', nivel: 'critico' };
  if (valor >= 16) return { gravidade: 'moderada', nivel: 'alerta' };
  if (valor >= 10) return { gravidade: 'leve', nivel: 'atencao' };
  return { gravidade: 'muito leve', nivel: 'normal' };
}

function validarCiwa(dados: ContextoPaciente): string[] {
  const erros: string[] = [];

  for (const [campo, , max] of itens) {
    const valor = dados[campo];
    if (typeof valor !== 'number' || !Number.isInteger(valor) || valor < 0 || valor > max) {
      erros.push(`${campo} deve estar entre 0 e ${max}.`);
    }
  }

  const capacidade = dados.ciwa_capacidade_responder;
  if (
    capacidade !== undefined &&
    capacidade !== 'sim' &&
    capacidade !== 'nao' &&
    capacidade !== 'desconhecido'
  ) {
    erros.push('ciwa_capacidade_responder deve ser "sim", "nao" ou "desconhecido".');
  }

  for (const [campo] of [...FATORES_INVALIDANTES, ...FATORES_LIMITANTES]) {
    const valor = dados[campo];
    if (valor !== undefined && typeof valor !== 'boolean') {
      erros.push(`${campo} deve ser booleano (true/false) quando informado.`);
    }
  }

  return erros;
}

export const ciwaAr: Calculadora = {
  id: 'ciwa-ar',
  nome: 'CIWA-Ar',
  categoria: 'avaliacoes neurologicas e especificas',
  tipoMetrica: 'escore',
  dominioClinico: 'especificas',
  evidenciaIds: ['ciwa-ar-sullivan-1989', 'asam-alcohol-withdrawal-2020'],
  statusRevisao: 'pendente_revisao',
  criticidadeRegra: 'alta',
  entradas: itens.map(([campo]) => campo),
  calcular: (dados: ContextoPaciente): ResultadoCalculadora => {
    const problemas = validarCiwa(dados);
    if (problemas.length > 0) {
      throw new Error(problemas.join(' '));
    }

    const aplicabilidade = avaliarAplicabilidadeCiwa(dados);
    const detalhes: DetalheCalculo[] = itens.map(([campo, descricao]) => ({
      campo,
      valor: dados[campo],
      pontos: dados[campo] as number,
      descricao,
    }));
    const valor = detalhes.reduce((total, item) => total + (item.pontos ?? 0), 0);
    const classificacao = classificarPorEscore(valor);

    let nivelGravidade = classificacao.nivel;
    let resumo: string;

    if (aplicabilidade.status === 'nao_aplicavel' || aplicabilidade.status === 'desconhecida') {
      nivelGravidade = 'atencao';
      resumo = `CIWA-Ar ${valor} (NÃO INTERPRETÁVEL: ${aplicabilidade.rotulo}). ${aplicabilidade.motivos.join('; ')}. A pontuação não exclui abstinência grave.`;
    } else if (aplicabilidade.status === 'aplicavel_com_limitacoes') {
      if (classificacao.nivel === 'normal') nivelGravidade = 'atencao';
      resumo = valor < 10
        ? `CIWA-Ar ${valor} com limitações de aplicabilidade (${aplicabilidade.motivos.join('; ')}). Pontuação baixa NÃO exclui abstinência.`
        : `CIWA-Ar ${valor} — abstinência ${classificacao.gravidade} (interpretação limitada: ${aplicabilidade.motivos.join('; ')}).`;
    } else {
      resumo = `CIWA-Ar ${valor} — abstinência ${classificacao.gravidade}`;
    }

    const detalheAplicabilidade: DetalheCalculo = {
      campo: 'ciwa_aplicabilidade',
      valor: aplicabilidade.status,
      descricao: `Aplicabilidade: ${aplicabilidade.rotulo}${
        aplicabilidade.motivos.length > 0 ? ` (${aplicabilidade.motivos.join('; ')})` : ''
      }`,
    };

    return {
      valor,
      unidade: 'pontos',
      resumo,
      nivelGravidade,
      detalhamento: [detalheAplicabilidade, ...detalhes],
      avisos: [
        'CIWA-Ar é uma escala de monitorização da síndrome de abstinência alcoólica e deve ser interpretada junto do exame clínico.',
        `Aplicabilidade da escala: ${aplicabilidade.rotulo}${
          aplicabilidade.motivos.length > 0 ? ` (${aplicabilidade.motivos.join('; ')})` : ''
        }.`,
        aplicabilidade.orientacao,
      ],
    };
  },
  interpretar: (resultado) => {
    const v = Number(resultado.valor);
    const aplicabilidade = resultado.detalhamento?.find((item) => item.campo === 'ciwa_aplicabilidade');
    const status = typeof aplicabilidade?.valor === 'string' ? aplicabilidade.valor : 'desconhecida';
    const contextoAplicabilidade = aplicabilidade?.descricao ?? 'Aplicabilidade não avaliada';

    if (status === 'nao_aplicavel' || status === 'desconhecida') {
      return `CIWA-Ar: ${v} pontos registrados, mas NÃO interpretáveis (${contextoAplicabilidade}). Não classifique como abstinência ausente ou leve; realize avaliação clínica direta e siga o protocolo institucional.`;
    }

    if (status === 'aplicavel_com_limitacoes') {
      const classificacao = classificarPorEscore(v);
      if (v < 10) {
        return `CIWA-Ar: ${v} pontos (pontuação baixa com interpretação limitada; ${contextoAplicabilidade}). A pontuação NÃO exclui abstinência grave e não deve ser usada isoladamente.`;
      }
      return `CIWA-Ar: ${v} pontos (abstinência ${classificacao.gravidade} com interpretação limitada; ${contextoAplicabilidade}). A pontuação não deve ser usada isoladamente para excluir abstinência grave.`;
    }

    if (v >= 21) {
      return `CIWA-Ar: ${v} pontos (Abstinência alcoólica grave — alto risco de complicações graves [delirium tremens e convulsões]; indicado tratamento farmacológico intensivo com benzodiazepínicos e vigilância contínua).`;
    }
    if (v >= 16) {
      return `CIWA-Ar: ${v} pontos (Abstinência alcoólica moderada — indicação clássica de início de terapia farmacológica com benzodiazepínicos guiada por sintomas).`;
    }
    if (v >= 10) {
      return `CIWA-Ar: ${v} pontos (Abstinência alcoólica leve — monitorização frequente dos sinais vitais e sintomas; considerar suporte conforme protocolo local).`;
    }
    return `CIWA-Ar: ${v} pontos (Abstinência alcoólica muito leve / ausente — manter reavaliação periódica).`;
  },
  populacaoAlvo:
    'Adultos com suspeita ou monitorização de síndrome de abstinência alcoólica que sejam capazes de participar de avaliação clínica confiável.',
  limitacoes: [
    'A escala não deve ser usada isoladamente para diagnosticar abstinência alcoólica.',
    'Protocolos institucionais podem utilizar diferentes pontos de corte para tratamento.',
    'Não é válida em pacientes sedados, com delirium, rebaixamento de consciência, ventilação mecânica ou impossibilidade de comunicação; nesses casos a pontuação não exclui abstinência grave.',
    'Barreiras linguísticas ou cognitivas limitam a interpretação mesmo quando a escala é respondida.',
    'Não há substituição automática por outra escala (por exemplo, RASS ou mMINDS) sem delimitação de população, finalidade e validação.',
  ],
  referencias: [
    {
      titulo:
        'Sullivan JT, Sykora K, Schneiderman J, Naranjo CA, Sellers EM. Assessment of alcohol withdrawal: the revised clinical institute withdrawal assessment for alcohol scale (CIWA-Ar). Br J Addict. 1989;84(11):1353-1357.',
      url: 'https://doi.org/10.1111/j.1360-0443.1989.tb00737.x',
    },
    {
      titulo:
        'The ASAM Clinical Practice Guideline on Alcohol Withdrawal Management. J Addict Med. 2020;14(3S Suppl 1):1-72.',
      url: 'https://doi.org/10.1097/ADM.0000000000000668',
    },
    {
      titulo: 'CIWA-Ar — National Center for Biotechnology Information',
      url: 'https://www.ncbi.nlm.nih.gov/books/NBK64829/table/A46039/',
    },
  ],
  versao: 'CIWA-Ar 1989',
  ultimaRevisao: '2026-12-19',
  validar: validarCiwa,
};

/**
 * Instrumentos estruturados para avaliação psiquiátrica do adulto.
 *
 * Os escores são auxiliares de acompanhamento e rastreamento. Não substituem
 * entrevista clínica, diagnóstico, avaliação de risco ou julgamento profissional.
 */

export interface ClinicalOption {
  value: string;
  label: string;
  detail?: string;
}

export interface ClinicalQuestion {
  id: string;
  text: string;
  options: ClinicalOption[];
}

export interface ReferenciaInstrumento {
  titulo: string;
  doi?: string;
  url?: string;
  observacao?: string;
}

/**
 * Metadados científicos de um instrumento estruturado: versão, interpretação
 * documentada, referências verificáveis e limitações de uso.
 */
export interface InstrumentoAvaliacao {
  id: string;
  nome: string;
  versao: string;
  descricao: string;
  interpretacao: readonly string[];
  referencias: readonly ReferenciaInstrumento[];
  limitacoes: readonly string[];
}

export const MENTAL_STATUS_FIELDS: ClinicalQuestion[] = [
  {
    id: 'apresentacao',
    text: 'Apresentação geral',
    options: [
      { value: 'adequada', label: 'Adequada ao contexto' },
      { value: 'descuidada', label: 'Descuidada' },
      { value: 'exagerada', label: 'Exagerada / muito chamativa' },
      { value: 'bizarra', label: 'Bizarra' },
      { value: 'inadequada', label: 'Inadequada ao contexto' },
    ],
  },
  {
    id: 'atitude',
    text: 'Atitude na entrevista',
    options: [
      { value: 'colaborativa', label: 'Colaborativa' },
      { value: 'reservada', label: 'Reservada' },
      { value: 'desconfiada', label: 'Desconfiada' },
      { value: 'hostil', label: 'Hostil' },
      { value: 'evasiva', label: 'Evasiva' },
      { value: 'indiferente', label: 'Indiferente' },
      { value: 'opositora', label: 'Opositora' },
    ],
  },
  {
    id: 'contato',
    text: 'Contato',
    options: [
      { value: 'adequado', label: 'Adequado' },
      { value: 'superficial', label: 'Superficial' },
      { value: 'reduzido', label: 'Reduzido' },
      { value: 'ausente', label: 'Ausente' },
      { value: 'oscilante', label: 'Oscilante' },
    ],
  },
  {
    id: 'consciencia',
    text: 'Consciência',
    options: [
      { value: 'alerta', label: 'Alerta / vigil' },
      { value: 'sonolento', label: 'Sonolento' },
      { value: 'obnubilado', label: 'Obnubilado' },
      { value: 'torporoso', label: 'Torporoso' },
      { value: 'coma', label: 'Coma' },
    ],
  },
  {
    id: 'atencao',
    text: 'Atenção',
    options: [
      { value: 'preservada', label: 'Preservada' },
      { value: 'hipotenaz', label: 'Reduzida / hipotenaz' },
      { value: 'hipervigilante', label: 'Aumentada / hipervigilante' },
      { value: 'distraibilidade', label: 'Distraibilidade aumentada' },
      { value: 'flutuante', label: 'Flutuante' },
    ],
  },
  {
    id: 'orientacao',
    text: 'Orientação',
    options: [
      { value: 'preservada', label: 'Autopsíquica e alopsíquica preservadas' },
      { value: 'temporal', label: 'Desorientação temporal' },
      { value: 'espacial', label: 'Desorientação espacial' },
      { value: 'autopsiquica', label: 'Desorientação autopsíquica' },
      { value: 'global', label: 'Desorientação global' },
    ],
  },
  {
    id: 'memoria',
    text: 'Memória',
    options: [
      { value: 'sem_alteracao', label: 'Sem alteração observável' },
      { value: 'imediata', label: 'Alteração da memória imediata' },
      { value: 'recente', label: 'Alteração da memória recente' },
      { value: 'remota', label: 'Alteração da memória remota' },
      { value: 'nao_conclusiva', label: 'Avaliação não conclusiva' },
    ],
  },
  {
    id: 'sensopercepcao',
    text: 'Sensopercepção',
    options: [
      { value: 'sem_alteracao', label: 'Sem alteração referida ou observada' },
      { value: 'alucinacao_auditiva', label: 'Alucinações auditivas referidas' },
      { value: 'alucinacao_visual', label: 'Alucinações visuais referidas' },
      { value: 'outra_alucinacao', label: 'Outras alterações perceptivas referidas' },
      { value: 'ilusoes', label: 'Ilusões perceptivas' },
      { value: 'despersonalizacao', label: 'Despersonalização / desrealização' },
    ],
  },
  {
    id: 'linguagem',
    text: 'Linguagem e fala',
    options: [
      { value: 'preservada', label: 'Espontânea, fluente e organizada' },
      { value: 'pressao', label: 'Pressão de fala' },
      { value: 'lentificada', label: 'Fala lentificada' },
      { value: 'hipofonia', label: 'Hipofonia / baixo volume' },
      { value: 'mutismo', label: 'Mutismo' },
      { value: 'disartria', label: 'Disartria' },
      { value: 'afasia', label: 'Alteração sugestiva de afasia' },
    ],
  },
  {
    id: 'pensamento_curso',
    text: 'Pensamento · curso',
    options: [
      { value: 'regular', label: 'Regular' },
      { value: 'acelerado', label: 'Acelerado' },
      { value: 'lentificado', label: 'Lentificado' },
      { value: 'fuga', label: 'Fuga de ideias' },
      { value: 'bloqueio', label: 'Bloqueio' },
      { value: 'perseveracao', label: 'Perseveração' },
    ],
  },
  {
    id: 'pensamento_forma',
    text: 'Pensamento · forma',
    options: [
      { value: 'logico', label: 'Lógico, coerente e dirigido a objetivo' },
      { value: 'circunstancial', label: 'Circunstancial' },
      { value: 'tangencial', label: 'Tangencial' },
      { value: 'desorganizado', label: 'Desorganizado / desagregado' },
      { value: 'prolixo', label: 'Prolixo' },
    ],
  },
  {
    id: 'pensamento_conteudo',
    text: 'Pensamento · conteúdo',
    options: [
      { value: 'sem_alteracao', label: 'Sem conteúdo patológico identificado' },
      { value: 'delirante', label: 'Ideias delirantes' },
      { value: 'obsessivo', label: 'Ideias obsessivas' },
      { value: 'supervalorizado', label: 'Ideias supervalorizadas' },
      { value: 'morte', label: 'Ideias de morte' },
      { value: 'suicida', label: 'Ideação suicida referida' },
      { value: 'heteroagressiva', label: 'Ideação heteroagressiva referida' },
    ],
  },
  {
    id: 'humor',
    text: 'Humor',
    options: [
      { value: 'eutimico', label: 'Eutímico' },
      { value: 'deprimido', label: 'Deprimido' },
      { value: 'ansioso', label: 'Ansioso' },
      { value: 'irritavel', label: 'Irritável' },
      { value: 'euforico', label: 'Eufórico / exaltado' },
      { value: 'disforico', label: 'Disfórico' },
      { value: 'labil', label: 'Lábil' },
    ],
  },
  {
    id: 'afeto',
    text: 'Afeto',
    options: [
      { value: 'congruente', label: 'Congruente e reativo' },
      { value: 'restrito', label: 'Restrito' },
      { value: 'embotado', label: 'Embotado' },
      { value: 'plano', label: 'Plano' },
      { value: 'labial', label: 'Lábil' },
      { value: 'incongruente', label: 'Incongruente com o conteúdo' },
    ],
  },
  {
    id: 'psicomotricidade',
    text: 'Psicomotricidade',
    options: [
      { value: 'normoatividade', label: 'Sem alterações observáveis' },
      { value: 'agitacao', label: 'Agitação psicomotora' },
      { value: 'retardo', label: 'Retardo psicomotor' },
      { value: 'acatisia', label: 'Acatisia' },
      { value: 'estereotipias', label: 'Estereotipias / maneirismos' },
      { value: 'tiques', label: 'Tiques / tremores' },
    ],
  },
  {
    id: 'volicao',
    text: 'Volição e pragmatismo',
    options: [
      { value: 'preservados', label: 'Preservados' },
      { value: 'hipobulia', label: 'Hipobulia' },
      { value: 'abulia', label: 'Abulia' },
      { value: 'hiperbulia', label: 'Hiperbulia' },
      { value: 'impulsividade', label: 'Impulsividade' },
    ],
  },
  {
    id: 'juizo_critica',
    text: 'Juízo crítico e insight',
    options: [
      { value: 'preservados', label: 'Preservados' },
      { value: 'parciais', label: 'Parciais' },
      { value: 'prejudicados', label: 'Prejudicados' },
      { value: 'nao_conclusivo', label: 'Não foi possível avaliar' },
    ],
  },
];

export const PHQ9_ITEMS: ClinicalQuestion[] = [
  { id: 'phq1', text: 'Pouco interesse ou pouco prazer em fazer as coisas.', options: [] },
  { id: 'phq2', text: 'Sentir-se para baixo, deprimido(a) ou sem perspectiva.', options: [] },
  { id: 'phq3', text: 'Dificuldade para pegar no sono ou permanecer dormindo, ou dormir mais do que de costume.', options: [] },
  { id: 'phq4', text: 'Sentir-se cansado(a) ou com pouca energia.', options: [] },
  { id: 'phq5', text: 'Falta de apetite ou comer demais.', options: [] },
  { id: 'phq6', text: 'Sentir-se mal consigo mesmo(a), ou achar que é um fracasso ou que decepcionou sua família ou você mesmo(a).', options: [] },
  { id: 'phq7', text: 'Dificuldade para se concentrar nas coisas, como ler o jornal ou assistir à televisão.', options: [] },
  { id: 'phq8', text: 'Lentidão para se movimentar ou falar, a ponto de outras pessoas perceberem, ou o oposto: agitação ou inquietação muito maior que de costume.', options: [] },
  { id: 'phq9', text: 'Pensar em se ferir de alguma maneira ou que seria melhor estar morto(a).', options: [] },
];

export const PHQ9_RESPONSE_OPTIONS: ClinicalOption[] = [
  { value: '0', label: '0 · Nenhum dia' },
  { value: '1', label: '1 · Menos de uma semana' },
  { value: '2', label: '2 · Uma semana ou mais' },
  { value: '3', label: '3 · Quase todos os dias' },
];

/**
 * Definição científica do PHQ-9 usado pelo Atlas.
 *
 * Referências verificadas via Crossref em 2026-12-19. A validação brasileira
 * citada é de uma versão em português do PHQ-9; ela não certifica esta redação
 * específica nem substitui avaliação clínica.
 */
export const PHQ9_INSTRUMENTO: InstrumentoAvaliacao = {
  id: 'phq-9',
  nome: 'Patient Health Questionnaire-9 (PHQ-9)',
  versao: 'PHQ-9 (Kroenke et al., 2001) · tradução/adaptação PT-BR do Atlas',
  descricao:
    'Instrumento de rastreamento e avaliação da gravidade de sintomas depressivos nas duas últimas semanas. Não confirma diagnóstico de transtorno depressivo por si só.',
  interpretacao: [
    '0–4 pontos: sintomas mínimos.',
    '5–9 pontos: sintomas leves.',
    '10–14 pontos: sintomas moderados.',
    '15–19 pontos: sintomas moderadamente graves.',
    '20–27 pontos: sintomas graves.',
    'Rastreio positivo neste Atlas: ≥9 pontos (ponto de corte adotado na Linha de Cuidado do Ministério da Saúde). O PHQ-9 original propõe ≥10 pontos para provável depressão maior.',
  ],
  referencias: [
    {
      titulo:
        'Kroenke K, Spitzer RL, Williams JB. The PHQ-9: validity of a brief depression severity measure. J Gen Intern Med. 2001;16(9):606-613.',
      doi: '10.1046/j.1525-1497.2001.016009606.x',
      url: 'https://doi.org/10.1046/j.1525-1497.2001.016009606.x',
    },
    {
      titulo:
        'Santos IS, Tavares BF, Munhoz TN, et al. Sensibilidade e especificidade do Patient Health Questionnaire-9 (PHQ-9) entre adultos da população geral. Cad Saúde Pública. 2013;29(8):1533-1543.',
      doi: '10.1590/S0102-311X2013001200006',
      url: 'https://doi.org/10.1590/S0102-311X2013001200006',
      observacao:
        'Validação brasileira do PHQ-9 em adultos da população geral; não atesta a redação específica desta adaptação.',
    },
  ],
  limitacoes: [
    'Ferramenta de rastreamento e monitoramento de sintomas; não substitui entrevista clínica, diagnóstico ou julgamento profissional.',
    'Avalie risco de suicídio independentemente da pontuação total. Resposta positiva ao item 9 exige investigação direta de ideação, plano, intenção, meios, tentativas prévias e fatores de proteção.',
    'Condições médicas, uso de substâncias e outros transtornos psiquiátricos podem alterar a pontuação.',
  ],
};

export const EGPA_ITEMS: ClinicalQuestion[] = [
  {
    id: 'egpa1',
    text: 'Na semana que passou, com que frequência você se sentiu ansioso?',
    options: [
      { value: '0', label: '0 · Não me senti ansioso' },
      { value: '1', label: '1 · Infrequente', detail: 'Senti ansiedade raras vezes.' },
      { value: '2', label: '2 · Ocasional', detail: 'Senti ansiedade, mas na maior parte do tempo não estava ansioso; foi difícil relaxar.' },
      { value: '3', label: '3 · Frequente', detail: 'Senti ansiedade na maior parte do tempo; foi muito difícil relaxar.' },
      { value: '4', label: '4 · Constante', detail: 'Senti ansiedade o tempo todo e não consegui relaxar de fato.' },
    ],
  },
  {
    id: 'egpa2',
    text: 'Na semana que passou, quando se sentiu ansioso, quão intensa ou grave foi sua ansiedade?',
    options: [
      { value: '0', label: '0 · Pouco ou nada', detail: 'Ausente ou quase imperceptível.' },
      { value: '1', label: '1 · Leve', detail: 'Foi possível relaxar; sintomas físicos pouco desconfortáveis.' },
      { value: '2', label: '2 · Moderada', detail: 'Houve desconforto e dificuldade para relaxar ou concentrar.' },
      { value: '3', label: '3 · Grave', detail: 'Ansiedade intensa; muito difícil relaxar ou focar.' },
      { value: '4', label: '4 · Extremamente grave', detail: 'Insuportável; impossível relaxar e sintomas físicos intoleráveis.' },
    ],
  },
  {
    id: 'egpa3',
    text: 'Na semana que passou, com que frequência você evitou situações, lugares, objetos ou atividades por ansiedade ou medo?',
    options: [
      { value: '0', label: '0 · Nada', detail: 'Não evitei situações ou atividades por medo.' },
      { value: '1', label: '1 · Infrequente', detail: 'Evitei algumas coisas ocasionalmente, sem afetar a rotina.' },
      { value: '2', label: '2 · Ocasional', detail: 'Evitei algumas situações; a rotina mudou minimamente.' },
      { value: '3', label: '3 · Frequente', detail: 'Evitei muito e fiz mudanças importantes na rotina.' },
      { value: '4', label: '4 · Todo o tempo', detail: 'A esquiva dominou a rotina e impediu atividades habituais.' },
    ],
  },
  {
    id: 'egpa4',
    text: 'Na semana que passou, quanto a ansiedade interferiu na capacidade de fazer o que precisava no trabalho, estudo ou em casa?',
    options: [
      { value: '0', label: '0 · Nada', detail: 'Sem interferência.' },
      { value: '1', label: '1 · Leve', detail: 'As tarefas ficaram mais difíceis, mas foram realizadas.' },
      { value: '2', label: '2 · Moderada', detail: 'Houve interferência; a maioria das tarefas foi feita com pior desempenho.' },
      { value: '3', label: '3 · Grave', detail: 'Muitas tarefas deixaram de ser feitas e o desempenho foi alterado.' },
      { value: '4', label: '4 · Extremamente grave', detail: 'Interferência incapacitante no trabalho, estudo ou tarefas de casa.' },
    ],
  },
  {
    id: 'egpa5',
    text: 'Na semana que passou, quanto a ansiedade interferiu na sua vida social ou nos relacionamentos?',
    options: [
      { value: '0', label: '0 · Nada', detail: 'Sem interferência nos relacionamentos.' },
      { value: '1', label: '1 · Leve', detail: 'Alguns relacionamentos foram afetados, mas a vida social permaneceu preservada.' },
      { value: '2', label: '2 · Moderada', detail: 'Menos contato social, mas alguns vínculos próximos foram mantidos.' },
      { value: '3', label: '3 · Grave', detail: 'Relacionamentos muito afetados e pouca participação social.' },
      { value: '4', label: '4 · Extremamente grave', detail: 'Atividades sociais e relacionamentos gravemente comprometidos.' },
    ],
  },
];

export interface ScaleScore {
  answered: number;
  totalItems: number;
  complete: boolean;
  score?: number;
  maximum: number;
}

export interface Phq9Score extends ScaleScore {
  severity?: 'mínima' | 'leve' | 'moderada' | 'moderadamente grave' | 'grave';
  positiveScreen?: boolean;
  suicideItemPositive?: boolean;
}

export function scorePhq9(responses: Array<number | string | null | undefined>): Phq9Score {
  const values = PHQ9_ITEMS.map((_, index) => {
    const value = responses[index];
    return value === null || value === undefined || value === '' ? null : Number(value);
  });
  const validValues = values.filter(
    (value): value is number => value !== null && Number.isInteger(value) && value >= 0 && value <= 3,
  );
  const complete = validValues.length === PHQ9_ITEMS.length;
  const suicideItemValue = values[8];
  const suicideItemPositive =
    suicideItemValue !== null &&
    Number.isInteger(suicideItemValue) &&
    suicideItemValue >= 1 &&
    suicideItemValue <= 3;

  if (!complete) {
    return {
      answered: validValues.length,
      totalItems: PHQ9_ITEMS.length,
      complete: false,
      maximum: 27,
      suicideItemPositive,
    };
  }

  const score = validValues.reduce((total, value) => total + value, 0);
  const severity =
    score <= 4 ? 'mínima'
      : score <= 9 ? 'leve'
        : score <= 14 ? 'moderada'
          : score <= 19 ? 'moderadamente grave'
            : 'grave';

  return {
    answered: PHQ9_ITEMS.length,
    totalItems: PHQ9_ITEMS.length,
    complete: true,
    score,
    maximum: 27,
    severity,
    positiveScreen: score >= 9,
    suicideItemPositive,
  };
}

export function scoreEgpa(responses: Array<number | string | null | undefined>): ScaleScore {
  const values = EGPA_ITEMS.map((_, index) => {
    const value = responses[index];
    return value === null || value === undefined || value === '' ? null : Number(value);
  });
  const validValues = values.filter(
    (value): value is number => value !== null && Number.isInteger(value) && value >= 0 && value <= 4,
  );
  const complete = validValues.length === EGPA_ITEMS.length;
  if (!complete) {
    return {
      answered: validValues.length,
      totalItems: EGPA_ITEMS.length,
      complete: false,
      maximum: 20,
    };
  }

  return {
    answered: EGPA_ITEMS.length,
    totalItems: EGPA_ITEMS.length,
    complete: true,
    score: validValues.reduce((total, value) => total + value, 0),
    maximum: 20,
  };
}

export type MentalStateFindings = Record<string, string | undefined>;

export function composeMentalStateSummary(
  findings: MentalStateFindings,
  sex?: string,
  age?: number | string,
  observations?: string,
): string {
  const demographicParts: string[] = [];
  const normalizedSex = String(sex ?? '').toLowerCase();
  if (normalizedSex === 'feminino' || normalizedSex === 'masculino') {
    demographicParts.push('sexo ' + normalizedSex);
  } else if (normalizedSex === 'outro') {
    demographicParts.push('sexo registrado como outro/não aplicável');
  }
  if (age !== undefined && String(age).trim() !== '') demographicParts.push(String(age) + ' anos');

  const clauses = MENTAL_STATUS_FIELDS
    .map((field) => {
      const value = findings[field.id];
      if (!value) return '';
      const option = field.options.find((item) => item.value === value);
      if (!option) return '';
      const label = option.label.charAt(0).toLowerCase() + option.label.slice(1);
      const descriptions: Record<string, string> = {
        apresentacao: 'apresentação geral ' + label,
        atitude: 'atitude na entrevista ' + label,
        contato: 'contato ' + label,
        consciencia: 'nível de consciência descrito como ' + label,
        atencao: 'atenção ' + label,
        orientacao: 'orientação ' + label,
        memoria: 'memória ' + label,
        sensopercepcao: 'sensopercepção ' + label,
        linguagem: 'linguagem e fala ' + label,
        pensamento_curso: 'curso do pensamento ' + label,
        pensamento_forma: 'forma do pensamento ' + label,
        pensamento_conteudo: 'conteúdo do pensamento: ' + label,
        humor: 'humor ' + label,
        afeto: 'afeto ' + label,
        psicomotricidade: 'psicomotricidade ' + label,
        volicao: 'volição e pragmatismo ' + label,
        juizo_critica: 'juízo crítico e insight ' + label,
      };
      return descriptions[field.id] || field.text.toLowerCase() + ': ' + label;
    })
    .filter(Boolean);

  const intro = demographicParts.length ? 'Paciente (' + demographicParts.join(', ') + '). ' : '';
  const observationsText = observations?.trim() ? 'Observações adicionais: ' + observations.trim() : '';
  const narrative = [...clauses, observationsText].filter(Boolean).join('; ');
  if (!narrative) {
    return intro + 'Exame psíquico não realizado ou não registrado.';
  }
  return intro + 'Exame psíquico: ' + narrative + '.';
}

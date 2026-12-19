import type { Calculadora, ContextoPaciente, ResultadoCalculadora } from '../types';
import { isAbsentClinicalValue } from '../../clinical-fields/contracts';

/**
 * Critérios booleanos do Padua Prediction Score (Barbar et al., 2010).
 *
 * Cada critério precisa ser informado explicitamente. Ausência de informação
 * NÃO equivale a "não": um campo ausente torna o escore incompleto, e um valor
 * incompatível (por exemplo, a string "true" ou o número 1) é rejeitado.
 */
const CRITERIOS_BOOLEANOS_PADUA = [
  'padua_cancer_ativo',
  'padua_teve_vte',
  'padua_mobilidade_reduzida',
  'padua_trombofilia',
  'padua_trauma_cirurgia',
  'padua_insuficiencia_cardio_respiratoria',
  'padua_iam_avc',
  'padua_infeccao_reumatologica',
  'padua_terapia_hormonal',
] as const;

const CAMPOS_NUMERICOS_PADUA = ['idade', 'peso', 'altura'] as const;

function descreverValor(valor: unknown): string {
  if (valor === undefined) return 'ausente';
  if (valor === null) return 'null';
  if (typeof valor === 'string') return JSON.stringify(valor);
  return String(valor);
}

function validarDadosPadua(dados: ContextoPaciente): string[] {
  const erros: string[] = [];

  if (
    typeof dados.idade !== 'number' ||
    !Number.isFinite(dados.idade) ||
    dados.idade < 0
  ) {
    erros.push('Idade deve ser numérica, finita e não negativa.');
  }
  if (
    typeof dados.peso !== 'number' ||
    !Number.isFinite(dados.peso) ||
    dados.peso <= 0
  ) {
    erros.push('Peso deve ser numérico, finito e maior que zero.');
  }
  if (
    typeof dados.altura !== 'number' ||
    !Number.isFinite(dados.altura) ||
    dados.altura <= 0
  ) {
    erros.push('Altura deve ser numérica, finita e maior que zero.');
  }

  for (const campo of CRITERIOS_BOOLEANOS_PADUA) {
    if (typeof dados[campo] !== 'boolean') {
      erros.push(
        `O critério "${campo}" deve ser informado explicitamente como booleano (true/false); recebido: ${descreverValor(dados[campo])}.`,
      );
    }
  }

  return erros;
}

function exigirBooleano(dados: ContextoPaciente, campo: string): boolean {
  const valor = dados[campo];
  if (typeof valor !== 'boolean') {
    throw new Error(
      `Pádua requer o critério "${campo}" explicitamente informado como booleano (true/false).`,
    );
  }
  return valor;
}

export const padua: Calculadora = {
  id: 'padua',
  nome: 'Pádua (risco de TEV em pacientes clínicos internados)',
  categoria: 'risco e profilaxia',
  tipoMetrica: 'escore',
  dominioClinico: 'especificas',
  entradas: [
    'idade',
    'altura',
    'peso',
    'padua_cancer_ativo',
    'padua_teve_vte',
    'padua_mobilidade_reduzida',
    'padua_trombofilia',
    'padua_trauma_cirurgia',
    'padua_insuficiencia_cardio_respiratoria',
    'padua_iam_avc',
    'padua_infeccao_reumatologica',
    'padua_terapia_hormonal',
  ],
  obterEntradasFaltantes: (dados) =>
    [...CAMPOS_NUMERICOS_PADUA, ...CRITERIOS_BOOLEANOS_PADUA].filter((campo) =>
      isAbsentClinicalValue(dados[campo]),
    ),
  calcular: (dados: ContextoPaciente): ResultadoCalculadora => {
    const problemas = validarDadosPadua(dados);
    if (problemas.length > 0) {
      throw new Error(problemas.join(' '));
    }

    const idade = dados.idade as number;
    const peso = dados.peso as number;
    const alturaM = (dados.altura as number) / 100;
    const imc = peso / (alturaM * alturaM);

    const criterios = [
      ['padua_cancer_ativo', 'Câncer ativo', 3, exigirBooleano(dados, 'padua_cancer_ativo')],
      ['padua_teve_vte', 'TEV prévio (exceto trombose superficial)', 3, exigirBooleano(dados, 'padua_teve_vte')],
      ['padua_mobilidade_reduzida', 'Mobilidade reduzida por ≥3 dias', 3, exigirBooleano(dados, 'padua_mobilidade_reduzida')],
      ['padua_trombofilia', 'Trombofilia conhecida', 3, exigirBooleano(dados, 'padua_trombofilia')],
      ['padua_trauma_cirurgia', 'Trauma/cirurgia recente ≤1 mês', 2, exigirBooleano(dados, 'padua_trauma_cirurgia')],
      ['idade_70', 'Idade ≥70 anos', 1, idade >= 70],
      ['padua_insuficiencia_cardio_respiratoria', 'Insuficiência cardíaca e/ou respiratória', 1, exigirBooleano(dados, 'padua_insuficiencia_cardio_respiratoria')],
      ['padua_iam_avc', 'IAM agudo ou AVC isquêmico', 1, exigirBooleano(dados, 'padua_iam_avc')],
      ['padua_infeccao_reumatologica', 'Infecção aguda ou doença reumatológica', 1, exigirBooleano(dados, 'padua_infeccao_reumatologica')],
      ['imc_30', 'IMC ≥30 kg/m²', 1, imc >= 30],
      ['padua_terapia_hormonal', 'Terapia hormonal em curso', 1, exigirBooleano(dados, 'padua_terapia_hormonal')],
    ] as const;

    const valor = criterios.reduce((total, [, , pontos, presente]) => total + (presente ? pontos : 0), 0);

    return {
      valor,
      unidade: 'pontos',
      resumo: `Pádua ${valor} pontos — ${valor >= 4 ? 'alto risco de TEV' : 'baixo risco de TEV'}`,
      nivelGravidade: valor >= 4 ? 'alerta' : 'normal',
      detalhamento: criterios.map(([campo, descricao, pontos, presente]) => ({
        campo,
        valor: presente,
        pontos: presente ? pontos : 0,
        descricao,
      })),
      avisos: [
        'O escore foi desenvolvido para pacientes clínicos hospitalizados. A decisão de profilaxia deve considerar risco de sangramento, contraindicações e protocolo institucional.',
        'O modelo não deve ser extrapolado automaticamente para todas as populações hospitalizadas, incluindo algumas populações cirúrgicas, gestantes e cenários oncológicos específicos.',
        'Todos os critérios precisam ser respondidos explicitamente; dados ausentes não são interpretados como ausência do fator de risco.',
      ],
    };
  },
  interpretar: (resultado) => {
    const v = Number(resultado.valor);
    if (v >= 4) {
      return `Pádua: ${v} pontos (Alto risco de TEV [incidência estimada ~11%]. Indicada tromboprofilaxia farmacológica se não houver contraindicação ativa por risco de sangramento).`;
    }
    return `Pádua: ${v} pontos (Baixo risco de TEV [incidência estimada <1%]. Tromboprofilaxia farmacológica de rotina não indicada; incentivar deambulação precoce).`;
  },
  populacaoAlvo: 'Pacientes adultos clinicamente enfermos e hospitalizados, para avaliação de risco de TEV.',
  limitacoes: [
    'Aplicabilidade depende da população em que o modelo foi estudado e do protocolo de tromboprofilaxia local.',
    'O escore só deve ser interpretado quando todos os critérios forem explicitamente avaliados; campos ausentes ou inválidos produzem estado incompleto/erro, nunca pontuação baixa automática.',
  ],
  referencias: [
    {
      titulo: 'Barbar S et al. A risk assessment model for the identification of hospitalized medical patients at risk for venous thromboembolism: the Padua Prediction Score. J Thromb Haemost. 2010;8(11):2450-2457.',
      url: 'https://doi.org/10.1111/j.1538-7836.2010.04044.x',
    },
    {
      titulo: 'Queensland Health — Padua Prediction Score',
      url: 'https://www.health.qld.gov.au/__data/assets/pdf_file/0029/1445906/padua-prediction-score-for-risk-vte.pdf',
    },
  ],
  versao: 'Padua 2010',
  ultimaRevisao: '2026-12-19',
  validar: validarDadosPadua,
};

import type { IDGState, ScoreAdapterResult, EvaluatedHypothesis, ClinicalPresentationId } from '../types';
import type { ContextoPaciente, Calculadora } from '../../calc-engine/types';
import { registry } from '../../calc-engine/registry';
import { calcularDisponiveis } from '../../calc-engine/engine';

export function evaluateIntegratedScores(
  state: IDGState,
  axis1: EvaluatedHypothesis[],
  axis2: EvaluatedHypothesis[],
): ScoreAdapterResult[] {
  // importedPatientContext é validado/sanitizado pelo Patient State antes de
  // chegar aqui; o contrato em runtime é ContextoPaciente (Record<string, unknown>
  // no tipo do estado).
  const patientContext: ContextoPaciente = {
    ...(state.importedPatientContext as ContextoPaciente),
  };

  // Achados qualitativos não são convertidos em valores numéricos fictícios.
  // Cada escore recebe apenas medidas efetivamente registradas no ContextoPaciente.

  // Seleciona escores relevantes dependendo da apresentação e hipóteses
  const relevantCalcIds = new Set<string>();

  const hasPresentation = (id: string) => state.presentations.includes(id as ClinicalPresentationId);
  const hasHypothesis = (id: string) =>
    axis1.some((h) => h.def.id === id) || axis2.some((h) => h.def.id === id);

  if (hasPresentation('febre') || hasPresentation('choque') || hasHypothesis('sepse_choque_septico')) {
    relevantCalcIds.add('news2');
    relevantCalcIds.add('sofa-2');
    relevantCalcIds.add('shock-index');
  }

  if (hasPresentation('dor_toracica') || hasHypothesis('sca') || hasHypothesis('disseccao_aorta') || hasHypothesis('tep')) {
    relevantCalcIds.add('news2');
    relevantCalcIds.add('shock-index');
    relevantCalcIds.add('pam');
    relevantCalcIds.add('pressao-pulso');
  }

  if (hasPresentation('dor_abdominal') || hasHypothesis('isquemia_mesenterica_aguda') || hasHypothesis('pancreatite_aguda')) {
    relevantCalcIds.add('news2');
    relevantCalcIds.add('shock-index');
    relevantCalcIds.add('anion-gap');
  }

  if (hasPresentation('dor_vertebral')) {
    relevantCalcIds.add('padua');
  }

  if (hasPresentation('palpitacoes') || hasHypothesis('taquicardia_ventricular') || hasHypothesis('fibrilacao_atrial_alta_resposta')) {
    relevantCalcIds.add('news2');
    relevantCalcIds.add('shock-index');
    relevantCalcIds.add('pam');
    relevantCalcIds.add('pressao-pulso');
  }

  if (hasPresentation('sincope') || hasHypothesis('arritmia_grave_sincope') || hasHypothesis('sincope_estrutural_cardiaca')) {
    relevantCalcIds.add('news2');
    relevantCalcIds.add('shock-index');
    relevantCalcIds.add('pam');
    relevantCalcIds.add('pressao-pulso');
  }

  // Sempre inclui NEWS2 e Shock Index como triagem básica de deterioração se houver sinais vitais
  relevantCalcIds.add('news2');
  relevantCalcIds.add('shock-index');

  const results: ScoreAdapterResult[] = [];

  for (const calcId of relevantCalcIds) {
    const calc = registry.find((c) => c.id === calcId);
    if (!calc) continue;

    const result = runCalculatorAdapter(calc, patientContext);
    results.push(result);
  }

  return results;
}

function formatarReferencia(calc: Calculadora): string {
  const referencia = calc.referencias[0];
  if (!referencia) return 'Atlas do Generalista.';
  return referencia.url ? `${referencia.titulo} ${referencia.url}` : referencia.titulo;
}

function runCalculatorAdapter(
  calc: Calculadora,
  dados: ContextoPaciente,
): ScoreAdapterResult {
  const identidade = {
    scoreId: calc.id,
    scoreName: calc.nome,
    targetHypotheses: [calc.id],
  };

  // Reutiliza exatamente o mesmo contrato do Motor de Decisão Clínica:
  // ausência/invalidade, validação específica e proteção contra resultado não finito.
  const resultado = calcularDisponiveis(dados, [calc])[0];

  if (resultado.status === 'incompleto') {
    return {
      ...identidade,
      status: 'incompleto',
      missingFields: resultado.faltando,
      clinicalInterpretation: `Aguardando preenchimento dos parâmetros: ${resultado.faltando.join(', ')}.`,
      limitations: calc.limitacoes?.join(' ') ?? 'Ferramenta de estratificação auxiliar.',
      validationPopulation: calc.populacaoAlvo,
      reference: formatarReferencia(calc),
    };
  }

  if (resultado.status === 'erro') {
    return {
      ...identidade,
      status: 'erro',
      clinicalInterpretation: `Erro de validação clínica: ${resultado.erro}`,
      limitations: calc.limitacoes?.join(' ') ?? 'Valores fornecidos fora da faixa biológica válida.',
      validationPopulation: calc.populacaoAlvo,
      reference: formatarReferencia(calc),
    };
  }

  const output = resultado.resultado;
  return {
    ...identidade,
    status: 'ok',
    value: output.valor,
    summary: output.resumo,
    clinicalInterpretation: calc.interpretar?.(output) ?? output.resumo ?? 'Resultado calculado.',
    limitations: calc.limitacoes?.join(' ') ?? 'Escores não substituem o julgamento clínico individualizado.',
    validationPopulation: calc.populacaoAlvo,
    reference: formatarReferencia(calc),
  };
}

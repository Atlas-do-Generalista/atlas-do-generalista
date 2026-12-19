import type { AapCurveSelection, GestationalAge } from './types';
import type { FactorSummary } from './risk-factors';

export const THRESHOLD_BLOCK_REASON =
  'Limiares terapêuticos bloqueados: tabelas suplementares oficiais da AAP 2022 não obtidas em formato estruturado e revisão neonatal independente pendente. Nenhuma coordenada foi estimada a partir de figuras.';

/**
 * Seleciona a curva AAP 2022 aplicável sem calcular limiares.
 *
 * Regra de seleção documentada pela AAP (FAQ oficial, atualizado em 2025-07-17):
 * a curva com fatores adicionais de neurotoxicidade é usada quando existe fator
 * além da idade gestacional; IG <38 semanas por si só não é "fator adicional"
 * para essa escolha.
 */
export function selectAapCurve(
  gestationalAge: GestationalAge,
  neurotoxicity: FactorSummary & { additionalBeyondGestationalAge: boolean },
): AapCurveSelection {
  const gestationalAgeBand = gestationalAge.band === '38-plus' ? '38+' : '35-37+6';

  if (gestationalAge.band === 'preterm-lt-35') {
    return {
      kind: 'aap-2022',
      status: 'not-applicable',
      riskCurve: undefined,
      gestationalAgeBand: undefined,
      justification: 'A diretriz AAP 2022 aplica-se a recém-nascidos com 35 semanas ou mais ao nascer.',
      missingFactors: [],
      thresholdComputation: 'blocked',
      thresholdBlockReason: THRESHOLD_BLOCK_REASON,
    };
  }

  if (neurotoxicity.unknown.length > 0) {
    return {
      kind: 'aap-2022',
      status: 'indeterminate',
      riskCurve: undefined,
      gestationalAgeBand,
      justification: 'Há fatores de neurotoxicidade desconhecidos; campo não preenchido não é ausência de fator. A curva não é selecionada automaticamente.',
      missingFactors: neurotoxicity.unknown,
      thresholdComputation: 'blocked',
      thresholdBlockReason: THRESHOLD_BLOCK_REASON,
    };
  }

  const riskCurve = neurotoxicity.additionalBeyondGestationalAge ? 'additional-risk-factors' : 'standard';
  return {
    kind: 'aap-2022',
    status: 'selected',
    riskCurve,
    gestationalAgeBand,
    justification: riskCurve === 'additional-risk-factors'
      ? 'Há pelo menos um fator de neurotoxicidade além da idade gestacional; a AAP orienta usar a curva com fatores adicionais.'
      : 'Nenhum fator de neurotoxicidade adicional além da idade gestacional foi registrado; aplica-se a curva padrão. IG <38 semanas é fator de risco, mas não seleciona por si só a curva de risco adicional (FAQ AAP 2022).',
    missingFactors: [],
    thresholdComputation: 'blocked',
    thresholdBlockReason: THRESHOLD_BLOCK_REASON,
  };
}

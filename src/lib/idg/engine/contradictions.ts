import type { IDGState } from '../types';
import { normalizeFindingStatus } from '../types';
import { CONTRADICTION_PAIRS, type ContradictionPair } from '../knowledge/contradictions';

export interface Contradiction extends ContradictionPair {
  message: string;
}

/**
 * Detecta pares de achados mutuamente exclusivos ambos marcados como presentes.
 *
 * Não altera hipóteses nem probabilidades: o objetivo é forçar a revisão do
 * dado de entrada antes de apoiar uma conduta em informação contraditória.
 * Estados ausentes/desconhecidos nunca geram contradição.
 */
export function detectContradictions(findings: IDGState['findings']): Contradiction[] {
  const presente = (findingId: string) => normalizeFindingStatus(findings[findingId]) === 'present';

  return CONTRADICTION_PAIRS.filter((par) => presente(par.a) && presente(par.b)).map((par) => ({
    ...par,
    message: `${par.aLabel} × ${par.bLabel}: ${par.rationale}.`,
  }));
}

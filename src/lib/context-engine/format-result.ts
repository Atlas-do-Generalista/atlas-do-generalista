import type { ResultadoCalculadora } from '../calc-engine/types';

export function formatarResumoResultado(resultado?: ResultadoCalculadora): string {
  return resultado?.resumo ?? 'Determinado';
}

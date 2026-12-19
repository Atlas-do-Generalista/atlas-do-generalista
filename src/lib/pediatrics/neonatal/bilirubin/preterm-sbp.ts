import type { PretermPath } from './types';

export const SBP_2021_SOURCE =
  'Sociedade Brasileira de Pediatria, Departamento Científico de Neonatologia. Hiperbilirrubinemia indireta no período neonatal. Manual de Orientação nº 10, 29 set 2021. https://www.sbp.com.br/fileadmin/user_upload/23176c-MO_Hiperbilirrubinemia_indireta_periodo_neo.pdf';

/**
 * Caminho para recém-nascidos <35 semanas.
 *
 * A SBP 2021 apresenta limiares por idade gestacional corrigida em intervalos,
 * sem curva horária equivalente à AAP 2022. Converter esses intervalos em um
 * ponto de corte único seria uma invenção. O cálculo permanece bloqueado.
 */
export function evaluatePretermPath(): PretermPath {
  return {
    kind: 'sbp-2021-preterm',
    applicable: true,
    thresholdComputation: 'blocked',
    reason: 'A curva AAP 2022 não se aplica a recém-nascidos <35 semanas. A referência SBP 2021 é separada, baseada em intervalos por idade gestacional corrigida, e não deve ser convertida automaticamente em ponto de corte único. Cálculo terapêutico bloqueado até validação neonatal.',
    source: SBP_2021_SOURCE,
  };
}

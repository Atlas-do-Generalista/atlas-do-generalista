import type { ClinicalResult } from '../assessment';

/**
 * Suplementação pediátrica com fonte brasileira explícita.
 *
 * Regras importadas permanecem `pendente_revisao` até revisão clínica
 * independente. Toda dose exibida carrega unidade, apresentação, via e
 * intervalo; o cálculo se recusa a produzir texto incompleto.
 */

export type ReviewStatus = 'pendente_revisao' | 'revisado';
export type AmountUnit = 'mg' | 'UI';
export type UnitOfAdministration = 'mL' | 'cápsula';

export interface SupplementPresentation {
  id: string;
  label: string;
  amountPerUnit: number;
  amountUnit: AmountUnit;
  perUnit: UnitOfAdministration;
}

export interface SupplementSource {
  institution: string;
  title: string;
  url: string;
  edition: string;
}

export interface SupplementRule {
  id: string;
  medication: string;
  indication: string;
  population: { minMonths: number; maxMonths: number; description: string };
  dose: { min: number; max?: number; unit: AmountUnit };
  route: string;
  interval: string;
  duration?: string;
  presentations: readonly SupplementPresentation[];
  source: SupplementSource;
  reviewStatus: ReviewStatus;
  reviewer?: string;
  reviewedAt?: string;
  alerts: readonly string[];
}

export interface SupplementCalculation {
  ruleId: string;
  medication: string;
  indication: string;
  ageMonthsUsed: number;
  doseText: string;
  volumeText: string;
  route: string;
  interval: string;
  duration?: string;
  presentation: SupplementPresentation;
  source: SupplementSource;
  reviewStatus: ReviewStatus;
  alerts: readonly string[];
}

function formatNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return String(rounded).replace('.', ',');
}

export function calculateSupplement(
  rule: SupplementRule,
  ageMonths: number,
  presentationId?: string,
): ClinicalResult<SupplementCalculation> {
  if (!Number.isFinite(ageMonths) || ageMonths < 0) {
    return { status: 'error', reason: 'A idade em meses deve ser válida e não negativa.' };
  }
  const age = Math.floor(ageMonths);
  if (age < rule.population.minMonths || age > rule.population.maxMonths) {
    return {
      status: 'indeterminate',
      reason: `Fora da faixa de aplicação (${rule.population.minMonths}–${rule.population.maxMonths} meses): ${rule.population.description}.`,
    };
  }

  const presentation = presentationId === undefined
    ? rule.presentations[0]
    : rule.presentations.find((item) => item.id === presentationId);
  if (!presentation) {
    return { status: 'error', reason: 'Apresentação não encontrada para esta suplementação.' };
  }
  if (presentation.amountUnit !== rule.dose.unit) {
    return { status: 'error', reason: `A apresentação está em ${presentation.amountUnit} por ${presentation.perUnit} e a dose em ${rule.dose.unit}; não é possível converter sem a apresentação correta.` };
  }

  const minimumVolume = rule.dose.min / presentation.amountPerUnit;
  const maximumVolume = rule.dose.max === undefined ? minimumVolume : rule.dose.max / presentation.amountPerUnit;
  const doseRange = rule.dose.max === undefined
    ? `${formatNumber(rule.dose.min)} ${rule.dose.unit}`
    : `${formatNumber(rule.dose.min)}–${formatNumber(rule.dose.max)} ${rule.dose.unit}`;
  const volumeRange = rule.dose.max === undefined
    ? `${formatNumber(minimumVolume)} ${presentation.perUnit}`
    : `${formatNumber(minimumVolume)}–${formatNumber(maximumVolume)} ${presentation.perUnit}`;

  return {
    status: 'determined',
    value: {
      ruleId: rule.id,
      medication: rule.medication,
      indication: rule.indication,
      ageMonthsUsed: age,
      doseText: `${doseRange} por dose`,
      volumeText: `${volumeRange} da apresentação ${presentation.label}`,
      route: rule.route,
      interval: rule.interval,
      duration: rule.duration,
      presentation,
      source: rule.source,
      reviewStatus: rule.reviewStatus,
      alerts: rule.alerts,
    },
  };
}

/** Converte uma quantidade (mg ou UI) em volume/unidades da apresentação. */
export function convertAmountToVolume(
  amount: number,
  amountUnit: AmountUnit,
  presentation: SupplementPresentation,
): ClinicalResult<{ value: number; unit: UnitOfAdministration }> {
  if (!Number.isFinite(amount) || amount <= 0) {
    return { status: 'error', reason: 'A quantidade deve ser finita e maior que zero.' };
  }
  if (presentation.amountUnit !== amountUnit) {
    return { status: 'error', reason: `Unidade incompatível: ${amountUnit} não converte para ${presentation.amountUnit}/${presentation.perUnit}.` };
  }
  if (!Number.isFinite(presentation.amountPerUnit) || presentation.amountPerUnit <= 0) {
    return { status: 'error', reason: 'A concentração da apresentação é inválida.' };
  }
  return { status: 'determined', value: { value: amount / presentation.amountPerUnit, unit: presentation.perUnit } };
}

export const SUPPLEMENT_PRESENTATIONS = {
  ferrousSulfate5mgMl: {
    id: 'sulfato-ferroso-5-mg-ml',
    label: 'xarope de sulfato ferroso 5 mg/mL (ferro elementar)',
    amountPerUnit: 5,
    amountUnit: 'mg',
    perUnit: 'mL',
  },
  ferrousSulfate25mgMl: {
    id: 'sulfato-ferroso-25-mg-ml',
    label: 'solução oral de sulfato ferroso 25 mg/mL (ferro elementar)',
    amountPerUnit: 25,
    amountUnit: 'mg',
    perUnit: 'mL',
  },
  vitaminA100k: {
    id: 'vitamina-a-100000-ui',
    label: 'cápsula de vitamina A 100.000 UI',
    amountPerUnit: 100000,
    amountUnit: 'UI',
    perUnit: 'cápsula',
  },
  vitaminA200k: {
    id: 'vitamina-a-200000-ui',
    label: 'cápsula de vitamina A 200.000 UI',
    amountPerUnit: 200000,
    amountUnit: 'UI',
    perUnit: 'cápsula',
  },
} as const satisfies Record<string, SupplementPresentation>;

const MINISTRY_SOURCE: SupplementSource = {
  institution: 'Ministério da Saúde (Brasil)',
  title: 'Caderno de Programas Nacionais de Suplementação de Micronutrientes',
  url: 'https://bvsms.saude.gov.br/bvs/publicacoes/caderno_programas_nacionais_2edrev_1reimpr.pdf',
  edition: '2ª edição revisada, 1ª reimpressão',
};

const COMMON_REVIEW = {
  reviewStatus: 'pendente_revisao',
} as const;

export const SUPPLEMENT_RULES: readonly SupplementRule[] = [
  {
    id: 'ferro-pnsf-6-23-meses',
    medication: 'Sulfato ferroso (ferro elementar)',
    indication: 'Suplementação profilática de ferro no Programa Nacional de Suplementação de Ferro',
    population: { minMonths: 6, maxMonths: 23, description: 'Crianças de 6 a 23 meses acompanhadas na atenção primária' },
    dose: { min: 10, max: 12.5, unit: 'mg' },
    route: 'via oral',
    interval: '1 vez ao dia',
    duration: '3 meses de suplementação diária seguidos de 3 meses de pausa; 2 ciclos entre 6 e 23 meses',
    presentations: [SUPPLEMENT_PRESENTATIONS.ferrousSulfate5mgMl, SUPPLEMENT_PRESENTATIONS.ferrousSulfate25mgMl],
    source: MINISTRY_SOURCE,
    ...COMMON_REVIEW,
    alerts: [
      'A dose é de ferro elementar, não de sulfato ferroso.',
      'Crianças em aleitamento materno exclusivo ou em uso de fórmula infantil iniciam aos 6 meses.',
      'Crianças não amamentadas e que recebem leite de vaca podem iniciar aos 4 meses, conforme o Guia Alimentar infantil.',
      'Pré-termo (<37 semanas) ou baixo peso ao nascer (<2.500 g): seguir a Sociedade Brasileira de Pediatria.',
      'Doença falciforme, talassemia ou hemocromatose exigem avaliação individual antes do suplemento.',
      'Crianças que recebem o sachê de micronutrientes não devem receber o sulfato ferroso.',
    ],
  },
  {
    id: 'vitamina-a-pnsva-6-11-meses',
    medication: 'Vitamina A',
    indication: 'Programa Nacional de Suplementação de Vitamina A',
    population: { minMonths: 6, maxMonths: 11, description: 'Crianças de 6 a 11 meses elegíveis ao PNSVA' },
    dose: { min: 100000, unit: 'UI' },
    route: 'via oral',
    interval: 'dose única',
    presentations: [SUPPLEMENT_PRESENTATIONS.vitaminA100k],
    source: MINISTRY_SOURCE,
    ...COMMON_REVIEW,
    alerts: [
      'A elegibilidade depende da região/disponibilidade do programa e de critérios da APS.',
      'Não administrar se houver registro recente de megadose ou de sachê de micronutrientes; conferir a Caderneta.',
    ],
  },
  {
    id: 'vitamina-a-pnsva-12-59-meses',
    medication: 'Vitamina A',
    indication: 'Programa Nacional de Suplementação de Vitamina A',
    population: { minMonths: 12, maxMonths: 59, description: 'Crianças de 12 a 59 meses elegíveis ao PNSVA' },
    dose: { min: 200000, unit: 'UI' },
    route: 'via oral',
    interval: '1 vez a cada 6 meses',
    presentations: [SUPPLEMENT_PRESENTATIONS.vitaminA200k],
    source: MINISTRY_SOURCE,
    ...COMMON_REVIEW,
    alerts: [
      'A elegibilidade depende da região/disponibilidade do programa e de critérios da APS.',
      'Não administrar se houver registro recente de megadose ou de sachê de micronutrientes; conferir a Caderneta.',
    ],
  },
];

import type { GrowthLmsPoint, LmsRow } from './types';

/**
 * A OMS define 1 mês = 30,4375 dias nas tabelas de crescimento.
 * Ver: instruções das tabelas expandidas da OMS.
 */
export const DAYS_PER_MONTH = 30.4375;

/**
 * Localiza o ponto LMS para um valor x (idade em meses ou medida em cm).
 * Entre linhas da tabela, L, M e S são interpolados linearmente.
 * Fora do intervalo publicado, retorna undefined (nunca extrapola).
 */
export function lmsAt(rows: readonly LmsRow[], x: number): GrowthLmsPoint | undefined {
  if (!Number.isFinite(x) || rows.length === 0) return undefined;
  const first = rows[0];
  const last = rows[rows.length - 1];
  if (x < first[0] || x > last[0]) return undefined;

  let low = 0;
  let high = rows.length - 1;
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (rows[middle][0] <= x) low = middle;
    else high = middle;
  }

  const a = rows[low];
  const b = rows[high];
  if (a[0] === x || b[0] === a[0]) return { x, l: a[1], m: a[2], s: a[3] };
  const fraction = (x - a[0]) / (b[0] - a[0]);
  return {
    x,
    l: a[1] + (b[1] - a[1]) * fraction,
    m: a[2] + (b[2] - a[2]) * fraction,
    s: a[3] + (b[3] - a[3]) * fraction,
  };
}

/** Valor da medida correspondente a um z-score, pelo método LMS. */
export function valueAtZ(point: GrowthLmsPoint, z: number): number {
  const { l, m, s } = point;
  if (l === 0) return m * Math.exp(s * z);
  return m * Math.pow(1 + l * s * z, 1 / l);
}

/**
 * Z-score pelo método LMS, com o tratamento de valores extremos descrito pela OMS:
 * fora de ±3 DP, usa a distância em relação ao DP3 e o intervalo entre DP2 e DP3.
 * Fonte: WHO (2007), Computation of centiles and z-scores; WHO Anthro.
 */
export function lmsZScore(value: number, point: GrowthLmsPoint): number {
  const { l, m, s } = point;
  const raw = l === 0
    ? Math.log(value / m) / s
    : (Math.pow(value / m, l) - 1) / (l * s);

  if (raw > 3) {
    const sd3pos = valueAtZ(point, 3);
    const sd2pos = valueAtZ(point, 2);
    return 3 + (value - sd3pos) / (sd3pos - sd2pos);
  }
  if (raw < -3) {
    const sd3neg = valueAtZ(point, -3);
    const sd2neg = valueAtZ(point, -2);
    return -3 + (value - sd3neg) / (sd2neg - sd3neg);
  }
  return raw;
}

/** Aproximação de Abramowitz–Stegun 7.1.26 para a função erro (erro < 1,5×10⁻⁷). */
function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return sign * y;
}

/** Percentil correspondente a um z-score na distribuição normal padrão. */
export function percentileFromZ(z: number): number {
  return 50 * (1 + erf(z / Math.SQRT2));
}

export function formatPercentile(percentile: number): string {
  if (percentile < 0.1) return '<0,1';
  if (percentile > 99.9) return '>99,9';
  return percentile.toFixed(1).replace('.', ',');
}

export function formatZScore(z: number): string {
  const rounded = Math.round(z * 100) / 100;
  const text = Math.abs(rounded) >= 0.005 ? rounded.toFixed(2) : '0,00';
  return text.replace('-', '−').replace('.', ',');
}

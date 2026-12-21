/**
 * Pares de achados mutuamente exclusivos.
 *
 * Só entram pares logicamente incompatíveis (um não pode ser verdadeiro se o
 * outro for), não meras associações improváveis. A detecção é informativa:
 * não altera probabilidades nem remove hipóteses, apenas pede revisão do dado.
 *
 * STATUS: pendente_revisao (revisão clínica independente).
 */
export interface ContradictionPair {
  a: string;
  b: string;
  aLabel: string;
  bLabel: string;
  rationale: string;
}

export const CONTRADICTION_PAIRS: readonly ContradictionPair[] = [
  {
    a: 'beta_hcg_positivo',
    b: 'beta_hcg_negativo',
    aLabel: 'Beta-hCG positivo',
    bLabel: 'Beta-hCG negativo',
    rationale: 'o mesmo exame não pode ser simultaneamente positivo e negativo; confira a coleta',
  },
  {
    a: 'd_dimero_elevado',
    b: 'd_dimero_normal_em_baixo_risco',
    aLabel: 'D-dímero elevado',
    bLabel: 'D-dímero normal em baixo risco',
    rationale: 'valores opostos de D-dímero no mesmo episódio',
  },
  {
    a: 'ecg_e_troponina_seriada_normais',
    b: 'troponina_elevada',
    aLabel: 'ECG e troponina seriada normais',
    bLabel: 'Troponina elevada',
    rationale: 'troponina não pode estar normal e elevada ao mesmo tempo',
  },
  {
    a: 'ecg_e_troponina_seriada_normais',
    b: 'ecg_alteracao_isquemica',
    aLabel: 'ECG e troponina seriada normais',
    bLabel: 'ECG com alteração isquêmica',
    rationale: 'ECG normal e ECG isquêmico são incompatíveis',
  },
  {
    a: 'lipase_normal_primeiras_48h',
    b: 'lipase_ou_amilase_maior_3x',
    aLabel: 'Lipase normal nas primeiras 48 h',
    bLabel: 'Lipase/amilase > 3× o limite',
    rationale: 'não pode ser simultaneamente normal e maior que 3× o limite',
  },
  {
    a: 'murmurio_simetrico_sem_timpanismo',
    b: 'abolicao_murmurio_e_timpanismo',
    aLabel: 'Murmúrio vesicular simétrico',
    bLabel: 'Murmúrio abolido com timpanismo',
    rationale: 'ausculta simétrica e abolida unilateralmente são incompatíveis',
  },
  {
    a: 'ecocardiograma_sem_derrame',
    b: 'derrame_pericardico_colapso_ad_vd_pocus',
    aLabel: 'Ecocardiograma sem derrame pericárdico',
    bLabel: 'Derrame pericárdico com colapso de câmaras direitas',
    rationale: 'um exame não pode mostrar ausência e presença de derrame',
  },
  {
    a: 'lactato_normal_ssvv_plenamente_estaveis',
    b: 'lactato_serico_elevado',
    aLabel: 'Lactato normal e sinais vitais estáveis',
    bLabel: 'Lactato sérico elevado',
    rationale: 'lactato não pode ser normal e elevado no mesmo momento',
  },
  {
    a: 'dispneia_spo2_normal',
    b: 'dispneia_spo2_baixa',
    aLabel: 'SpO₂ normal',
    bLabel: 'SpO₂ baixa',
    rationale: 'a mesma SpO₂ não pode estar normal e baixa; confira o valor',
  },
];

/**
 * Mapa de dependências entre campos derivados e seus campos-base.
 */
export const DERIVED_FIELD_DEPENDENCIES: Record<string, readonly string[]> = {
  gcs: ['glasgow_ocular', 'glasgow_verbal', 'glasgow_motor', 'glasgow_avaliacao_limitada', 'glasgow_pre_sedacao'],
  fio2: ['fio2_percent', 'o2_suplementar'],
  suporte_ventilatorio_avancado: ['suporte_ventilatorio_tipo'],
  sofa2_suporte_ventilatorio: ['suporte_ventilatorio_tipo'],
  sofa2_diurese_ml_hora: ['diurese_ml', 'diurese_horas'],
  sofa2_diurese_horas: ['diurese_horas'],
  sofa2_delirium_tratamento: ['delirium_tratamento'],
  sofa2_norepinefrina: ['norepinefrina'],
  sofa2_epinefrina: ['epinefrina'],
  sofa2_ecmo: ['ecmo_respiratorio'],
  sofa2_suporte_mecanico_cardiovascular: ['suporte_mecanico_cardiovascular'],
  sofa2_trs: ['terapia_renal_substitutiva'],
  sofa2_outro_vasoativo: ['vasopressina', 'dobutamina', 'milrinona'],
  imc: ['peso', 'altura'],
  pam: ['pas', 'pad'],
  relacao_pao2_fio2: ['pao2', 'fio2_percent', 'o2_suplementar'],
};

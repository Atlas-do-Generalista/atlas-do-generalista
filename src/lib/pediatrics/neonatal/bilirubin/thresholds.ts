import type { ThresholdDatasetMetadata, ThresholdLookup } from './types';

/**
 * Metadados do conjunto de limiares AAP 2022.
 *
 * O conjunto de dados estruturados oficiais NÃO foi obtido. As figuras da
 * diretriz não podem ser digitalizadas visualmente para uso clínico.
 */
export const AAP_2022_DATASET: ThresholdDatasetMetadata = {
  id: 'aap-2022-hyperbilirubinemia-thresholds',
  version: 'AAP 2022',
  source: 'American Academy of Pediatrics. Clinical Practice Guideline Revision: Management of Hyperbilirubinemia in the Newborn Infant 35 or More Weeks of Gestation. Pediatrics. 2022;150(3):e2022058859.',
  sourceUrl: 'https://publications.aap.org/pediatrics/article/150/3/e2022058859/188726/Clinical-Practice-Guideline-Revision-Management-of',
  unit: 'mg/dL',
  population: 'Recém-nascidos com idade gestacional ao nascer ≥35 semanas',
  reviewStatus: 'pendente_revisao',
  clinicalApproval: 'nao_aprovado',
  validationMethod: 'Não validado: tabelas suplementares oficiais não obtidas em formato estruturado; nenhuma coordenada foi estimada a partir de figuras.',
  lastReviewedAt: '2026-12-19',
};

export interface ThresholdQuery {
  ageHours: number;
  gestationalAgeWeeks: number;
  neurotoxicityRiskCurve: boolean;
}

export interface ThresholdProvider {
  readonly metadata: ThresholdDatasetMetadata;
  lookup(query: ThresholdQuery): ThresholdLookup;
}

/**
 * Provedor inicial: recusa qualquer limiar. Substituir somente após
 * transcrição dupla, conferência e aprovação por neonatologista.
 */
export const BLOCKED_AAP_2022_PROVIDER: ThresholdProvider = {
  metadata: AAP_2022_DATASET,
  lookup: () => ({
    status: 'blocked',
    reason: 'Limiares terapêuticos da AAP 2022 bloqueados: dados estruturados oficiais não verificados e revisão neonatal independente pendente. Nenhuma curva foi reconstruída a partir de imagens.',
    dataset: AAP_2022_DATASET,
  }),
};

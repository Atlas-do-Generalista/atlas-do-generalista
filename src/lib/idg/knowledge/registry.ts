import type {
  ClinicalPresentationId,
  ClinicalPresentationDef,
  ClinicalHypothesisDef,
  DiagnosticQuestionDef,
  DiagnosticTestDef,
  ClinicalSafetyAlert,
} from '../types';

import { CLINICAL_PRESENTATIONS } from './presentations';
import {
  HYPOTHESES_DOR_TORACICA,
  QUESTIONS_DOR_TORACICA,
  TESTS_DOR_TORACICA,
  SAFETY_ALERTS_DOR_TORACICA,
} from './modules/dor-toracica';
import {
  HYPOTHESES_DOR_VERTEBRAL,
  QUESTIONS_DOR_VERTEBRAL,
  TESTS_DOR_VERTEBRAL,
  SAFETY_ALERTS_DOR_VERTEBRAL,
} from './modules/dor-vertebral';
import {
  HYPOTHESES_DOR_ABDOMINAL,
  QUESTIONS_DOR_ABDOMINAL,
  TESTS_DOR_ABDOMINAL,
  SAFETY_ALERTS_DOR_ABDOMINAL,
} from './modules/dor-abdominal';
import {
  HYPOTHESES_SUSPEITA_INFECCAO,
  QUESTIONS_SUSPEITA_INFECCAO,
  TESTS_SUSPEITA_INFECCAO,
  SAFETY_ALERTS_SUSPEITA_INFECCAO,
} from './modules/suspeita-infeccao';
import {
  HYPOTHESES_PALPITACOES,
  QUESTIONS_PALPITACOES,
  TESTS_PALPITACOES,
  SAFETY_ALERTS_PALPITACOES,
} from './modules/palpitacoes';
import {
  HYPOTHESES_SINCOPE,
  QUESTIONS_SINCOPE,
  TESTS_SINCOPE,
  SAFETY_ALERTS_SINCOPE,
} from './modules/sincope';
import {
  HYPOTHESES_CHOQUE,
  QUESTIONS_CHOQUE,
  TESTS_CHOQUE,
  SAFETY_ALERTS_CHOQUE,
} from './modules/choque';
import {
  HYPOTHESES_DISPNEIA,
  QUESTIONS_DISPNEIA,
  TESTS_DISPNEIA,
  SAFETY_ALERTS_DISPNEIA,
} from './modules/dispneia';
import {
  HYPOTHESES_ALTERACAO_CONSCIENCIA,
  QUESTIONS_ALTERACAO_CONSCIENCIA,
  TESTS_ALTERACAO_CONSCIENCIA,
  SAFETY_ALERTS_ALTERACAO_CONSCIENCIA,
} from './modules/alteracao-consciencia';
import {
  HYPOTHESES_DEFICIT_NEUROLOGICO,
  QUESTIONS_DEFICIT_NEUROLOGICO,
  TESTS_DEFICIT_NEUROLOGICO,
  SAFETY_ALERTS_DEFICIT_NEUROLOGICO,
} from './modules/deficit-neurologico';
import {
  HYPOTHESES_SANGRAMENTO,
  QUESTIONS_SANGRAMENTO,
  TESTS_SANGRAMENTO,
  SAFETY_ALERTS_SANGRAMENTO,
} from './modules/sangramento';
import {
  HYPOTHESES_CEFALEIA_AGUDA,
  QUESTIONS_CEFALEIA_AGUDA,
  TESTS_CEFALEIA_AGUDA,
  SAFETY_ALERTS_CEFALEIA_AGUDA,
} from './modules/cefaleia-aguda';

export interface KnowledgeModuleMetadata {
  id: string;
  title: string;
  presentationId: ClinicalPresentationId;
  version: string;
  reviewer: string;
  reviewedAt: string;
  referencesCount: number;
}

export class IDGKnowledgeRegistry {
  private static presentations = CLINICAL_PRESENTATIONS;

  private static hypotheses: ClinicalHypothesisDef[] = [
    ...HYPOTHESES_DOR_TORACICA,
    ...HYPOTHESES_DOR_VERTEBRAL,
    ...HYPOTHESES_DOR_ABDOMINAL,
    ...HYPOTHESES_SUSPEITA_INFECCAO,
    ...HYPOTHESES_PALPITACOES,
    ...HYPOTHESES_SINCOPE,
    ...HYPOTHESES_CHOQUE,
    ...HYPOTHESES_DISPNEIA,
    ...HYPOTHESES_ALTERACAO_CONSCIENCIA,
    ...HYPOTHESES_DEFICIT_NEUROLOGICO,
    ...HYPOTHESES_SANGRAMENTO,
    ...HYPOTHESES_CEFALEIA_AGUDA,
  ];

  private static questions: DiagnosticQuestionDef[] = [
    ...QUESTIONS_DOR_TORACICA,
    ...QUESTIONS_DOR_VERTEBRAL,
    ...QUESTIONS_DOR_ABDOMINAL,
    ...QUESTIONS_SUSPEITA_INFECCAO,
    ...QUESTIONS_PALPITACOES,
    ...QUESTIONS_SINCOPE,
    ...QUESTIONS_CHOQUE,
    ...QUESTIONS_DISPNEIA,
    ...QUESTIONS_ALTERACAO_CONSCIENCIA,
    ...QUESTIONS_DEFICIT_NEUROLOGICO,
    ...QUESTIONS_SANGRAMENTO,
    ...QUESTIONS_CEFALEIA_AGUDA,
  ];

  private static tests: DiagnosticTestDef[] = [
    ...TESTS_DOR_TORACICA,
    ...TESTS_DOR_VERTEBRAL,
    ...TESTS_DOR_ABDOMINAL,
    ...TESTS_SUSPEITA_INFECCAO,
    ...TESTS_PALPITACOES,
    ...TESTS_SINCOPE,
    ...TESTS_CHOQUE,
    ...TESTS_DISPNEIA,
    ...TESTS_ALTERACAO_CONSCIENCIA,
    ...TESTS_DEFICIT_NEUROLOGICO,
    ...TESTS_SANGRAMENTO,
    ...TESTS_CEFALEIA_AGUDA,
  ];

  private static alerts: ClinicalSafetyAlert[] = [
    ...SAFETY_ALERTS_DOR_TORACICA,
    ...SAFETY_ALERTS_DOR_VERTEBRAL,
    ...SAFETY_ALERTS_DOR_ABDOMINAL,
    ...SAFETY_ALERTS_SUSPEITA_INFECCAO,
    ...SAFETY_ALERTS_PALPITACOES,
    ...SAFETY_ALERTS_SINCOPE,
    ...SAFETY_ALERTS_CHOQUE,
    ...SAFETY_ALERTS_DISPNEIA,
    ...SAFETY_ALERTS_ALTERACAO_CONSCIENCIA,
    ...SAFETY_ALERTS_DEFICIT_NEUROLOGICO,
    ...SAFETY_ALERTS_SANGRAMENTO,
    ...SAFETY_ALERTS_CEFALEIA_AGUDA,
  ];

  static getAllPresentations(): ClinicalPresentationDef[] {
    return Object.values(this.presentations);
  }

  static getPresentation(id: ClinicalPresentationId): ClinicalPresentationDef | undefined {
    return this.presentations[id];
  }

  static getAllHypotheses(): ClinicalHypothesisDef[] {
    return [...this.hypotheses];
  }

  static getHypothesisById(id: string): ClinicalHypothesisDef | undefined {
    return this.hypotheses.find((h) => h.id === id);
  }

  static findHypothesesByNames(names: string[]): ClinicalHypothesisDef[] {
    const normalize = (value: string) =>
      value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

    const aliases: Record<string, string[]> = {
      infarto: ['sca'],
      iam: ['sca'],
      'infarto agudo do miocardio': ['sca'],
      'sindrome coronariana aguda': ['sca'],
      'embolia pulmonar': ['tep'],
      'tromboembolismo pulmonar': ['tep'],
      'disseccao de aorta': ['disseccao_aorta'],
      'disseccao aortica': ['disseccao_aorta'],
    };

    const queries = names
      .map((name) => normalize(name))
      .filter(Boolean)
      .flatMap((query) => [query, ...(aliases[query] || []).map(normalize)]);

    const matched = new Set<string>();
    for (const query of queries) {
      for (const hypothesis of this.hypotheses) {
        const id = normalize(hypothesis.id.replace(/_/g, ' '));
        const name = normalize(hypothesis.name);
        const exact = id === query || name === query;
        const phraseMatch = query.length >= 5 && name.includes(query);
        if (exact || phraseMatch) matched.add(hypothesis.id);
      }
    }
    return this.hypotheses.filter((hypothesis) => matched.has(hypothesis.id));
  }

  static getHypothesesForPresentations(
    presentations: ClinicalPresentationId[],
    extraHypothesisIds: string[] = [],
    extraHypothesisNames: string[] = [],
  ): ClinicalHypothesisDef[] {
    const set = new Set(presentations);
    const extraSet = new Set(extraHypothesisIds);
    this.findHypothesesByNames(extraHypothesisNames).forEach((h) => extraSet.add(h.id));
    const primaryDangerousIds = new Set(
      presentations.flatMap((id) => this.presentations[id]?.primaryDangerousHypothesisIds || []),
    );

    // Obstipação também exige considerar hipóteses cadastradas para abdome agudo.
    if (set.has('obstipacao')) set.add('dor_abdominal');

    return this.hypotheses.filter(
      (h) => set.has(h.presentationId) || extraSet.has(h.id) || primaryDangerousIds.has(h.id),
    );
  }

  static hasFunctionalFlow(presentationId: string): boolean {
    if (!Object.prototype.hasOwnProperty.call(this.presentations, presentationId)) return false;

    // Fluxo funcional exige base de conhecimento PRÓPRIA da apresentação.
    // Hipóteses perigosas compartilhadas de outros módulos (via
    // primaryDangerousHypothesisIds) não caracterizam fluxo completo.
    const hypotheses = this.hypotheses.filter((h) => h.presentationId === presentationId);
    if (hypotheses.length === 0) return false;

    const hypothesisIds = hypotheses.map((hypothesis) => hypothesis.id);
    return (
      this.getQuestionsForHypotheses(hypothesisIds).length > 0 &&
      this.getTestsForHypotheses(hypothesisIds).length > 0
    );
  }

  static getAllQuestions(): DiagnosticQuestionDef[] {
    return [...this.questions];
  }

  static getQuestionsForHypotheses(hypothesisIds: string[]): DiagnosticQuestionDef[] {
    const hypSet = new Set(hypothesisIds);
    return this.questions.filter((q) =>
      q.discriminatesBetween.some((id) => hypSet.has(id)),
    );
  }

  static getAllTests(): DiagnosticTestDef[] {
    return [...this.tests];
  }

  static getTestsForHypotheses(hypothesisIds: string[]): DiagnosticTestDef[] {
    const hypSet = new Set(hypothesisIds);
    return this.tests.filter((t) =>
      t.targetHypothesisIds.some((id) => hypSet.has(id)),
    );
  }

  static getAllAlerts(): ClinicalSafetyAlert[] {
    return [...this.alerts];
  }

  static getModulesMetadata(): KnowledgeModuleMetadata[] {
    return [
      {
        id: 'dor-toracica',
        title: 'Módulo 1: Dor Torácica / Dissecção Aguda de Aorta',
        presentationId: 'dor_toracica',
        version: '1.0.0',
        reviewer: 'Comitê Clínico de Emergências Cardiovasculares',
        reviewedAt: '2026-09-22',
        referencesCount: 6,
      },
      {
        id: 'dor-vertebral',
        title: 'Módulo 2: Dor Vertebral / Compressão Medular Aguda',
        presentationId: 'dor_vertebral',
        version: '1.0.0',
        reviewer: 'Comitê Clínico de Neurologia e Oncologia',
        reviewedAt: '2026-09-22',
        referencesCount: 7,
      },
      {
        id: 'dor-abdominal',
        title: 'Módulo 3: Dor Abdominal / Isquemia Mesentérica Aguda',
        presentationId: 'dor_abdominal',
        version: '1.0.0',
        reviewer: 'Comitê Clínico de Cirurgia do Abdome Agudo e Vascular',
        reviewedAt: '2026-09-22',
        referencesCount: 8,
      },
      {
        id: 'suspeita-infeccao',
        title: 'Módulo 4: Suspeita de Infecção / Sepse Inicial',
        presentationId: 'febre',
        version: '1.0.0',
        reviewer: 'Comitê Clínico de Terapia Intensiva e Infectologia',
        reviewedAt: '2026-09-22',
        referencesCount: 9,
      },
      {
        id: 'palpitacoes',
        title: 'Módulo 5: Palpitações / Taquiarritmias',
        presentationId: 'palpitacoes',
        version: '1.0.0',
        reviewer: 'Pendente de revisão clínica independente',
        reviewedAt: '2026-12-20',
        referencesCount: 6,
      },
      {
        id: 'sincope',
        title: 'Módulo 6: Síncope / Perda transitória da consciência',
        presentationId: 'sincope',
        version: '1.0.0',
        reviewer: 'Pendente de revisão clínica independente',
        reviewedAt: '2026-12-20',
        referencesCount: 5,
      },
      {
        id: 'choque',
        title: 'Módulo 7: Choque / Hipoperfusão tecidual',
        presentationId: 'choque',
        version: '1.0.0',
        reviewer: 'Pendente de revisão clínica independente',
        reviewedAt: '2026-12-20',
        referencesCount: new Set(HYPOTHESES_CHOQUE.flatMap((h) => h.clinicalReferences)).size,
      },
      {
        id: 'dispneia',
        title: 'Módulo 8: Dispneia / Falta de ar',
        presentationId: 'dispneia',
        version: '1.0.0',
        reviewer: 'Pendente de revisão clínica independente',
        reviewedAt: '2026-12-20',
        referencesCount: new Set(HYPOTHESES_DISPNEIA.flatMap((h) => h.clinicalReferences)).size,
      },
      {
        id: 'alteracao-consciencia',
        title: 'Módulo 9: Alteração de consciência / Delirium / Coma',
        presentationId: 'alteracao_consciencia',
        version: '1.0.0',
        reviewer: 'Pendente de revisão clínica independente',
        reviewedAt: '2026-12-20',
        referencesCount: new Set(HYPOTHESES_ALTERACAO_CONSCIENCIA.flatMap((h) => h.clinicalReferences)).size,
      },
      {
        id: 'deficit-neurologico',
        title: 'Módulo 10: Déficit neurológico focal agudo',
        presentationId: 'deficit_neurologico',
        version: '1.0.0',
        reviewer: 'Pendente de revisão clínica independente',
        reviewedAt: '2026-12-20',
        referencesCount: new Set(HYPOTHESES_DEFICIT_NEUROLOGICO.flatMap((h) => h.clinicalReferences)).size,
      },
      {
        id: 'sangramento',
        title: 'Módulo 11: Sangramento agudo',
        presentationId: 'sangramento',
        version: '1.0.0',
        reviewer: 'Pendente de revisão clínica independente',
        reviewedAt: '2026-12-20',
        referencesCount: new Set(HYPOTHESES_SANGRAMENTO.flatMap((h) => h.clinicalReferences)).size,
      },
      {
        id: 'cefaleia-aguda',
        title: 'Módulo 12: Cefaleia aguda / Trovoada',
        presentationId: 'cefaleia_aguda',
        version: '1.0.0',
        reviewer: 'Pendente de revisão clínica independente',
        reviewedAt: '2026-12-20',
        referencesCount: new Set(HYPOTHESES_CEFALEIA_AGUDA.flatMap((h) => h.clinicalReferences)).size,
      },
    ];
  }
}

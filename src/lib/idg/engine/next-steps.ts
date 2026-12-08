import type {
  IDGState,
  EvaluatedHypothesis,
  ClinicalSafetyAlert,
  DiagnosticTestDef,
} from '../types';

export interface ExameSugeridoEstruturado {
  id: string;
  nome: string;
  status: 'sugerido';
}

export interface ProximosPassosClinicos {
  dadosFaltantes: string[];
  hipotesesEixo1Probabilidade: string[];
  hipotesesEixo2Periculosidade: string[];
  examesSugeridos: ExameSugeridoEstruturado[];
  riscosImediatos: string[];
  limitacoes: string[];
}

/**
 * Estrutura próximos passos clínicos sem atuar como prescritor automático,
 * mantendo separação estrita entre Eixo 1 (probabilidade diagnóstica) e
 * Eixo 2 (periculosidade iminente), e marcando exames explicitamente como 'sugerido'.
 */
export function estruturarProximosPassos(
  state: IDGState,
  axis1: EvaluatedHypothesis[],
  axis2: EvaluatedHypothesis[],
  alerts: ClinicalSafetyAlert[],
  suggestedTests: DiagnosticTestDef[],
): ProximosPassosClinicos {
  const dadosFaltantes: string[] = [];
  if (state.presentations.length === 0) {
    dadosFaltantes.push('Apresentação clínica principal não informada.');
  }
  if (Object.keys(state.findings).length === 0) {
    dadosFaltantes.push('Nenhum achado clínico estruturado registrado.');
  }

  return {
    dadosFaltantes,
    hipotesesEixo1Probabilidade: axis1
      .filter((h) => h.status === 'sustentada' || h.status === 'possivel')
      .map((h) => h.def.name),
    hipotesesEixo2Periculosidade: axis2
      .filter((h) => h.status !== 'improvavel_ou_excluida')
      .map((h) => h.def.name),
    examesSugeridos: suggestedTests.map((t) => ({
      id: t.id,
      nome: t.name,
      status: 'sugerido',
    })),
    riscosImediatos: alerts.map((a) => a.title),
    limitacoes: [
      'Apoio à decisão clínica: não substitui julgamento médico nem constitui prescrição automática.',
    ],
  };
}

import type { PatientSessionState } from '../patient-state/types';
import type { ContextoPaciente, ResultadoDisponivel } from '../calc-engine/types';
import { registry } from '../calc-engine/registry';
import { calcularDisponiveis } from '../calc-engine/engine';
import { avaliarElegibilidade } from '../eligibility/evaluator';
import type { ResultadoElegibilidade } from '../eligibility/types';
import { getValidatedGeneralContext } from '../patient-state/session-store';

export function hasClinicalValue(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim() !== '';
  return typeof value !== 'number' || Number.isFinite(value);
}

export type CategoriaFerramentaContexto =
  | 'elegivel_calculada'
  | 'pendente_dados'
  | 'nao_elegivel'
  | 'indeterminada'
  | 'erro';

export type PrioridadeContextual =
  | 'relevante_apresentacao'
  | 'complementar'
  | 'condicional'
  | 'nao_pertinente';

export interface FerramentaContextual {
  ferramentaId: string;
  nome: string;
  dominio: string;
  categoria: CategoriaFerramentaContexto;
  prioridade: PrioridadeContextual;
  elegibilidade: ResultadoElegibilidade;
  resultado?: ResultadoDisponivel;
}

export interface ResumoMotorContexto {
  ferramentas: FerramentaContextual[];
  elegiveisCalculadas: FerramentaContextual[];
  pendentesDados: FerramentaContextual[];
  naoElegiveis: FerramentaContextual[];
  indeterminadas: FerramentaContextual[];
}

/**
 * Avalia o PatientSessionState atual, classifica e prioriza todas as ferramentas
 * do registro usando a elegibilidade da Etapa 4 e o motor de cálculo.
 * Nunca presume dados ausentes.
 */
export function avaliarContextoClinico(
  session: PatientSessionState,
  opcoes?: { gestante?: boolean; dataNascimento?: string; dataReferencia?: string },
): ResumoMotorContexto {
  const { data: validatedGeneral } = getValidatedGeneralContext(session);
  const general = validatedGeneral as ContextoPaciente;
  const gestante = opcoes?.gestante ?? Boolean(
    hasClinicalValue(session.obstetric?.dum) ||
    hasClinicalValue(session.obstetric?.usgData) ||
    hasClinicalValue(session.obstetric?.pesoPreGestacionalKg),
  );

  const resultadosCalculo = calcularDisponiveis(general, registry);
  const calculoPorId = new Map<string, ResultadoDisponivel>(
    resultadosCalculo.map((r) => [r.calc.id, r]),
  );

  const idadeAnos = typeof general.idade === 'number' && Number.isFinite(general.idade)
    ? general.idade
    : undefined;
  const sexo = typeof general.sexo === 'string' ? general.sexo : undefined;

  const ferramentas: FerramentaContextual[] = registry.map((calc) => {
    const elegibilidade = avaliarElegibilidade(calc.id, {
      dataNascimento: opcoes?.dataNascimento,
      dataReferencia: opcoes?.dataReferencia,
      idadeAnos,
      sexo,
      gestante,
      camposPresentes: general as Record<string, unknown>,
    });

    const calculo = calculoPorId.get(calc.id);
    let categoria: CategoriaFerramentaContexto;
    let prioridade: PrioridadeContextual = 'complementar';

    if (elegibilidade.estado === 'nao_elegivel') {
      categoria = 'nao_elegivel';
      prioridade = 'nao_pertinente';
    } else if (elegibilidade.estado === 'elegibilidade_indeterminada') {
      categoria = 'indeterminada';
      prioridade = 'condicional';
    } else if (elegibilidade.estado === 'erro_avaliacao' || calculo?.status === 'erro') {
      categoria = 'erro';
      prioridade = 'condicional';
    } else if (elegibilidade.estado === 'dados_insuficientes' || calculo?.status === 'incompleto') {
      categoria = 'pendente_dados';
      prioridade = 'condicional';
    } else {
      categoria = 'elegivel_calculada';
      prioridade = 'relevante_apresentacao';
    }

    return {
      ferramentaId: calc.id,
      nome: calc.nome,
      dominio: calc.dominioClinico ?? 'geral',
      categoria,
      prioridade,
      elegibilidade,
      resultado: categoria === 'elegivel_calculada' || categoria === 'erro' ? calculo : undefined,
    };
  });

  return {
    ferramentas,
    elegiveisCalculadas: ferramentas.filter((f) => f.categoria === 'elegivel_calculada'),
    pendentesDados: ferramentas.filter((f) => f.categoria === 'pendente_dados'),
    naoElegiveis: ferramentas.filter((f) => f.categoria === 'nao_elegivel'),
    indeterminadas: ferramentas.filter((f) => f.categoria === 'indeterminada'),
  };
}

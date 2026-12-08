import type { PatientSessionState } from '../patient-state/types';
import { calcularIdadeRealAnos } from '../eligibility/pediatric-age';
import { avaliarContextoClinico, type ResumoMotorContexto } from './context-engine';

export interface ContextoModulosEspecializados {
  gestacao: {
    ativa: boolean;
    pesoPreGestacionalKg?: number;
    dum?: string;
    igPreferencia?: 'auto' | 'dum' | 'usg';
  };
  pediatria: {
    ativa: boolean;
    idadeRealAnos?: number;
  };
  psiquiatria: {
    ativa: boolean;
    possuiEstadoMental: boolean;
  };
  resumoMotor: ResumoMotorContexto;
}

/**
 * Integra os módulos especializados (Gestação, Pediatria, Psiquiatria) ao
 * Motor de Contexto preservando isolamento estrito de campos específicos
 * (ex.: pesoPreGestacionalKg nunca vaza para general.peso).
 */
export function avaliarModulosEspecializados(
  session: PatientSessionState,
  opcoes?: { dataNascimento?: string; dataReferencia?: string },
): ContextoModulosEspecializados {
  const obs = session.obstetric || {};
  const ped = session.pediatric || {};
  const mental = session.mentalState || {};

  const gestacaoAtiva = Boolean(
    obs.dum || obs.usgData || obs.pesoPreGestacionalKg !== undefined || obs.pesoAtualKg !== undefined,
  );

  let idadeRealAnos: number | undefined;
  if (opcoes?.dataNascimento) {
    const res = calcularIdadeRealAnos(opcoes.dataNascimento, opcoes.dataReferencia);
    if (res.valida) idadeRealAnos = res.idadeAnos;
  } else if (typeof ped.idadeAnos === 'number' && Number.isFinite(ped.idadeAnos)) {
    idadeRealAnos = ped.idadeAnos;
  }

  const pediatriaAtiva = Boolean(
    (idadeRealAnos !== undefined && idadeRealAnos < 18) ||
    ped.pesoNascerGramas !== undefined ||
    ped.perimetroCefalicoCm !== undefined,
  );

  const possuiEstadoMental = Boolean(
    mental.textoGerado ||
    mental.sumulaFormatada ||
    (mental.achadosSelecionados && Object.keys(mental.achadosSelecionados).length > 0),
  );

  const resumoMotor = avaliarContextoClinico(session, {
    gestante: gestacaoAtiva,
    dataNascimento: opcoes?.dataNascimento,
    dataReferencia: opcoes?.dataReferencia,
  });

  return {
    gestacao: {
      ativa: gestacaoAtiva,
      pesoPreGestacionalKg: obs.pesoPreGestacionalKg ?? undefined,
      dum: obs.dum,
      igPreferencia: obs.igPreferencia,
    },
    pediatria: {
      ativa: pediatriaAtiva,
      idadeRealAnos,
    },
    psiquiatria: {
      ativa: possuiEstadoMental,
      possuiEstadoMental,
    },
    resumoMotor,
  };
}

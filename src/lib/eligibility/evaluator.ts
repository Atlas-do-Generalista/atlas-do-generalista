import { registry } from '../calc-engine/registry';
import { calcularIdadeRealAnos } from './pediatric-age';
import type {
  CriterioElegibilidadeFerramenta,
  ContextoElegibilidade,
  ResultadoElegibilidade,
} from './types';

/**
 * Inventário de elegibilidade das ferramentas do calc-engine.
 * Ferramentas sem critério etário/populacional formalmente documentado são
 * marcadas com `lacunaDocumental: true` e retornam `elegibilidade_indeterminada`.
 */
export const INVENTARIO_ELEGIBILIDADE: Record<string, CriterioElegibilidadeFerramenta> = {
  news2: {
    ferramentaId: 'news2',
    populacaoValidada: 'Adultos (>= 16 anos), não gestantes',
    idadeMinAnos: 16,
    excluirGestacao: true,
    fonteCientifica: 'Royal College of Physicians — NEWS2 (2017)',
  },
  qsofa: {
    ferramentaId: 'qsofa',
    populacaoValidada: 'Adultos (>= 18 anos) com suspeita de infecção',
    idadeMinAnos: 18,
    fonteCientifica: 'Sepsis-3 (Singer et al., JAMA 2016)',
  },
  sofa2: {
    ferramentaId: 'sofa2',
    populacaoValidada: 'Adultos (>= 18 anos) em cuidados intensivos',
    idadeMinAnos: 18,
    fonteCientifica: 'SOFA / SOFA-2',
  },
  apache2: {
    ferramentaId: 'apache2',
    populacaoValidada: 'Adultos (>= 18 anos) em UTI',
    idadeMinAnos: 18,
    fonteCientifica: 'Knaus et al., Crit Care Med 1985',
  },
  ckd_epi_2021: {
    ferramentaId: 'ckd_epi_2021',
    populacaoValidada: 'Adultos (>= 18 anos)',
    idadeMinAnos: 18,
    sexoPermitido: ['feminino', 'masculino'],
    fonteCientifica: 'Inker et al., NEJM 2021 (CKD-EPI 2021)',
  },
  cockcroft_gault: {
    ferramentaId: 'cockcroft_gault',
    populacaoValidada: 'Adultos (>= 18 anos)',
    idadeMinAnos: 18,
    sexoPermitido: ['feminino', 'masculino'],
    fonteCientifica: 'Cockcroft & Gault, Nephron 1976',
  },
  padua: {
    ferramentaId: 'padua',
    populacaoValidada: 'Pacientes clínicos internados adultos (>= 18 anos)',
    idadeMinAnos: 18,
    fonteCientifica: 'Barbar et al., J Thromb Haemost 2010',
  },
  rcri: {
    ferramentaId: 'rcri',
    populacaoValidada: 'Adultos (>= 18 anos) em avaliação pré-operatória não cardíaca',
    idadeMinAnos: 18,
    fonteCientifica: 'Lee et al., Circulation 1999',
  },
  hiss: {
    ferramentaId: 'hiss',
    populacaoValidada: 'Pacientes com traumatismo cranioencefálico',
    fonteCientifica: 'Stein & Spettell, J Trauma 1995',
    lacunaDocumental: true,
  },
};

export function avaliarElegibilidade(
  ferramentaId: string,
  contexto: ContextoElegibilidade,
): ResultadoElegibilidade {
  const calc = registry.find((c) => c.id === ferramentaId);
  if (!calc) {
    return {
      ferramentaId,
      estado: 'erro_avaliacao',
      motivo: `Ferramenta '${ferramentaId}' não encontrada no registro.`,
    };
  }

  const criterio = INVENTARIO_ELEGIBILIDADE[ferramentaId];
  if (!criterio || criterio.lacunaDocumental) {
    return {
      ferramentaId,
      estado: 'elegibilidade_indeterminada',
      motivo: 'Critérios formais de elegibilidade populacional não documentados para esta ferramenta.',
    };
  }

  // 1. Exclusão por gestação
  if (criterio.excluirGestacao && contexto.gestante === true) {
    return {
      ferramentaId,
      estado: 'nao_elegivel',
      motivo: `Ferramenta não aplicável em gestantes (${criterio.populacaoValidada}).`,
    };
  }
  if (criterio.requerGestacao && contexto.gestante !== true) {
    return {
      ferramentaId,
      estado: 'nao_elegivel',
      motivo: 'Ferramenta exclusiva para gestantes.',
    };
  }

  // 2. Idade real (data de nascimento tem precedência; nunca presumir adulto)
  let idadeAnos: number | undefined;
  if (contexto.dataNascimento !== undefined) {
    const resIdade = calcularIdadeRealAnos(contexto.dataNascimento, contexto.dataReferencia);
    if (!resIdade.valida) {
      return {
        ferramentaId,
        estado: 'dados_insuficientes',
        motivo: resIdade.motivo,
      };
    }
    idadeAnos = resIdade.idadeAnos;
  } else if (typeof contexto.idadeAnos === 'number' && Number.isFinite(contexto.idadeAnos) && contexto.idadeAnos >= 0) {
    idadeAnos = contexto.idadeAnos;
  }

  if (criterio.idadeMinAnos !== undefined || criterio.idadeMaxAnos !== undefined) {
    if (idadeAnos === undefined) {
      return {
        ferramentaId,
        estado: 'dados_insuficientes',
        motivo: 'Idade ou data de nascimento necessária para verificar elegibilidade etária.',
      };
    }
    if (criterio.idadeMinAnos !== undefined && idadeAnos < criterio.idadeMinAnos) {
      return {
        ferramentaId,
        estado: 'nao_elegivel',
        idadeCalculadaAnos: idadeAnos,
        motivo: `Idade (${idadeAnos} anos) inferior ao mínimo validado (${criterio.idadeMinAnos} anos).`,
      };
    }
    if (criterio.idadeMaxAnos !== undefined && idadeAnos > criterio.idadeMaxAnos) {
      return {
        ferramentaId,
        estado: 'nao_elegivel',
        idadeCalculadaAnos: idadeAnos,
        motivo: `Idade (${idadeAnos} anos) superior ao máximo validado (${criterio.idadeMaxAnos} anos).`,
      };
    }
  }

  // 3. Sexo biológico quando exigido
  if (criterio.sexoPermitido && criterio.sexoPermitido.length > 0) {
    const sexoNorm = (contexto.sexo || '').toLowerCase().trim();
    if (!sexoNorm) {
      return {
        ferramentaId,
        estado: 'dados_insuficientes',
        idadeCalculadaAnos: idadeAnos,
        motivo: 'Sexo biológico necessário para verificar elegibilidade.',
      };
    }
    if (!criterio.sexoPermitido.includes(sexoNorm as 'feminino' | 'masculino')) {
      return {
        ferramentaId,
        estado: 'nao_elegivel',
        idadeCalculadaAnos: idadeAnos,
        motivo: `Sexo '${contexto.sexo}' fora da população validada.`,
      };
    }
  }

  // 4. Campos obrigatórios da ferramenta (quando contexto.camposPresentes for fornecido)
  if (contexto.camposPresentes) {
    const faltantes = calc.entradas.filter((campo) => {
      const v = contexto.camposPresentes![campo];
      return v === null || v === undefined || v === '' || (typeof v === 'number' && !Number.isFinite(v));
    });
    if (faltantes.length > 0) {
      return {
        ferramentaId,
        estado: 'dados_insuficientes',
        idadeCalculadaAnos: idadeAnos,
        camposFaltantes: faltantes,
        motivo: `Campos obrigatórios ausentes: ${faltantes.join(', ')}.`,
      };
    }
  }

  return {
    ferramentaId,
    estado: 'elegivel',
    idadeCalculadaAnos: idadeAnos,
    motivo: `Elegível (${criterio.populacaoValidada}).`,
  };
}

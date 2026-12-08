export type EstadoElegibilidade =
  | 'elegivel'
  | 'nao_elegivel'
  | 'elegibilidade_indeterminada'
  | 'dados_insuficientes'
  | 'erro_avaliacao';

export interface CriterioElegibilidadeFerramenta {
  ferramentaId: string;
  populacaoValidada: string;
  idadeMinAnos?: number;
  idadeMaxAnos?: number;
  sexoPermitido?: readonly ('feminino' | 'masculino')[];
  requerGestacao?: boolean;
  excluirGestacao?: boolean;
  fonteCientifica: string;
  lacunaDocumental?: boolean;
}

export interface ContextoElegibilidade {
  dataNascimento?: string;
  dataReferencia?: string;
  idadeAnos?: number;
  sexo?: string;
  gestante?: boolean;
  camposPresentes?: Record<string, unknown>;
}

export interface ResultadoElegibilidade {
  ferramentaId: string;
  estado: EstadoElegibilidade;
  motivo: string;
  idadeCalculadaAnos?: number;
  camposFaltantes?: string[];
}

export type StatusRevisaoCientifica =
  | 'revisado'
  | 'pendente_revisao'
  | 'desatualizado'
  | 'evidencia_insuficiente';

export type TipoRegraClinica =
  | 'definicao_diagnostica'
  | 'criterio_gravidade'
  | 'contraindicacao'
  | 'calculo'
  | 'alerta_emergencia'
  | 'recomendacao';

export type CriticidadeRegra = 'rotineira' | 'alta' | 'critica';

export interface RegistroEvidencia {
  id: string;
  nome: string;
  referenciaBibliografica: string;
  doi?: string;
  url?: string;
  populacaoValidacao: string;
  contextoClinico: string;
  limitacoes: readonly string[];
  dataCadastro?: string;
  dataRevisao?: string;
  versao: string;
}
export interface RegistroRegraClinica {
  id: string;
  nome: string;
  tipo: TipoRegraClinica;
  criticidade: CriticidadeRegra;
  evidenciaIds: readonly string[];
  statusRevisao: StatusRevisaoCientifica;
  contextoClinico: string;
  limitacoes: readonly string[];
  dataCadastro?: string;
  dataRevisao?: string;
  versao: string;
  revisor?: string;
}

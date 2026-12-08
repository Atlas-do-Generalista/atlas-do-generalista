import { UNIDADES_CANONICAS } from '../calc-engine/types';
import { registry } from '../calc-engine/registry';
import { DERIVED_FIELD_DEPENDENCIES } from '../patient-state/form-sync';

export type TipoCampoClinico = 'number' | 'boolean' | 'string';
export type PapelCampoClinico = 'primario' | 'derivado';

export interface DefinicaoCampoClinico {
  id: string;
  nome: string;
  tipo: TipoCampoClinico;
  unidade?: string;
  papel: PapelCampoClinico;
  dependencias: readonly string[];
  consumidores: readonly string[];
  segurancaClinica: string;
}

const FIELD_LABELS: Record<string, { nome: string; tipo: TipoCampoClinico; segurancaClinica: string }> = {
  idade: { nome: 'Idade', tipo: 'number', segurancaClinica: 'Obrigatório para elegibilidade etária; não presumir adulto.' },
  sexo: { nome: 'Sexo biológico', tipo: 'string', segurancaClinica: 'Necessário para fórmulas sexo-dependentes (ex.: CKD-EPI).' },
  peso: { nome: 'Peso atual', tipo: 'number', segurancaClinica: 'Isolado de pesoPreGestacionalKg na Gestação.' },
  altura: { nome: 'Altura', tipo: 'number', segurancaClinica: 'Usado em IMC, peso ideal e peso ajustado.' },
  pas: { nome: 'Pressão Arterial Sistólica (PAS)', tipo: 'number', segurancaClinica: 'Crítico em qSOFA, SOFA-2, NEWS2 e Shock Index.' },
  pad: { nome: 'Pressão Arterial Diastólica (PAD)', tipo: 'number', segurancaClinica: 'Usado em PAM e SOFA-2.' },
  fc: { nome: 'Frequência Cardíaca (FC)', tipo: 'number', segurancaClinica: 'Crítico em NEWS2, Shock Index e APACHE II.' },
  fr: { nome: 'Frequência Respiratória (FR)', tipo: 'number', segurancaClinica: 'Crítico em qSOFA, NEWS2 e APACHE II.' },
  temperatura: { nome: 'Temperatura Corporal', tipo: 'number', segurancaClinica: 'Crítico em NEWS2, APACHE II e MEOWS.' },
  spo2: { nome: 'Saturação de Oxigênio (SpO2)', tipo: 'number', segurancaClinica: 'Crítico em NEWS2 e SOFA-2.' },
  gcs: { nome: 'Escala de Coma de Glasgow (Total)', tipo: 'number', segurancaClinica: 'Derivado de ocular/verbal/motora; invalidado se base for apagada.' },
  leucocitos: { nome: 'Leucócitos', tipo: 'number', segurancaClinica: 'Unidade canônica ×10³/µL (APACHE II).' },
  plaquetas: { nome: 'Plaquetas', tipo: 'number', segurancaClinica: 'Unidade canônica ×10³/µL (SOFA-2).' },
  creatinina: { nome: 'Creatinina', tipo: 'number', segurancaClinica: 'Usado em CKD-EPI, Cockcroft-Gault e SOFA-2.' },
  bilirrubina: { nome: 'Bilirrubina Total', tipo: 'number', segurancaClinica: 'Usado em Child-Pugh e SOFA-2.' },
  sodio: { nome: 'Sódio Sérico', tipo: 'number', segurancaClinica: 'Usado em osmolaridade, ânion gap e sódio corrigido.' },
  potassio: { nome: 'Potássio Sérico', tipo: 'number', segurancaClinica: 'Usado em APACHE II e osmolaridade plasmática.' },
  glicemia: { nome: 'Glicemia', tipo: 'number', segurancaClinica: 'Usado em osmolaridade e sódio corrigido pela glicemia.' },
  albumina: { nome: 'Albumina', tipo: 'number', segurancaClinica: 'Usado em Child-Pugh, cálcio corrigido e ânion gap corrigido.' },
  imc: { nome: 'Índice de Massa Corporal (IMC)', tipo: 'number', segurancaClinica: 'Derivado de peso e altura.' },
  pam: { nome: 'Pressão Arterial Média (PAM)', tipo: 'number', segurancaClinica: 'Derivado de PAS e PAD.' },
  fio2: { nome: 'Fração Inspirada de O2 (FiO2)', tipo: 'number', segurancaClinica: 'Derivado de fio2_percent ou o2_suplementar=false (0.21).' },
};

function buildCatalog(): Record<string, DefinicaoCampoClinico> {
  const consumersByField = new Map<string, string[]>();
  for (const calc of registry) {
    for (const entrada of calc.entradas) {
      const list = consumersByField.get(entrada) ?? [];
      list.push(calc.id);
      consumersByField.set(entrada, list);
    }
  }

  const allIds = new Set<string>([
    ...Object.keys(UNIDADES_CANONICAS),
    ...Object.keys(DERIVED_FIELD_DEPENDENCIES),
    ...consumersByField.keys(),
  ]);

  const catalog: Record<string, DefinicaoCampoClinico> = {};
  for (const id of allIds) {
    const meta = FIELD_LABELS[id];
    const deps = DERIVED_FIELD_DEPENDENCIES[id] ?? [];
    catalog[id] = {
      id,
      nome: meta?.nome ?? id,
      tipo: meta?.tipo ?? 'number',
      unidade: UNIDADES_CANONICAS[id],
      papel: deps.length > 0 ? 'derivado' : 'primario',
      dependencias: deps,
      consumidores: consumersByField.get(id) ?? [],
      segurancaClinica: meta?.segurancaClinica ?? 'Campo extraído do registro de calculadoras/unidades.',
    };
  }

  return catalog;
}

export const CATALOGO_CAMPOS_CLINICOS: Record<string, DefinicaoCampoClinico> = buildCatalog();

export function getFieldDefinition(id: string): DefinicaoCampoClinico | undefined {
  return CATALOGO_CAMPOS_CLINICOS[id];
}

export function getDependentDerivedFields(baseFieldId: string): string[] {
  const dependents: string[] = [];
  for (const [derivedId, deps] of Object.entries(DERIVED_FIELD_DEPENDENCIES)) {
    if (deps.includes(baseFieldId)) {
      dependents.push(derivedId);
    }
  }
  return dependents;
}

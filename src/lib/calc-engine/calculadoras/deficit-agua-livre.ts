import type { Calculadora, ContextoPaciente, ResultadoCalculadora } from '../types';

/**
 * Estimativa de água corporal total (ACT) por coeficiente fixo.
 *
 * Coeficientes convencionais, aproximados por sexo e faixa etária. São
 * heurísticas de uso corrente, NÃO derivadas das equações antropométricas de
 * Watson. Permanecem provisórios até a revisão científica documentada em
 * docs/auditoria/PESQUISA-AGUA-CORPORAL-TOTAL.md.
 */
function fatorAguaCorporalTotal(sexo: ContextoPaciente['sexo'], idade: number): number {
  if (sexo === 'masculino') return idade >= 65 ? 0.5 : 0.6;
  return idade >= 65 ? 0.45 : 0.5;
}

export const deficitAguaLivre: Calculadora = {
  id: 'deficit-agua-livre',
  nome: 'Déficit de Água Livre (estimativa)',
  categoria: 'laboratorio e metabolico',
  tipoMetrica: 'medida_calculada',
  dominioClinico: 'metabolismo',
  entradas: ['sodio', 'peso', 'sexo', 'idade'],
  calcular: (dados: ContextoPaciente): ResultadoCalculadora => {
    const na = dados.sodio as number;
    const peso = dados.peso as number;
    const sexo = dados.sexo;
    const idade = dados.idade as number;

    const fatorAct = fatorAguaCorporalTotal(sexo, idade);
    const act = Number((fatorAct * peso).toFixed(1));
    const deficit = Number((act * ((na / 140) - 1)).toFixed(1));
    const valor = deficit > 0 ? deficit : 0;

    let nivelGravidade: 'normal' | 'atencao' | 'alerta' | 'critico' = 'normal';
    if (na >= 160) nivelGravidade = 'critico';
    else if (na > 150) nivelGravidade = 'alerta';
    else if (na > 145) nivelGravidade = 'atencao';

    return {
      valor,
      unidade: 'litros',
      resumo: `Déficit de água livre estimado: ${valor} L (Na ${na} mEq/L; ACT estimada ${act} L = ${fatorAct} × ${peso} kg) — estimativa, não é prescrição de volume`,
      nivelGravidade,
      detalhamento: [
        { campo: 'sodio', valor: na, descricao: 'Sódio sérico atual' },
        { campo: 'peso', valor: peso, descricao: 'Peso corporal' },
        { campo: 'idade', valor: idade, descricao: 'Idade usada no coeficiente de ACT (nunca presumida)' },
        { campo: 'sexo', valor: sexo, descricao: 'Sexo biológico usado no coeficiente de ACT' },
        { campo: 'fator_act', valor: fatorAct, descricao: `Coeficiente fixo de água corporal total (${sexo === 'masculino' ? 'homem' : 'mulher'} ${idade >= 65 ? '≥65' : '<65'} anos)` },
        { campo: 'act', valor: act, descricao: `Água corporal total estimada (${fatorAct} × ${peso} kg)` },
        { campo: 'deficit', valor, descricao: 'Déficit de água livre = ACT × ([Na/140] − 1)' },
      ],
      avisos: [
        'ESTIMATIVA, NÃO PRESCRIÇÃO: este valor é uma aproximação do volume de água livre necessário para levar o sódio a 140 mEq/L. A reposição deve ser prescrita, titulada e monitorada pelo médico, considerando perdas em curso, estado volêmico e comorbidades.',
        'COEFICIENTE FIXO DE ACT: 0,60 (homem <65), 0,50 (homem ≥65), 0,50 (mulher <65) e 0,45 (mulher ≥65) são aproximações convencionais. Equações antropométricas (Watson) e composição corporal (obesidade, sarcopenia, edema) alteram substancialmente a ACT estimada. Ver docs/auditoria/PESQUISA-AGUA-CORPORAL-TOTAL.md.',
        'ATENÇÃO CLÍNICA: A correção do sódio sérico não deve exceder 8 a 10 mEq/L em 24 horas para evitar edema cerebral agudo e desmielinização. Some as perdas insensíveis em curso ao volume calculado.',
      ],
    };
  },
  interpretar: (resultado) => {
    const v = Number(resultado.valor);
    if (v <= 0) {
      return `Déficit de água livre estimado: 0 L. Sódio sérico ≤140 mEq/L não gera déficit positivo por esta fórmula (o método não é aplicável para hiponatremia).`;
    }
    return `Déficit de água livre estimado: ${v} litros de água pura (aproximação). A reposição deve ser prescrita e titulada pelo médico, com limite de correção de 8 a 10 mEq/L de sódio em 24 horas.`;
  },
  populacaoAlvo: 'Adultos com hipernatremia (Na > 145 mEq/L) e dados de peso, sexo e idade disponíveis.',
  limitacoes: [
    'Usa coeficientes fixos de água corporal total, não a equação antropométrica de Watson.',
    'Não considera perdas em curso, estado volêmico, edema, obesidade, sarcopenia ou desnutrição.',
    'Não é uma prescrição de volume nem substitui a fórmula de Adrogué-Madias para estimar a variação do sódio.',
    'A idade é obrigatória: o coeficiente de ACT depende dela e nunca é presumida.',
  ],
  referencias: [
    {
      titulo: 'Adrogué HJ, Madias NE. Hypernatremia. N Engl J Med. 2000;342(20):1493-1499.',
      url: 'https://doi.org/10.1056/NEJM200005183422006',
    },
    {
      titulo: 'Watson PE, Watson ID, Batt RD. Total body water volumes for adult males and females estimated from simple anthropometric measurements. Am J Clin Nutr. 1980;33(1):27-39.',
      url: 'https://doi.org/10.1093/ajcn/33.1.27',
    },
  ],
  versao: 'Convencional com premissas explícitas (provisória)',
  ultimaRevisao: '2026-12-20',
  validar: (d) => {
    const erros: string[] = [];
    if (typeof d.sodio !== 'number' || !Number.isFinite(d.sodio) || d.sodio <= 0) {
      erros.push('Sódio deve ser numérico, finito e maior que zero.');
    }
    if (typeof d.peso !== 'number' || !Number.isFinite(d.peso) || d.peso <= 0) {
      erros.push('Peso deve ser numérico, finito e maior que zero.');
    }
    if (typeof d.idade !== 'number' || !Number.isFinite(d.idade) || d.idade < 0) {
      erros.push('Idade deve ser numérica, finita e não negativa (nunca é presumida).');
    }
    if (d.sexo !== 'feminino' && d.sexo !== 'masculino') {
      erros.push('Selecione feminino ou masculino para estimar a água corporal total.');
    }
    return erros;
  },
};

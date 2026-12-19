import type { Calculadora, ContextoPaciente, ResultadoDisponivel } from './types';
import { isAbsentClinicalValue } from '../clinical-fields/contracts';

/**
 * Representações textuais que nunca são válidas para um campo clínico
 * estruturado. Comum em JSON importado/legado (`"true"`, `"false"`, `"NaN"`).
 * Não cobre códigos categóricos legítimos: esses continuam sob responsabilidade
 * do `validar` de cada calculadora.
 */
const SENTINELAS_TEXTUAIS_INVALIDAS = new Set([
  'true',
  'false',
  'NaN',
  'Infinity',
  '-Infinity',
]);

/**
 * Resolve entradas ausentes ou numericamente inválidas antes do cálculo.
 *
 * Além da ausência explícita (null/undefined/''/NaN/Infinity), garante que
 * qualquer valor declarado em `entradas` que seja um número não finito seja
 * tratado como indisponível, mesmo quando a calculadora possui uma lógica
 * condicional própria em `obterEntradasFaltantes`.
 */
export function resolverEntradasFaltantes(
  calc: Calculadora,
  dados: ContextoPaciente,
): string[] {
  const faltando = calc.obterEntradasFaltantes
    ? [...calc.obterEntradasFaltantes(dados)]
    : calc.entradas.filter((campo) => isAbsentClinicalValue(dados[campo]));

  for (const campo of calc.entradas) {
    const valor = dados[campo];
    if (typeof valor === 'number' && !Number.isFinite(valor)) {
      faltando.push(campo);
    }
  }

  return [...new Set(faltando)];
}

/**
 * Identifica valores textuais que nunca são válidos para um campo estruturado
 * (por exemplo, `"true"` ou `"NaN"` vindos de JSON importado/legado). Diferente
 * de ausência: aqui o dado existe, mas viola o contrato de tipo.
 */
export function resolverEntradasComTipoInvalido(
  calc: Calculadora,
  dados: ContextoPaciente,
): string[] {
  return calc.entradas.filter((campo) => {
    const valor = dados[campo];
    return typeof valor === 'string' && SENTINELAS_TEXTUAIS_INVALIDAS.has(valor.trim());
  });
}

export function calcularDisponiveis(
  dados: ContextoPaciente,
  registry: readonly Calculadora[],
): ResultadoDisponivel[] {
  return registry.map((calc): ResultadoDisponivel => {
    const faltando = resolverEntradasFaltantes(calc, dados);

    if (faltando.length > 0) {
      return { calc, status: 'incompleto', faltando };
    }

    const tiposInvalidos = resolverEntradasComTipoInvalido(calc, dados);
    if (tiposInvalidos.length > 0) {
      return {
        calc,
        status: 'erro',
        erro: `Valor incompatível com o contrato clínico em: ${tiposInvalidos.join(', ')}. Informe número ou booleano nativo, não texto ("true", "false", "NaN").`,
      };
    }

    const problemas = calc.validar?.(dados) ?? [];
    if (problemas.length > 0) {
      return { calc, status: 'erro', erro: problemas.join(' ') };
    }

    try {
      const resultado = calc.calcular(dados);
      if (
        !resultado ||
        typeof resultado.valor !== 'number' ||
        !Number.isFinite(resultado.valor)
      ) {
        return {
          calc,
          status: 'erro',
          erro: `O cálculo de ${calc.nome} produziu um resultado não numérico ou não finito; revise as entradas antes de interpretar.`,
        };
      }
      return { calc, status: 'ok', resultado };
    } catch (error) {
      const mensagem = error instanceof Error ? error.message : 'Erro desconhecido.';
      return { calc, status: 'erro', erro: mensagem };
    }
  });
}

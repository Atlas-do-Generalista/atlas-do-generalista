import { describe, expect, it } from 'vitest';
import { imc } from '../calculadoras/imc';

/**
 * Fronteiras de classificação da OMS. Com altura de 100 cm, o IMC é
 * numericamente igual ao peso informado, permitindo testar cada limite.
 */
function classificar(valorImc: number) {
  return imc.calcular({ peso: valorImc, altura: 100 });
}

describe('IMC — fronteiras da classificação OMS', () => {
  it.each([
    [18.4, 'Baixo peso', 'atencao'],
    [18.5, 'Eutrofia', 'normal'],
    [24.9, 'Eutrofia', 'normal'],
    [25.0, 'Sobrepeso', 'atencao'],
    [29.9, 'Sobrepeso', 'atencao'],
    [30.0, 'Obesidade Grau I', 'atencao'],
    [34.9, 'Obesidade Grau I', 'atencao'],
    [35.0, 'Obesidade Grau II (severa)', 'alerta'],
    [39.9, 'Obesidade Grau II (severa)', 'alerta'],
    [40.0, 'Obesidade Grau III (mórbida)', 'critico'],
  ] as const)('IMC %s → %s', (valor, classificacao, gravidade) => {
    const resultado = classificar(valor);
    expect(resultado.valor).toBeCloseTo(valor, 1);
    expect(resultado.resumo).toContain(classificacao);
    expect(resultado.nivelGravidade).toBe(gravidade);
  });

  it('interpretar cobre todas as faixas sem lançar', () => {
    for (const valor of [15, 20, 27, 32, 37, 45]) {
      const texto = imc.interpretar?.(classificar(valor));
      expect(texto).toContain('IMC');
    }
  });

  it('validar rejeita peso/altura ausentes, não finitos ou não positivos', () => {
    expect(imc.validar?.({})).toHaveLength(2);
    expect(imc.validar?.({ peso: 0, altura: -1 })).toHaveLength(2);
    expect(imc.validar?.({ peso: Number.NaN, altura: Number.POSITIVE_INFINITY })).toHaveLength(2);
    expect(imc.validar?.({ peso: 70, altura: 175 })).toEqual([]);
  });
});

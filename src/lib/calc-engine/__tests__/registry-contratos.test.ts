import { describe, expect, it } from 'vitest';
import { calcularDisponiveis } from '../engine';
import { registry } from '../registry';

/**
 * Invariantes de contrato para TODAS as calculadoras registradas.
 * Protegem contra cálculo silencioso com dado ausente ou resultado não finito.
 */
describe('Contratos universais das calculadoras', () => {
  it.each(registry.map((calc) => [calc.id, calc] as const))(
    '%s: sem nenhum dado não produz resultado "ok"',
    (_id, calc) => {
      const [result] = calcularDisponiveis({}, [calc]);
      expect(result.status).not.toBe('ok');
    },
  );

  it.each(registry.map((calc) => [calc.id, calc] as const))(
    '%s: validar nunca lança e sempre devolve array de strings',
    (_id, calc) => {
      const erros = calc.validar?.({}) ?? [];
      expect(Array.isArray(erros)).toBe(true);
      for (const erro of erros) expect(typeof erro).toBe('string');
    },
  );

  it.each(registry.map((calc) => [calc.id, calc] as const))(
    '%s: qualquer resultado "ok" tem valor numérico finito',
    (_id, calc) => {
      const dados = Object.fromEntries(calc.entradas.map((campo) => [campo, 1]));
      for (const result of calcularDisponiveis(dados, [calc])) {
        if (result.status === 'ok') {
          expect(Number.isFinite(result.resultado.valor)).toBe(true);
        }
      }
    },
  );
});

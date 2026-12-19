import { describe, expect, it } from 'vitest';
import {
  calcularDisponiveis,
  resolverEntradasComTipoInvalido,
  resolverEntradasFaltantes,
} from '../engine';
import { registry } from '../registry';
import type { Calculadora } from '../types';

function calculadoraArtificial(overrides: Partial<Calculadora> = {}): Calculadora {
  return {
    id: 'teste-artificial',
    nome: 'Teste artificial',
    categoria: 'teste',
    entradas: [],
    calcular: () => ({ valor: 0 }),
    populacaoAlvo: 'Teste',
    referencias: [{ titulo: 'Teste' }],
    versao: '1',
    ultimaRevisao: '2026-12-19',
    ...overrides,
  };
}

describe('Contrato transversal do Motor de Decisão Clínica', () => {
  it('nenhuma calculadora produz resultado com contexto completamente vazio', () => {
    for (const disponivel of calcularDisponiveis({}, registry)) {
      expect(disponivel.status, disponivel.calc.id).not.toBe('ok');
    }
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'toda entrada declarada com %s é tratada como indisponível',
    (valorInvalido) => {
      for (const calc of registry) {
        for (const campo of calc.entradas) {
          const faltando = resolverEntradasFaltantes(calc, { [campo]: valorInvalido });
          expect(faltando, `${calc.id}:${campo}`).toContain(campo);
        }
      }
    },
  );

  it.each(['true', 'false', 'NaN', 'Infinity', '-Infinity'])(
    'toda entrada declarada com a sentinela textual %s é incompatível com o contrato',
    (valorInvalido) => {
      for (const calc of registry) {
        for (const campo of calc.entradas) {
          const invalidos = resolverEntradasComTipoInvalido(calc, { [campo]: valorInvalido });
          expect(invalidos, `${calc.id}:${campo}`).toContain(campo);
        }
      }
    },
  );

  it('sentinela textual produz erro explícito, não ausência silenciosa', () => {
    const calc = calculadoraArtificial({ entradas: ['x'] });
    const disponivel = calcularDisponiveis({ x: 'true' }, [calc])[0];

    expect(disponivel.status).toBe('erro');
    if (disponivel.status === 'erro') {
      expect(disponivel.erro).toContain('x');
      expect(disponivel.erro).toContain('contrato clínico');
    }
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'não devolve %s como resultado bem-sucedido',
    (valorInvalido) => {
      const calc = calculadoraArtificial({ calcular: () => ({ valor: valorInvalido }) });
      const disponivel = calcularDisponiveis({}, [calc])[0];

      expect(disponivel.status).toBe('erro');
      if (disponivel.status === 'erro') {
        expect(disponivel.erro).toContain('não numérico ou não finito');
      }
    },
  );

  it('deduplica campos ausentes reportados simultaneamente pela calculadora e pelo contrato', () => {
    const calc = calculadoraArtificial({
      entradas: ['x'],
      obterEntradasFaltantes: () => ['x'],
    });

    expect(resolverEntradasFaltantes(calc, { x: Number.NaN })).toEqual(['x']);
  });

  it('mantém 0 e false como valores presentes', () => {
    const calc = calculadoraArtificial({ entradas: ['zero', 'falso'] });

    expect(resolverEntradasFaltantes(calc, { zero: 0, falso: false })).toEqual([]);
  });

  it('todas as calculadoras declaram proveniência e metadados mínimos', () => {
    for (const calc of registry) {
      expect(calc.referencias.length, calc.id).toBeGreaterThan(0);
      expect(calc.populacaoAlvo.trim().length, calc.id).toBeGreaterThan(0);
      expect(calc.versao.trim().length, calc.id).toBeGreaterThan(0);
      expect(calc.ultimaRevisao, calc.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

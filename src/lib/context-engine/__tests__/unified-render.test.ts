import { describe, expect, it } from 'vitest';
import { qsofa } from '../../calc-engine/calculadoras/qsofa';
import { formatarResumoResultado } from '../format-result';

describe('formatação do resultado da interface unificada', () => {
  it('exibe o resumo calculado em vez de um rótulo genérico', () => {
    const resultado = qsofa.calcular({ fr: 22, pas: 90, gcs: 14 });

    expect(formatarResumoResultado(resultado)).toBe(resultado.resumo);
  });

  it('usa um rótulo neutro quando não há resumo', () => {
    expect(formatarResumoResultado(undefined)).toBe('Determinado');
  });
});

import { describe, expect, it } from 'vitest';
import { pam } from '../../calc-engine/calculadoras/pam';
import { formatarResumoResultado } from '../format-result';

describe('formatação do resultado da interface unificada', () => {
  it('exibe o resumo calculado em vez de um rótulo genérico', () => {
    const resultado = pam.calcular({ pas: 120, pad: 80 });

    expect(formatarResumoResultado(resultado)).toBe(resultado.resumo);
  });

  it('usa um rótulo neutro quando não há resumo', () => {
    expect(formatarResumoResultado(undefined)).toBe('Determinado');
  });
});

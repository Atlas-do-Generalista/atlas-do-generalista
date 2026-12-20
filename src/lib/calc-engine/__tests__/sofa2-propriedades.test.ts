import { describe, expect, it } from 'vitest';
import { sofa2 } from '../calculadoras/sofa-2';
import type { ContextoPaciente } from '../types';

/**
 * Propriedades invariantes do SOFA-2.
 *
 * Não afirmam pontos de corte específicos (esses dependem do consenso
 * publicado); verificam que a direção clínica é sempre correta: piorar um
 * domínio nunca reduz o escore total.
 */
const ESTAVEL: ContextoPaciente = {
  pas: 120,
  pad: 80,
  creatinina: 0.8,
  bilirrubina: 0.6,
  plaquetas: 250,
  peso: 70,
  gcs: 15,
  delirium_tratamento: false,
  fio2: 0.21,
  pao2: 95,
  suporte_ventilatorio_avancado: false,
  ecmo_respiratorio: false,
  vasoativos_em_uso: false,
};

function total(overrides: ContextoPaciente): number {
  return sofa2.calcular({ ...ESTAVEL, ...overrides }).valor;
}

describe('SOFA-2 — propriedades de monotonicidade', () => {
  it('escore estável é 0 e está dentro de 0–24', () => {
    expect(total({})).toBe(0);
    for (const valor of [total({}), total({ gcs: 3, plaquetas: 5, creatinina: 6, bilirrubina: 20 }), 24]) {
      expect(valor).toBeGreaterThanOrEqual(0);
      expect(valor).toBeLessThanOrEqual(24);
    }
  });

  it.each([
    ['creatinina', [0.8, 1.5, 2.5, 4.0]],
    ['bilirrubina', [0.6, 2, 5, 12]],
  ] as const)('%s crescente nunca reduz o escore', (campo, valores) => {
    let anterior = -1;
    for (const valor of valores) {
      const atual = total({ [campo]: valor } as ContextoPaciente);
      expect(atual).toBeGreaterThanOrEqual(anterior);
      anterior = atual;
    }
  });

  it('plaquetas decrescentes nunca reduzem o escore', () => {
    let anterior = -1;
    for (const valor of [250, 120, 60, 10]) {
      const atual = total({ plaquetas: valor });
      expect(atual).toBeGreaterThanOrEqual(anterior);
      anterior = atual;
    }
  });

  it('GCS decrescente nunca reduz o escore', () => {
    let anterior = -1;
    for (const valor of [15, 12, 8, 4]) {
      const atual = total({ gcs: valor });
      expect(atual).toBeGreaterThanOrEqual(anterior);
      anterior = atual;
    }
  });

  it('piora hemodinâmica (PAM decrescente) nunca reduz o escore', () => {
    let anterior = -1;
    for (const [pas, pad] of [[120, 80], [100, 60], [80, 50], [60, 40]]) {
      const atual = total({ pas, pad });
      expect(atual).toBeGreaterThanOrEqual(anterior);
      anterior = atual;
    }
  });

  it('PaO₂ decrescente com FiO₂ fixa nunca reduz o escore', () => {
    let anterior = -1;
    for (const valor of [95, 80, 60, 50]) {
      const atual = total({ pao2: valor });
      expect(atual).toBeGreaterThanOrEqual(anterior);
      anterior = atual;
    }
  });

  it('tratamento de delirium não reduz a pontuação cerebral', () => {
    expect(total({ delirium_tratamento: true })).toBeGreaterThanOrEqual(total({ delirium_tratamento: false }));
  });
});

import { describe, expect, it } from 'vitest';
import { registry } from '../registry';
import type { Calculadora } from '../types';

/**
 * Oráculos matemáticos independentes.
 *
 * As expressões esperadas foram escritas a partir das definições publicadas
 * (e não copiadas da implementação), de modo que um erro de fórmula seja
 * detectado mesmo que os testes de caracterização o reproduzam.
 */

function find(id: string): Calculadora {
  const calc = registry.find((entry) => entry.id === id);
  expect(calc, `Calculadora ${id} não encontrada`).toBeDefined();
  return calc!;
}

describe('Oráculos matemáticos independentes', () => {
  it('PAM = (PAS + 2 × PAD) / 3', () => {
    const { valor } = find('pam').calcular({ pas: 120, pad: 80 });
    expect(valor).toBeCloseTo((120 + 2 * 80) / 3, 1); // 93,3 mmHg
  });

  it('pressão de pulso = PAS − PAD', () => {
    const { valor } = find('pressao-pulso').calcular({ pas: 120, pad: 80 });
    expect(valor).toBeCloseTo(120 - 80, 1); // 40 mmHg
  });

  it('IMC = peso / (altura em metros)²', () => {
    const peso = 70;
    const alturaCm = 175;
    const { valor } = find('imc').calcular({ peso, altura: alturaCm });
    expect(valor).toBeCloseTo(peso / (alturaCm / 100) ** 2, 1); // 22,9 kg/m²
  });

  it('ânion gap = Na − (Cl + HCO₃⁻)', () => {
    const { valor } = find('anion-gap').calcular({ sodio: 140, cloro: 104, hco3: 24 });
    expect(valor).toBeCloseTo(140 - (104 + 24), 1); // 12 mEq/L
  });

  it('osmolaridade plasmática = 2 × Na + glicose/18 + ureia/6', () => {
    const { valor } = find('osmolaridade-plasmatica').calcular({ sodio: 140, glicemia: 90, ureia: 30 });
    expect(valor).toBeCloseTo(2 * 140 + 90 / 18 + 30 / 6, 1); // 290 mOsm/L
  });

  it('peso predito (ARDSNet) = base + 0,91 × (altura − 152,4)', () => {
    const altura = 180;
    const { valor } = find('peso-predito').calcular({ sexo: 'masculino', altura });
    expect(valor).toBeCloseTo(50 + 0.91 * (altura - 152.4), 1); // 75,1 kg
  });
});

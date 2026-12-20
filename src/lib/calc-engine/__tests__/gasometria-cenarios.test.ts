import { describe, expect, it } from 'vitest';
import { analiseGasometria } from '../calculadoras/analise-gasometria';
import { registry } from '../registry';

function analisar(dados: Record<string, unknown>) {
  return analiseGasometria.calcular(dados as never);
}

/**
 * Cenários clássicos de equilíbrio ácido-base, com a resposta compensatória
 * esperada derivada das regras publicadas (Harrison 21ª ed., Tabela 58-2):
 * - acidose metabólica: Winter (PaCO₂ = 1,5·HCO₃ + 8 ± 2);
 * - acidose respiratória: aguda +1 / crônica +3,5 mEq/L de HCO₃ por 10 mmHg;
 * - alcalose metabólica: +0,75 mmHg de PaCO₂ por mEq/L de HCO₃;
 * - alcalose respiratória: aguda −2 / crônica −4 mEq/L por 10 mmHg.
 */
describe('Gasometria — cenários de referência', () => {
  it('equilíbrio normal', () => {
    const { resumo } = analisar({ ph: 7.4, paco2: 40, hco3: 24 });
    expect(resumo).toContain('Equilíbrio ácido-base normal');
  });

  it('acidose metabólica com compensação de Winter adequada', () => {
    // HCO3 12 → PaCO2 esperada = 1,5×12 + 8 = 26 ± 2
    const { resumo } = analisar({ ph: 7.25, paco2: 26, hco3: 12 });
    expect(resumo).toMatch(/Acidose metabólica/i);
    expect(resumo).not.toMatch(/acidose respiratória associada/i);
  });

  it('acidose metabólica com acidose respiratória associada', () => {
    // PaCO2 45 > esperado (26+2): hipoventilação associada
    const { resumo } = analisar({ ph: 7.15, paco2: 45, hco3: 12 });
    expect(resumo).toMatch(/acidose respiratória/i);
  });

  it('acidose metabólica com alcalose respiratória associada', () => {
    // PaCO2 20 < esperado (26-2): hiperventilação excessiva
    const { resumo } = analisar({ ph: 7.3, paco2: 20, hco3: 12 });
    expect(resumo).toMatch(/alcalose respiratória/i);
  });

  it('acidose respiratória aguda', () => {
    // PaCO2 60 → HCO3 esperado agudo = 24 + 0,1×20 = 26
    const { resumo } = analisar({ ph: 7.28, paco2: 60, hco3: 26 });
    expect(resumo).toMatch(/Acidose respiratória/i);
    expect(resumo).toMatch(/aguda/i);
  });

  it('acidose respiratória crônica compensada', () => {
    // PaCO2 60 → HCO3 esperado crônico = 24 + 0,35×20 = 31
    const { resumo } = analisar({ ph: 7.34, paco2: 60, hco3: 31 });
    expect(resumo).toMatch(/crônica/i);
  });

  it('acidose respiratória com alcalose metabólica associada', () => {
    const { resumo } = analisar({ ph: 7.32, paco2: 60, hco3: 40 });
    expect(resumo).toMatch(/alcalose metabólica/i);
  });

  it('acidose respiratória com acidose metabólica associada', () => {
    const { resumo } = analisar({ ph: 7.18, paco2: 60, hco3: 20 });
    expect(resumo).toMatch(/Acidose mista \(metabólica e respiratória\)/i);
  });

  it('alcalose metabólica compensada', () => {
    // HCO3 36 → PaCO2 esperada = 40 + 0,75×12 = 49
    const { resumo } = analisar({ ph: 7.5, paco2: 49, hco3: 36 });
    expect(resumo).toMatch(/Alcalose metabólica/i);
    expect(resumo).toMatch(/compensação respiratória adequada/i);
  });

  it('alcalose metabólica com acidose respiratória associada', () => {
    const { resumo } = analisar({ ph: 7.48, paco2: 55, hco3: 36 });
    expect(resumo).toMatch(/acidose respiratória/i);
  });

  it('alcalose metabólica com alcalose respiratória sobreposta', () => {
    const { resumo } = analisar({ ph: 7.52, paco2: 40, hco3: 36 });
    expect(resumo).toMatch(/alcalose respiratória/i);
  });

  it('alcalose respiratória aguda', () => {
    // PaCO2 25 → HCO3 esperado agudo = 24 − 0,2×15 = 21
    const { resumo } = analisar({ ph: 7.55, paco2: 25, hco3: 21 });
    expect(resumo).toMatch(/Alcalose respiratória/i);
    expect(resumo).toMatch(/aguda/i);
  });

  it('alcalose respiratória crônica', () => {
    // PaCO2 25 → HCO3 esperado crônico = 24 − 0,4×15 = 18
    const { resumo } = analisar({ ph: 7.52, paco2: 25, hco3: 18 });
    expect(resumo).toMatch(/crônica/i);
  });

  it('alcalose respiratória com acidose metabólica associada', () => {
    const { resumo } = analisar({ ph: 7.55, paco2: 25, hco3: 14 });
    expect(resumo).toMatch(/acidose metabólica/i);
  });

  it('alcalose respiratória com alcalose metabólica associada', () => {
    const { resumo } = analisar({ ph: 7.55, paco2: 25, hco3: 25 });
    expect(resumo).toMatch(/alcalose metabólica/i);
  });

  it('pH normal com acidose metabólica + alcalose respiratória compensadas', () => {
    const { resumo } = analisar({ ph: 7.4, paco2: 30, hco3: 18 });
    expect(resumo).toMatch(/Acidose metabólica e Alcalose respiratória/i);
  });

  it('pH normal com acidose respiratória crônica + alcalose metabólica', () => {
    const { resumo } = analisar({ ph: 7.4, paco2: 55, hco3: 33 });
    expect(resumo).toMatch(/Acidose respiratória/i);
  });

  it('pH normal com ânion gap elevado oculto', () => {
    // AG = 140 − (100 + 24) = 16; corrigido por albumina 4 = 16 (> 14)
    const { resumo } = analisar({ ph: 7.4, paco2: 40, hco3: 24, sodio: 140, cloro: 100, albumina: 4 });
    expect(resumo).toMatch(/ânion gap elevado/i);
  });

  it('acidose metabólica com AG elevado e alcalose metabólica associada (ΔAG >> ΔHCO₃)', () => {
    // AG = 140 − (95 + 10) = 35; ΔAG = 23; ΔHCO3 = 14
    const { resumo } = analisar({ ph: 7.2, paco2: 30, hco3: 10, sodio: 140, cloro: 95, albumina: 4 });
    expect(resumo).toMatch(/ânion gap elevado/i);
  });

  it('oxigenação: PaO₂/FiO₂ reduzida e gradiente A–a elevado', () => {
    const { resumo } = analisar({ ph: 7.4, paco2: 40, hco3: 24, pao2: 55, fio2: 0.21, idade: 70 });
    expect(resumo).toMatch(/PaO₂\/FiO₂/);
    expect(resumo).toMatch(/A–aDO₂/);
  });

  it('lactato grave eleva a gravidade', () => {
    const { resumo, nivelGravidade } = analisar({ ph: 7.4, paco2: 40, hco2: 24, hco3: 24, lactato: 5 });
    expect(resumo).toMatch(/Lactato 5/);
    expect(nivelGravidade).toBe('critico');
  });

  it('lactato intermediário e normal são descritos sem alarme falso', () => {
    expect(analisar({ ph: 7.4, paco2: 40, hco3: 24, lactato: 3 }).resumo).toMatch(/moderadamente elevado/);
    expect(analisar({ ph: 7.4, paco2: 40, hco3: 24, lactato: 1 }).resumo).toMatch(/normal/);
  });

  it('pH extremo é gravidade crítica', () => {
    expect(analisar({ ph: 7.1, paco2: 40, hco3: 12 }).nivelGravidade).toBe('critico');
    expect(analisar({ ph: 7.65, paco2: 30, hco3: 30 }).nivelGravidade).toBe('critico');
  });

  it('validação rejeita parâmetros fora da faixa biológica', () => {
    const calc = registry.find((c) => c.id === 'analise-gasometria')!;
    expect(calc.validar?.({ ph: 9 } as never) ?? []).not.toEqual([]);
    expect(calc.validar?.({ ph: 7.4, paco2: 500 } as never) ?? []).not.toEqual([]);
    expect(calc.validar?.({ ph: 7.4, paco2: 40, hco3: 200 } as never) ?? []).not.toEqual([]);
    expect(calc.validar?.({ ph: 7.4, paco2: 40, hco3: 24 } as never) ?? []).toEqual([]);
  });
});

import { describe, it, expect } from 'vitest';
import {
  assessPreTestProbability,
  calculatePostTest,
  calculatePostTestFromAssessment,
  calculatePredictiveValues,
  combineLikelihoodRatios,
  oddsToProbability,
  probabilityToOdds,
} from '../bayesian/calculator';

describe('IDG — Raciocínio Bayesiano e Evidência Diagnóstica', () => {
  describe('Conversões de Probabilidade e Odds', () => {
    it('deve converter probabilidade para odds com exatidão', () => {
      expect(probabilityToOdds(0.5)).toBeCloseTo(1.0, 5);
      expect(probabilityToOdds(0.2)).toBeCloseTo(0.25, 5);
      expect(probabilityToOdds(0.8)).toBeCloseTo(4.0, 5);
      expect(probabilityToOdds(0.0)).toBe(0);
      expect(probabilityToOdds(1.0)).toBe(Infinity);
    });

    it('deve converter odds para probabilidade com exatidão', () => {
      expect(oddsToProbability(1.0)).toBeCloseTo(0.5, 5);
      expect(oddsToProbability(0.25)).toBeCloseTo(0.2, 5);
      expect(oddsToProbability(4.0)).toBeCloseTo(0.8, 5);
      expect(oddsToProbability(0)).toBe(0);
      expect(oddsToProbability(Infinity)).toBe(1.0);
    });

    it('deve rejeitar probabilidades fora da faixa [0, 1]', () => {
      expect(() => probabilityToOdds(-0.1)).toThrow();
      expect(() => probabilityToOdds(1.1)).toThrow();
      expect(() => probabilityToOdds(NaN)).toThrow();
    });

    it('deve rejeitar odds negativos', () => {
      expect(() => oddsToProbability(-1)).toThrow();
      expect(() => oddsToProbability(NaN)).toThrow();
    });
  });

  describe('Cálculo de Probabilidade Pós-Teste (calculatePostTest)', () => {
    it('deve calcular corretamente probabilidade pós-teste com LR+ positivo', () => {
      // Exemplo clínico: Prevalência pré-teste de 10% (P = 0.1, Odds = 0.1111)
      // LR+ de 5.0 -> Odds pós-teste = 0.5555 -> Prob pós-teste = 0.5555 / 1.5555 = 0.3571 (35.7%)
      const result = calculatePostTest(0.1, 5.0);
      expect(result.isValid).toBe(true);
      expect(result.postTestProbability).toBeCloseTo(0.3571, 3);
    });

    it('deve calcular corretamente probabilidade pós-teste com LR- redutor', () => {
      // Prevalência pré-teste de 20% (P = 0.2, Odds = 0.25)
      // LR- de 0.2 -> Odds pós = 0.05 -> Prob pós = 0.05 / 1.05 = 0.0476 (4.76%)
      const result = calculatePostTest(0.2, 0.2);
      expect(result.isValid).toBe(true);
      expect(result.postTestProbability).toBeCloseTo(0.0476, 3);
    });

    it('deve manter probabilidade inalterada quando LR = 1.0 com aviso explícito', () => {
      const result = calculatePostTest(0.25, 1.0);
      expect(result.isValid).toBe(true);
      expect(result.postTestProbability).toBeCloseTo(0.25, 5);
      expect(result.warnings.some((w) => w.includes('RV = 1,0'))).toBe(true);
    });

    it('deve recusar cálculo se a probabilidade pré-teste for 0 ou 1', () => {
      const res0 = calculatePostTest(0, 5.0);
      expect(res0.isValid).toBe(false);
      expect(res0.warnings.length).toBeGreaterThan(0);

      const res1 = calculatePostTest(1, 5.0);
      expect(res1.isValid).toBe(false);
    });

    it('deve recusar probabilidade pré-teste não finita sem lançar exceção', () => {
      const result = calculatePostTest(Number.NaN, 5.0);

      expect(result.isValid).toBe(false);
      expect(result.warnings.join(' ')).toContain('não finita');
    });

    it('deve preservar os limites em razões de verossimilhança extremas', () => {
      expect(calculatePostTest(0.5, 0).postTestProbability).toBe(0);

      const quaseCerto = calculatePostTest(0.5, 1_000_000);
      expect(quaseCerto.isValid).toBe(true);
      expect(quaseCerto.postTestProbability).toBeGreaterThan(0.999);
      expect(quaseCerto.postTestProbability).toBeLessThanOrEqual(1);
    });
  });

  describe('Proveniência da probabilidade pré-teste', () => {
    it('não calcula pós-teste quando a probabilidade pré-teste é desconhecida', () => {
      const assessment = assessPreTestProbability();

      expect(assessment.source).toBe('unknown');
      expect(assessment.canCalculatePostTest).toBe(false);
      expect(assessment.reason).toContain('prevalência da coorte de validação');
      expect(calculatePostTestFromAssessment(assessment, 5)).toBeUndefined();
    });

    it('aceita fonte validada apenas com referência e população documentadas', () => {
      const valida = assessPreTestProbability({
        source: 'validated_source',
        value: 0.1,
        reference: 'Estudo de coorte X',
        population: 'Adultos com dor torácica',
      });
      expect(valida.canCalculatePostTest).toBe(true);
      expect(valida.isClinicallyValidated).toBe(true);

      const semProveniencia = assessPreTestProbability({
        source: 'validated_source',
        value: 0.1,
      });
      expect(semProveniencia.canCalculatePostTest).toBe(false);
      expect(semProveniencia.isClinicallyValidated).toBe(false);
    });

    it('identifica estimativa manual como profissional e não validada', () => {
      const manual = assessPreTestProbability({ source: 'clinician_estimate', value: 0.2 });

      expect(manual.canCalculatePostTest).toBe(true);
      expect(manual.isClinicallyValidated).toBe(false);
      expect(manual.warning).toContain('não é prevalência epidemiológica validada');

      const result = calculatePostTestFromAssessment(manual, 5);
      expect(result?.postTestProbability).toBeCloseTo(0.5556, 3);
      expect(result?.preTestSource).toBe('clinician_estimate');
      expect(result?.isPreTestClinicallyValidated).toBe(false);
    });

    it('preserva a origem declarada quando o valor da probabilidade está ausente', () => {
      const assessment = assessPreTestProbability({ source: 'clinician_estimate' });

      expect(assessment.source).toBe('clinician_estimate');
      expect(assessment.canCalculatePostTest).toBe(false);
      expect(assessment.reason).toContain('nenhum valor');
    });

    it('identifica estimativa contextual como não validada', () => {
      const contextual = assessPreTestProbability({ source: 'contextual_estimate', value: 0.15 });

      expect(contextual.canCalculatePostTest).toBe(true);
      expect(contextual.isClinicallyValidated).toBe(false);
      expect(contextual.warning).toContain('não é probabilidade validada');
    });

    it.each([0, 1, -0.1, 1.1, Number.NaN, Number.POSITIVE_INFINITY])(
      'rejeita probabilidade pré-teste inválida: %s',
      (value) => {
        const assessment = assessPreTestProbability({ source: 'clinician_estimate', value });
        expect(assessment.canCalculatePostTest).toBe(false);
      },
    );
  });

  describe('Valores Preditivos VPP e VPN (calculatePredictiveValues)', () => {
    it('deve calcular VPP e VPN de acordo com a prevalência informada', () => {
      // Teste com Sensibilidade 90%, Especificidade 80%, Prevalência 10%
      // VP = 0.9 * 0.1 = 0.09
      // FP = 0.2 * 0.9 = 0.18
      // VN = 0.8 * 0.9 = 0.72
      // FN = 0.1 * 0.1 = 0.01
      // VPP = 0.09 / (0.09 + 0.18) = 0.09 / 0.27 = 33.3%
      // VPN = 0.72 / (0.72 + 0.01) = 0.72 / 0.73 = 98.63%
      const res = calculatePredictiveValues(0.9, 0.8, 0.1);
      expect(res.isValid).toBe(true);
      expect(res.positivePredictiveValue).toBeCloseTo(0.3333, 3);
      expect(res.negativePredictiveValue).toBeCloseTo(0.9863, 3);
      expect(res.positiveLikelihoodRatio).toBeCloseTo(4.5, 3);
      expect(res.negativeLikelihoodRatio).toBeCloseTo(0.125, 3);
    });

    it('deve rejeitar prevalência ou sensibilidade fora de [0, 1]', () => {
      const res = calculatePredictiveValues(1.5, 0.8, 0.1);
      expect(res.isValid).toBe(false);
      expect(res.error).toBeDefined();
    });

    it('deve rejeitar parâmetros não finitos em vez de retornar VPP/VPN espúrios', () => {
      expect(calculatePredictiveValues(Number.NaN, 0.8, 0.1).isValid).toBe(false);
      expect(calculatePredictiveValues(0.9, Number.NaN, 0.1).isValid).toBe(false);
      expect(calculatePredictiveValues(0.9, 0.8, Number.NaN).isValid).toBe(false);
    });

    it('deve lidar com sensibilidade e especificidade extremas sem perder os limites', () => {
      const extremo = calculatePredictiveValues(1, 1, 0.5);

      expect(extremo.isValid).toBe(true);
      expect(extremo.positiveLikelihoodRatio).toBe(Infinity);
      expect(extremo.negativeLikelihoodRatio).toBe(0);
      expect(extremo.positivePredictiveValue).toBe(1);
      expect(extremo.negativePredictiveValue).toBe(1);
    });
  });

  describe('Combinação de Razões de Verossimilhança (combineLikelihoodRatios)', () => {
    it('retorna uma RV isolada sem combiná-la', () => {
      const result = combineLikelihoodRatios([5.0]);

      expect(result.combinedLR).toBe(5.0);
    });

    it('não combina múltiplas RV sem independência condicional validada', () => {
      const result = combineLikelihoodRatios([5.0, 4.0, 3.0]);

      expect(result.combinedLR).toBeUndefined();
      expect(result.cautionNote.toLowerCase()).toContain('não combinada');
    });

    it('não inventa uma RV neutra quando a lista está vazia', () => {
      const result = combineLikelihoodRatios([]);

      expect(result.combinedLR).toBeUndefined();
    });
  });
});

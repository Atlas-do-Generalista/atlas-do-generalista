import { describe, it, expect } from 'vitest';
import { calcularDisponiveis } from '../engine';
import { registry } from '../registry';
import { evaluateSafetyAlerts } from '../../idg/engine/safety';
import { composeSOAPSummary } from '../../idg/engine/soap-composer';
import type { IDGState } from '../../idg/types';

function createBaseIDGState(overrides: Partial<IDGState> = {}): IDGState {
  return {
    presentations: [],
    findings: {},
    testResults: {},
    freeTextDescription: '',
    userInitialHypotheses: [],
    importedPatientContext: {},
    ...overrides,
  };
}

describe('Segurança Clínica — Hotfixes e Abstenção Sustentada', () => {
  it('1. abstém-se (status incompleto) quando campos obrigatórios não estão preenchidos', () => {
    const resultados = calcularDisponiveis({}, registry);
    expect(resultados.length).toBeGreaterThan(0);
    for (const res of resultados) {
      expect(res.status).toBe('incompleto');
    }
  });

  it('2. distingue valor 0 de campo ausente (ex.: IMC com peso=0 não é tratado como ausente)', () => {
    const imc = registry.find((c) => c.id === 'imc');
    expect(imc).toBeDefined();
    const [res] = calcularDisponiveis({ peso: 0, altura: 170 }, [imc!]);
    // peso=0 não é ausente; deve ser barrado por validação de limite fisiológico (status 'erro'), nunca 'incompleto'
    expect(res.status).toBe('erro');
  });

  it('3. distingue valor false de ausência de resposta', () => {
    const padua = registry.find((c) => c.id === 'padua');
    expect(padua).toBeDefined();
    const dados = Object.fromEntries(padua!.entradas.map((k) => [k, false]));
    const [res] = calcularDisponiveis(dados, [padua!]);
    // false não é tratado como campo ausente ('incompleto')
    expect(res.status).not.toBe('incompleto');
  });

  it('4. bloqueia NaN e Infinity no motor de cálculo, impedindo resultados enganosos', () => {
    const pam = registry.find((c) => c.id === 'pam');
    expect(pam).toBeDefined();
    const [resNaN] = calcularDisponiveis({ pas: Number.NaN, pad: 80 }, [pam!]);
    expect(resNaN.status).toBe('incompleto');

    const [resInf] = calcularDisponiveis({ pas: Number.POSITIVE_INFINITY, pad: 80 }, [pam!]);
    expect(resInf.status).toBe('incompleto');
  });

  it('5. alertas clínicos não disparam com achados ausentes, não avaliados ou desconhecidos', () => {
    const state = createBaseIDGState({
      findings: {
        dor_toracica: 'absent',
        dispneia: 'not_assessed',
        sudorese: 'unknown',
      },
    });
    const alerts = evaluateSafetyAlerts(state);
    expect(alerts).toEqual([]);
  });

  it('6. SOAP não presume idade adulta nem imprime NaN quando idade/sexo não são informados', () => {
    const state = createBaseIDGState({
      importedPatientContext: { idade: Number.NaN },
    });
    const soap = composeSOAPSummary(state, [], [], undefined, [], []);
    expect(soap.subjective).not.toContain('NaN');
    expect(soap.subjective).not.toContain('Paciente adulto');
    expect(soap.subjective).toContain('Paciente (idade e sexo não informados)');
  });
});

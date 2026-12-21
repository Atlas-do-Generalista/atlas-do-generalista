import { describe, expect, it } from 'vitest';
import { padua } from '../../calculadoras/padua';
import { calcularDisponiveis } from '../../engine';
import type { ContextoPaciente } from '../../types';

const DADOS_COMPLETOS: ContextoPaciente = {
  idade: 50,
  peso: 70,
  altura: 175,
  padua_cancer_ativo: false,
  padua_teve_vte: false,
  padua_mobilidade_reduzida: false,
  padua_trombofilia: false,
  padua_trauma_cirurgia: false,
  padua_insuficiencia_cardio_respiratoria: false,
  padua_iam_avc: false,
  padua_infeccao_reumatologica: false,
  padua_terapia_hormonal: false,
};

const CRITERIOS_BOOLEANOS = [
  'padua_cancer_ativo',
  'padua_teve_vte',
  'padua_mobilidade_reduzida',
  'padua_trombofilia',
  'padua_trauma_cirurgia',
  'padua_insuficiencia_cardio_respiratoria',
  'padua_iam_avc',
  'padua_infeccao_reumatologica',
  'padua_terapia_hormonal',
] as const;

function statusNoMotor(dados: ContextoPaciente) {
  return calcularDisponiveis(dados, [padua])[0];
}

describe('Pádua: integridade das entradas (Barbar et al., 2010)', () => {
  it('todos os critérios verdadeiros com idade e IMC elevados somam 20 pontos', () => {
    const resultado = padua.calcular({
      ...DADOS_COMPLETOS,
      idade: 75,
      peso: 100,
      altura: 170,
      padua_cancer_ativo: true,
      padua_teve_vte: true,
      padua_mobilidade_reduzida: true,
      padua_trombofilia: true,
      padua_trauma_cirurgia: true,
      padua_insuficiencia_cardio_respiratoria: true,
      padua_iam_avc: true,
      padua_infeccao_reumatologica: true,
      padua_terapia_hormonal: true,
    });

    expect(resultado.valor).toBe(20);
    expect(resultado.resumo).toContain('alto risco de TEV');
  });

  it('todos os critérios falsos resultam em 0 ponto e baixo risco', () => {
    const resultado = padua.calcular(DADOS_COMPLETOS);

    expect(resultado.valor).toBe(0);
    expect(resultado.resumo).toContain('baixo risco de TEV');
    expect(resultado.nivelGravidade).toBe('normal');
    expect(resultado.detalhamento).toHaveLength(11);
    expect(resultado.detalhamento?.every((item) => typeof item.valor === 'boolean')).toBe(true);
  });

  it('combinação parcial soma apenas os critérios presentes', () => {
    const resultado = padua.calcular({
      ...DADOS_COMPLETOS,
      idade: 70, // +1
      padua_cancer_ativo: true, // +3
      padua_mobilidade_reduzida: true, // +3
    });

    expect(resultado.valor).toBe(7);
  });

  it('mantém o corte clínico em 4 pontos (3 = baixo, 4 = alto)', () => {
    const tresPontos = padua.calcular({ ...DADOS_COMPLETOS, padua_cancer_ativo: true });
    expect(tresPontos.valor).toBe(3);
    expect(tresPontos.resumo).toContain('baixo risco de TEV');

    const quatroPontos = padua.calcular({
      ...DADOS_COMPLETOS,
      idade: 70,
      padua_cancer_ativo: true,
    });
    expect(quatroPontos.valor).toBe(4);
    expect(quatroPontos.resumo).toContain('alto risco de TEV');
  });

  it.each([
    [69, 0],
    [70, 1],
  ])('idade %i anos contribui com %i ponto(s)', (idade, esperado) => {
    const resultado = padua.calcular({ ...DADOS_COMPLETOS, idade });
    const detalhe = resultado.detalhamento?.find((item) => item.campo === 'idade_70');
    expect(detalhe?.pontos).toBe(esperado);
  });

  it.each([
    [80, 164, 0], // IMC ≈ 29,74
    [80, 163, 1], // IMC ≈ 30,11
  ])('peso %i kg e altura %i cm contribuem com %i ponto(s) de IMC', (peso, altura, esperado) => {
    const resultado = padua.calcular({ ...DADOS_COMPLETOS, peso, altura });
    const detalhe = resultado.detalhamento?.find((item) => item.campo === 'imc_30');
    expect(detalhe?.pontos).toBe(esperado);
  });

  it.each([...CRITERIOS_BOOLEANOS, 'idade', 'peso', 'altura'] as const)(
    'campo ausente "%s" torna o escore incompleto e impede o cálculo',
    (campo) => {
      const dados: ContextoPaciente = { ...DADOS_COMPLETOS };
      delete dados[campo];

      expect(padua.obterEntradasFaltantes!(dados)).toContain(campo);
      expect(statusNoMotor(dados).status).toBe('incompleto');
      expect(() => padua.calcular(dados)).toThrow();
    },
  );

  it.each([
    ['padua_cancer_ativo', 'true'],
    ['padua_teve_vte', 1],
    ['padua_mobilidade_reduzida', 'sim'],
    ['padua_trombofilia', 0],
  ])('rejeita valor incompatível com o contrato: %s = %s', (campo, valor) => {
    const dados = { ...DADOS_COMPLETOS, [campo]: valor } as unknown as ContextoPaciente;

    expect(padua.validar!(dados).length).toBeGreaterThan(0);
    expect(statusNoMotor(dados).status).toBe('erro');
    expect(() => padua.calcular(dados)).toThrow();
  });

  it.each([null, ''] as const)(
    'trata %s como ausente, não como "não"',
    (valor) => {
      const dados = { ...DADOS_COMPLETOS, padua_cancer_ativo: valor } as unknown as ContextoPaciente;

      expect(padua.obterEntradasFaltantes!(dados)).toContain('padua_cancer_ativo');
      expect(statusNoMotor(dados).status).toBe('incompleto');
      expect(() => padua.calcular(dados)).toThrow();
    },
  );

  it('não converte dados importados com string booleana em falso silencioso', () => {
    // Regressão: antes da correção, "true" era tratado como false e produzia 0 ponto.
    const importado = {
      ...DADOS_COMPLETOS,
      padua_cancer_ativo: 'true',
    } as unknown as unknown as ContextoPaciente;

    const disponivel = statusNoMotor(importado);
    expect(disponivel.status).toBe('erro');
    if (disponivel.status === 'erro') {
      expect(disponivel.erro).toContain('padua_cancer_ativo');
    }
  });

  it('dados legados incompletos permanecem incompletos em vez de virarem baixo risco', () => {
    // Regressão: antes da correção, os campos ausentes viravam false e o escore era 3.
    const legado: ContextoPaciente = {
      idade: 80,
      peso: 60,
      altura: 160,
      padua_cancer_ativo: true,
    };

    const disponivel = statusNoMotor(legado);
    expect(disponivel.status).toBe('incompleto');
    if (disponivel.status === 'incompleto') {
      expect(disponivel.faltando.length).toBeGreaterThan(0);
      expect(disponivel.faltando).not.toContain('padua_cancer_ativo');
    }
    expect(() => padua.calcular(legado)).toThrow();
  });

  it('aceita um registro importado íntegro com booleans reais', () => {
    const importado: ContextoPaciente = {
      ...DADOS_COMPLETOS,
      padua_teve_vte: true,
      padua_terapia_hormonal: true,
    };

    expect(statusNoMotor(importado).status).toBe('ok');
    expect(padua.calcular(importado).valor).toBe(4);
  });

  it('rejeita idade, peso e altura não numéricos ou não finitos', () => {
    for (const dados of [
      { ...DADOS_COMPLETOS, idade: Number.NaN },
      { ...DADOS_COMPLETOS, peso: Number.POSITIVE_INFINITY },
      { ...DADOS_COMPLETOS, altura: '175' },
      { ...DADOS_COMPLETOS, peso: 0 },
    ] as ContextoPaciente[]) {
      expect(padua.validar!(dados).length).toBeGreaterThan(0);
      expect(() => padua.calcular(dados)).toThrow();
    }
  });
});

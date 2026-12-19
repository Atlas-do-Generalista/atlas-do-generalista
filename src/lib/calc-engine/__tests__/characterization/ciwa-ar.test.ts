import { describe, expect, it } from 'vitest';
import { avaliarAplicabilidadeCiwa, ciwaAr } from '../../calculadoras/ciwa-ar';
import { calcularDisponiveis } from '../../engine';
import type { ContextoPaciente } from '../../types';

const ITENS_ZERADOS = {
  ciwa_nausea: 0,
  ciwa_tremor: 0,
  ciwa_sudorese: 0,
  ciwa_ansiedade: 0,
  ciwa_agitacao: 0,
  ciwa_tatil: 0,
  ciwa_auditiva: 0,
  ciwa_visual: 0,
  ciwa_cefaleia: 0,
  ciwa_orientacao: 0,
};

const AVALIAVEL: ContextoPaciente = {
  ...ITENS_ZERADOS,
  ciwa_capacidade_responder: 'sim',
  ciwa_sedacao_farmacologica: false,
  ciwa_delirium: false,
  ciwa_alteracao_consciencia: false,
  ciwa_ventilacao_mecanica: false,
  ciwa_impossibilidade_comunicacao: false,
  ciwa_barreira_linguistica_cognitiva: false,
  ciwa_outro_impedimento: false,
};

function statusNoMotor(dados: ContextoPaciente) {
  return calcularDisponiveis(dados, [ciwaAr])[0];
}

describe('CIWA-Ar: aplicabilidade e segurança interpretativa', () => {
  it('paciente comunicativo e sem sedação: escala aplicável e pontuação interpretável', () => {
    const avaliacao = avaliarAplicabilidadeCiwa(AVALIAVEL);
    const resultado = ciwaAr.calcular(AVALIAVEL);

    expect(avaliacao.status).toBe('aplicavel');
    expect(resultado.valor).toBe(0);
    expect(resultado.resumo).toContain('muito leve');
    expect(resultado.nivelGravidade).toBe('normal');
    expect(ciwaAr.interpretar!(resultado)).toContain('muito leve');
  });

  it.each([
    ['sedação farmacológica', { ciwa_sedacao_farmacologica: true }],
    ['delirium', { ciwa_delirium: true }],
    ['alteração de consciência', { ciwa_alteracao_consciencia: true }],
    ['ventilação mecânica', { ciwa_ventilacao_mecanica: true }],
    ['impossibilidade de comunicação', { ciwa_impossibilidade_comunicacao: true }],
  ])('%s torna a escala não aplicável', (_rotulo, patch) => {
    const dados = { ...AVALIAVEL, ...patch };
    const avaliacao = avaliarAplicabilidadeCiwa(dados);
    const resultado = ciwaAr.calcular(dados);

    expect(avaliacao.status).toBe('nao_aplicavel');
    expect(resultado.resumo).toContain('NÃO INTERPRETÁVEL');
    expect(resultado.resumo).not.toContain('muito leve');
    expect(resultado.nivelGravidade).not.toBe('normal');
    expect(ciwaAr.interpretar!(resultado)).not.toContain('muito leve');
  });

  it('paciente declarado incapaz de responder torna a escala não aplicável', () => {
    const resultado = ciwaAr.calcular({ ...AVALIAVEL, ciwa_capacidade_responder: 'nao' });

    expect(avaliarAplicabilidadeCiwa({ ...AVALIAVEL, ciwa_capacidade_responder: 'nao' }).status)
      .toBe('nao_aplicavel');
    expect(resultado.resumo).toContain('NÃO INTERPRETÁVEL');
    expect(resultado.nivelGravidade).not.toBe('normal');
  });

  it('barreira linguística/cognitiva mantém a escala aplicável com limitações e evita falsa normalidade', () => {
    const dados = { ...AVALIAVEL, ciwa_barreira_linguistica_cognitiva: true };
    const avaliacao = avaliarAplicabilidadeCiwa(dados);
    const resultado = ciwaAr.calcular(dados);

    expect(avaliacao.status).toBe('aplicavel_com_limitacoes');
    expect(resultado.valor).toBe(0);
    expect(resultado.nivelGravidade).toBe('atencao');
    expect(resultado.resumo).toContain('NÃO exclui');
    expect(ciwaAr.interpretar!(resultado)).toContain('interpretação limitada');
    expect(ciwaAr.interpretar!(resultado)).not.toContain('muito leve');
  });

  it('aplicabilidade desconhecida não produz classificação tranquilizadora', () => {
    const dados: ContextoPaciente = { ...ITENS_ZERADOS };
    const avaliacao = avaliarAplicabilidadeCiwa(dados);
    const resultado = ciwaAr.calcular(dados);

    expect(avaliacao.status).toBe('desconhecida');
    expect(resultado.resumo).toContain('NÃO INTERPRETÁVEL');
    expect(resultado.resumo).not.toContain('muito leve');
    expect(resultado.nivelGravidade).toBe('atencao');
  });

  it('fator invalidante não avaliado mantém a aplicabilidade desconhecida mesmo com capacidade preservada', () => {
    const dados = { ...AVALIAVEL, ciwa_delirium: undefined };

    expect(avaliarAplicabilidadeCiwa(dados).status).toBe('desconhecida');
  });

  it('dados incompletos da escala não geram pontuação', () => {
    const dados = { ...AVALIAVEL, ciwa_tremor: undefined };
    const disponivel = statusNoMotor(dados);

    expect(disponivel.status).toBe('incompleto');
    if (disponivel.status === 'incompleto') {
      expect(disponivel.faltando).toContain('ciwa_tremor');
    }
    expect(() => ciwaAr.calcular(dados)).toThrow();
  });

  it('pontuação baixa em paciente não avaliável nunca é apresentada como abstinência ausente', () => {
    const dados = { ...AVALIAVEL, ciwa_sedacao_farmacologica: true };
    const resultado = ciwaAr.calcular(dados);
    const interpretacao = ciwaAr.interpretar!(resultado);

    expect(resultado.valor).toBe(0);
    expect(resultado.resumo).not.toContain('muito leve');
    expect(resultado.resumo).not.toContain('ausente');
    expect(interpretacao).not.toContain('muito leve');
    expect(interpretacao).toContain('Não classifique como abstinência ausente ou leve');
  });

  it('preserva o registro dos dados coletados quando a escala não é interpretável', () => {
    const dados = {
      ...AVALIAVEL,
      ciwa_tremor: 4,
      ciwa_ansiedade: 5,
      ciwa_delirium: true,
    };
    const resultado = ciwaAr.calcular(dados);
    const itens = resultado.detalhamento?.filter((item) => item.campo.startsWith('ciwa_') && item.campo !== 'ciwa_aplicabilidade');

    expect(resultado.valor).toBe(9);
    expect(itens).toHaveLength(10);
    expect(itens?.find((item) => item.campo === 'ciwa_tremor')?.valor).toBe(4);
    expect(itens?.find((item) => item.campo === 'ciwa_ansiedade')?.valor).toBe(5);
    expect(resultado.detalhamento?.some((item) => item.campo === 'ciwa_aplicabilidade')).toBe(true);
  });

  it('rejeita capacidade e fatores com tipos incompatíveis', () => {
    const capacidadeInvalida = { ...AVALIAVEL, ciwa_capacidade_responder: 'talvez' } as unknown as ContextoPaciente;
    const fatorInvalido = { ...AVALIAVEL, ciwa_sedacao_farmacologica: 'sim' } as unknown as ContextoPaciente;

    expect(ciwaAr.validar!(capacidadeInvalida).length).toBeGreaterThan(0);
    expect(ciwaAr.validar!(fatorInvalido).length).toBeGreaterThan(0);
    expect(() => ciwaAr.calcular(capacidadeInvalida)).toThrow();
    expect(() => ciwaAr.calcular(fatorInvalido)).toThrow();
  });
});

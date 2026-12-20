import { describe, it, expect } from 'vitest';
import { avaliarElegibilidade, calcularIdadeRealAnos } from '../index';

describe('Elegibilidade Estruturada das Ferramentas (Etapa 4)', () => {
  it('calcula idade real a partir de data de nascimento e data de referência', () => {
    const res = calcularIdadeRealAnos('2010-06-15', '2026-06-14');
    expect(res).toEqual({ valida: true, idadeAnos: 15 });

    const aniversario = calcularIdadeRealAnos('2010-06-15', '2026-06-15');
    expect(aniversario).toEqual({ valida: true, idadeAnos: 16 });
  });

  it('rejeita data de nascimento ausente ou inválida sem presumir adulto', () => {
    expect(calcularIdadeRealAnos(undefined).valida).toBe(false);
    expect(calcularIdadeRealAnos('data-invalida').valida).toBe(false);

    const res = avaliarElegibilidade('padua', {});
    expect(res.estado).toBe('dados_insuficientes');
  });

  it('respeita limites etários e idades intermediárias (ex.: NEWS2 >= 16 anos)', () => {
    const menor15 = avaliarElegibilidade('news2', {
      dataNascimento: '2011-01-01',
      dataReferencia: '2026-01-01',
    });
    expect(menor15.estado).toBe('nao_elegivel');
    expect(menor15.idadeCalculadaAnos).toBe(15);

    const exato16 = avaliarElegibilidade('news2', {
      dataNascimento: '2010-01-01',
      dataReferencia: '2026-01-01',
    });
    expect(exato16.estado).toBe('elegivel');
    expect(exato16.idadeCalculadaAnos).toBe(16);
  });

  it('aplica critérios de exclusão (gestação no NEWS2)', () => {
    const res = avaliarElegibilidade('news2', {
      idadeAnos: 28,
      gestante: true,
    });
    expect(res.estado).toBe('nao_elegivel');
  });

  it('retorna dados_insuficientes quando campos obrigatórios estão ausentes', () => {
    const res = avaliarElegibilidade('news2', {
      idadeAnos: 45,
      camposPresentes: { fr: 22, pas: 100 }, // falta spo2 e demais parâmetros
    });
    expect(res.estado).toBe('dados_insuficientes');
    expect(res.camposFaltantes).toContain('spo2');
  });

  it('retorna elegibilidade_indeterminada para ferramentas sem critério formal documentado', () => {
    const res = avaliarElegibilidade('hiss', { idadeAnos: 30 });
    expect(res.estado).toBe('elegibilidade_indeterminada');
  });

  it('retorna erro_avaliacao para ferramenta inexistente', () => {
    const res = avaliarElegibilidade('ferramenta_inexistente', { idadeAnos: 30 });
    expect(res.estado).toBe('erro_avaliacao');
  });
});

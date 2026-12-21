import { describe, it, expect } from 'vitest';
import { avaliarElegibilidade, calcularIdadeRealAnos } from '../index';
import { INVENTARIO_ELEGIBILIDADE } from '../evaluator';
import { registry } from '../../calc-engine/registry';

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

  it('todo critério do inventário usa um ID existente no registry', () => {
    const ids = new Set(registry.map((calc) => calc.id));
    for (const [chave, criterio] of Object.entries(INVENTARIO_ELEGIBILIDADE)) {
      expect(ids.has(chave), `chave sem calculadora: ${chave}`).toBe(true);
      expect(criterio.ferramentaId).toBe(chave);
    }
  });

  it.each(['sofa-2', 'apache-ii', 'ckd-epi-2021', 'cockcroft-gault'])(
    '%s aplica idade mínima de adulto em vez de ficar indeterminada',
    (id) => {
      const menor = avaliarElegibilidade(id, { idadeAnos: 10, sexo: 'masculino' });
      expect(menor.estado).toBe('nao_elegivel');
      const adulto = avaliarElegibilidade(id, { idadeAnos: 30, sexo: 'masculino' });
      expect(['elegivel', 'dados_insuficientes']).toContain(adulto.estado);
    },
  );

  it('CKD-EPI exige sexo biológico para elegibilidade', () => {
    expect(avaliarElegibilidade('ckd-epi-2021', { idadeAnos: 30 }).estado).toBe('dados_insuficientes');
    expect(avaliarElegibilidade('ckd-epi-2021', { idadeAnos: 30, sexo: 'feminino' }).estado).toBe('elegivel');
  });

  it('conta anos completos: véspera do aniversário ainda é a idade anterior', () => {
    expect(calcularIdadeRealAnos('2010-06-15', '2026-06-14')).toEqual({ valida: true, idadeAnos: 15 });
    expect(calcularIdadeRealAnos('2010-06-15', '2026-06-15')).toEqual({ valida: true, idadeAnos: 16 });
  });

  it('trata nascimento em 29 de fevereiro em ano não bissexto', () => {
    expect(calcularIdadeRealAnos('2008-02-29', '2026-02-28')).toEqual({ valida: true, idadeAnos: 17 });
    expect(calcularIdadeRealAnos('2008-02-29', '2026-03-01')).toEqual({ valida: true, idadeAnos: 18 });
  });

  it('rejeita data de nascimento futura e data de referência inválida', () => {
    expect(calcularIdadeRealAnos('2030-01-01', '2026-01-01').valida).toBe(false);
    expect(calcularIdadeRealAnos('2010-01-01', 'data-invalida').valida).toBe(false);
    expect(calcularIdadeRealAnos('   ').valida).toBe(false);
  });

  it('data de nascimento igual à referência = 0 anos', () => {
    expect(calcularIdadeRealAnos('2026-01-01', '2026-01-01')).toEqual({ valida: true, idadeAnos: 0 });
  });
});

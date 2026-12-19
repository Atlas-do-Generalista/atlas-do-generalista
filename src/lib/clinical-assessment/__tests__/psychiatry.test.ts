import { describe, expect, it } from 'vitest';
import {
  PHQ9_INSTRUMENTO,
  composeMentalStateSummary,
  scoreEgpa,
  scorePhq9,
} from '../psychiatry';

describe('Avaliação psiquiátrica estruturada', () => {
  it('não calcula PHQ-9 incompleto', () => {
    const result = scorePhq9([0, 1, 2, 3, 1, 0, 1, 2, null]);
    expect(result.complete).toBe(false);
    expect(result.score).toBeUndefined();
  });

  it('sinaliza o item 9 positivo mesmo quando os demais itens estão incompletos', () => {
    const result = scorePhq9([null, null, null, null, null, null, null, null, 1]);
    expect(result.complete).toBe(false);
    expect(result.score).toBeUndefined();
    expect(result.suicideItemPositive).toBe(true);
  });

  it('calcula PHQ-9 e sinaliza rastreio positivo conforme Linha de Cuidado do MS', () => {
    const result = scorePhq9([1, 1, 1, 1, 1, 1, 1, 1, 1]);
    expect(result.complete).toBe(true);
    expect(result.score).toBe(9);
    expect(result.severity).toBe('leve');
    expect(result.positiveScreen).toBe(true);
    expect(result.suicideItemPositive).toBe(true);
  });

  it('não sinaliza item de suicidabilidade quando a resposta é zero', () => {
    const result = scorePhq9([0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(result.score).toBe(0);
    expect(result.suicideItemPositive).toBe(false);
    expect(result.positiveScreen).toBe(false);
  });

  it('calcula EGPA sem inventar faixas de gravidade não fornecidas pelo instrumento', () => {
    const result = scoreEgpa([4, 4, 4, 4, 4]);
    expect(result.complete).toBe(true);
    expect(result.score).toBe(20);
    expect('severity' in result).toBe(false);
  });

  it('não transforma campos do exame psíquico não preenchidos em achados normais', () => {
    const result = composeMentalStateSummary(
      { humor: 'deprimido', orientacao: undefined },
      'feminino',
      42,
    );
    expect(result).toContain('sexo feminino');
    expect(result).toContain('humor deprimido');
    expect(result).not.toContain('Orientação:');
  });

  it('informa quando o exame psíquico ainda não foi preenchido', () => {
    const result = composeMentalStateSummary({});
    expect(result).toContain('não realizado ou não registrado');
  });

  it('preserva o sexo registrado como outro/não aplicável na síntese', () => {
    const result = composeMentalStateSummary({ humor: 'eutimico' }, 'outro');
    expect(result).toContain('sexo registrado como outro/não aplicável');
  });

  it('não calcula EGPA incompleta', () => {
    const result = scoreEgpa([1, 2, null, 0, 1]);
    expect(result.complete).toBe(false);
    expect(result.score).toBeUndefined();
  });

  describe('PHQ-9 · rastreabilidade científica', () => {
    it('registra a referência primária e a validação brasileira com DOI', () => {
      const dois = PHQ9_INSTRUMENTO.referencias.map((referencia) => referencia.doi);

      expect(dois).toContain('10.1046/j.1525-1497.2001.016009606.x');
      expect(dois).toContain('10.1590/S0102-311X2013001200006');
      expect(
        PHQ9_INSTRUMENTO.referencias.every((referencia) =>
          referencia.url?.startsWith('https://doi.org/'),
        ),
      ).toBe(true);
    });

    it('identifica a versão e não apresenta o instrumento como diagnóstico isolado', () => {
      expect(PHQ9_INSTRUMENTO.versao).toContain('Kroenke');
      expect(PHQ9_INSTRUMENTO.versao).toContain('PT-BR');
      expect(PHQ9_INSTRUMENTO.descricao.toLowerCase()).toContain('rastreamento');
      expect(PHQ9_INSTRUMENTO.descricao.toLowerCase()).toContain('não confirma diagnóstico');
    });

    it('documenta a necessidade de avaliação clínica e de risco de suicídio', () => {
      const limitacoes = PHQ9_INSTRUMENTO.limitacoes.join(' ').toLowerCase();

      expect(limitacoes).toContain('risco de suicídio');
      expect(limitacoes).toContain('não substitui entrevista clínica');
      expect(limitacoes).toContain('item 9');
    });

    it('documenta os pontos de corte de gravidade e o corte de rastreio adotado', () => {
      const interpretacao = PHQ9_INSTRUMENTO.interpretacao.join(' ');

      expect(interpretacao).toContain('≥9');
      expect(interpretacao).toContain('≥10');
    });
  });

  describe('PHQ-9 · limites de gravidade', () => {
    function respostasParaTotal(total: number): number[] {
      const respostas: number[] = [];
      let restante = total;
      for (let item = 0; item < 9; item += 1) {
        const valor = Math.min(3, restante);
        respostas.push(valor);
        restante -= valor;
      }
      expect(restante).toBe(0);
      return respostas;
    }

    it.each([
      [0, 'mínima'],
      [4, 'mínima'],
      [5, 'leve'],
      [9, 'leve'],
      [10, 'moderada'],
      [14, 'moderada'],
      [15, 'moderadamente grave'],
      [19, 'moderadamente grave'],
      [20, 'grave'],
      [27, 'grave'],
    ])('%i pontos → %s', (total, esperado) => {
      const result = scorePhq9(respostasParaTotal(total));

      expect(result.score).toBe(total);
      expect(result.severity).toBe(esperado);
    });

    it.each([
      [8, false],
      [9, true],
    ])('%i pontos → rastreio positivo %s (corte da Linha de Cuidado = 9)', (total, esperado) => {
      expect(scorePhq9(respostasParaTotal(total)).positiveScreen).toBe(esperado);
    });

    it('sinaliza o item 9 independentemente da pontuação total', () => {
      const result = scorePhq9([0, 0, 0, 0, 0, 0, 0, 0, 1]);

      expect(result.score).toBe(1);
      expect(result.severity).toBe('mínima');
      expect(result.positiveScreen).toBe(false);
      expect(result.suicideItemPositive).toBe(true);
    });
  });
  it('gera o exame psíquico em texto corrido, sem tópicos ou campos não avaliados', () => {
    const result = composeMentalStateSummary({
      apresentacao: 'adequada',
      atitude: 'colaborativa',
      contato: 'superficial',
      consciencia: 'sonolento',
      humor: 'deprimido',
    });
    expect(result).toContain('Exame psíquico:');
    expect(result).toContain('atitude na entrevista colaborativa');
    expect(result).toContain('contato superficial');
    expect(result).toContain('humor deprimido');
    expect(result).not.toContain('não avaliado');
    expect(result).not.toContain('\n- ');
  });

  it('mantém os dados de identificação antes do texto corrido quando fornecidos', () => {
    const result = composeMentalStateSummary({ orientacao: 'preservada' }, 'feminino', 22);
    expect(result).toContain('Paciente (sexo feminino, 22 anos).');
    expect(result).toContain('orientação autopsíquica e alopsíquica preservadas');
  });

});

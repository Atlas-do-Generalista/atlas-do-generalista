import { describe, expect, it } from 'vitest';
import {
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
    expect(result).toContain('**Humor:** Deprimido.');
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
    expect(result).not.toContain('\\n- ');
  });

  it('mantém os dados de identificação antes do texto corrido quando fornecidos', () => {
    const result = composeMentalStateSummary({ orientacao: 'preservada' }, 'feminino', 22);
    expect(result).toContain('Paciente (sexo feminino, 22 anos).');
    expect(result).toContain('orientação autopsíquica e alopsíquica preservadas');
  });

});

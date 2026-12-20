import { describe, it, expect } from 'vitest';
import { calcularDisponiveis, resolverEntradasFaltantes } from '../engine';
import { registry } from '../registry';

function find(id: string) {
  const c = registry.find((x) => x.id === id);
  expect(c, `Calculadora ${id} não encontrada no registry`).toBeDefined();
  return c!;
}

describe('AUDITORIA — Diagnóstico de comportamentos críticos (evidência reproduzível)', () => {
  it('D1: Déficit de Água Livre exige idade e nunca presume 40 anos; premissa de ACT é explícita', () => {
    const calc = find('deficit-agua-livre');
    expect(calc.entradas).toContain('idade');

    // Sem idade: o motor deve abster-se (incompleto), não usar default
    const [semIdade] = calcularDisponiveis(
      { sodio: 155, peso: 70, sexo: 'masculino' },
      [calc],
    );
    expect(semIdade.status).toBe('incompleto');

    // Idoso (85): coeficiente 0,5 → ACT 35 L → déficit = 35 × (155/140 − 1) = 3,8 L
    const [idoso] = calcularDisponiveis(
      { sodio: 155, peso: 70, sexo: 'masculino', idade: 85 },
      [calc],
    );
    expect(idoso.status).toBe('ok');
    if (idoso.status === 'ok') {
      expect(idoso.resultado.valor).toBeCloseTo(3.8, 1);
      expect(idoso.resultado.detalhamento?.find((d) => d.campo === 'fator_act')?.valor).toBe(0.5);
      expect(idoso.resultado.resumo).toContain('não é prescrição de volume');
    }

    // Adulto (40): coeficiente 0,6 → ACT 42 L → déficit = 4,5 L
    const [adulto] = calcularDisponiveis(
      { sodio: 155, peso: 70, sexo: 'masculino', idade: 40 },
      [calc],
    );
    expect(adulto.status).toBe('ok');
    if (adulto.status === 'ok') {
      expect(adulto.resultado.valor).toBeCloseTo(4.5, 1);
      expect(adulto.resultado.detalhamento?.find((d) => d.campo === 'fator_act')?.valor).toBe(0.6);
    }

    const faltando = resolverEntradasFaltantes(calc, { sodio: 155, peso: 70, sexo: 'masculino' });
    expect(faltando).toContain('idade');
  });

  it('D4: CIWA-Ar fator invalidante não informado (ausência) é tratado como "não avaliado" → aplicabilidade desconhecida', () => {
    const calc = find('ciwa-ar');
    const dados = {
      ciwa_nausea: 0, ciwa_tremor: 0, ciwa_sudorese: 0, ciwa_ansiedade: 0, ciwa_agitacao: 0,
      ciwa_tatil: 0, ciwa_auditiva: 0, ciwa_visual: 0, ciwa_cefaleia: 0, ciwa_orientacao: 0,
      ciwa_capacidade_responder: 'sim',
      // ciwa_sedacao_farmacologica intencionalmente OMITIDA (ausência não é normalidade)
    } as any;
    const [res] = calcularDisponiveis(dados, [calc]);
    expect(res.status).toBe('ok');
    if (res.status === 'ok') {
      const aplicavel = res.resultado.detalhamento?.find((d) => d.campo === 'ciwa_aplicabilidade');
      expect(aplicavel?.valor).toBe('desconhecida');
    }
  });

  it('D5: Cockcroft-Gault com sexo "outro" (tipo válido de ContextoPaciente) é rejeitado pelo validar', () => {
    const calc = find('cockcroft-gault');
    const [res] = calcularDisponiveis(
      { idade: 50, peso: 70, sexo: 'outro', creatinina: 1.0 } as any,
      [calc],
    );
    expect(res.status).toBe('erro');
  });

  it('D6: SOFA-2 com SpO2 >= 98% e sem PaO2 é incompleto (motor exige PaO2; não pontua domínio respiratório às cegas)', () => {
    const calc = find('sofa-2');
    const [res] = calcularDisponiveis(
      {
        pas: 100, pad: 60, creatinina: 1.0, bilirrubina: 1.0, plaquetas: 200, peso: 70,
        gcs: 15, delirium_tratamento: false, spo2: 99, vasoativos_em_uso: false,
      } as any,
      [calc],
    );
    // O motor exige PaO2 quando SpO2 >= 98 (platêo da curva) -> nao avança para calcular
    expect(res.status).toBe('incompleto');
  });

  it('D7: O registry contém 32 calculadoras após a remoção do qSOFA', () => {
    expect(registry.length).toBe(32);
  });

  it('D8: Nenhuma calculadora produz "ok" com contexto vazio', () => {
    for (const disponivel of calcularDisponiveis({}, registry)) {
      expect(disponivel.status).not.toBe('ok');
    }
  });
});

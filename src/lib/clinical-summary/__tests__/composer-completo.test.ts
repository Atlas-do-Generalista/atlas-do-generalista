import { describe, expect, it } from 'vitest';
import { composeClinicalSummary, type ItemCalculado } from '../composer';
import type { ContextoPaciente, ResultadoCalculadora } from '../../calc-engine/types';

function item(id: string, valor: number, resumo = 'resumo'): ItemCalculado {
  return {
    calc: { id } as ItemCalculado['calc'],
    resultado: { valor, resumo } as ResultadoCalculadora,
  };
}

const PACIENTE_COMPLETO: ContextoPaciente = {
  idade: 72,
  sexo: 'feminino',
  peso: 68.5,
  altura: 160,
  tipo_admissao: 'pos_operatorio_nao_eletivo',
  insuficiencia_organica_grave_imunossupressao: true,
  pas: 90,
  pad: 55,
  fc: 112,
  fr: 26,
  temperatura: 38.4,
  spo2: 91,
  o2_suplementar: true,
  vasoativos_em_uso: true,
  gcs: 13,
  glasgow_ocular: 3,
  glasgow_verbal: 4,
  glasgow_motor: 6,
  consciencia: 'confusao',
  glasgow_avaliacao_limitada: true,
  glasgow_pre_sedacao: 14,
  ph: 7.29,
  paco2: 32,
  pao2: 68,
  hco3: 18,
  lactato: 3.2,
  creatinina: 1.8,
  ureia: 52,
  sodio: 134,
  potassio: 5.1,
  cloro: 101,
  diurese_ml: 300,
  diurese_horas: 6,
  ira_atual: true,
  terapia_renal_substitutiva: true,
  bilirrubina: 2.1,
  albumina: 2.9,
  inr: 1.6,
  plaquetas: 88,
  leucocitos: 18.2,
  hemoglobina: 9.4,
  hematocrito: 28.5,
};

const RESULTADOS = [
  item('imc', 26.8, 'Sobrepeso'),
  item('peso-predito', 52.4),
  item('pam', 66.7),
  item('pressao-pulso', 35),
  item('shock-index', 1.24, 'Taquicardia com hipotensão'),
  item('pam', 66.7),
  item('ckd-epi-2021', 38, 'G3b'),
  item('cockcroft-gault', 44.1),
  item('fena', 0.8, 'IRA intrínseca'),
  item('fe-ureia', 35.2, 'Azotemia'),
  item('calcio-corrigido', 8.6),
  item('deficit-agua-livre', 2.4),
  item('child-pugh', 10, 'Classe C'),
  item('meld-3', 28),
  item('albi', -1.2, 'ALBI grau 2'),
  item('news2', 7, 'Risco alto'),
  item('sofa-2', 9, 'Disfunção grave'),
  item('apache-ii', 24, 'Risco elevado'),
  item('rcri', 2, 'Risco intermediário'),
  item('padua', 5, 'Alto risco de TEV'),
  item('analise-gasometria', 7.29, 'Acidose metabólica'),
];

describe('composeClinicalSummary', () => {
  it('entrada vazia não gera parágrafos nem texto com "undefined"', () => {
    const saida = composeClinicalSummary({}, []);
    expect(saida.paragrafos).toEqual([]);
    expect(saida.textoEvolucaoCorrida).toBe('');
    expect(saida.linhaResumoScores).toBe('');
    expect(saida.geradoEm).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('preserva todos os dados clínicos informados nos parágrafos', () => {
    const saida = composeClinicalSummary(PACIENTE_COMPLETO, RESULTADOS);
    const porCategoria = new Map(saida.paragrafos.map((p) => [p.categoria, p.conteudo]));

    const demo = porCategoria.get('demografia')!;
    for (const trecho of ['72 anos', 'sexo feminino', '68,5 kg', '160 cm', 'IMC 26,8', 'Peso predito (ARDSNet): 52,4', 'pós-operatório não eletivo', 'imunossupressão']) {
      expect(demo).toContain(trecho);
    }

    const ssvv = porCategoria.get('ssvv')!;
    for (const trecho of ['PA 90x55', 'PAM 67', 'Pressão de pulso 35', 'FC 112', 'FR 26', 'Temp 38,4', 'Índice de Choque 1,24', 'SpO₂ 91%', 'suporte de O₂', 'drogas vasoativas']) {
      expect(ssvv).toContain(trecho);
    }

    const neuro = porCategoria.get('neurologico')!;
    for (const trecho of ['GCS 13', 'O3 V4 M6', 'confusão mental', 'avaliação limitada', 'GCS pré-sedação: 14']) {
      expect(neuro).toContain(trecho);
    }

    const gaso = porCategoria.get('gasometria')!;
    for (const trecho of ['pH 7,29', 'PaCO₂ 32,0', 'PaO₂ 68,0', 'HCO₃⁻ 18,0', 'Lactato 3,2', 'Diagnóstico: Acidose metabólica']) {
      expect(gaso).toContain(trecho);
    }

    const renal = porCategoria.get('renal')!;
    for (const trecho of ['Creatinina 1,80', 'Ureia 52,0', 'TFGe CKD-EPI: 38', 'ClCr Cockcroft-Gault: 44,1', 'FeNa: 0,80', 'FeUreia: 35,2', 'Na⁺ 134', 'K⁺ 5,1', 'Cl⁻ 101', 'Cálcio corrigido: 8,6', 'Déficit água livre: 2,4', '300 mL em 6 horas', 'Insuficiência renal aguda', 'terapia renal substitutiva']) {
      expect(renal).toContain(trecho);
    }

    const hep = porCategoria.get('hepatico')!;
    for (const trecho of ['Bilirrubina total 2,1', 'Albumina 2,9', 'INR 1,60', 'Plaquetas 88', 'Leucócitos 18,2', 'Hemoglobina 9,4', 'Hematócrito 28,5', 'Child-Pugh: 10', 'MELD 3.0: 28', 'ALBI: -1,20']) {
      expect(hep).toContain(trecho);
    }

    const scores = porCategoria.get('scores')!;
    for (const trecho of ['NEWS2: 7', 'SOFA-2: 9', 'APACHE II: 24', 'RCRI: 2', 'Pádua: 5']) {
      expect(scores).toContain(trecho);
    }

    for (const token of ['NEWS2 7', 'SOFA-2 9', 'APACHE II 24', 'PAM 67', 'IC 1,24', 'TFGe 38', 'CTP 10', 'MELD 28', 'pH 7,29']) {
      expect(saida.linhaResumoScores).toContain(token);
    }
  });

  it('não exibe déficit de água livre quando o valor não é positivo', () => {
    const saida = composeClinicalSummary({ sodio: 140 }, [item('deficit-agua-livre', 0)]);
    expect(saida.paragrafos.some((p) => p.conteudo.includes('Déficit água livre'))).toBe(false);
  });

  it('com PAS isolada descreve apenas a pressão sistólica', () => {
    const saida = composeClinicalSummary({ pas: 100 }, []);
    expect(saida.paragrafos[0].conteudo).toContain('PAS 100 mmHg');
    expect(saida.paragrafos[0].conteudo).not.toContain('100x');
  });

  it('sem suporte de O₂ descreve ar ambiente', () => {
    const saida = composeClinicalSummary({ spo2: 98, o2_suplementar: false }, []);
    expect(saida.paragrafos[0].conteudo).toContain('ar ambiente');
  });

  it.each([
    ['clinica', 'admissão clínica'],
    ['pos_operatorio_eletivo', 'pós-operatório eletivo'],
    ['pos_operatorio_nao_eletivo', 'pós-operatório não eletivo'],
  ] as const)('tipo de admissão %s é descrito como "%s"', (tipo, esperado) => {
    const saida = composeClinicalSummary({ tipo_admissao: tipo }, []);
    expect(saida.paragrafos[0].conteudo).toContain(esperado);
  });

  it('formata valores não numéricos como travessão em vez de NaN', () => {
    const saida = composeClinicalSummary({ temperatura: Number.NaN }, []);
    expect(saida.paragrafos[0].conteudo).toContain('Temp — °C');
  });
});

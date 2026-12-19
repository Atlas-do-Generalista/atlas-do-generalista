import { describe, expect, it } from 'vitest';
import { calculatePostnatalAgeHours } from '../age';
import { assessNeonatalBilirubin } from '../assessment';
import { AAP_2022_DATASET } from '../thresholds';
import type { NeonatalBilirubinInput } from '../types';

const base: NeonatalBilirubinInput = {
  birthDateTime: '2026-01-01T08:00:00-03:00',
  collectionDateTime: '2026-01-02T08:00:00-03:00',
  gestationalAgeWeeks: 39,
  gestationalAgeDays: 0,
  totalBilirubin: 10,
  unit: 'mg/dL',
  sampleType: 'serum',
  neurotoxicity: {
    albuminBelow3: 'absent',
    isoimmuneHemolyticDisease: 'absent',
    datPositive: 'absent',
    g6pdDeficiency: 'absent',
    otherHemolyticCondition: 'absent',
    sepsis: 'absent',
    clinicalInstability24h: 'absent',
  },
  hyperbilirubinemiaRisk: {
    jaundiceBefore24Hours: 'absent',
    siblingPhototherapy: 'absent',
    cephalohematoma: 'absent',
    breastfeedingInsufficientIntake: 'absent',
    g6pdFamilyHistory: 'absent',
  },
  clinical: {
    suspectedAcuteEncephalopathy: false,
    lethargyOrPoorFeeding: false,
    apneaOrSeizure: false,
  },
};

const input = (patch: Partial<NeonatalBilirubinInput> = {}): NeonatalBilirubinInput => ({ ...base, ...patch });

describe('bilirrubina neonatal', () => {
  describe('idade pós-natal em horas', () => {
    it('calcula horas exatas preservando minutos', () => {
      const result = calculatePostnatalAgeHours('2026-01-01T23:30:00-03:00', '2026-01-02T01:15:00-03:00');
      expect(result.status).toBe('determined');
      if (result.status !== 'determined') return;
      expect(result.value.exactHours).toBeCloseTo(1.75, 10);
      expect(result.value).toMatchObject({ days: 0, hours: 1, minutes: 45 });
    });

    it('compara instantes reais mesmo com fusos diferentes', () => {
      const a = calculatePostnatalAgeHours('2026-01-01T23:30:00-03:00', '2026-01-02T04:15:00Z');
      const b = calculatePostnatalAgeHours('2026-01-01T23:30:00-03:00', '2026-01-02T01:15:00-03:00');
      expect(a.status).toBe('determined');
      expect(b.status).toBe('determined');
      if (a.status !== 'determined' || b.status !== 'determined') return;
      expect(a.value.exactHours).toBeCloseTo(b.value.exactHours, 10);
    });

    it('recusa coleta anterior ao nascimento, timestamps sem fuso e campos ausentes', () => {
      expect(calculatePostnatalAgeHours('2026-01-02T08:00:00-03:00', '2026-01-01T08:00:00-03:00').status).toBe('error');
      expect(calculatePostnatalAgeHours('2026-01-01T08:00:00', '2026-01-02T08:00:00').status).toBe('error');
      expect(calculatePostnatalAgeHours('', '2026-01-02T08:00:00-03:00').status).toBe('indeterminate');
    });
  });

  describe('idade gestacional e população', () => {
    it('faz a fronteira de 35 semanas sem arredondar', () => {
      const at35 = assessNeonatalBilirubin(input({ gestationalAgeWeeks: 35, gestationalAgeDays: 0 }));
      const at34w6 = assessNeonatalBilirubin(input({ gestationalAgeWeeks: 34, gestationalAgeDays: 6 }));
      expect(at35.status).toBe('determined');
      expect(at34w6.status).toBe('determined');
      if (at35.status !== 'determined' || at34w6.status !== 'determined') return;
      expect(at35.value.gestationalAge.band).toBe('35-37+6');
      expect(at35.value.curveSelection.kind).toBe('aap-2022');
      expect(at34w6.value.gestationalAge.band).toBe('preterm-lt-35');
      expect(at34w6.value.curveSelection.kind).toBe('sbp-2021-preterm');
      expect(at34w6.value.thresholds.status).toBe('blocked');
    });

    it('recusa idade gestacional inválida', () => {
      expect(assessNeonatalBilirubin(input({ gestationalAgeWeeks: 21 })).status).toBe('error');
      expect(assessNeonatalBilirubin(input({ gestationalAgeDays: 7 })).status).toBe('error');
      expect(assessNeonatalBilirubin(input({ gestationalAgeWeeks: 45 })).status).toBe('error');
    });
  });

  describe('seleção de curva AAP', () => {
    it('não trata IG <38 semanas isolada como fator adicional', () => {
      const result = assessNeonatalBilirubin(input({ gestationalAgeWeeks: 36 }));
      expect(result.status).toBe('determined');
      if (result.status !== 'determined' || result.value.curveSelection.kind !== 'aap-2022') return;
      expect(result.value.curveSelection.riskCurve).toBe('standard');
      expect(result.value.neurotoxicity.present).toContain('Idade gestacional <38 semanas');
      expect(result.value.neurotoxicity.additionalBeyondGestationalAge).toBe(false);
    });

    it('usa a curva de risco adicional quando há fator além da IG', () => {
      const result = assessNeonatalBilirubin(input({
        neurotoxicity: { ...base.neurotoxicity, sepsis: 'present' },
      }));
      expect(result.status).toBe('determined');
      if (result.status !== 'determined' || result.value.curveSelection.kind !== 'aap-2022') return;
      expect(result.value.curveSelection.riskCurve).toBe('additional-risk-factors');
    });

    it('não seleciona curva quando um fator relevante é desconhecido', () => {
      const result = assessNeonatalBilirubin(input({
        neurotoxicity: { ...base.neurotoxicity, g6pdDeficiency: 'unknown' },
      }));
      expect(result.status).toBe('determined');
      if (result.status !== 'determined' || result.value.curveSelection.kind !== 'aap-2022') return;
      expect(result.value.curveSelection.status).toBe('indeterminate');
      expect(result.value.curveSelection.missingFactors).toContain('Deficiência de G6PD');
      expect(result.value.interpretationBlocked).toBe(true);
    });
  });

  describe('bilirrubina direta e colestase', () => {
    it('alerta direta >1 mg/dL sem bloquear toda a interpretação', () => {
      const result = assessNeonatalBilirubin(input({ directBilirubin: 1.1 }));
      expect(result.status).toBe('determined');
      if (result.status !== 'determined') return;
      expect(result.value.alerts.some((alert) => alert.code === 'DIRECT_HYPERBILIRUBINEMIA')).toBe(true);
    });

    it('não alerta direta exatamente igual ao limite de 1 mg/dL', () => {
      const result = assessNeonatalBilirubin(input({ directBilirubin: 1 }));
      expect(result.status).toBe('determined');
      if (result.status !== 'determined') return;
      expect(result.value.alerts.some((alert) => alert.code === 'DIRECT_HYPERBILIRUBINEMIA')).toBe(false);
    });

    it('interrompe a interpretação quando a fração direta passa de 50%', () => {
      const exactlyHalf = assessNeonatalBilirubin(input({ totalBilirubin: 10, directBilirubin: 5 }));
      const aboveHalf = assessNeonatalBilirubin(input({ totalBilirubin: 10, directBilirubin: 5.1 }));
      expect(exactlyHalf.status).toBe('determined');
      expect(aboveHalf.status).toBe('determined');
      if (exactlyHalf.status !== 'determined' || aboveHalf.status !== 'determined') return;
      expect(exactlyHalf.value.alerts.some((alert) => alert.code === 'DIRECT_FRACTION_HIGH')).toBe(false);
      expect(aboveHalf.value.alerts.some((alert) => alert.code === 'DIRECT_FRACTION_HIGH' && alert.blocksInterpretation)).toBe(true);
    });

    it('recusa direta maior que a total', () => {
      expect(assessNeonatalBilirubin(input({ totalBilirubin: 5, directBilirubin: 6 })).status).toBe('error');
    });
  });

  describe('regras de segurança', () => {
    it('sinaliza icterícia antes de 24 horas como crítica e bloqueante', () => {
      const result = assessNeonatalBilirubin(input({
        collectionDateTime: '2026-01-01T20:00:00-03:00',
        hyperbilirubinemiaRisk: { ...base.hyperbilirubinemiaRisk, jaundiceBefore24Hours: 'present' },
      }));
      expect(result.status).toBe('determined');
      if (result.status !== 'determined') return;
      expect(result.value.alerts[0]).toMatchObject({ code: 'EARLY_JAUNDICE', priority: 'critical', blocksInterpretation: true });
    });

    it('não aceita bilirrubina transcutânea como definitiva', () => {
      const result = assessNeonatalBilirubin(input({ sampleType: 'transcutaneous' }));
      expect(result.status).toBe('determined');
      if (result.status !== 'determined') return;
      expect(result.value.alerts.some((alert) => alert.code === 'TCB_NOT_THERAPEUTIC' && alert.blocksInterpretation)).toBe(true);
    });

    it('não trata amostra desconhecida como sérica', () => {
      const result = assessNeonatalBilirubin(input({ sampleType: 'unknown' }));
      expect(result.status).toBe('determined');
      if (result.status !== 'determined') return;
      expect(result.value.alerts.some((alert) => alert.code === 'SAMPLE_TYPE_UNKNOWN')).toBe(true);
    });

    it('sinaliza velocidade de elevação acima dos limites por faixa de idade', () => {
      const first24h = assessNeonatalBilirubin(input({
        collectionDateTime: '2026-01-01T18:00:00-03:00',
        totalBilirubin: 10,
        previousMeasurement: { totalBilirubin: 8, unit: 'mg/dL', collectionDateTime: '2026-01-01T12:00:00-03:00' },
      }));
      const after24h = assessNeonatalBilirubin(input({
        collectionDateTime: '2026-01-02T16:00:00-03:00',
        totalBilirubin: 12,
        previousMeasurement: { totalBilirubin: 10, unit: 'mg/dL', collectionDateTime: '2026-01-02T08:00:00-03:00' },
      }));
      const slow = assessNeonatalBilirubin(input({
        collectionDateTime: '2026-01-02T16:00:00-03:00',
        totalBilirubin: 10.5,
        previousMeasurement: { totalBilirubin: 10, unit: 'mg/dL', collectionDateTime: '2026-01-02T08:00:00-03:00' },
      }));
      for (const result of [first24h, after24h, slow]) expect(result.status).toBe('determined');
      if (first24h.status !== 'determined' || after24h.status !== 'determined' || slow.status !== 'determined') return;
      expect(first24h.value.alerts.some((alert) => alert.code === 'RAPID_RISE')).toBe(true);
      expect(after24h.value.alerts.some((alert) => alert.code === 'RAPID_RISE')).toBe(true);
      expect(slow.value.alerts.some((alert) => alert.code === 'RAPID_RISE')).toBe(false);
    });

    it('recusa medida anterior posterior à atual', () => {
      expect(assessNeonatalBilirubin(input({
        previousMeasurement: { totalBilirubin: 8, unit: 'mg/dL', collectionDateTime: '2026-01-03T08:00:00-03:00' },
      })).status).toBe('error');
    });

    it('interrompe o fluxo diante de encefalopatia ou sinal neurológico grave', () => {
      const encephalopathy = assessNeonatalBilirubin(input({
        clinical: { ...base.clinical, suspectedAcuteEncephalopathy: true },
      }));
      const seizure = assessNeonatalBilirubin(input({
        clinical: { ...base.clinical, apneaOrSeizure: true },
      }));
      for (const result of [encephalopathy, seizure]) expect(result.status).toBe('determined');
      if (encephalopathy.status !== 'determined' || seizure.status !== 'determined') return;
      expect(encephalopathy.value.alerts.some((alert) => alert.code === 'ACUTE_ENCEPHALOPATHY' && alert.priority === 'critical')).toBe(true);
      expect(seizure.value.alerts.some((alert) => alert.code === 'APNEA_OR_SEIZURE' && alert.priority === 'critical')).toBe(true);
      expect(encephalopathy.value.interpretationBlocked).toBe(true);
    });

    it('sinaliza bilirrubina em faixa de risco elevado sem extrapolar limiares', () => {
      const result = assessNeonatalBilirubin(input({ totalBilirubin: 30 }));
      expect(result.status).toBe('determined');
      if (result.status !== 'determined') return;
      expect(result.value.alerts.some((alert) => alert.code === 'HAZARDOUS_BILIRUBIN' && alert.priority === 'critical')).toBe(true);
      expect(result.value.thresholds.status).toBe('blocked');
    });

    it('converte µmol/L para mg/dL e valida faixa de plausibilidade', () => {
      const result = assessNeonatalBilirubin(input({ totalBilirubin: 171, unit: 'µmol/L' }));
      expect(result.status).toBe('determined');
      if (result.status !== 'determined') return;
      expect(result.value.totalBilirubinMgDl).toBeCloseTo(10, 6);
      expect(assessNeonatalBilirubin(input({ totalBilirubin: 1000, unit: 'µmol/L' })).status).toBe('error');
      expect(assessNeonatalBilirubin(input({ totalBilirubin: 10, unit: 'g/dL' as never })).status).toBe('error');
    });
  });

  describe('limiares e saída', () => {
    it('mantém limiares bloqueados e nunca emite normal ou baixo risco', () => {
      const result = assessNeonatalBilirubin(input());
      expect(result.status).toBe('determined');
      if (result.status !== 'determined') return;
      expect(result.value.thresholds.status).toBe('blocked');
      expect(result.value.followUp.status).toBe('blocked');
      expect(result.value.interpretationBlocked).toBe(true);
      expect(result.value.blockReasons).toContain('Limiares terapêuticos não habilitados');
      const serialized = JSON.stringify(result.value);
      expect(serialized).not.toMatch(/baixo risco|resultado normal|sem indicação de tratamento/i);
      expect(result.value.thresholds.phototherapyMgDl).toBeUndefined();
      expect(result.value.thresholds.exchangeMgDl).toBeUndefined();
    });

    it('mantém metadados de integridade e revisão do conjunto AAP', () => {
      expect(AAP_2022_DATASET.sourceUrl).toContain('publications.aap.org');
      expect(AAP_2022_DATASET.reviewStatus).toBe('pendente_revisao');
      expect(AAP_2022_DATASET.clinicalApproval).toBe('nao_aprovado');
      expect(AAP_2022_DATASET.unit).toBe('mg/dL');
      expect(AAP_2022_DATASET.validationMethod).toContain('Não validado');
    });
  });
});

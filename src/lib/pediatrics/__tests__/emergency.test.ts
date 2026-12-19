import { describe, expect, it } from 'vitest';
import { evaluatePediatricEmergency, getPediatricAgeVitalReference } from '../emergency.js';

const completeFindings = {
  'airway-obstruction': 'absent',
  'apnoea-or-gasping': 'absent',
  'stridor-at-rest': 'absent',
  'severe-work-of-breathing': 'absent',
  'silent-chest': 'absent',
  'central-cyanosis': 'absent',
  'weak-central-pulse': 'absent',
  'poor-perfusion': 'absent',
  'active-major-bleeding': 'absent',
  'altered-consciousness': 'absent',
  seizure: 'absent',
  'suspected-hypoglycaemia': 'absent',
  hypothermia: 'absent',
  'major-trauma': 'absent',
} as const;

describe('pediatric emergency assessment', () => {
  it('returns published ERC age anchors', () => {
    expect(getPediatricAgeVitalReference(12)).toMatchObject({
      heartRateMin: 100, heartRateMax: 170, respiratoryRateMin: 20,
      respiratoryRateMax: 50, systolicBpP5: 70, systolicBpP50: 95,
    });
    expect(getPediatricAgeVitalReference(216)?.heartRateMax).toBe(100);
  });

  it('interpolates only within the published age anchors', () => {
    const ref = getPediatricAgeVitalReference(18);
    expect(ref).toBeDefined();
    expect(ref?.ageMonths).toBe(18);
    expect(getPediatricAgeVitalReference(0)).toBeUndefined();
    expect(getPediatricAgeVitalReference(217)).toBeUndefined();
  });

  it('does not extrapolate neonatal references', () => {
    expect(evaluatePediatricEmergency({ ageInCompletedMonths: 0 }).status).toBe('indeterminate');
  });

  it('rejects invalid age and measurements', () => {
    expect(evaluatePediatricEmergency({ ageInCompletedMonths: -1 }).status).toBe('error');
    expect(evaluatePediatricEmergency({ ageInCompletedMonths: 12, heartRateBpm: 0 }).status).toBe('error');
    expect(evaluatePediatricEmergency({ ageInCompletedMonths: 12, systolicBpMmHg: 400 }).status).toBe('error');
  });

  it('flags critical ABCDE findings without waiting for complete data', () => {
    const result = evaluatePediatricEmergency({
      ageInCompletedMonths: 12,
      findings: { 'airway-obstruction': 'present' },
    });
    expect(result.status).toBe('determined');
    if (result.status === 'determined') {
      expect(result.value.alerts.some((alert) => alert.priority === 'critical')).toBe(true);
      expect(result.value.status).toBe('incomplete');
    }
  });

  it('flags systolic pressure below approximate P5', () => {
    const result = evaluatePediatricEmergency({
      ageInCompletedMonths: 12,
      systolicBpMmHg: 69,
    });
    expect(result.status).toBe('determined');
    if (result.status === 'determined') {
      expect(result.value.alerts.some((alert) => alert.code === 'SYSTOLIC_BP_BELOW_P5')).toBe(true);
    }
  });

  it('does not call absent data normal or low risk', () => {
    const result = evaluatePediatricEmergency({ ageInCompletedMonths: 60 });
    expect(result.status).toBe('determined');
    if (result.status === 'determined') {
      expect(result.value.status).toBe('incomplete');
      expect(result.value.alerts.some((alert) => alert.code === 'ASSESSMENT_INCOMPLETE')).toBe(true);
    }
  });

  it('recognizes complete data but does not claim clinical clearance', () => {
    const result = evaluatePediatricEmergency({
      ageInCompletedMonths: 60,
      heartRateBpm: 100,
      respiratoryRatePerMin: 22,
      systolicBpMmHg: 100,
      findings: completeFindings,
    });
    expect(result.status).toBe('determined');
    if (result.status === 'determined') {
      expect(result.value.status).toBe('complete');
      expect(result.value.alerts[0].code).toBe('NO_AUTOMATED_ALERT');
      expect(result.value.disclaimer).toContain('Não substitui avaliação presencial');
    }
  });
});

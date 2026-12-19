import { describe, expect, it } from 'vitest';
import {
  PEDIATRIC_EMERGENCY_FINDINGS,
  evaluatePediatricEmergency,
  getPediatricAgeVitalReference,
  type PediatricEmergencyFinding,
  type PediatricFindingState,
} from '../emergency';

const allFindings = (state: PediatricFindingState = 'absent'): Record<PediatricEmergencyFinding, PediatricFindingState> =>
  Object.fromEntries(PEDIATRIC_EMERGENCY_FINDINGS.map((finding) => [finding.id, state])) as Record<PediatricEmergencyFinding, PediatricFindingState>;

const completeVitals = {
  heartRateBpm: 100,
  respiratoryRatePerMin: 22,
  systolicBpMmHg: 100,
  avpu: 'alert' as const,
};

describe('avaliação pediátrica de emergência ABCDE', () => {
  it('usa as âncoras etárias publicadas e interpola apenas dentro delas', () => {
    expect(getPediatricAgeVitalReference(12)).toMatchObject({
      heartRateMin: 100, heartRateMax: 170, respiratoryRateMin: 20,
      respiratoryRateMax: 50, systolicBpP5: 70, systolicBpP50: 95,
    });
    expect(getPediatricAgeVitalReference(216)?.heartRateMax).toBe(100);

    const sixMonths = getPediatricAgeVitalReference(6)!;
    const oneMonth = getPediatricAgeVitalReference(1)!;
    const twelveMonths = getPediatricAgeVitalReference(12)!;
    expect(sixMonths.heartRateMax).toBeGreaterThan(twelveMonths.heartRateMax);
    expect(sixMonths.heartRateMax).toBeLessThan(oneMonth.heartRateMax);

    expect(getPediatricAgeVitalReference(0)).toBeUndefined();
    expect(getPediatricAgeVitalReference(217)).toBeUndefined();
    expect(getPediatricAgeVitalReference(12.5)).toBeUndefined();
  });

  it('recusa a faixa neonatal e idades fora do intervalo, sem extrapolar', () => {
    expect(evaluatePediatricEmergency({ ageInCompletedMonths: 0 }).status).toBe('indeterminate');
    expect(evaluatePediatricEmergency({ ageInCompletedMonths: 217 }).status).toBe('indeterminate');
    expect(evaluatePediatricEmergency({ ageInCompletedMonths: -1 }).status).toBe('error');
    expect(evaluatePediatricEmergency({ ageInCompletedMonths: 12.5 }).status).toBe('error');
  });

  it('rejeita sinais vitais, unidades e estados inválidos', () => {
    expect(evaluatePediatricEmergency({ ageInCompletedMonths: 12, heartRateBpm: 0 }).status).toBe('error');
    expect(evaluatePediatricEmergency({ ageInCompletedMonths: 12, systolicBpMmHg: 400 }).status).toBe('error');
    expect(evaluatePediatricEmergency({ ageInCompletedMonths: 12, spo2Percent: 101 }).status).toBe('error');
    expect(evaluatePediatricEmergency({ ageInCompletedMonths: 12, temperatureC: 50 }).status).toBe('error');
    expect(evaluatePediatricEmergency({ ageInCompletedMonths: 12, weightKg: 0 }).status).toBe('error');
    expect(evaluatePediatricEmergency({
      ageInCompletedMonths: 12,
      findings: { 'airway-obstruction': 'talvez' as unknown as PediatricFindingState },
    }).status).toBe('error');
    expect(evaluatePediatricEmergency({
      ageInCompletedMonths: 12,
      findings: { desconhecido: 'present' } as unknown as Partial<Record<PediatricEmergencyFinding, PediatricFindingState>>,
    }).status).toBe('error');
  });

  it('registra um achado crítico em cada domínio ABCDE', () => {
    const criticalByDomain: [PediatricEmergencyFinding, string][] = [
      ['airway-obstruction', 'A'],
      ['apnoea-or-gasping', 'B'],
      ['weak-central-pulse', 'C'],
      ['seizure', 'D'],
      ['non-blanching-rash', 'E'],
    ];
    for (const [finding, domain] of criticalByDomain) {
      const result = evaluatePediatricEmergency({
        ageInCompletedMonths: 24,
        findings: { ...allFindings(), [finding]: 'present' },
      });
      expect(result.status).toBe('determined');
      if (result.status !== 'determined') continue;
      expect(result.value.domains.find((item) => item.domain === domain)?.status).toBe('critical');
      expect(result.value.overall).toBe('critical');
      expect(result.value.alerts.some((alert) => alert.code === `ABCDE_${domain}_CRITICAL`)).toBe(true);
    }
  });

  it('mantém alerta crítico mesmo quando os outros domínios estão normais', () => {
    const result = evaluatePediatricEmergency({
      ageInCompletedMonths: 60,
      ...completeVitals,
      findings: { ...allFindings(), 'silent-chest': 'present' },
    });
    expect(result.status).toBe('determined');
    if (result.status !== 'determined') return;
    expect(result.value.overall).toBe('critical');
    expect(result.value.alerts[0].priority).toBe('critical');
    expect(result.value.alerts[0].code).toBe('ABCDE_B_CRITICAL');
  });

  it('distingue achado de atenção, não avaliado e não aplicável', () => {
    const attention = evaluatePediatricEmergency({
      ageInCompletedMonths: 60,
      ...completeVitals,
      findings: { ...allFindings(), grunting: 'present' },
    });
    expect(attention.status).toBe('determined');
    if (attention.status === 'determined') {
      expect(attention.value.domains.find((item) => item.domain === 'B')?.status).toBe('attention');
      expect(attention.value.overall).toBe('attention');
    }

    const notAssessed = evaluatePediatricEmergency({
      ageInCompletedMonths: 60,
      ...completeVitals,
      findings: { ...allFindings(), grunting: 'not-assessed' },
    });
    expect(notAssessed.status).toBe('determined');
    if (notAssessed.status === 'determined') {
      expect(notAssessed.value.domains.find((item) => item.domain === 'B')?.status).toBe('incomplete');
      expect(notAssessed.value.status).toBe('incomplete');
      expect(notAssessed.value.overall).toBe('incomplete');
      expect(notAssessed.value.alerts.some((alert) => alert.code === 'ASSESSMENT_INCOMPLETE')).toBe(true);
    }

    const notApplicable = evaluatePediatricEmergency({
      ageInCompletedMonths: 60,
      ...completeVitals,
      findings: { ...allFindings('not-applicable') },
    });
    expect(notApplicable.status).toBe('determined');
    if (notApplicable.status === 'determined') {
      expect(notApplicable.value.status).toBe('complete');
      expect(notApplicable.value.overall).toBe('no-critical-finding');
      expect(notApplicable.value.alerts[0].code).toBe('NO_AUTOMATED_ALERT');
    }
  });

  it('nunca classifica como completo ou tranquilizador com dados ausentes', () => {
    const result = evaluatePediatricEmergency({ ageInCompletedMonths: 60 });
    expect(result.status).toBe('determined');
    if (result.status !== 'determined') return;
    expect(result.value.status).toBe('incomplete');
    expect(result.value.overall).toBe('incomplete');
    expect(result.value.alerts.some((alert) => alert.code === 'ASSESSMENT_INCOMPLETE')).toBe(true);
    expect(result.value.alerts.some((alert) => alert.code === 'NO_AUTOMATED_ALERT')).toBe(false);
    expect(result.value.domains.every((domain) => domain.status === 'incomplete')).toBe(true);
  });

  it('exige sinais vitais e AVPU para considerar a avaliação completa', () => {
    const result = evaluatePediatricEmergency({
      ageInCompletedMonths: 60,
      heartRateBpm: 100,
      findings: allFindings(),
      avpu: 'alert',
    });
    expect(result.status).toBe('determined');
    if (result.status !== 'determined') return;
    expect(result.value.status).toBe('incomplete');
    expect(result.value.alerts.find((alert) => alert.code === 'ASSESSMENT_INCOMPLETE')?.detail).toContain('frequência respiratória');
  });

  it('reconhece dados completos sem afirmar liberação clínica', () => {
    const result = evaluatePediatricEmergency({
      ageInCompletedMonths: 60,
      ...completeVitals,
      findings: allFindings(),
    });
    expect(result.status).toBe('determined');
    if (result.status !== 'determined') return;
    expect(result.value.status).toBe('complete');
    expect(result.value.overall).toBe('no-critical-finding');
    expect(result.value.alerts[0].code).toBe('NO_AUTOMATED_ALERT');
    expect(result.value.disclaimer).toContain('Não substitui avaliação presencial');
    expect(result.value.alerts.some((alert) => /normal|baixo risco/i.test(alert.title))).toBe(false);
  });

  it('sinaliza PAS abaixo do P5 e respeita o limite exato', () => {
    const atLimit = evaluatePediatricEmergency({
      ageInCompletedMonths: 12,
      ...completeVitals,
      systolicBpMmHg: 70,
      findings: allFindings(),
    });
    const below = evaluatePediatricEmergency({
      ageInCompletedMonths: 12,
      ...completeVitals,
      systolicBpMmHg: 69,
      findings: allFindings(),
    });
    expect(atLimit.status).toBe('determined');
    expect(below.status).toBe('determined');
    if (atLimit.status !== 'determined' || below.status !== 'determined') return;
    expect(atLimit.value.alerts.some((alert) => alert.code === 'SYSTOLIC_BP_BELOW_P5')).toBe(false);
    expect(below.value.alerts.some((alert) => alert.code === 'SYSTOLIC_BP_BELOW_P5')).toBe(true);
  });

  it('escala AVPU deprimido e dor intensa sem substituir achados críticos', () => {
    const avpu = evaluatePediatricEmergency({
      ageInCompletedMonths: 24,
      ...completeVitals,
      avpu: 'unresponsive',
      findings: allFindings(),
    });
    expect(avpu.status).toBe('determined');
    if (avpu.status === 'determined') {
      expect(avpu.value.alerts.some((alert) => alert.code === 'AVPU_DEPRESSED' && alert.priority === 'critical')).toBe(true);
      expect(avpu.value.overall).toBe('critical');
    }

    const pain = evaluatePediatricEmergency({
      ageInCompletedMonths: 24,
      ...completeVitals,
      painSeverity: 'severe',
      findings: allFindings(),
    });
    expect(pain.status).toBe('determined');
    if (pain.status === 'determined') {
      expect(pain.value.alerts.some((alert) => alert.code === 'SEVERE_PAIN' && alert.priority === 'attention')).toBe(true);
      expect(pain.value.overall).toBe('attention');
    }
  });

  it('registra SpO₂, temperatura e peso sem inventar limites universais', () => {
    const result = evaluatePediatricEmergency({
      ageInCompletedMonths: 36,
      ...completeVitals,
      spo2Percent: 90,
      oxygenContext: 'room-air',
      temperatureC: 39.5,
      weightKg: 14,
      findings: allFindings(),
    });
    expect(result.status).toBe('determined');
    if (result.status !== 'determined') return;
    expect(result.value.recordedVitals.spo2Percent).toBe(90);
    expect(result.value.notes.join(' ')).toContain('SpO₂ em ar ambiente');
    expect(result.value.notes.join(' ')).toContain('Temperatura registrada');
    expect(result.value.notes.join(' ')).toContain('Peso registrado');
    expect(result.value.alerts.some((alert) => /spo2|oxigênio|temperatura/i.test(alert.code))).toBe(false);
  });

  it('diferencia SpO₂ em ar ambiente, com oxigênio e contexto desconhecido', () => {
    const base = { ageInCompletedMonths: 36, ...completeVitals, spo2Percent: 95, findings: allFindings() };
    const room = evaluatePediatricEmergency({ ...base, oxygenContext: 'room-air' });
    const oxygen = evaluatePediatricEmergency({ ...base, oxygenContext: 'supplemental' });
    const unknown = evaluatePediatricEmergency(base);
    for (const result of [room, oxygen, unknown]) expect(result.status).toBe('determined');
    if (room.status !== 'determined' || oxygen.status !== 'determined' || unknown.status !== 'determined') return;
    expect(room.value.notes.join(' ')).toContain('ar ambiente');
    expect(oxygen.value.notes.join(' ')).toContain('oxigênio suplementar');
    expect(unknown.value.notes.join(' ')).toContain('sem informar');
  });
});

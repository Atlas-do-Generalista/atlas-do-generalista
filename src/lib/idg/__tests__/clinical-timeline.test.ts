import { beforeEach, describe, expect, it } from 'vitest';
import { clearPatientSession, getClinicalTimeline } from '../../patient-state';
import { InMemoryIDGStore } from '../state/in-memory-store';

describe('IDG — registros de evolução clínica', () => {
  beforeEach(() => {
    clearPatientSession();
  });

  it('registra observações, hipóteses calculadas e recomendações sem marcá-las como realizadas', () => {
    const store = new InMemoryIDGStore();
    store.initializeCase({
      presentations: ['choque'],
      freeTextDescription: 'Paciente com hipotensão após início do atendimento.',
      findings: { hipotensao: 'presente' },
      testResults: { lactato: '3,2' },
      importedPatientContext: { pas: 82, _meta: {} },
    });

    store.recordReassessment('10:20');

    const records = getClinicalTimeline();
    const observed = records.find((record) =>
      record.category === 'assessment' && record.nature === 'observed',
    );
    const hypotheses = records.find((record) =>
      record.category === 'hypothesis' && record.nature === 'calculated',
    );
    const recommendations = records.find((record) =>
      record.category === 'recommendation' && record.nature === 'suggested',
    );

    expect(observed?.data).toMatchObject({
      findings: { hipotensao: 'presente' },
      testResults: { lactato: '3,2' },
    });
    expect(hypotheses?.data).toHaveProperty('axis1Hypotheses');
    expect(recommendations?.data).toHaveProperty('immediate');
    expect(records.some((record) => record.nature === 'performed')).toBe(false);
  });
});

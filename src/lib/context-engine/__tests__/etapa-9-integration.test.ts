import { describe, it, expect } from 'vitest';
import { createEmptyPatientSession } from '../../patient-state/validator';
import { avaliarModulosEspecializados } from '../module-adapters';
import { evaluateSafetyAlerts } from '../../idg/engine/safety';
import { estruturarProximosPassos } from '../../idg/engine/next-steps';
import { composeSOAPSummary } from '../../idg/engine/soap-composer';
import type { IDGState } from '../../idg/types';

describe('Etapa 9 — Integração Clínica Ponta a Ponta', () => {
  it('executa fluxo completo PatientSessionState → módulos → elegibilidade → IDG → próximos passos → SOAP', () => {
    const session = createEmptyPatientSession();
    session.general = {
      idade: 52,
      sexo: 'masculino',
      pas: 90,
      fr: 24,
      gcs: 14,
      _meta: {},
    };

    const modulos = avaliarModulosEspecializados(session);
    const qsofa = modulos.resumoMotor.elegiveisCalculadas.find((f) => f.ferramentaId === 'qsofa');
    expect(qsofa).toBeDefined();
    expect(qsofa!.resultado?.status).toBe('ok');

    const idgState: IDGState = {
      presentations: ['dor_toracica'],
      findings: { dor_toracica: 'present', sudorese: 'not_assessed' },
      testResults: {},
      clinicalContext: {},
      importedPatientContext: session.general as Record<string, unknown>,
    };

    const alerts = evaluateSafetyAlerts(idgState);
    const passos = estruturarProximosPassos(idgState, [], [], alerts, []);
    const soap = composeSOAPSummary(idgState, [], [], undefined, alerts, []);

    expect(passos.limitacoes.length).toBeGreaterThan(0);
    expect(soap.subjective).toContain('52 anos');
    expect(soap.subjective).toContain('sexo masculino');
  });
});

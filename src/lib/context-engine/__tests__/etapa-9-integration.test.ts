import { describe, it, expect } from 'vitest';
import { createEmptyPatientSession } from '../../patient-state/validator';
import { avaliarModulosEspecializados } from '../module-adapters';
import { getValidatedGeneralContext } from '../../patient-state/session-store';
import { evaluateSafetyAlerts } from '../../idg/engine/safety';
import { estruturarProximosPassos } from '../../idg/engine/next-steps';
import { composeSOAPSummary } from '../../idg/engine/soap-composer';
import type { IDGState } from '../../idg/types';
import { UNIDADES_CANONICAS } from '../../calc-engine/types';

describe('Etapa 9 — Integração Clínica Ponta a Ponta', () => {
  it('executa fluxo completo PatientSessionState → módulos → elegibilidade → IDG → próximos passos → SOAP', () => {
    const session = createEmptyPatientSession();
    const general = {
      idade: 52,
      sexo: 'masculino',
      pas: 90,
      pad: 60,
      fr: 24,
      gcs: 14,
      creatinina: 1.2,
      rcri_cirurgia_alto_risco: false,
      rcri_doenca_isquemica: false,
      rcri_insuficiencia_cardiaca: false,
      rcri_doenca_cerebrovascular: false,
      rcri_diabetes_insulina: false,
    };
    const timestamp = '2026-12-01T10:00:00.000Z';
    session.general = {
      ...general,
      _meta: Object.fromEntries(
        Object.entries(general).map(([campo, valor]) => [
          campo,
          {
            valor,
            unidadeCanonica: UNIDADES_CANONICAS[campo],
            origem: 'manual',
            estado: 'avaliado',
            timestamp,
          },
        ]),
      ),
    };

    const modulos = avaliarModulosEspecializados(session);
    const rcri = modulos.resumoMotor.elegiveisCalculadas.find((f) => f.ferramentaId === 'rcri');
    expect(rcri).toBeDefined();
    expect(rcri!.resultado?.status).toBe('ok');
    const { data: importedPatientContext, metadata: importedPatientContextMetadata } =
      getValidatedGeneralContext(session);

    const idgState: IDGState = {
      presentations: ['dor_toracica'],
      findings: { dor_toracica: 'present', sudorese: 'not_assessed' },
      testResults: {},
      freeTextDescription: '',
      userInitialHypotheses: [],
      importedPatientContext,
      importedPatientContextMetadata,
    };

    const alerts = evaluateSafetyAlerts(idgState);
    const passos = estruturarProximosPassos(idgState, [], [], alerts, []);
    const soap = composeSOAPSummary(idgState, [], [], undefined, alerts, []);

    expect(passos.limitacoes.length).toBeGreaterThan(0);
    expect(soap.subjective).toContain('52 anos');
    expect(soap.subjective).toContain('sexo masculino');
  });
});

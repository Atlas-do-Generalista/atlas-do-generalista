import { beforeEach, describe, expect, it } from 'vitest';
import { clearPatientSession, removeGeneralFields, updateGeneralData } from '../../../patient-state';
import { InMemoryIDGStore } from '../in-memory-store';

describe('InMemoryIDGStore Patient State imports', () => {
  beforeEach(() => {
    clearPatientSession();
  });

  it('clears stale findings derived from an earlier Patient State import', () => {
    const store = new InMemoryIDGStore();
    updateGeneralData({ fc: 120, lactato: 3, spo2: 85 });
    store.importContextoPaciente();

    expect(store.getState().findings).toMatchObject({
      taquicardia_fc_maior_100: 'presente',
      lactato_serico_elevado: 'presente',
      hipoxemia_grave: 'presente',
    });

    updateGeneralData({ fc: 80, lactato: 1, spo2: 97 });
    store.importContextoPaciente();

    expect(store.getState().findings).not.toHaveProperty('taquicardia_fc_maior_100');
    expect(store.getState().findings).not.toHaveProperty('lactato_serico_elevado');
    expect(store.getState().findings).not.toHaveProperty('hipoxemia_grave');

    removeGeneralFields(['fc']);
    store.importContextoPaciente();
    expect(store.getState().importedPatientContext).not.toHaveProperty('fc');
  });

  it('preserves manual overrides when Patient State findings are reimported', () => {
    const store = new InMemoryIDGStore();
    updateGeneralData({ fc: 120, lactato: 3 });
    store.importContextoPaciente();
    store.setFinding('taquicardia_fc_maior_100', 'ausente');

    updateGeneralData({ fc: 130 });
    store.importContextoPaciente();
    expect(store.getState().findings.taquicardia_fc_maior_100).toBe('ausente');

    store.batchSetFindings({ lactato_serico_elevado: 'ausente' });
    updateGeneralData({ lactato: 4 });
    store.importContextoPaciente();
    expect(store.getState().findings.lactato_serico_elevado).toBe('ausente');

    store.reset();
    store.importContextoPaciente();
    expect(store.getState().findings.taquicardia_fc_maior_100).toBe('presente');
    expect(store.getState().findings.lactato_serico_elevado).toBe('presente');
  });
});

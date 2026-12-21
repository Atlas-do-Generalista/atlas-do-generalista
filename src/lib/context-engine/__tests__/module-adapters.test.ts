import { beforeEach, describe, expect, it } from 'vitest';
import { avaliarModulosEspecializados } from '../module-adapters';
import {
  clearPatientSession,
  getPatientSession,
  updateMentalState,
  updateObstetricData,
  updatePediatricData,
} from '../../patient-state/session-store';

beforeEach(() => {
  clearPatientSession();
});

describe('avaliarModulosEspecializados', () => {
  it('sessão vazia mantém os três módulos inativos e devolve o resumo do motor', () => {
    const contexto = avaliarModulosEspecializados(getPatientSession());
    expect(contexto.gestacao.ativa).toBe(false);
    expect(contexto.pediatria.ativa).toBe(false);
    expect(contexto.psiquiatria.ativa).toBe(false);
    expect(contexto.resumoMotor.ferramentas.length).toBeGreaterThan(0);
  });

  it('dados obstétricos ativam apenas a gestação', () => {
    updateObstetricData({ dum: '2026-01-01', pesoPreGestacionalKg: 70 });
    const contexto = avaliarModulosEspecializados(getPatientSession());
    expect(contexto.gestacao).toMatchObject({ ativa: true, pesoPreGestacionalKg: 70, dum: '2026-01-01' });
    expect(contexto.pediatria.ativa).toBe(false);
    expect(contexto.psiquiatria.ativa).toBe(false);
  });

  it('peso pré-gestacional não vaza para o peso geral do paciente', () => {
    updateObstetricData({ pesoPreGestacionalKg: 70 });
    const sessao = getPatientSession();
    expect(sessao.obstetric?.pesoPreGestacionalKg).toBe(70);
    expect(sessao.general?.peso).toBeUndefined();
  });

  it('idade pediátrica informada ativa a pediatria', () => {
    updatePediatricData({ idadeAnos: 5 });
    const contexto = avaliarModulosEspecializados(getPatientSession());
    expect(contexto.pediatria).toMatchObject({ ativa: true, idadeRealAnos: 5 });
    expect(contexto.gestacao.ativa).toBe(false);
  });

  it('peso ao nascer ativa a pediatria mesmo sem idade', () => {
    updatePediatricData({ pesoNascerGramas: 3200 });
    expect(avaliarModulosEspecializados(getPatientSession()).pediatria.ativa).toBe(true);
  });

  it('data de nascimento prevalece e calcula idade real', () => {
    updatePediatricData({ idadeAnos: 99 });
    const contexto = avaliarModulosEspecializados(getPatientSession(), {
      dataNascimento: '2020-01-01',
      dataReferencia: '2026-01-01',
    });
    expect(contexto.pediatria.idadeRealAnos).toBeCloseTo(6, 1);
    expect(contexto.pediatria.ativa).toBe(true);
  });

  it('adulto por data de nascimento não ativa a pediatria', () => {
    const contexto = avaliarModulosEspecializados(getPatientSession(), {
      dataNascimento: '1990-01-01',
      dataReferencia: '2026-01-01',
    });
    expect(contexto.pediatria.ativa).toBe(false);
  });

  it('estado mental registrado ativa a psiquiatria', () => {
    updateMentalState({ textoGerado: 'Exame do estado mental descrito.' });
    const contexto = avaliarModulosEspecializados(getPatientSession());
    expect(contexto.psiquiatria).toEqual({ ativa: true, possuiEstadoMental: true });
    expect(contexto.pediatria.ativa).toBe(false);
    expect(contexto.gestacao.ativa).toBe(false);
  });

  it('achados selecionados também contam como estado mental presente', () => {
    updateMentalState({ achadosSelecionados: { humor: 'eutímico' } });
    expect(avaliarModulosEspecializados(getPatientSession()).psiquiatria.ativa).toBe(true);
  });
});

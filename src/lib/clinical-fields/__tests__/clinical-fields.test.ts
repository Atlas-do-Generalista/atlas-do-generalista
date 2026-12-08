import { describe, it, expect } from 'vitest';
import {
  CATALOGO_CAMPOS_CLINICOS,
  getFieldDefinition,
  getDependentDerivedFields,
  isAbsentClinicalValue,
  isValidClinicalNumber,
  resolveCollectionState,
} from '../index';

describe('Clinical Fields — Catálogo, Contratos e Dependências', () => {
  it('isola estritamente 0 e false de valores ausentes ou inválidos', () => {
    expect(isAbsentClinicalValue(0)).toBe(false);
    expect(isAbsentClinicalValue(false)).toBe(false);
    expect(isAbsentClinicalValue('')).toBe(true);
    expect(isAbsentClinicalValue(null)).toBe(true);
    expect(isAbsentClinicalValue(undefined)).toBe(true);
    expect(isAbsentClinicalValue(Number.NaN)).toBe(true);
    expect(isAbsentClinicalValue(Number.POSITIVE_INFINITY)).toBe(true);
  });

  it('valida números clínicos finitos e limites [min, max]', () => {
    expect(isValidClinicalNumber(0, 0, 10)).toBe(true);
    expect(isValidClinicalNumber(-5, 0, 10)).toBe(false);
    expect(isValidClinicalNumber(Number.NaN)).toBe(false);
    expect(isValidClinicalNumber('10')).toBe(false);
  });

  it('resolve estados de coleta preservando 0 e false como avaliado', () => {
    expect(resolveCollectionState(0)).toBe('avaliado');
    expect(resolveCollectionState(false)).toBe('avaliado');
    expect(resolveCollectionState(undefined)).toBe('ausente');
    expect(resolveCollectionState(Number.NaN)).toBe('invalido');
    expect(resolveCollectionState(undefined, 'nao_avaliado')).toBe('nao_avaliado');
    expect(resolveCollectionState(undefined, 'nao_aplicavel')).toBe('nao_aplicavel');
    expect(resolveCollectionState(undefined, 'desconhecido')).toBe('desconhecido');
  });

  it('extrai catálogo rastreável com unidades, consumidores e dependências reais', () => {
    const pas = getFieldDefinition('pas');
    expect(pas).toBeDefined();
    expect(pas!.unidade).toBe('mmHg');
    expect(pas!.papel).toBe('primario');
    expect(pas!.consumidores).toContain('qsofa');

    const gcs = getFieldDefinition('gcs');
    expect(gcs).toBeDefined();
    expect(gcs!.papel).toBe('derivado');
    expect(gcs!.dependencias).toContain('glasgow_ocular');

    expect(Object.keys(CATALOGO_CAMPOS_CLINICOS).length).toBeGreaterThan(20);
  });

  it('retorna derivados dependentes a partir de um campo-base', () => {
    const deps = getDependentDerivedFields('glasgow_ocular');
    expect(deps).toContain('gcs');
  });
});

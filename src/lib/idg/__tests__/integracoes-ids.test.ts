import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { IDGKnowledgeRegistry } from '../knowledge/registry';
import { ICONS } from '../../icons';
import { evidenceRegistry } from '../../clinical-governance/registry';

/**
 * Integridade das referências literais no código do motor.
 *
 * `hasPresentation('x')` e `hasHypothesis('x')` são lookups dinâmicos: um ID
 * renomeado não quebra o build, apenas deixa de acionar exames/adaptadores.
 */
function arquivosDoMotor(): string[] {
  const raiz = 'src/lib/idg/engine';
  return readdirSync(raiz)
    .filter((nome) => nome.endsWith('.ts'))
    .map((nome) => join(raiz, nome));
}

function literais(padrao: RegExp): string[] {
  return arquivosDoMotor().flatMap((arquivo) =>
    [...readFileSync(arquivo, 'utf8').matchAll(padrao)].map((match) => match[1]),
  );
}

describe('Referências literais do motor IDG', () => {
  const presentations = literais(/hasPresentation\('([^']+)'\)/g);
  const hypotheses = literais(/hasHypothesis\('([^']+)'\)/g);

  it('há referências a verificar', () => {
    expect(presentations.length + hypotheses.length).toBeGreaterThan(0);
  });

  it('toda apresentação referenciada existe no catálogo', () => {
    const ids = new Set(IDGKnowledgeRegistry.getAllPresentations().map((p) => p.id));
    expect([...new Set(presentations)].filter((id) => !ids.has(id as never))).toEqual([]);
  });

  it('toda hipótese referenciada existe no registro', () => {
    const ids = new Set(IDGKnowledgeRegistry.getAllHypotheses().map((h) => h.id));
    expect([...new Set(hypotheses)].filter((id) => !ids.has(id))).toEqual([]);
  });

  it.each([
    'infarto',
    'iam',
    'síndrome coronariana aguda',
    'embolia pulmonar',
    'tromboembolismo pulmonar',
    'dissecção de aorta',
    'dissecção aórtica',
  ])('alias "%s" resolve para hipótese existente', (alias) => {
    expect(IDGKnowledgeRegistry.findHypothesesByNames([alias]).length).toBeGreaterThan(0);
  });

  it('toda apresentação declarada nos metadados dos módulos existe no catálogo', () => {
    const ids = new Set(IDGKnowledgeRegistry.getAllPresentations().map((p) => p.id));
    for (const modulo of IDGKnowledgeRegistry.getModulesMetadata()) {
      expect(ids.has(modulo.presentationId as never), modulo.id).toBe(true);
    }
  });

  it('todo ícone declarado nas apresentações existe no catálogo de ícones', () => {
    const disponiveis = new Set(Object.keys(ICONS));
    const ausentes = IDGKnowledgeRegistry.getAllPresentations()
      .map((presentation) => presentation.icon)
      .filter((icon) => !disponiveis.has(icon));
    expect(ausentes).toEqual([]);
  });

  it('toda apresentação referenciada na síntese cruzada existe no catálogo', () => {
    const fonte = readFileSync('src/lib/idg/engine/cross-synthesis.ts', 'utf8');
    const referenciadas = [...fonte.matchAll(/\bhas\('([^']+)'\)/g)].map((m) => m[1]);
    expect(referenciadas.length).toBeGreaterThan(0);
    const ids = new Set(IDGKnowledgeRegistry.getAllPresentations().map((p) => p.id));
    expect([...new Set(referenciadas)].filter((id) => !ids.has(id as never))).toEqual([]);
  });

  it('toda evidência citada pelas hipóteses e alertas do IDG existe no registro de governança', () => {
    const evidencias = new Set(Object.keys(evidenceRegistry));
    const citadas = [
      ...IDGKnowledgeRegistry.getAllHypotheses().flatMap((h) => h.evidenciaIds ?? []),
      ...IDGKnowledgeRegistry.getAllAlerts().flatMap((a) => a.evidenciaIds ?? []),
    ];
    expect(citadas.length).toBeGreaterThan(0);
    expect([...new Set(citadas)].filter((id) => !evidencias.has(id))).toEqual([]);
  });
});

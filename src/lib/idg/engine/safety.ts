import type { IDGState, ClinicalSafetyAlert } from '../types';
import { normalizeFindingStatus } from '../types';
import { IDGKnowledgeRegistry } from '../knowledge/registry';

export function evaluateSafetyAlerts(state: IDGState): ClinicalSafetyAlert[] {
  const allAlerts = IDGKnowledgeRegistry.getAllAlerts();
  const triggeredAlerts: ClinicalSafetyAlert[] = [];

  for (const alert of allAlerts) {
    if (!alert.triggeredByFindings || alert.triggeredByFindings.length === 0) {
      continue;
    }

    const mode = alert.triggerMode || 'all';
    const isPresent = (findingId: string) => {
      const status = normalizeFindingStatus(state.findings[findingId]);
      return status === 'present';
    };

    const isTriggered = mode === 'any'
      ? alert.triggeredByFindings.some(isPresent)
      : alert.triggeredByFindings.every(isPresent);

    if (isTriggered) {
      triggeredAlerts.push(alert);
    }
  }

  // Ordena por severidade: crítica primeiro
  return triggeredAlerts.sort((a, b) => {
    if (a.severity === 'critica' && b.severity !== 'critica') return -1;
    if (b.severity === 'critica' && a.severity !== 'critica') return 1;
    return 0;
  });
}

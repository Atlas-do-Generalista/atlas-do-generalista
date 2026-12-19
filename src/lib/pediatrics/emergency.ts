export type PediatricFindingState = 'present' | 'absent' | 'not-assessed';
export type EmergencyPriority = 'critical' | 'attention' | 'informational';

export interface PediatricEmergencyInput {
  ageInCompletedMonths: number;
  heartRateBpm?: number;
  respiratoryRatePerMin?: number;
  systolicBpMmHg?: number;
  findings?: Partial<Record<PediatricEmergencyFinding, PediatricFindingState>>;
}

export type PediatricEmergencyFinding =
  | 'airway-obstruction'
  | 'apnoea-or-gasping'
  | 'stridor-at-rest'
  | 'severe-work-of-breathing'
  | 'silent-chest'
  | 'central-cyanosis'
  | 'weak-central-pulse'
  | 'poor-perfusion'
  | 'active-major-bleeding'
  | 'altered-consciousness'
  | 'seizure'
  | 'suspected-hypoglycaemia'
  | 'hypothermia'
  | 'major-trauma';

export interface AgeVitalReference {
  ageMonths: number;
  heartRateMin: number;
  heartRateMax: number;
  respiratoryRateMin: number;
  respiratoryRateMax: number;
  systolicBpP5: number;
  systolicBpP10: number;
  systolicBpP50: number;
}

export interface PediatricEmergencyAlert {
  priority: EmergencyPriority;
  code: string;
  title: string;
  detail: string;
}

export interface PediatricEmergencyResult {
  ageReference: AgeVitalReference;
  alerts: PediatricEmergencyAlert[];
  status: 'complete' | 'incomplete';
  disclaimer: string;
}

export type PediatricEmergencyCalculation =
  | { status: 'determined'; value: PediatricEmergencyResult }
  | { status: 'indeterminate'; reason: string }
  | { status: 'error'; reason: string };

// Approximate reference values from ERC Guidelines 2025, Table 2.
// Interpolation between published age anchors is a technical approximation.
// BP percentiles are for the 50th height centile and are not diagnostic cut-offs.
const AGE_REFERENCES: AgeVitalReference[] = [
  { ageMonths: 1, heartRateMin: 110, heartRateMax: 180, respiratoryRateMin: 25, respiratoryRateMax: 60, systolicBpP5: 50, systolicBpP10: 55, systolicBpP50: 75 },
  { ageMonths: 12, heartRateMin: 100, heartRateMax: 170, respiratoryRateMin: 20, respiratoryRateMax: 50, systolicBpP5: 70, systolicBpP10: 75, systolicBpP50: 95 },
  { ageMonths: 24, heartRateMin: 90, heartRateMax: 160, respiratoryRateMin: 18, respiratoryRateMax: 40, systolicBpP5: 73, systolicBpP10: 77, systolicBpP50: 98 },
  { ageMonths: 60, heartRateMin: 70, heartRateMax: 140, respiratoryRateMin: 17, respiratoryRateMax: 30, systolicBpP5: 75, systolicBpP10: 80, systolicBpP50: 100 },
  { ageMonths: 120, heartRateMin: 60, heartRateMax: 120, respiratoryRateMin: 14, respiratoryRateMax: 25, systolicBpP5: 80, systolicBpP10: 85, systolicBpP50: 110 },
  { ageMonths: 216, heartRateMin: 60, heartRateMax: 100, respiratoryRateMin: 12, respiratoryRateMax: 20, systolicBpP5: 90, systolicBpP10: 105, systolicBpP50: 120 },
];

const CRITICAL_FINDINGS: Record<PediatricEmergencyFinding, string> = {
  'airway-obstruction': 'Obstrução de via aérea',
  'apnoea-or-gasping': 'Apneia ou gasping',
  'stridor-at-rest': 'Estridor em repouso',
  'severe-work-of-breathing': 'Esforço respiratório grave',
  'silent-chest': 'Tórax silencioso',
  'central-cyanosis': 'Cianose central',
  'weak-central-pulse': 'Pulso central fraco ou ausente',
  'poor-perfusion': 'Perfusão periférica gravemente comprometida',
  'active-major-bleeding': 'Hemorragia importante ativa',
  'altered-consciousness': 'Rebaixamento ou alteração importante da consciência',
  seizure: 'Convulsão em curso',
  'suspected-hypoglycaemia': 'Suspeita de hipoglicemia',
  hypothermia: 'Hipotermia',
  'major-trauma': 'Trauma maior',
};

function interpolate(a: number, b: number, fraction: number): number {
  return a + (b - a) * fraction;
}

export function getPediatricAgeVitalReference(ageInCompletedMonths: number): AgeVitalReference | undefined {
  if (!Number.isInteger(ageInCompletedMonths) || ageInCompletedMonths < 1 || ageInCompletedMonths > 216) {
    return undefined;
  }
  const exact = AGE_REFERENCES.find((item) => item.ageMonths === ageInCompletedMonths);
  if (exact) return { ...exact };

  let upperIndex = AGE_REFERENCES.findIndex((item) => item.ageMonths > ageInCompletedMonths);
  if (upperIndex < 1) return undefined;
  const lower = AGE_REFERENCES[upperIndex - 1];
  const upper = AGE_REFERENCES[upperIndex];
  const fraction = (ageInCompletedMonths - lower.ageMonths) / (upper.ageMonths - lower.ageMonths);
  const keys = ['heartRateMin', 'heartRateMax', 'respiratoryRateMin', 'respiratoryRateMax', 'systolicBpP5', 'systolicBpP10', 'systolicBpP50'] as const;
  const result = { ageMonths: ageInCompletedMonths } as AgeVitalReference;
  for (const key of keys) result[key] = Math.round(interpolate(lower[key], upper[key], fraction));
  return result;
}

export function evaluatePediatricEmergency(input: PediatricEmergencyInput): PediatricEmergencyCalculation {
  const { ageInCompletedMonths: age, findings = {} } = input;
  if (!Number.isInteger(age) || age < 0) {
    return { status: 'error', reason: 'Informe a idade em meses completos como inteiro não negativo.' };
  }
  if (age === 0) {
    return { status: 'indeterminate', reason: 'Para recém-nascidos com menos de 1 mês, esta tabela de sinais vitais não é aplicável. Use avaliação neonatal específica.' };
  }
  if (age > 216) {
    return { status: 'indeterminate', reason: 'Esta referência aplica-se até 18 anos completos.' };
  }

  const reference = getPediatricAgeVitalReference(age);
  if (!reference) return { status: 'indeterminate', reason: 'Não há referência etária disponível para esta idade.' };

  const measurements: [number | undefined, number, number, string][] = [
    [input.heartRateBpm, 1, 350, 'frequência cardíaca'],
    [input.respiratoryRatePerMin, 1, 150, 'frequência respiratória'],
    [input.systolicBpMmHg, 1, 300, 'pressão arterial sistólica'],
  ];
  const invalid = measurements.find(([value, min, max]) => value !== undefined && (!Number.isFinite(value) || value < min || value > max));
  if (invalid) return { status: 'error', reason: `Valor inválido para ${invalid[3]}.` };

  const invalidFinding = Object.entries(findings).find(([, state]) => !['present', 'absent', 'not-assessed'].includes(String(state)));
  if (invalidFinding) return { status: 'error', reason: `Estado inválido para o achado ${invalidFinding[0]}.` };

  const alerts: PediatricEmergencyAlert[] = [];
  const critical = (Object.keys(CRITICAL_FINDINGS) as PediatricEmergencyFinding[])
    .filter((key) => findings[key] === 'present');
  if (critical.length) {
    alerts.push({
      priority: 'critical',
      code: 'ABCDE_RED_FLAG',
      title: 'Achado de ameaça imediata à vida',
      detail: critical.map((key) => CRITICAL_FINDINGS[key]).join('; ') + '. Acione imediatamente a equipe de emergência e conduza avaliação ABCDE presencial. Não aguarde a conclusão do formulário.',
    });
  }

  if (input.systolicBpMmHg !== undefined && input.systolicBpMmHg < reference.systolicBpP5) {
    alerts.push({
      priority: 'critical',
      code: 'SYSTOLIC_BP_BELOW_P5',
      title: 'Pressão sistólica abaixo do P5 de referência',
      detail: `PAS ${input.systolicBpMmHg} mmHg; referência aproximada P5 ${reference.systolicBpP5} mmHg para idade. Confirme técnica, manguito e contexto; hipotensão pode ser sinal tardio de choque.`,
    });
  }
  if (input.heartRateBpm !== undefined && (input.heartRateBpm < reference.heartRateMin || input.heartRateBpm > reference.heartRateMax)) {
    alerts.push({
      priority: 'attention',
      code: 'HEART_RATE_OUTSIDE_REFERENCE',
      title: 'Frequência cardíaca fora da faixa aproximada',
      detail: `FC ${input.heartRateBpm} bpm; referência aproximada ${reference.heartRateMin}–${reference.heartRateMax} bpm. Considere estado comportamental, febre, dor, perfusão e tendência.`,
    });
  }
  if (input.respiratoryRatePerMin !== undefined && (input.respiratoryRatePerMin < reference.respiratoryRateMin || input.respiratoryRatePerMin > reference.respiratoryRateMax)) {
    alerts.push({
      priority: 'attention',
      code: 'RESPIRATORY_RATE_OUTSIDE_REFERENCE',
      title: 'Frequência respiratória fora da faixa aproximada',
      detail: `FR ${input.respiratoryRatePerMin} irpm; referência aproximada ${reference.respiratoryRateMin}–${reference.respiratoryRateMax} irpm. Interprete junto ao esforço respiratório e à oxigenação.`,
    });
  }

  const assessedCount = (Object.keys(CRITICAL_FINDINGS) as PediatricEmergencyFinding[])
    .filter((key) => findings[key] === 'present' || findings[key] === 'absent').length;
  const vitalsComplete = input.heartRateBpm !== undefined && input.respiratoryRatePerMin !== undefined && input.systolicBpMmHg !== undefined;
  const complete = assessedCount === Object.keys(CRITICAL_FINDINGS).length && vitalsComplete;

  if (!complete) {
    alerts.push({
      priority: 'informational',
      code: 'ASSESSMENT_INCOMPLETE',
      title: 'Avaliação incompleta',
      detail: 'Há sinais ABCDE ou sinais vitais não avaliados. Campo vazio ou “não avaliado” não equivale a achado ausente; não classifique como normal ou baixo risco.',
    });
  }
  if (!alerts.length) {
    alerts.push({
      priority: 'informational',
      code: 'NO_AUTOMATED_ALERT',
      title: 'Nenhum alerta automatizado identificado',
      detail: 'Isso não exclui gravidade. A avaliação clínica, a impressão inicial pediátrica e a reavaliação seriada prevalecem.',
    });
  }

  return {
    status: 'determined',
    value: {
      ageReference: reference,
      alerts,
      status: complete ? 'complete' : 'incomplete',
      disclaimer: 'Ferramenta de apoio educacional e documental. Referências aproximadas, sem validação clínica local. Não substitui avaliação presencial, julgamento clínico, protocolos institucionais ou acionamento de ajuda.',
    },
  };
}

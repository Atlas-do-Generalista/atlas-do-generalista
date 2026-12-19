export type PediatricFindingState = 'present' | 'absent' | 'not-assessed' | 'not-applicable';
export type EmergencyPriority = 'critical' | 'attention' | 'informational';

export type AbcdeDomain = 'A' | 'B' | 'C' | 'D' | 'E';

export type PediatricEmergencyFinding =
  | 'airway-obstruction'
  | 'stridor-at-rest'
  | 'suspected-foreign-body'
  | 'unable-to-vocalize'
  | 'airway-secretions'
  | 'neck-trauma-risk'
  | 'apnoea-or-gasping'
  | 'severe-work-of-breathing'
  | 'silent-chest'
  | 'central-cyanosis'
  | 'reduced-air-entry'
  | 'grunting'
  | 'nasal-flaring'
  | 'retractions'
  | 'asymmetric-chest-expansion'
  | 'weak-central-pulse'
  | 'poor-perfusion'
  | 'active-major-bleeding'
  | 'prolonged-capillary-refill'
  | 'mottled-pale-skin'
  | 'cold-extremities'
  | 'altered-consciousness'
  | 'seizure'
  | 'suspected-hypoglycaemia'
  | 'focal-neurological-deficit'
  | 'abnormal-pupils'
  | 'hypothermia'
  | 'hyperthermia'
  | 'major-trauma'
  | 'non-blanching-rash'
  | 'dehydration-signs'
  | 'burns'
  | 'other-injury';

export type Avpu = 'alert' | 'voice' | 'pain' | 'unresponsive' | 'not-assessed';
export type PainSeverity = 'none' | 'mild' | 'moderate' | 'severe' | 'not-assessed';
export type OxygenContext = 'room-air' | 'supplemental' | 'unknown';

export interface PediatricEmergencyInput {
  ageInCompletedMonths: number;
  heartRateBpm?: number;
  respiratoryRatePerMin?: number;
  systolicBpMmHg?: number;
  spo2Percent?: number;
  oxygenContext?: OxygenContext;
  temperatureC?: number;
  weightKg?: number;
  avpu?: Avpu;
  painSeverity?: PainSeverity;
  findings?: Partial<Record<PediatricEmergencyFinding, PediatricFindingState>>;
}

export interface PediatricEmergencyFindingDefinition {
  id: PediatricEmergencyFinding;
  domain: AbcdeDomain;
  label: string;
  severity: 'critical' | 'attention';
  detail: string;
}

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

export interface AbcdeDomainResult {
  domain: AbcdeDomain;
  label: string;
  status: 'critical' | 'attention' | 'incomplete' | 'no-finding-registered';
  presentCritical: string[];
  presentAttention: string[];
  notAssessed: string[];
}

export interface PediatricEmergencyResult {
  ageReference: AgeVitalReference;
  domains: AbcdeDomainResult[];
  alerts: PediatricEmergencyAlert[];
  status: 'complete' | 'incomplete';
  overall: 'critical' | 'attention' | 'incomplete' | 'no-critical-finding';
  recordedVitals: {
    heartRateBpm?: number;
    respiratoryRatePerMin?: number;
    systolicBpMmHg?: number;
    spo2Percent?: number;
    oxygenContext?: OxygenContext;
    temperatureC?: number;
    weightKg?: number;
    avpu?: Avpu;
    painSeverity?: PainSeverity;
  };
  notes: string[];
  disclaimer: string;
}

export type PediatricEmergencyCalculation =
  | { status: 'determined'; value: PediatricEmergencyResult }
  | { status: 'indeterminate'; reason: string }
  | { status: 'error'; reason: string };

export const ABCDE_DOMAINS: Record<AbcdeDomain, { label: string; description: string }> = {
  A: { label: 'A — Via aérea (Airway)', description: 'Permeabilidade, proteção e risco de obstrução.' },
  B: { label: 'B — Respiração (Breathing)', description: 'Esforço, entrada de ar, oxigenação e sinais de falha.' },
  C: { label: 'C — Circulação (Circulation)', description: 'Pulsos, perfusão, pressão, sangramento e choque.' },
  D: { label: 'D — Estado neurológico (Disability)', description: 'Consciência, convulsão, pupilas e glicemia.' },
  E: { label: 'E — Exposição (Exposure)', description: 'Temperatura, pele, trauma, hidratação e ambiente.' },
};

export const PEDIATRIC_EMERGENCY_FINDINGS: readonly PediatricEmergencyFindingDefinition[] = [
  { id: 'airway-obstruction', domain: 'A', label: 'A: Obstrução de via aérea', severity: 'critical', detail: 'Obstrução evidente ou iminente. Não manipule a via aérea sem preparo e ajuda.' },
  { id: 'stridor-at-rest', domain: 'A', label: 'A: Estridor em repouso', severity: 'critical', detail: 'Estridor em repouso sugere obstrução parcial significativa.' },
  { id: 'suspected-foreign-body', domain: 'A', label: 'A: Suspeita de corpo estranho', severity: 'critical', detail: 'História ou achado compatível com corpo estranho; risco de obstrução súbita.' },
  { id: 'unable-to-vocalize', domain: 'A', label: 'A: Incapaz de falar, chorar ou vocalizar', severity: 'attention', detail: 'Avalie conforme a idade e o contexto; pode indicar obstrução ou rebaixamento.' },
  { id: 'airway-secretions', domain: 'A', label: 'A: Secreções ou vômitos com risco de obstrução', severity: 'attention', detail: 'Risco de aspiração ou obstrução; posicione e aspire conforme necessidade.' },
  { id: 'neck-trauma-risk', domain: 'A', label: 'A: Risco de trauma cervical', severity: 'attention', detail: 'Imobilize conforme mecanismo e protocolo de trauma.' },

  { id: 'apnoea-or-gasping', domain: 'B', label: 'B: Apneia ou gasping', severity: 'critical', detail: 'Pausa respiratória ou respiração agônica; pode exigir ventilação de resgate.' },
  { id: 'severe-work-of-breathing', domain: 'B', label: 'B: Esforço respiratório grave', severity: 'critical', detail: 'Tiragem intensa, uso de musculatura acessória ou exaustão.' },
  { id: 'silent-chest', domain: 'B', label: 'B: Tórax silencioso', severity: 'critical', detail: 'Entrada de ar mínima ou ausente; sinal de falência respiratória iminente.' },
  { id: 'central-cyanosis', domain: 'B', label: 'B: Cianose central', severity: 'critical', detail: 'Avalie em ambiente, iluminação e oxigenação contextualizados.' },
  { id: 'reduced-air-entry', domain: 'B', label: 'B: Entrada de ar reduzida ou ausente', severity: 'critical', detail: 'Assimetria ou redução importante à ausculta.' },
  { id: 'grunting', domain: 'B', label: 'B: Gemência', severity: 'attention', detail: 'Frequentemente associada a dificuldade respiratória; reavalie. ' },
  { id: 'nasal-flaring', domain: 'B', label: 'B: Batimento de asa nasal', severity: 'attention', detail: 'Sinal de esforço respiratório.' },
  { id: 'retractions', domain: 'B', label: 'B: Retrações', severity: 'attention', detail: 'Subcostais, intercostais ou supraclaviculares.' },
  { id: 'asymmetric-chest-expansion', domain: 'B', label: 'B: Expansão torácica assimétrica', severity: 'attention', detail: 'Considere pneumotórax, derrame, atelectasia ou corpo estranho.' },

  { id: 'weak-central-pulse', domain: 'C', label: 'C: Pulso central fraco ou ausente', severity: 'critical', detail: 'Avalie carotídeo/braquial/femoral conforme idade; sinais de baixo débito.' },
  { id: 'poor-perfusion', domain: 'C', label: 'C: Perfusão periférica gravemente comprometida', severity: 'critical', detail: 'TEC prolongado, extremidades frias ou moteadas com instabilidade.' },
  { id: 'active-major-bleeding', domain: 'C', label: 'C: Hemorragia importante ativa', severity: 'critical', detail: 'Controle compressivo imediato e acione ajuda.' },
  { id: 'prolonged-capillary-refill', domain: 'C', label: 'C: Tempo de enchimento capilar prolongado (>3 s)', severity: 'attention', detail: 'Interprete com temperatura, iluminação e pressão arterial.' },
  { id: 'mottled-pale-skin', domain: 'C', label: 'C: Pele moteada ou pálida', severity: 'attention', detail: 'Sinal de perfusão alterada; correlacione com estado geral.' },
  { id: 'cold-extremities', domain: 'C', label: 'C: Extremidades frias', severity: 'attention', detail: 'Sinal de vasoconstrição periférica; reavalie após intervenção.' },

  { id: 'altered-consciousness', domain: 'D', label: 'D: Alteração importante da consciência', severity: 'critical', detail: 'Rebaixamento não compatível com o estado basal; proteja via aérea.' },
  { id: 'seizure', domain: 'D', label: 'D: Convulsão em curso', severity: 'critical', detail: 'Crise ativa ou estado de mal; seguimento conforme protocolo local.' },
  { id: 'suspected-hypoglycaemia', domain: 'D', label: 'D: Suspeita de hipoglicemia', severity: 'critical', detail: 'Meça glicemia quando disponível; não atrase o manejo por falta de valor.' },
  { id: 'focal-neurological-deficit', domain: 'D', label: 'D: Déficit neurológico focal agudo', severity: 'attention', detail: 'Assimetria, paresia, disfasia ou mudança pupilar nova.' },
  { id: 'abnormal-pupils', domain: 'D', label: 'D: Pupilas anormais', severity: 'attention', detail: 'Anisocoria, midríase fixa ou miose importante; reavalie evolução.' },

  { id: 'hypothermia', domain: 'E', label: 'E: Hipotermia', severity: 'attention', detail: 'Aqueça e reavalie; grave se temperatura muito baixa ou instabilidade.' },
  { id: 'hyperthermia', domain: 'E', label: 'E: Hipertermia', severity: 'attention', detail: 'Considere febre, ambiente e risco de golpe de calor.' },
  { id: 'major-trauma', domain: 'E', label: 'E: Trauma maior', severity: 'critical', detail: 'Mecanismo de alto risco, lesão múltipla ou instabilidade.' },
  { id: 'non-blanching-rash', domain: 'E', label: 'E: Exantema não branqueável ou petéquias', severity: 'critical', detail: 'Pode indicar doença grave (por exemplo, meningococcemia); avalie imediatamente.' },
  { id: 'dehydration-signs', domain: 'E', label: 'E: Sinais de desidratação', severity: 'attention', detail: 'Mucosas, turgor, olhos, lágrimas, diurese e estado geral.' },
  { id: 'burns', domain: 'E', label: 'E: Queimaduras ou exposição relevante', severity: 'attention', detail: 'Avalie extensão, profundidade, via aérea e risco de hipotermia.' },
  { id: 'other-injury', domain: 'E', label: 'E: Outra lesão importante', severity: 'attention', detail: 'Descreva o achado no exame clínico.' },
];

const FINDING_MAP: Record<PediatricEmergencyFinding, PediatricEmergencyFindingDefinition> =
  Object.fromEntries(PEDIATRIC_EMERGENCY_FINDINGS.map((finding) => [finding.id, finding])) as Record<PediatricEmergencyFinding, PediatricEmergencyFindingDefinition>;

// Valores de referência aproximados da ERC Guidelines 2025, Paediatric Life Support, Tabela 2.
// A interpolação entre âncoras publicadas é uma aproximação técnica.
// Percentis de PAS são para o percentil 50 de estatura e não são critérios diagnósticos.
const AGE_REFERENCES: AgeVitalReference[] = [
  { ageMonths: 1, heartRateMin: 110, heartRateMax: 180, respiratoryRateMin: 25, respiratoryRateMax: 60, systolicBpP5: 50, systolicBpP10: 55, systolicBpP50: 75 },
  { ageMonths: 12, heartRateMin: 100, heartRateMax: 170, respiratoryRateMin: 20, respiratoryRateMax: 50, systolicBpP5: 70, systolicBpP10: 75, systolicBpP50: 95 },
  { ageMonths: 24, heartRateMin: 90, heartRateMax: 160, respiratoryRateMin: 18, respiratoryRateMax: 40, systolicBpP5: 73, systolicBpP10: 77, systolicBpP50: 98 },
  { ageMonths: 60, heartRateMin: 70, heartRateMax: 140, respiratoryRateMin: 17, respiratoryRateMax: 30, systolicBpP5: 75, systolicBpP10: 80, systolicBpP50: 100 },
  { ageMonths: 120, heartRateMin: 60, heartRateMax: 120, respiratoryRateMin: 14, respiratoryRateMax: 25, systolicBpP5: 80, systolicBpP10: 85, systolicBpP50: 110 },
  { ageMonths: 216, heartRateMin: 60, heartRateMax: 100, respiratoryRateMin: 12, respiratoryRateMax: 20, systolicBpP5: 90, systolicBpP10: 105, systolicBpP50: 120 },
];

function interpolate(a: number, b: number, fraction: number): number {
  return a + (b - a) * fraction;
}

export function getPediatricAgeVitalReference(ageInCompletedMonths: number): AgeVitalReference | undefined {
  if (!Number.isInteger(ageInCompletedMonths) || ageInCompletedMonths < 1 || ageInCompletedMonths > 216) {
    return undefined;
  }
  const exact = AGE_REFERENCES.find((item) => item.ageMonths === ageInCompletedMonths);
  if (exact) return { ...exact };

  const upperIndex = AGE_REFERENCES.findIndex((item) => item.ageMonths > ageInCompletedMonths);
  if (upperIndex < 1) return undefined;
  const lower = AGE_REFERENCES[upperIndex - 1];
  const upper = AGE_REFERENCES[upperIndex];
  const fraction = (ageInCompletedMonths - lower.ageMonths) / (upper.ageMonths - lower.ageMonths);
  const keys = ['heartRateMin', 'heartRateMax', 'respiratoryRateMin', 'respiratoryRateMax', 'systolicBpP5', 'systolicBpP10', 'systolicBpP50'] as const;
  const result = { ageMonths: ageInCompletedMonths } as AgeVitalReference;
  for (const key of keys) result[key] = Math.round(interpolate(lower[key], upper[key], fraction));
  return result;
}

const AVPU_LABELS: Record<Avpu, string> = {
  alert: 'Alerta (AVPU: A)',
  voice: 'Responde à voz (AVPU: V)',
  pain: 'Responde à dor (AVPU: P)',
  unresponsive: 'Não responde (AVPU: U)',
  'not-assessed': 'Não avaliado',
};

const PAIN_LABELS: Record<PainSeverity, string> = {
  none: 'Sem dor',
  mild: 'Dor leve',
  moderate: 'Dor moderada',
  severe: 'Dor intensa',
  'not-assessed': 'Não avaliada',
};

type Measurement = [value: number | undefined, min: number, max: number, label: string];

function invalidMeasurement(measurements: Measurement[]): Measurement | undefined {
  return measurements.find(([value, min, max]) =>
    value !== undefined && (!Number.isFinite(value) || value < min || value > max));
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
    return { status: 'indeterminate', reason: 'Esta referência aplica-se até 18 anos completos (216 meses).' };
  }

  const reference = getPediatricAgeVitalReference(age);
  if (!reference) return { status: 'indeterminate', reason: 'Não há referência etária disponível para esta idade.' };

  const invalid = invalidMeasurement([
    [input.heartRateBpm, 1, 350, 'frequência cardíaca'],
    [input.respiratoryRatePerMin, 1, 150, 'frequência respiratória'],
    [input.systolicBpMmHg, 1, 300, 'pressão arterial sistólica'],
    [input.spo2Percent, 0, 100, 'SpO₂'],
    [input.temperatureC, 25, 45, 'temperatura'],
    [input.weightKg, 0.1, 300, 'peso'],
  ]);
  if (invalid) return { status: 'error', reason: `Valor inválido para ${invalid[3]}.` };

  const avpu = input.avpu ?? 'not-assessed';
  const painSeverity = input.painSeverity ?? 'not-assessed';
  if (!(avpu in AVPU_LABELS)) return { status: 'error', reason: 'Estado AVPU inválido.' };
  if (!(painSeverity in PAIN_LABELS)) return { status: 'error', reason: 'Intensidade de dor inválida.' };
  const oxygenContext = input.oxygenContext ?? 'unknown';
  if (!['room-air', 'supplemental', 'unknown'].includes(oxygenContext)) {
    return { status: 'error', reason: 'Contexto de oxigênio inválido.' };
  }

  const unknownFinding = Object.keys(findings).find((key) => !(key in FINDING_MAP));
  if (unknownFinding) return { status: 'error', reason: `Achado desconhecido: ${unknownFinding}.` };
  const invalidFinding = Object.entries(findings).find(([, state]) =>
    state !== 'present' && state !== 'absent' && state !== 'not-assessed' && state !== 'not-applicable');
  if (invalidFinding) return { status: 'error', reason: `Estado inválido para o achado ${invalidFinding[0]}.` };

  const alerts: PediatricEmergencyAlert[] = [];
  const notes: string[] = [];
  const domains: AbcdeDomainResult[] = [];

  for (const domain of Object.keys(ABCDE_DOMAINS) as AbcdeDomain[]) {
    const definitions = PEDIATRIC_EMERGENCY_FINDINGS.filter((finding) => finding.domain === domain);
    const presentCritical: string[] = [];
    const presentAttention: string[] = [];
    const notAssessed: string[] = [];

    for (const definition of definitions) {
      const state = findings[definition.id] ?? 'not-assessed';
      if (state === 'present') {
        if (definition.severity === 'critical') presentCritical.push(definition.label);
        else presentAttention.push(definition.label);
      } else if (state === 'not-assessed') {
        notAssessed.push(definition.label);
      }
    }

    const status: AbcdeDomainResult['status'] = presentCritical.length
      ? 'critical'
      : presentAttention.length
        ? 'attention'
        : notAssessed.length
          ? 'incomplete'
          : 'no-finding-registered';

    domains.push({
      domain,
      label: ABCDE_DOMAINS[domain].label,
      status,
      presentCritical,
      presentAttention,
      notAssessed,
    });

    if (presentCritical.length) {
      alerts.push({
        priority: 'critical',
        code: `ABCDE_${domain}_CRITICAL`,
        title: `${domain}: achado de ameaça imediata à vida`,
        detail: `${presentCritical.join('; ')}. Acione a equipe de emergência e conduza a avaliação presencial. Não aguarde a conclusão do formulário.`,
      });
    }
    if (presentAttention.length) {
      alerts.push({
        priority: 'attention',
        code: `ABCDE_${domain}_ATTENTION`,
        title: `${domain}: achado que exige atenção`,
        detail: `${presentAttention.join('; ')}. Interprete no contexto clínico e reavalie.`,
      });
    }
  }

  if (input.avpu === 'pain' || input.avpu === 'unresponsive') {
    alerts.push({
      priority: 'critical',
      code: 'AVPU_DEPRESSED',
      title: 'Nível de consciência deprimido',
      detail: `${AVPU_LABELS[input.avpu]}. Proteja a via aérea e acione avaliação imediata.`,
    });
  } else if (input.avpu === 'voice') {
    alerts.push({
      priority: 'attention',
      code: 'AVPU_VOICE',
      title: 'Responde apenas à voz',
      detail: `${AVPU_LABELS.voice}. Reavalie tendência, glicemia e causas reversíveis.`,
    });
  }

  if (input.painSeverity === 'severe') {
    alerts.push({
      priority: 'attention',
      code: 'SEVERE_PAIN',
      title: 'Dor intensa registrada',
      detail: 'Avalie causa, sinais associados e necessidade de analgesia conforme protocolo local.',
    });
  }

  if (input.systolicBpMmHg !== undefined && input.systolicBpMmHg < reference.systolicBpP5) {
    alerts.push({
      priority: 'critical',
      code: 'SYSTOLIC_BP_BELOW_P5',
      title: 'Pressão sistólica abaixo do P5 de referência',
      detail: `PAS ${input.systolicBpMmHg} mmHg; referência aproximada P5 ${reference.systolicBpP5} mmHg para idade. Confirme técnica, manguito e contexto; hipotensão é sinal tardio de choque.`,
    });
  }
  if (input.heartRateBpm !== undefined && (input.heartRateBpm < reference.heartRateMin || input.heartRateBpm > reference.heartRateMax)) {
    alerts.push({
      priority: 'attention',
      code: 'HEART_RATE_OUTSIDE_REFERENCE',
      title: 'Frequência cardíaca fora da faixa aproximada',
      detail: `FC ${input.heartRateBpm} bpm; referência aproximada ${reference.heartRateMin}–${reference.heartRateMax} bpm. Considere estado comportamental, febre, dor, perfusão e tendência; bradicardia com má perfusão exige avaliação imediata.`,
    });
  }
  if (input.respiratoryRatePerMin !== undefined && (input.respiratoryRatePerMin < reference.respiratoryRateMin || input.respiratoryRatePerMin > reference.respiratoryRateMax)) {
    alerts.push({
      priority: 'attention',
      code: 'RESPIRATORY_RATE_OUTSIDE_REFERENCE',
      title: 'Frequência respiratória fora da faixa aproximada',
      detail: `FR ${input.respiratoryRatePerMin} irpm; referência aproximada ${reference.respiratoryRateMin}–${reference.respiratoryRateMax} irpm. Interprete junto ao esforço respiratório, entrada de ar e oxigenação.`,
    });
  }

  if (input.spo2Percent !== undefined) {
    if (oxygenContext === 'unknown') {
      notes.push('SpO₂ registrada sem informar se foi medida em ar ambiente ou com oxigênio suplementar; não é interpretada automaticamente.');
    } else if (oxygenContext === 'supplemental') {
      notes.push('SpO₂ sob oxigênio suplementar registrada; a saturação não é interpretada isoladamente sem a fração inspirada de oxigênio.');
    } else {
      notes.push('SpO₂ em ar ambiente registrada. A interpretação depende de altitude, método, qualidade do sinal e contexto clínico; o valor não é classificado automaticamente.');
    }
  }
  if (input.temperatureC !== undefined) {
    notes.push('Temperatura registrada. Limiares universais não são aplicados automaticamente; febre em menores de 5 anos é avaliada na página de avaliação pediátrica geral (critérios NICE NG143), e hipotermia/hipetermia são registradas no domínio E.');
  }
  if (input.weightKg !== undefined) {
    notes.push('Peso registrado para documentação. Nenhuma dose ou fluido é calculado nesta página.');
  }

  const missingVitals = [
    input.heartRateBpm === undefined ? 'frequência cardíaca' : undefined,
    input.respiratoryRatePerMin === undefined ? 'frequência respiratória' : undefined,
    input.systolicBpMmHg === undefined ? 'pressão sistólica' : undefined,
    avpu === 'not-assessed' ? 'AVPU' : undefined,
  ].filter((item): item is string => item !== undefined);

  const status: PediatricEmergencyResult['status'] = missingVitals.length === 0 &&
    domains.every((domain) => domain.status !== 'incomplete')
    ? 'complete'
    : 'incomplete';

  if (status === 'incomplete') {
    const incompleteDomains = domains.filter((domain) => domain.status === 'incomplete').map((domain) => domain.domain);
    const parts = [
      incompleteDomains.length ? `domínios com sinais não avaliados: ${incompleteDomains.join(', ')}` : undefined,
      missingVitals.length ? `sinais vitais não informados: ${missingVitals.join(', ')}` : undefined,
    ].filter((item): item is string => item !== undefined);
    alerts.push({
      priority: 'informational',
      code: 'ASSESSMENT_INCOMPLETE',
      title: 'Avaliação incompleta',
      detail: `${parts.join('; ')}. Campo vazio ou “não avaliado” não equivale a achado ausente; não classifique como normal ou baixo risco.`,
    });
  }

  const overall: PediatricEmergencyResult['overall'] = alerts.some((alert) => alert.priority === 'critical')
    ? 'critical'
    : alerts.some((alert) => alert.priority === 'attention')
      ? 'attention'
      : status === 'incomplete'
        ? 'incomplete'
        : 'no-critical-finding';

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
      domains,
      alerts,
      status,
      overall,
      recordedVitals: {
        heartRateBpm: input.heartRateBpm,
        respiratoryRatePerMin: input.respiratoryRatePerMin,
        systolicBpMmHg: input.systolicBpMmHg,
        spo2Percent: input.spo2Percent,
        oxygenContext,
        temperatureC: input.temperatureC,
        weightKg: input.weightKg,
        avpu,
        painSeverity,
      },
      notes,
      disclaimer: 'Ferramenta de apoio educacional e documental. Referências aproximadas, sem validação clínica local. Não substitui avaliação presencial, julgamento clínico, protocolos institucionais ou acionamento de ajuda.',
    },
  };
}

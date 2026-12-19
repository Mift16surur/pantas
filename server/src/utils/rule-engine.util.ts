import { Gender, MasterRule, RuleOperator, SchoolLevel } from '@prisma/client';

export interface RuleEvaluationContext {
  level: SchoolLevel;
  gender: Gender;
  ageMonths: number;
  heightCm: number;
  weightKg: number;
  zScoreTbU?: number | null;
  zScoreBbU?: number | null;
  zScoreImtU?: number | null;
  dynamicValues?: Record<string, unknown> | null;
}

export interface MatchedRuleSummary {
  id: string;
  category: string;
  name: string;
  statusLabel: string;
  colorBadge: string;
  recommendation: string | null;
}

export interface RuleEvaluationResult {
  anemiaStatus: string | null;
  triageStatus: string;
  needsReferral: boolean;
  referralNote: string | null;
  matchedRules: MatchedRuleSummary[];
}

function getFieldValue(context: RuleEvaluationContext, fieldKey: string): unknown {
  const builtIn: Record<string, unknown> = {
    ageMonths: context.ageMonths,
    heightCm: context.heightCm,
    weightKg: context.weightKg,
    zScoreTbU: context.zScoreTbU,
    zScoreBbU: context.zScoreBbU,
    zScoreImtU: context.zScoreImtU,
  };

  if (fieldKey in builtIn && builtIn[fieldKey] !== undefined) {
    return builtIn[fieldKey];
  }

  if (context.dynamicValues && fieldKey in context.dynamicValues) {
    return context.dynamicValues[fieldKey];
  }

  // Dukungan parsing tekanan darah "120/80" untuk fieldKey "systolic" / "diastolic"
  if (
    (fieldKey === 'systolic' || fieldKey === 'diastolic') &&
    context.dynamicValues &&
    typeof context.dynamicValues.tensi === 'string'
  ) {
    const parts = context.dynamicValues.tensi.split('/').map((s) => Number(s.trim()));
    if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
      return fieldKey === 'systolic' ? parts[0] : parts[1];
    }
  }

  return undefined;
}

function matchesOperator(
  rawValue: unknown,
  operator: RuleOperator,
  minValue: number | null,
  maxValue: number | null,
  textValue: string | null
): boolean {
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    return false;
  }

  if (operator === 'EQ') {
    if (textValue !== null && textValue !== '') {
      return String(rawValue).trim().toLowerCase() === textValue.trim().toLowerCase();
    }
    const num = Number(rawValue);
    return !Number.isNaN(num) && minValue !== null && num === minValue;
  }

  const num = Number(rawValue);
  if (Number.isNaN(num)) return false;

  switch (operator) {
    case 'LT':
      return minValue !== null && num < minValue;
    case 'LTE':
      return minValue !== null && num <= minValue;
    case 'GT':
      return minValue !== null && num > minValue;
    case 'GTE':
      return minValue !== null && num >= minValue;
    case 'BETWEEN':
      return minValue !== null && maxValue !== null && num >= minValue && num <= maxValue;
    default:
      return false;
  }
}

export function evaluateMasterRules(
  rules: MasterRule[],
  context: RuleEvaluationContext
): RuleEvaluationResult {
  const activeRules = rules
    .filter((r) => r.isActive)
    .filter((r) => !r.levelTarget || r.levelTarget === context.level)
    .filter((r) => !r.genderTarget || r.genderTarget === context.gender)
    .sort((a, b) => b.priority - a.priority);

  let anemiaStatus: string | null = null;
  let triageStatus: string | null = null;
  let needsReferral = false;
  const referralNotes: string[] = [];
  const matchedRules: MatchedRuleSummary[] = [];

  for (const rule of activeRules) {
    const val = getFieldValue(context, rule.fieldKey);
    const isMatch = matchesOperator(val, rule.operator, rule.minValue, rule.maxValue, rule.textValue);

    if (!isMatch) continue;

    matchedRules.push({
      id: rule.id,
      category: rule.category,
      name: rule.name,
      statusLabel: rule.statusLabel,
      colorBadge: rule.colorBadge,
      recommendation: rule.recommendation,
    });

    if (rule.category === 'ANEMIA' && !anemiaStatus) {
      anemiaStatus = rule.statusLabel;
    }

    if (rule.category === 'TRIASE' && !triageStatus) {
      triageStatus = rule.statusLabel;
    }

    if (rule.category === 'RUJUKAN') {
      needsReferral = true;
      const note = rule.recommendation
        ? `${rule.statusLabel}: ${rule.recommendation}`
        : rule.statusLabel;
      if (!referralNotes.includes(note)) {
        referralNotes.push(note);
      }
    }
  }

  // Fallback status triase bila tidak ada aturan TRIASE yang cocok
  if (!triageStatus) {
    if (needsReferral) {
      triageStatus = 'Merah (Perlu Rujukan)';
    } else if (
      (anemiaStatus && anemiaStatus.toLowerCase().includes('anemia')) ||
      (context.zScoreTbU !== null && context.zScoreTbU !== undefined && context.zScoreTbU < -2) ||
      (context.zScoreImtU !== null && context.zScoreImtU !== undefined && (context.zScoreImtU < -2 || context.zScoreImtU > 2))
    ) {
      triageStatus = 'Kuning (Perlu Pemantauan)';
    } else {
      triageStatus = 'Hijau (Sehat)';
    }
  }

  return {
    anemiaStatus,
    triageStatus,
    needsReferral,
    referralNote: referralNotes.length > 0 ? referralNotes.join('; ') : null,
    matchedRules,
  };
}

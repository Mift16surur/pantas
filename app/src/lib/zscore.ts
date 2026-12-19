import type { Gender } from '@/types';

interface LmsPoint {
  month: number;
  L: number;
  M: number;
  S: number;
}

const HEIGHT_BOYS: LmsPoint[] = [
  { month: 24, L: 1, M: 87.8, S: 0.036 },
  { month: 48, L: 1, M: 103.3, S: 0.040 },
  { month: 72, L: 1, M: 116.0, S: 0.043 },
  { month: 96, L: 1, M: 127.3, S: 0.045 },
  { month: 120, L: 1, M: 137.8, S: 0.046 },
  { month: 144, L: 1, M: 149.1, S: 0.048 },
  { month: 168, L: 1, M: 163.2, S: 0.048 },
  { month: 192, L: 1, M: 172.9, S: 0.043 },
  { month: 228, L: 1, M: 176.5, S: 0.041 },
];

const HEIGHT_GIRLS: LmsPoint[] = [
  { month: 24, L: 1, M: 86.4, S: 0.037 },
  { month: 48, L: 1, M: 102.7, S: 0.041 },
  { month: 72, L: 1, M: 115.1, S: 0.044 },
  { month: 96, L: 1, M: 126.6, S: 0.046 },
  { month: 120, L: 1, M: 138.6, S: 0.047 },
  { month: 144, L: 1, M: 151.2, S: 0.045 },
  { month: 168, L: 1, M: 159.8, S: 0.041 },
  { month: 192, L: 1, M: 162.5, S: 0.040 },
  { month: 228, L: 1, M: 163.2, S: 0.040 },
];

const WEIGHT_BOYS: LmsPoint[] = [
  { month: 24, L: -0.06, M: 12.2, S: 0.115 },
  { month: 48, L: -0.22, M: 16.3, S: 0.126 },
  { month: 72, L: -0.30, M: 20.5, S: 0.137 },
  { month: 96, L: -0.40, M: 25.4, S: 0.150 },
  { month: 120, L: -0.50, M: 31.2, S: 0.165 },
];

const WEIGHT_GIRLS: LmsPoint[] = [
  { month: 24, L: -0.10, M: 11.5, S: 0.120 },
  { month: 48, L: -0.24, M: 16.1, S: 0.133 },
  { month: 72, L: -0.32, M: 20.2, S: 0.145 },
  { month: 96, L: -0.40, M: 25.0, S: 0.158 },
  { month: 120, L: -0.45, M: 31.9, S: 0.171 },
];

const BMI_BOYS: LmsPoint[] = [
  { month: 24, L: -0.35, M: 15.7, S: 0.082 },
  { month: 48, L: -0.45, M: 15.3, S: 0.085 },
  { month: 72, L: -0.65, M: 15.3, S: 0.094 },
  { month: 96, L: -0.95, M: 15.7, S: 0.105 },
  { month: 120, L: -1.10, M: 16.4, S: 0.116 },
  { month: 144, L: -1.05, M: 17.5, S: 0.123 },
  { month: 168, L: -0.85, M: 19.0, S: 0.124 },
  { month: 192, L: -0.65, M: 20.5, S: 0.122 },
  { month: 228, L: -0.40, M: 22.2, S: 0.120 },
];

const BMI_GIRLS: LmsPoint[] = [
  { month: 24, L: -0.30, M: 15.4, S: 0.085 },
  { month: 48, L: -0.40, M: 15.3, S: 0.091 },
  { month: 72, L: -0.60, M: 15.3, S: 0.102 },
  { month: 96, L: -0.80, M: 15.7, S: 0.114 },
  { month: 120, L: -0.90, M: 16.6, S: 0.124 },
  { month: 144, L: -0.85, M: 18.0, S: 0.129 },
  { month: 168, L: -0.75, M: 19.6, S: 0.130 },
  { month: 192, L: -0.65, M: 20.7, S: 0.128 },
  { month: 228, L: -0.50, M: 21.4, S: 0.125 },
];

function interpolate(points: LmsPoint[], ageMonths: number): LmsPoint {
  if (ageMonths <= points[0].month) return points[0];
  if (ageMonths >= points[points.length - 1].month) return points[points.length - 1];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (ageMonths >= a.month && ageMonths <= b.month) {
      const r = (ageMonths - a.month) / (b.month - a.month);
      return {
        month: ageMonths,
        L: a.L + (b.L - a.L) * r,
        M: a.M + (b.M - a.M) * r,
        S: a.S + (b.S - a.S) * r,
      };
    }
  }
  return points[points.length - 1];
}

function lmsZ(value: number, lms: LmsPoint): number {
  if (value <= 0) return 0;
  const z =
    Math.abs(lms.L) < 1e-6
      ? Math.log(value / lms.M) / lms.S
      : (Math.pow(value / lms.M, lms.L) - 1) / (lms.L * lms.S);
  return Math.round(z * 100) / 100;
}

export function calculateAgeMonths(birthDateStr: string, refDate = new Date()): number {
  const birthDate = new Date(birthDateStr);
  if (Number.isNaN(birthDate.getTime())) return 0;
  let total =
    (refDate.getFullYear() - birthDate.getFullYear()) * 12 +
    (refDate.getMonth() - birthDate.getMonth());
  if (refDate.getDate() < birthDate.getDate()) total -= 1;
  return Math.max(0, total);
}

export function previewWhoZScores(params: {
  gender: Gender;
  birthDate: string;
  heightCm: number;
  weightKg: number;
}) {
  const ageMonths = calculateAgeMonths(params.birthDate);
  const hM = params.heightCm / 100;
  const bmi = hM > 0 ? Math.round((params.weightKg / (hM * hM)) * 100) / 100 : 0;

  const zScoreTbU = lmsZ(
    params.heightCm,
    interpolate(params.gender === 'L' ? HEIGHT_BOYS : HEIGHT_GIRLS, ageMonths)
  );
  const zScoreImtU = lmsZ(
    bmi,
    interpolate(params.gender === 'L' ? BMI_BOYS : BMI_GIRLS, ageMonths)
  );
  const zScoreBbU =
    ageMonths <= 120
      ? lmsZ(
          params.weightKg,
          interpolate(params.gender === 'L' ? WEIGHT_BOYS : WEIGHT_GIRLS, ageMonths)
        )
      : null;

  const flags: string[] = [];
  if (zScoreTbU < -3) flags.push('Sangat Pendek (Severely Stunted)');
  else if (zScoreTbU < -2) flags.push('Pendek (Stunting)');

  if (zScoreImtU < -3) flags.push('Gizi Buruk');
  else if (zScoreImtU < -2) flags.push('Gizi Kurang');
  else if (zScoreImtU > 2) flags.push('Obesitas');
  else if (zScoreImtU > 1) flags.push('Gizi Lebih');

  return {
    ageMonths,
    bmi,
    zScoreTbU,
    zScoreBbU,
    zScoreImtU,
    nutritionStatus: flags.length ? flags.join(' & ') : 'Gizi Baik (Normal)',
  };
}

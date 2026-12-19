import { Gender } from '@prisma/client';

/**
 * Kalkulasi Z-Score WHO (TB/U, BB/U, IMT/U) menggunakan metode LMS:
 * Z = ((X / M)^L - 1) / (L * S)  jika L != 0
 * Z = ln(X / M) / S              jika L == 0
 *
 * Referensi anchor points: WHO Child Growth Standards (0-5 thn) &
 * WHO Growth Reference 5-19 thn (61-228 bulan), diinterpolasi linear antar titik umur.
 */

interface LmsPoint {
  month: number;
  L: number;
  M: number;
  S: number;
}

// Tinggi Badan menurut Umur (TB/U) dalam cm
const HEIGHT_BOYS: LmsPoint[] = [
  { month: 24, L: 1, M: 87.8, S: 0.036 },
  { month: 36, L: 1, M: 96.1, S: 0.038 },
  { month: 48, L: 1, M: 103.3, S: 0.040 },
  { month: 60, L: 1, M: 110.0, S: 0.042 },
  { month: 72, L: 1, M: 116.0, S: 0.043 },
  { month: 84, L: 1, M: 121.7, S: 0.044 },
  { month: 96, L: 1, M: 127.3, S: 0.045 },
  { month: 108, L: 1, M: 132.6, S: 0.045 },
  { month: 120, L: 1, M: 137.8, S: 0.046 },
  { month: 132, L: 1, M: 143.1, S: 0.047 },
  { month: 144, L: 1, M: 149.1, S: 0.048 },
  { month: 156, L: 1, M: 156.0, S: 0.049 },
  { month: 168, L: 1, M: 163.2, S: 0.048 },
  { month: 180, L: 1, M: 169.0, S: 0.045 },
  { month: 192, L: 1, M: 172.9, S: 0.043 },
  { month: 204, L: 1, M: 175.2, S: 0.042 },
  { month: 216, L: 1, M: 176.1, S: 0.041 },
  { month: 228, L: 1, M: 176.5, S: 0.041 },
];

const HEIGHT_GIRLS: LmsPoint[] = [
  { month: 24, L: 1, M: 86.4, S: 0.037 },
  { month: 36, L: 1, M: 95.1, S: 0.039 },
  { month: 48, L: 1, M: 102.7, S: 0.041 },
  { month: 60, L: 1, M: 109.4, S: 0.043 },
  { month: 72, L: 1, M: 115.1, S: 0.044 },
  { month: 84, L: 1, M: 120.8, S: 0.045 },
  { month: 96, L: 1, M: 126.6, S: 0.046 },
  { month: 108, L: 1, M: 132.5, S: 0.047 },
  { month: 120, L: 1, M: 138.6, S: 0.047 },
  { month: 132, L: 1, M: 145.0, S: 0.047 },
  { month: 144, L: 1, M: 151.2, S: 0.045 },
  { month: 156, L: 1, M: 156.4, S: 0.043 },
  { month: 168, L: 1, M: 159.8, S: 0.041 },
  { month: 180, L: 1, M: 161.7, S: 0.040 },
  { month: 192, L: 1, M: 162.5, S: 0.040 },
  { month: 204, L: 1, M: 162.9, S: 0.040 },
  { month: 216, L: 1, M: 163.1, S: 0.040 },
  { month: 228, L: 1, M: 163.2, S: 0.040 },
];

// Berat Badan menurut Umur (BB/U) dalam kg (WHO berlaku hingga 120 bulan / 10 tahun)
const WEIGHT_BOYS: LmsPoint[] = [
  { month: 24, L: -0.06, M: 12.2, S: 0.115 },
  { month: 36, L: -0.15, M: 14.3, S: 0.120 },
  { month: 48, L: -0.22, M: 16.3, S: 0.126 },
  { month: 60, L: -0.28, M: 18.3, S: 0.132 },
  { month: 72, L: -0.30, M: 20.5, S: 0.137 },
  { month: 84, L: -0.35, M: 22.9, S: 0.143 },
  { month: 96, L: -0.40, M: 25.4, S: 0.150 },
  { month: 108, L: -0.45, M: 28.1, S: 0.157 },
  { month: 120, L: -0.50, M: 31.2, S: 0.165 },
];

const WEIGHT_GIRLS: LmsPoint[] = [
  { month: 24, L: -0.10, M: 11.5, S: 0.120 },
  { month: 36, L: -0.18, M: 13.9, S: 0.126 },
  { month: 48, L: -0.24, M: 16.1, S: 0.133 },
  { month: 60, L: -0.28, M: 18.2, S: 0.140 },
  { month: 72, L: -0.32, M: 20.2, S: 0.145 },
  { month: 84, L: -0.36, M: 22.4, S: 0.151 },
  { month: 96, L: -0.40, M: 25.0, S: 0.158 },
  { month: 108, L: -0.43, M: 28.2, S: 0.165 },
  { month: 120, L: -0.45, M: 31.9, S: 0.171 },
];

// Indeks Massa Tubuh menurut Umur (IMT/U) dalam kg/m^2
const BMI_BOYS: LmsPoint[] = [
  { month: 24, L: -0.35, M: 15.7, S: 0.082 },
  { month: 36, L: -0.40, M: 15.6, S: 0.083 },
  { month: 48, L: -0.45, M: 15.3, S: 0.085 },
  { month: 60, L: -0.55, M: 15.2, S: 0.089 },
  { month: 72, L: -0.65, M: 15.3, S: 0.094 },
  { month: 84, L: -0.80, M: 15.5, S: 0.099 },
  { month: 96, L: -0.95, M: 15.7, S: 0.105 },
  { month: 108, L: -1.05, M: 16.0, S: 0.111 },
  { month: 120, L: -1.10, M: 16.4, S: 0.116 },
  { month: 132, L: -1.10, M: 16.9, S: 0.120 },
  { month: 144, L: -1.05, M: 17.5, S: 0.123 },
  { month: 156, L: -0.95, M: 18.2, S: 0.124 },
  { month: 168, L: -0.85, M: 19.0, S: 0.124 },
  { month: 180, L: -0.75, M: 19.8, S: 0.123 },
  { month: 192, L: -0.65, M: 20.5, S: 0.122 },
  { month: 204, L: -0.55, M: 21.1, S: 0.121 },
  { month: 216, L: -0.45, M: 21.7, S: 0.120 },
  { month: 228, L: -0.40, M: 22.2, S: 0.120 },
];

const BMI_GIRLS: LmsPoint[] = [
  { month: 24, L: -0.30, M: 15.4, S: 0.085 },
  { month: 36, L: -0.35, M: 15.4, S: 0.088 },
  { month: 48, L: -0.40, M: 15.3, S: 0.091 },
  { month: 60, L: -0.50, M: 15.2, S: 0.096 },
  { month: 72, L: -0.60, M: 15.3, S: 0.102 },
  { month: 84, L: -0.70, M: 15.4, S: 0.108 },
  { month: 96, L: -0.80, M: 15.7, S: 0.114 },
  { month: 108, L: -0.85, M: 16.1, S: 0.119 },
  { month: 120, L: -0.90, M: 16.6, S: 0.124 },
  { month: 132, L: -0.90, M: 17.2, S: 0.127 },
  { month: 144, L: -0.85, M: 18.0, S: 0.129 },
  { month: 156, L: -0.80, M: 18.8, S: 0.130 },
  { month: 168, L: -0.75, M: 19.6, S: 0.130 },
  { month: 180, L: -0.70, M: 20.2, S: 0.129 },
  { month: 192, L: -0.65, M: 20.7, S: 0.128 },
  { month: 204, L: -0.60, M: 21.0, S: 0.127 },
  { month: 216, L: -0.55, M: 21.3, S: 0.126 },
  { month: 228, L: -0.50, M: 21.4, S: 0.125 },
];

function interpolateLms(points: LmsPoint[], ageMonths: number): LmsPoint {
  if (ageMonths <= points[0].month) return points[0];
  if (ageMonths >= points[points.length - 1].month) return points[points.length - 1];

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (ageMonths >= a.month && ageMonths <= b.month) {
      const ratio = (ageMonths - a.month) / (b.month - a.month);
      return {
        month: ageMonths,
        L: a.L + (b.L - a.L) * ratio,
        M: a.M + (b.M - a.M) * ratio,
        S: a.S + (b.S - a.S) * ratio,
      };
    }
  }
  return points[points.length - 1];
}

function computeLmsZScore(value: number, lms: LmsPoint): number {
  if (value <= 0 || lms.M <= 0 || lms.S <= 0) return 0;
  let z: number;
  if (Math.abs(lms.L) < 1e-6) {
    z = Math.log(value / lms.M) / lms.S;
  } else {
    z = (Math.pow(value / lms.M, lms.L) - 1) / (lms.L * lms.S);
  }
  return Math.round(z * 100) / 100;
}

export function calculateAgeMonths(birthDate: Date, referenceDate: Date = new Date()): number {
  const years = referenceDate.getFullYear() - birthDate.getFullYear();
  const months = referenceDate.getMonth() - birthDate.getMonth();
  let total = years * 12 + months;
  if (referenceDate.getDate() < birthDate.getDate()) {
    total -= 1;
  }
  return Math.max(0, total);
}

export interface ZScoreResult {
  ageMonths: number;
  bmi: number;
  zScoreTbU: number;
  zScoreBbU: number | null;
  zScoreImtU: number;
  nutritionStatus: string;
}

export function calculateWhoZScores(params: {
  gender: Gender;
  ageMonths: number;
  heightCm: number;
  weightKg: number;
}): ZScoreResult {
  const { gender, ageMonths, heightCm, weightKg } = params;
  const heightM = heightCm / 100;
  const bmi = heightM > 0 ? Math.round((weightKg / (heightM * heightM)) * 100) / 100 : 0;

  const hLms = interpolateLms(gender === 'L' ? HEIGHT_BOYS : HEIGHT_GIRLS, ageMonths);
  const bmiLms = interpolateLms(gender === 'L' ? BMI_BOYS : BMI_GIRLS, ageMonths);

  const zScoreTbU = computeLmsZScore(heightCm, hLms);
  const zScoreImtU = computeLmsZScore(bmi, bmiLms);

  let zScoreBbU: number | null = null;
  if (ageMonths <= 120) {
    const wLms = interpolateLms(gender === 'L' ? WEIGHT_BOYS : WEIGHT_GIRLS, ageMonths);
    zScoreBbU = computeLmsZScore(weightKg, wLms);
  }

  const nutritionStatus = classifyNutritionStatus(zScoreTbU, zScoreImtU);

  return {
    ageMonths,
    bmi,
    zScoreTbU,
    zScoreBbU,
    zScoreImtU,
    nutritionStatus,
  };
}

export function classifyNutritionStatus(zScoreTbU: number, zScoreImtU: number): string {
  const flags: string[] = [];

  if (zScoreTbU < -3) {
    flags.push('Sangat Pendek (Severely Stunted)');
  } else if (zScoreTbU < -2) {
    flags.push('Pendek (Stunting)');
  }

  if (zScoreImtU < -3) {
    flags.push('Gizi Buruk');
  } else if (zScoreImtU < -2) {
    flags.push('Gizi Kurang');
  } else if (zScoreImtU > 2) {
    flags.push('Obesitas');
  } else if (zScoreImtU > 1) {
    flags.push('Gizi Lebih');
  }

  return flags.length > 0 ? flags.join(' & ') : 'Gizi Baik (Normal)';
}

export type Role = 'ADMIN' | 'NAKES' | 'GURU_UKS';
export type SchoolLevel = 'TK_PAUD' | 'SD' | 'SMP' | 'SMA_SMK';
export type Gender = 'L' | 'P';
export type RuleCategory = 'ANEMIA' | 'TRIASE' | 'RUJUKAN';
export type RuleOperator = 'LT' | 'LTE' | 'GT' | 'GTE' | 'BETWEEN' | 'EQ';
export type FieldInputType = 'NUMBER' | 'TEXT' | 'TEXTAREA' | 'SELECT' | 'BOOLEAN';
export type TtdSource = 'GURU_SEKOLAH' | 'ORANG_TUA';
export type TtdStatus = 'SUDAH_MINUM' | 'BELUM' | 'TIDAK_HADIR';
export type DewormingPeriod = 'FEBRUARI' | 'AGUSTUS';
export type DewormingStatus = 'SUDAH' | 'BELUM' | 'TUNDA';

export interface School {
  id: string;
  npsn?: string | null;
  name: string;
  level: SchoolLevel;
  address?: string | null;
  village?: string | null;
  ttdDay?: string | null;
  user?: { id: string; name: string; email: string; isActive: boolean } | null;
  _count?: { students: number; ttdActivities?: number };
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  schoolId: string | null;
  school?: School | null;
  isActive?: boolean;
  createdAt?: string;
}

export interface RolePermission {
  id: string;
  role: Role;
  moduleKey: string;
  moduleName: string;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

export interface PuskesmasProfile {
  id: string;
  puskesmasName: string;
  tagline?: string | null;
  address?: string | null;
  phone?: string | null;
  leaderName: string;
  leaderTitle: string;
  leaderPhotoUrl?: string | null;
  welcomeMessage: string;
  vision: string;
  missionsJson: string[];
  updatedAt?: string;
}

export interface Student {
  id: string;
  schoolId: string;
  school?: { id: string; name: string; level: SchoolLevel; ttdDay?: string | null };
  nik: string;
  name: string;
  birthDate: string;
  gender: Gender;
  className: string;
  isActive: boolean;
  screenings?: Screening[];
}

export interface MasterRule {
  id: string;
  category: RuleCategory;
  name: string;
  fieldKey: string;
  levelTarget?: SchoolLevel | null;
  genderTarget?: Gender | null;
  operator: RuleOperator;
  minValue?: number | null;
  maxValue?: number | null;
  textValue?: string | null;
  statusLabel: string;
  colorBadge: string;
  recommendation?: string | null;
  priority: number;
  isActive: boolean;
}

export interface ScreeningFormItem {
  id: string;
  level: SchoolLevel;
  fieldName: string;
  fieldKey: string;
  inputType: FieldInputType;
  unit?: string | null;
  optionsJson?: string[] | null;
  isRequired: boolean;
  orderIndex: number;
  isActive: boolean;
}

export interface Screening {
  id: string;
  studentId: string;
  student?: Student;
  examinedById: string;
  examinedBy?: { id?: string; name: string; role?: Role };
  examinedAt: string;
  ageMonths: number;
  heightCm: number;
  weightKg: number;
  zScoreTbU?: number | null;
  zScoreBbU?: number | null;
  zScoreImtU?: number | null;
  nutritionStatus?: string | null;
  triageStatus?: string | null;
  anemiaStatus?: string | null;
  needsReferral: boolean;
  referralNote?: string | null;
  dynamicValues?: Record<string, unknown> | null;
}

export interface TtdPhoto {
  id: string;
  activityId: string;
  photoUrl: string;
  publicId?: string | null;
  uploadedAt: string;
}

export interface TtdStudentLog {
  id: string;
  studentId: string;
  student?: { id: string; name: string; className: string; nik?: string };
  activityId?: string | null;
  date: string;
  source: TtdSource;
  status: TtdStatus;
  notes?: string | null;
}

export interface TtdActivity {
  id: string;
  schoolId: string;
  school?: { id: string; name: string; level: SchoolLevel; ttdDay?: string | null };
  uploadedById: string;
  uploadedBy?: { id: string; name: string };
  activityDate: string;
  weekNumber: number;
  month: number;
  year: number;
  notes?: string | null;
  isSubmitted: boolean;
  photos: TtdPhoto[];
  studentLogs: TtdStudentLog[];
}

export interface DewormingSchedule {
  id: string;
  year: number;
  period: DewormingPeriod;
  scheduledDate: string;
  isActive: boolean;
  _count?: { logs: number };
}

export interface DewormingChecklistItem {
  student: Student;
  status: DewormingStatus;
  givenAt?: string | null;
  notes?: string | null;
  logId?: string | null;
}

export interface ParentRaporResponse {
  student: Student & { school: School };
  formItems: ScreeningFormItem[];
  screenings: Screening[];
  ttdLogs: TtdStudentLog[];
  dewormingLogs: Array<{
    id: string;
    status: DewormingStatus;
    givenAt?: string | null;
    notes?: string | null;
    schedule: DewormingSchedule;
  }>;
}

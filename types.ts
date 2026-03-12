
export enum WorkType {
  STANDARD = '통상근로',
  PART_TIME = '단시간 근로',
  SHIFT = '교대근로',
}

export enum ShiftPattern {
  EVERY_OTHER = '격일제 (2조 2교대)',
  TEAM3_SHIFT2 = '3조 2교대',
  TEAM4_SHIFT3 = '4조 3교대',
  CUSTOM = '다조 교대 (5~10조)',
  WEEKLY = '주단위 교대',
}

export interface ShiftConfig {
  id: number;
  name: string;
  startTime: string;
  endTime: string;
  dayBreakMinutes: number;
  nightBreakMinutes: number;
  workDays?: number;
}

export interface WorkSchedule {
  type: WorkType;
  shifts: ShiftConfig[];
  workDaysPerWeek: number;
  additionalDayDays: number;
  additionalNightDays: number;
  monthlyOffDayDays: number;
  monthlyOffNightDays: number;
  shiftPattern: ShiftPattern;
  cycleDays: number;
  saturdayPaidHours: number;
  isSurveillance: boolean;
  isHoliday: boolean;
  hourlyWage: number;
  fixedAllowance: number;
}

export interface CalculationResult {
  monthlyBaseHours: number;
  monthlyOvertimeHours: number;
  monthlyNightHours: number;
  monthlyHolidayHours: number;
  rawMonthlyOvertime?: number; // 소수점 포함 연장시간
  rawMonthlyNight?: number;    // 소수점 포함 야간시간
  basePay: number;
  fixedAllowance: number;
  hourlyOrdinaryWage: number;
  weeklyHolidayAllowance: number;
  overtimeAllowance: number;
  nightAllowance: number;
  totalSalary: number;
  isUltraShort: boolean;
  validationErrors: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  // Fix: Removed duplicate 'text' property to resolve "Duplicate identifier 'text'" error.
  text: string;
  timestamp: Date;
}

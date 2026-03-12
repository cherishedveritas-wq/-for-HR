import React, { useState, useEffect, useMemo } from 'react';
import { WorkSchedule, CalculationResult, WorkType, ShiftPattern, ShiftConfig } from '../types';

interface CalculatorProps {
  onResultChange: (schedule: WorkSchedule, result: CalculationResult) => void;
}

const MIN_WAGE_DATA: Record<number, number> = {
  2024: 9860,
  2025: 10030,
  2026: 10320,
};

const AVG_WEEKS_PER_MONTH = 4.345238;

const Calculator: React.FC<CalculatorProps> = ({ onResultChange }) => {
  const currentYear = new Date().getFullYear();
  const latestKnownYear = Math.max(...Object.keys(MIN_WAGE_DATA).map(Number));
  const targetYear = MIN_WAGE_DATA[currentYear] ? currentYear : latestKnownYear;
  const defaultWage = MIN_WAGE_DATA[targetYear];

  const [schedule, setSchedule] = useState<WorkSchedule>({
    type: WorkType.STANDARD,
    shifts: [{ id: 1, name: '통상 근무', startTime: '09:00', endTime: '18:00', dayBreakMinutes: 60, nightBreakMinutes: 0 }],
    workDaysPerWeek: 5,
    additionalDayDays: 0,
    additionalNightDays: 0,
    monthlyOffDayDays: 0,
    monthlyOffNightDays: 0,
    shiftPattern: ShiftPattern.EVERY_OTHER,
    cycleDays: 1,
    saturdayPaidHours: 0,
    isSurveillance: false,
    isHoliday: false,
    hourlyWage: defaultWage,
    fixedAllowance: 0,
  });

  const [breakInputState, setBreakInputState] = useState<Record<string, string>>({});

  const formatComma = (num: number) => {
    if (isNaN(num) || num === 0) return "";
    return num.toLocaleString();
  };

  const parseComma = (str: string) => {
    return Number(str.replace(/[^0-9]/g, ''));
  };

  const handleFieldChange = (field: keyof WorkSchedule, value: any) => {
    if (field === 'cycleDays' && schedule.type === WorkType.SHIFT && schedule.shiftPattern === ShiftPattern.CUSTOM) {
      const newCycle = Math.max(2, Number(value));
      const targetShiftCount = newCycle - 1;
      let newShifts = [...schedule.shifts];

      if (newShifts.length < targetShiftCount) {
        for (let i = newShifts.length; i < targetShiftCount; i++) {
          newShifts.push({
            id: i + 1,
            name: `${i + 1}조`,
            startTime: '09:00',
            endTime: '18:00',
            dayBreakMinutes: 60,
            nightBreakMinutes: 0
          });
        }
      } else if (newShifts.length > targetShiftCount) {
        newShifts = newShifts.slice(0, targetShiftCount);
      }
      setSchedule(prev => ({ ...prev, cycleDays: newCycle, shifts: newShifts }));
      return;
    }

    if (field === 'cycleDays' && schedule.type === WorkType.SHIFT && schedule.shiftPattern === ShiftPattern.WEEKLY) {
      const weeks = Number(value) / 7;
      let newShifts: ShiftConfig[] = [];
      for (let i = 1; i <= weeks; i++) {
        newShifts.push({
          id: i,
          name: `${i}주차`,
          startTime: '09:00',
          endTime: '18:00',
          dayBreakMinutes: 60,
          nightBreakMinutes: 0,
          workDays: 5
        });
      }
      setSchedule(prev => ({ ...prev, cycleDays: value, shifts: newShifts }));
      return;
    }

    setSchedule(prev => ({ ...prev, [field]: value }));
  };

  const handleShiftChange = (id: number, field: keyof ShiftConfig, value: any) => {
    setSchedule(prev => ({
      ...prev,
      shifts: prev.shifts.map(s => s.id === id ? { ...s, [field]: value } : s)
    }));
  };

  const handleBreakTimeInput = (id: number, type: 'day' | 'night', rawValue: string) => {
    const key = `${id}-${type}`;
    const filteredValue = rawValue.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
    setBreakInputState(prev => ({ ...prev, [key]: filteredValue }));
    if (filteredValue === '' || filteredValue === '.') {
      handleShiftChange(id, type === 'day' ? 'dayBreakMinutes' : 'nightBreakMinutes', 0);
      return;
    }
    const hours = parseFloat(filteredValue);
    if (!isNaN(hours)) {
      const minutes = Math.round(hours * 60 * 10) / 10;
      handleShiftChange(id, type === 'day' ? 'dayBreakMinutes' : 'nightBreakMinutes', minutes);
    }
  };

  const updateShiftStructure = (type: WorkType, pattern?: ShiftPattern) => {
    let newShifts: ShiftConfig[] = [];
    let cycle = 1;
    let days = 5;
    let selectedPattern = pattern || (type === WorkType.SHIFT ? ShiftPattern.EVERY_OTHER : schedule.shiftPattern);
    let satPaidHours = schedule.saturdayPaidHours;

    if (type === WorkType.PART_TIME) satPaidHours = 0;

    if (type === WorkType.STANDARD) {
      newShifts = [{ id: 1, name: '통상 근무', startTime: '09:00', endTime: '18:00', dayBreakMinutes: 60, nightBreakMinutes: 0 }];
      cycle = 1;
    } else if (type === WorkType.PART_TIME) {
      newShifts = [{ id: 1, name: '단시간 근무', startTime: '09:00', endTime: '14:00', dayBreakMinutes: 30, nightBreakMinutes: 0 }];
      cycle = 1;
    } else if (type === WorkType.SHIFT) {
      if (selectedPattern === ShiftPattern.EVERY_OTHER) {
        newShifts = [{ id: 1, name: '격일 근무', startTime: '09:00', endTime: '09:00', dayBreakMinutes: 240, nightBreakMinutes: 240 }];
        cycle = 2;
      } else if (selectedPattern === ShiftPattern.TEAM3_SHIFT2) {
        newShifts = [
          { id: 1, name: '주간조', startTime: '07:00', endTime: '19:00', dayBreakMinutes: 60, nightBreakMinutes: 0 },
          { id: 2, name: '야간조', startTime: '19:00', endTime: '07:00', dayBreakMinutes: 60, nightBreakMinutes: 120 }
        ];
        cycle = 3;
      } else if (selectedPattern === ShiftPattern.TEAM4_SHIFT3) {
        newShifts = [
          { id: 1, name: '1조', startTime: '07:00', endTime: '16:00', dayBreakMinutes: 60, nightBreakMinutes: 0 },
          { id: 2, name: '2조', startTime: '09:00', endTime: '18:00', dayBreakMinutes: 60, nightBreakMinutes: 0 },
          { id: 3, name: '3조', startTime: '18:00', endTime: '09:00', dayBreakMinutes: 60, nightBreakMinutes: 60 }
        ];
        cycle = 4;
      } else if (selectedPattern === ShiftPattern.CUSTOM) {
        cycle = 5;
        newShifts = Array.from({ length: cycle - 1 }, (_, i) => ({
          id: i + 1,
          name: `${i + 1}조`,
          startTime: '09:00',
          endTime: '18:00',
          dayBreakMinutes: 60,
          nightBreakMinutes: 0
        }));
      } else if (selectedPattern === ShiftPattern.WEEKLY) {
        cycle = 14;
        newShifts = [
          { id: 1, name: '1주차', startTime: '09:00', endTime: '18:00', dayBreakMinutes: 60, nightBreakMinutes: 0, workDays: 5 },
          { id: 2, name: '2주차', startTime: '09:00', endTime: '18:00', dayBreakMinutes: 60, nightBreakMinutes: 0, workDays: 5 }
        ];
      }
    }
    setBreakInputState({});
    setSchedule(prev => ({
      ...prev,
      type,
      shifts: newShifts,
      cycleDays: cycle,
      workDaysPerWeek: days,
      shiftPattern: selectedPattern,
      additionalDayDays: 0,
      additionalNightDays: 0,
      monthlyOffDayDays: 0,
      monthlyOffNightDays: 0,
      saturdayPaidHours: satPaidHours
    }));
  };

  const isShift = schedule.type === WorkType.SHIFT;
  const isEveryOther = isShift && schedule.shiftPattern === ShiftPattern.EVERY_OTHER;
  const isPartTime = schedule.type === WorkType.PART_TIME;
  const isWeekly = isShift && schedule.shiftPattern === ShiftPattern.WEEKLY;

  const isCycleDaysDisabled = isShift && schedule.shiftPattern !== ShiftPattern.CUSTOM && schedule.shiftPattern !== ShiftPattern.WEEKLY;
  
  const cycleDaysOptions = useMemo(() => {
    if (!isShift) return [1, 2, 3, 4, 5, 6, 7];
    if (schedule.shiftPattern === ShiftPattern.WEEKLY) return [14, 21, 28];
    if (schedule.shiftPattern === ShiftPattern.CUSTOM) return [5, 6, 7, 8, 9, 10];
    return [schedule.cycleDays];
  }, [isShift, schedule.shiftPattern, schedule.cycleDays]);

  const calculate = useMemo((): CalculationResult => {
    const shiftDetails = schedule.shifts.map(shift => {
      const start = (shift.startTime || '00:00').split(':').map(Number);
      const end = (shift.endTime || '00:00').split(':').map(Number);
      let sMin = start[0] * 60 + start[1];
      let eMin = end[0] * 60 + end[1];
      if (eMin <= sMin) eMin += 1440;
      const totalMin = eMin - sMin;
      const totalBreakMin = (shift.dayBreakMinutes || 0) + (shift.nightBreakMinutes || 0);
      const workMin = Math.max(0, totalMin - totalBreakMin);
      const getOverlap = (s1: number, e1: number, s2: number, e2: number) => Math.max(0, Math.min(e1, e2) - Math.max(s1, s2));
      let nightOverlap = getOverlap(sMin, eMin, 1320, 1800) + getOverlap(sMin, eMin, 0, 360);
      const nightMin = Math.max(0, nightOverlap - (shift.nightBreakMinutes || 0));
      const isBreakInsufficient = (workMin >= 480 && totalBreakMin < 60) || (workMin >= 240 && totalBreakMin < 30);
      return { workMin, nightMin, isBreakInsufficient, nightBreakMin: shift.nightBreakMinutes, totalBreakMin, workDays: shift.workDays || 5 };
    });

    const anyBreakInsufficient = shiftDetails.some(d => d.isBreakInsufficient);

    // 패턴 내에서 야간 성격이 가장 강한 조(Max Night)와 주간 성격이 강한 조(Min Night) 추출
    const shiftWithMaxNight = shiftDetails.reduce((prev, curr) => (curr.nightMin > prev.nightMin ? curr : prev), shiftDetails[0]);
    const shiftWithMinNight = shiftDetails.reduce((prev, curr) => (curr.nightMin < prev.nightMin ? curr : prev), shiftDetails[0]);

    const avgShiftWorkMin = shiftDetails.reduce((sum, d) => sum + d.workMin, 0) / (schedule.shifts.length || 1);
    const avgTotalBreakMin = shiftDetails.reduce((sum, d) => sum + d.totalBreakMin, 0) / (schedule.shifts.length || 1);
    const maxShiftNightMin = shiftWithMaxNight.nightMin;

    let weeklyBaseWorkMin = 0;
    let weeklyBaseNightMin = 0;
    if (isShift) {
      if (schedule.shiftPattern === ShiftPattern.WEEKLY) {
        const totalWeeks = schedule.cycleDays / 7;
        const totalCycleDaysTotalWork = shiftDetails.reduce((sum, d) => sum + (d.workMin * (d.workDays || 5)), 0);
        const totalCycleDaysTotalNight = shiftDetails.reduce((sum, d) => sum + (d.nightMin * (d.workDays || 5)), 0);
        weeklyBaseWorkMin = totalCycleDaysTotalWork / totalWeeks;
        weeklyBaseNightMin = totalCycleDaysTotalNight / totalWeeks;
      } else {
        const cycleTotalWorkMin = shiftDetails.reduce((sum, res) => sum + res.workMin, 0);
        const cycleTotalNightMin = shiftDetails.reduce((sum, res) => sum + res.nightMin, 0);
        weeklyBaseWorkMin = (cycleTotalWorkMin / (schedule.cycleDays || 1)) * 7;
        weeklyBaseNightMin = (cycleTotalNightMin / (schedule.cycleDays || 1)) * 7;
      }
    } else {
      const res = shiftDetails[0];
      weeklyBaseWorkMin = res.workMin * (schedule.workDaysPerWeek || 0);
      weeklyBaseNightMin = res.nightMin * (schedule.workDaysPerWeek || 0);
    }

    let addWorkDayMin = 0, addWorkNightMin = 0, offWorkDayMin = 0, offWorkNightMin = 0;
    let effectiveAddNightMin = 0, effectiveOffNightMin = 0;

    if (isEveryOther) {
      // 격일제 특수성: 근로시간 1/2, 야간시간 1/1 반영 원칙
      addWorkDayMin = (schedule.additionalDayDays || 0) * (avgShiftWorkMin * 0.5);
      addWorkNightMin = (schedule.additionalNightDays || 0) * (avgShiftWorkMin * 0.5);
      effectiveAddNightMin = (schedule.additionalNightDays || 0) * maxShiftNightMin;
      offWorkDayMin = (schedule.monthlyOffDayDays || 0) * (avgShiftWorkMin * 0.5);
      offWorkNightMin = (schedule.monthlyOffNightDays || 0) * (avgShiftWorkMin * 0.5);
      effectiveOffNightMin = (schedule.monthlyOffNightDays || 0) * maxShiftNightMin;
    } else {
      // 통상/교대패턴: 야간 일수 입력 시 해당 야간조의 실제 근로시간(1.0)을 정밀 반영
      const unitWorkMinDay = isShift ? shiftWithMinNight.workMin : 480 - avgTotalBreakMin;
      const unitWorkMinNight = isShift ? shiftWithMaxNight.workMin : 480 - avgTotalBreakMin;
      const unitNightMin = isShift ? maxShiftNightMin : Math.max(0, 480 - (schedule.shifts[0]?.nightBreakMinutes || 0));

      addWorkDayMin = (schedule.additionalDayDays || 0) * unitWorkMinDay;
      addWorkNightMin = (schedule.additionalNightDays || 0) * unitWorkMinNight;
      effectiveAddNightMin = (schedule.additionalNightDays || 0) * unitNightMin;
      
      offWorkDayMin = (schedule.monthlyOffDayDays || 0) * unitWorkMinDay;
      offWorkNightMin = (schedule.monthlyOffNightDays || 0) * unitWorkMinNight;
      effectiveOffNightMin = (schedule.monthlyOffNightDays || 0) * unitNightMin;
    }

    const monthlyTotalWorkMin = (weeklyBaseWorkMin * AVG_WEEKS_PER_MONTH) + addWorkDayMin + addWorkNightMin - offWorkDayMin - offWorkNightMin;
    const monthlyTotalNightMin = (weeklyBaseNightMin * AVG_WEEKS_PER_MONTH) + effectiveAddNightMin - effectiveOffNightMin;
    const effectiveWeeklyWorkHours = (monthlyTotalWorkMin / AVG_WEEKS_PER_MONTH) / 60;
    const monthlyStatutoryLimitMin = 40 * 60 * AVG_WEEKS_PER_MONTH;

    let monthlyBaseWorkMin = 0, monthlyOvertimeMin = 0, weeklyHolidayHours = 0;

    if (schedule.isSurveillance) {
      monthlyBaseWorkMin = monthlyTotalWorkMin;
      monthlyOvertimeMin = 0;
      weeklyHolidayHours = 0;
    } else {
      monthlyBaseWorkMin = Math.min(monthlyStatutoryLimitMin, monthlyTotalWorkMin);
      monthlyOvertimeMin = Math.max(0, monthlyTotalWorkMin - monthlyStatutoryLimitMin);
      if (effectiveWeeklyWorkHours >= 15) {
        weeklyHolidayHours = effectiveWeeklyWorkHours >= 40 ? 8 : (effectiveWeeklyWorkHours / 40) * 8;
        weeklyHolidayHours += (schedule.saturdayPaidHours || 0);
      }
    }

    const monthlyPaidHolidayMin = weeklyHolidayHours * 60 * AVG_WEEKS_PER_MONTH;
    const finalMonthlyBaseHours = Math.ceil((monthlyBaseWorkMin + monthlyPaidHolidayMin) / 60);
    const finalMonthlyOvertimeHours = Math.ceil(monthlyOvertimeMin / 60);
    const finalMonthlyNightHours = Math.ceil(monthlyTotalNightMin / 60);
    
    const basePay = finalMonthlyBaseHours * schedule.hourlyWage;
    const fixedAllowance = schedule.fixedAllowance || 0;
    const totalFixedMonthly = basePay + fixedAllowance;
    const hourlyOrdinaryWage = finalMonthlyBaseHours > 0 ? (totalFixedMonthly / finalMonthlyBaseHours) : schedule.hourlyWage;
    const overtimeAllowance = finalMonthlyOvertimeHours * hourlyOrdinaryWage * 1.5;
    const nightAllowance = finalMonthlyNightHours * hourlyOrdinaryWage * 0.5;
    const totalSalary = totalFixedMonthly + overtimeAllowance + nightAllowance;

    const errors: string[] = [];
    if (!schedule.isSurveillance) {
      if (effectiveWeeklyWorkHours > 52) errors.push("연장 근로제한 위반: 주 평균 근로시간이 52시간을 초과했습니다.");
      if (((schedule.additionalDayDays || 0) + (schedule.additionalNightDays || 0)) > 4) errors.push("연장 근로 위반 주의: 월간 추가 근무가 4일을 초과하여 법정 연장 한도 위반 가능성이 있습니다.");
    }
    if (anyBreakInsufficient) errors.push("휴게시간 미준수: 4시간당 30분 이상의 휴게시간이 필요합니다.");
    if (effectiveWeeklyWorkHours < 15) errors.push("초단시간 근로: 주 15시간 미만 근무 시 주휴수당에서 제외됩니다.");

    return {
      monthlyBaseHours: finalMonthlyBaseHours,
      monthlyOvertimeHours: finalMonthlyOvertimeHours,
      monthlyNightHours: finalMonthlyNightHours,
      monthlyHolidayHours: Math.round(weeklyHolidayHours * AVG_WEEKS_PER_MONTH),
      rawMonthlyOvertime: monthlyOvertimeMin / 60,
      rawMonthlyNight: monthlyTotalNightMin / 60,
      basePay, fixedAllowance, hourlyOrdinaryWage, weeklyHolidayAllowance: 0, overtimeAllowance, nightAllowance, totalSalary, isUltraShort: effectiveWeeklyWorkHours < 15, validationErrors: errors
    };
  }, [schedule, isShift, isEveryOther]);

  useEffect(() => {
    onResultChange(schedule, calculate);
  }, [calculate, schedule, onResultChange]);

  const formatMoney = (val: number) => Math.floor(val).toLocaleString();

  return (
    <div className="grid grid-cols-1 gap-6">
      <div className="space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="flex bg-slate-50 border-b border-slate-200 p-1">
            {Object.values(WorkType).map((type) => (
              <button key={type} onClick={() => updateShiftStructure(type)} className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all ${schedule.type === type ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                {type}
              </button>
            ))}
          </div>

          <div className="p-5 space-y-6">
            {isShift && (
              <div className="bg-slate-50 p-1.5 rounded-xl border border-slate-200 flex flex-wrap gap-1">
                {Object.values(ShiftPattern).map((pattern) => (
                  <button key={pattern} onClick={() => updateShiftStructure(WorkType.SHIFT, pattern)} className={`flex-1 min-w-[100px] py-2 text-xs font-bold rounded-lg transition-all ${schedule.shiftPattern === pattern ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-200'}`}>
                    {pattern.split(' (')[0]}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">토요일 휴무 유형</h4>
                    <p className="text-[10px] text-slate-500">{isPartTime ? '단시간은 무급이 기본입니다.' : '토요일 유급 인정 시간'}</p>
                  </div>
                  <div className="flex bg-white p-1 rounded-lg border border-slate-200">
                    <button 
                      onClick={() => handleFieldChange('saturdayPaidHours', 0)} 
                      className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${schedule.saturdayPaidHours === 0 ? 'bg-slate-800 text-white' : 'text-slate-500'}`}
                    >
                      무급
                    </button>
                    <button 
                      disabled={isPartTime}
                      onClick={() => !isPartTime && handleFieldChange('saturdayPaidHours', schedule.saturdayPaidHours > 0 ? schedule.saturdayPaidHours : 4)} 
                      className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${schedule.saturdayPaidHours > 0 ? 'bg-blue-600 text-white' : 'text-slate-500'} ${isPartTime ? 'opacity-30 cursor-not-allowed' : ''}`}
                    >
                      유급
                    </button>
                  </div>
                </div>
                
                {schedule.saturdayPaidHours > 0 && !isPartTime && (
                  <div className="flex items-center justify-end space-x-2 pt-1 border-t border-slate-200/50">
                    <span className="text-[10px] font-bold text-slate-400 mr-2">시간 선택:</span>
                    <button 
                      onClick={() => handleFieldChange('saturdayPaidHours', 4)} 
                      className={`px-2 py-1 text-[10px] font-bold rounded border transition-all ${schedule.saturdayPaidHours === 4 ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-white border-slate-200 text-slate-400'}`}
                    >
                      4시간
                    </button>
                    <button 
                      onClick={() => handleFieldChange('saturdayPaidHours', 8)} 
                      className={`px-2 py-1 text-[10px] font-bold rounded border transition-all ${schedule.saturdayPaidHours === 8 ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-white border-slate-200 text-slate-400'}`}
                    >
                      8시간
                    </button>
                  </div>
                )}
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-800">감시·단속적 근로 승인</h4>
                  <p className="text-[10px] text-slate-500">승인 시 연장/휴일 가산 수당 제외</p>
                </div>
                <button 
                  onClick={() => handleFieldChange('isSurveillance', !schedule.isSurveillance)} 
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-300 focus:outline-none p-0.5 ${schedule.isSurveillance ? 'bg-indigo-600' : 'bg-slate-300'}`}
                >
                  <span 
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-300 ease-in-out ${schedule.isSurveillance ? 'translate-x-5' : 'translate-x-0'}`} 
                  />
                </button>
              </div>
            </div>

            <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-blue-900">
                  {isWeekly ? '교대 주기 설정 (주)' : (isShift ? '교대 주기 설정 (일)' : '주당 정기 근무일수')}
                </h4>
                <p className="text-[11px] text-blue-700 opacity-80">
                  {isWeekly ? '순환되는 총 주 수' : (isShift ? '비번 포함 전체 주기' : '통상 출근 일수')}
                </p>
              </div>
              <select 
                disabled={isCycleDaysDisabled}
                className={`w-20 border-2 border-slate-700 bg-slate-800 rounded-lg px-2 py-1.5 text-center text-lg font-bold text-white outline-none transition-all ${isCycleDaysDisabled ? 'opacity-50 cursor-not-allowed border-slate-500' : 'cursor-pointer hover:border-blue-400'}`}
                value={isShift ? schedule.cycleDays : schedule.workDaysPerWeek} 
                onChange={(e) => handleFieldChange(isShift ? 'cycleDays' : 'workDaysPerWeek', Number(e.target.value))}
              >
                {cycleDaysOptions.map(d => (
                  <option key={d} value={d} className="bg-slate-800">
                    {isWeekly ? `${d/7} 주` : `${d} 일`}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-500 px-1 uppercase tracking-wider">
                {isWeekly ? '주차별 근무 시간 설정' : '상세 근무 시간 설정'}
              </h4>
              <div className="grid grid-cols-1 gap-4">
                {schedule.shifts.map((shift) => (
                  <div key={shift.id} className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 space-y-3 transition-all shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                        <span className="font-bold text-sm text-slate-800">{shift.name}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400">출근</label><input type="time" value={shift.startTime} onChange={(e) => handleShiftChange(shift.id, 'startTime', e.target.value)} className="w-full p-2 border-2 border-slate-700 bg-slate-800 rounded-lg text-sm font-bold text-white" /></div>
                      <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400">퇴근</label><input type="time" value={shift.endTime} onChange={(e) => handleShiftChange(shift.id, 'endTime', e.target.value)} className="w-full p-2 border-2 border-slate-700 bg-slate-800 rounded-lg text-sm font-bold text-white" /></div>
                      <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400">주간 휴게 (h)</label><input type="text" placeholder="0" value={breakInputState[`${shift.id}-day`] !== undefined ? breakInputState[`${shift.id}-day`] : (shift.dayBreakMinutes / 60 || "")} onChange={(e) => handleBreakTimeInput(shift.id, 'day', e.target.value)} onBlur={() => setBreakInputState(prev => { const n = {...prev}; delete n[`${shift.id}-day`]; return n; })} className="w-full p-2 border-2 border-slate-700 bg-slate-800 rounded-lg text-sm font-bold text-white" /></div>
                      <div className="space-y-1"><label className="text-[10px] font-bold text-slate-400">야간 휴게 (h)</label><input type="text" placeholder="0" value={breakInputState[`${shift.id}-night`] !== undefined ? breakInputState[`${shift.id}-night`] : (shift.nightBreakMinutes / 60 || "")} onChange={(e) => handleBreakTimeInput(shift.id, 'night', e.target.value)} onBlur={() => setBreakInputState(prev => { const n = {...prev}; delete n[`${shift.id}-night`]; return n; })} className="w-full p-2 border-2 border-slate-700 bg-slate-800 rounded-lg text-sm font-bold text-white" /></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 space-y-3">
                <h4 className="text-sm font-bold text-blue-900">월간 추가 근무 (일)</h4>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1"><label className="text-[10px] font-bold text-blue-600">주간 (Day)</label><select className="w-full border-2 border-slate-700 bg-slate-800 rounded-lg p-2 text-sm font-bold text-white outline-none" value={schedule.additionalDayDays} onChange={(e) => handleFieldChange('additionalDayDays', Number(e.target.value))}>{[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15].map(d => <option key={d} value={d} className="bg-slate-800">{d} 일</option>)}</select></div>
                  <div className="space-y-1"><label className="text-[10px] font-bold text-indigo-600">야간 (Night)</label><select className="w-full border-2 border-slate-700 bg-slate-800 rounded-lg p-2 text-sm font-bold text-white outline-none" value={schedule.additionalNightDays} onChange={(e) => handleFieldChange('additionalNightDays', Number(e.target.value))}>{[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15].map(d => <option key={d} value={d} className="bg-slate-800">{d} 일</option>)}</select></div>
                </div>
                <p className="text-[10px] text-indigo-600 font-bold">
                  {isEveryOther ? "※ 격일제: 추가 야간근무 시 해당 조의 야간시간을 100% 반영합니다." : "※ 야간 추가 시 해당 조의 실제 근로 및 야간시간을 정밀 반영합니다."}
                </p>
              </div>
              <div className="bg-rose-50/50 p-4 rounded-xl border border-rose-100 space-y-3">
                <h4 className="text-sm font-bold text-rose-900">월간 추가 휴무 (일)</h4>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1"><label className="text-[10px] font-bold text-rose-600">주간 (Day)</label><select className="w-full border-2 border-slate-700 bg-slate-800 rounded-lg p-2 text-sm font-bold text-white outline-none" value={schedule.monthlyOffDayDays} onChange={(e) => handleFieldChange('monthlyOffDayDays', Number(e.target.value))}>{[0,1,2,3,4,5,6,7,8,9,10].map(d => <option key={d} value={d} className="bg-slate-800">{d} 일</option>)}</select></div>
                  <div className="space-y-1"><label className="text-[10px] font-bold text-pink-600">야간 (Night)</label><select className="w-full border-2 border-slate-700 bg-slate-800 rounded-lg p-2 text-sm font-bold text-white outline-none" value={schedule.monthlyOffNightDays} onChange={(e) => handleFieldChange('monthlyOffNightDays', Number(e.target.value))}>{[0,1,2,3,4,5,6,7,8,9,10].map(d => <option key={d} value={d} className="bg-slate-800">{d} 일</option>)}</select></div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
              <div className="space-y-1"><label className="text-xs font-bold text-slate-500">시급 (원)</label><input type="text" value={formatComma(schedule.hourlyWage)} onChange={(e) => handleFieldChange('hourlyWage', parseComma(e.target.value))} className="w-full p-3 border-2 border-slate-700 bg-slate-800 rounded-xl text-lg font-mono font-bold text-right text-white" /></div>
              <div className="space-y-1"><label className="text-xs font-bold text-slate-500">통상수당 (원)</label><input type="text" value={formatComma(schedule.fixedAllowance)} onChange={(e) => handleFieldChange('fixedAllowance', parseComma(e.target.value))} className="w-full p-3 border-2 border-slate-700 bg-slate-800 rounded-xl text-lg font-mono font-bold text-right text-white placeholder-slate-500" placeholder="월 고정 수당" /></div>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="text-sm font-bold text-slate-800 mb-4 border-b pb-2 flex justify-between items-center">근로시간 상세 분석 <span className="text-[10px] text-blue-600 font-bold">주/야 추가 및 휴게 정밀 반영됨</span></h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center px-1"><span className="text-sm font-medium text-slate-600">월 소정근로시간 (주휴 포함)</span><div className="text-right"><span className="text-xl font-mono font-bold text-slate-900">{calculate.monthlyBaseHours}</span><span className="text-sm ml-1 text-slate-500">시간</span></div></div>
            <div className="flex justify-between items-center px-1 border-t border-slate-50 pt-2"><span className="text-xs font-medium text-slate-500">유급 주휴시간 (월 평균)</span><span className="text-sm font-mono font-bold text-blue-600">{calculate.monthlyHolidayHours}시간</span></div>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-50">
              <div className="bg-slate-50 p-2 rounded-lg text-center border border-slate-100"><span className="block text-[10px] font-bold text-slate-400 mb-1">통상임금</span><span className="text-[12px] font-mono font-bold text-indigo-600">{formatMoney(calculate.hourlyOrdinaryWage)}원</span></div>
              <div className="bg-slate-50 p-2 rounded-lg text-center border border-slate-100">
                <span className="block text-[10px] font-bold text-slate-400 mb-1">월 연장근로</span>
                <span className="text-[12px] font-mono font-bold text-red-500">{calculate.monthlyOvertimeHours}시간</span>
                <span className="block text-[8px] text-slate-400 mt-0.5">({calculate.rawMonthlyOvertime?.toFixed(2)}h)</span>
              </div>
              <div className="bg-slate-50 p-2 rounded-lg text-center border border-slate-100">
                <span className="block text-[10px] font-bold text-slate-400 mb-1">월 야간근로</span>
                <span className="text-[12px] font-mono font-bold text-purple-600">{calculate.monthlyNightHours}시간</span>
                <span className="block text-[8px] text-slate-400 mt-0.5">({calculate.rawMonthlyNight?.toFixed(2)}h)</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-xl border-2 border-blue-100 relative overflow-hidden transition-all">
          <h2 className="text-sm font-bold text-slate-500 mb-1">예상 월 급여 (세전)</h2>
          <div className="flex items-baseline space-x-1"><span className="text-4xl font-black text-blue-700 tracking-tighter">{formatMoney(calculate.totalSalary)}</span><span className="text-xl font-bold text-slate-400">원</span></div>
          <div className="mt-6 space-y-2 text-sm border-t border-slate-100 pt-4">
            <div className="flex justify-between items-center"><span className="text-slate-500 flex items-center"><span className="w-1.5 h-1.5 rounded-full bg-blue-500 mr-2"></span>기본급 (주휴포함)</span><span className="font-mono font-bold text-slate-700">{formatMoney(calculate.basePay)}원</span></div>
            {calculate.fixedAllowance > 0 && <div className="flex justify-between items-center"><span className="text-slate-500 flex items-center"><span className="w-1.5 h-1.5 rounded-full bg-blue-300 mr-2"></span>통상수당</span><span className="font-mono font-bold text-slate-700">{formatMoney(calculate.fixedAllowance)}원</span></div>}
            {calculate.overtimeAllowance > 0 && <div className="flex justify-between items-center"><span className="text-slate-500 flex items-center"><span className="w-1.5 h-1.5 rounded-full bg-red-400 mr-2"></span>연장수당 (가산)</span><span className="font-mono font-bold text-red-500">{formatMoney(calculate.overtimeAllowance)}원</span></div>}
            {calculate.nightAllowance > 0 && <div className="flex justify-between items-center"><span className="text-slate-500 flex items-center"><span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mr-2"></span>야간수당 (가산)</span><span className="font-mono font-bold text-indigo-500">{formatMoney(calculate.nightAllowance)}원</span></div>}
          </div>
          {calculate.validationErrors.length > 0 && (
            <div className="mt-6 p-3 bg-orange-50 rounded-xl border border-orange-100 animate-blink">
              <h4 className="text-[11px] font-bold text-orange-700 mb-1 flex items-center">주의가 필요한 노무 리포트</h4>
              <ul className="space-y-1">{calculate.validationErrors.map((err, idx) => <li key={idx} className="text-[10px] text-slate-600 flex items-start"><span className="text-orange-500 mr-1.5">•</span>{err}</li>)}</ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Calculator;
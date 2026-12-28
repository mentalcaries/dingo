import type { NisClassId, NisClassRow } from '../types';

// Use the published monthly bands directly; weekly conversion changes boundary classes.
export const row = (
  classId: NisClassId,
  weeklyMin: number,
  weeklyMax: number | null,
  monthlyMin: number,
  monthlyMax: number | null,
  assumedWeekly: number,
  employeeWeekly: number,
  employerWeekly: number,
  totalWeekly: number,
  classZWeekly: number,
): NisClassRow => ({
  classId,
  weeklyEarningsMinCents: Math.round(weeklyMin * 100),
  weeklyEarningsMaxCents: weeklyMax === null ? null : Math.round(weeklyMax * 100),
  monthlyEarningsMinCents: Math.round(monthlyMin * 100),
  monthlyEarningsMaxCents: monthlyMax === null ? null : Math.round(monthlyMax * 100),
  assumedAverageWeeklyEarningsCents: Math.round(assumedWeekly * 100),
  employeeWeeklyCents: Math.round(employeeWeekly * 100),
  employerWeeklyCents: Math.round(employerWeekly * 100),
  totalWeeklyCents: Math.round(totalWeekly * 100),
  classZWeeklyCents: Math.round(classZWeekly * 100),
});

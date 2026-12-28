import type { DateOnly, Period } from './types';

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export const SUPPORTED_START = { year: 2026, month: 1 } as const;
export const SUPPORTED_END = { year: 2027, month: 12 } as const;

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_MS = 24 * 60 * 60 * 1000;

export function parseDateOnly(date: DateOnly): { year: number; month: number; day: number } | null {
  const m = DATE_RE.exec(date);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

export function isValidDateOnly(date: string): boolean {
  return parseDateOnly(date) !== null;
}

export function makeDateOnly(year: number, month: number, day: number): DateOnly {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function dateToUtcMs(date: DateOnly): number {
  const p = parseDateOnly(date);
  if (!p) return Number.NaN;
  return Date.UTC(p.year, p.month - 1, p.day);
}

export function utcMsToDateOnly(ms: number): DateOnly {
  const d = new Date(ms);
  return makeDateOnly(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

export function addDays(date: DateOnly, days: number): DateOnly {
  const ms = dateToUtcMs(date);
  if (Number.isNaN(ms)) return date;
  return utcMsToDateOnly(ms + days * DAY_MS);
}

export function mondaysInMonth(year: number, month: number): DateOnly[] {
  const total = daysInMonth(year, month);
  const out: DateOnly[] = [];
  for (let day = 1; day <= total; day++) {
    const d = new Date(Date.UTC(year, month - 1, day));
    if (d.getUTCDay() === 1) out.push(makeDateOnly(year, month, day));
  }
  return out;
}

export function mondayCount(year: number, month: number): number {
  return mondaysInMonth(year, month).length;
}

/**
 * Contribution week boundaries for a Monday: the NIS week runs from the preceding
 * Sunday to the following Saturday (midnight Sunday to midnight next Sunday).
 */
export function weekBoundsForMonday(monday: DateOnly): { start: DateOnly; end: DateOnly } {
  return { start: addDays(monday, -1), end: addDays(monday, 5) };
}

export function weekOverlapsEmployment(monday: DateOnly, startDate?: DateOnly, endDate?: DateOnly): boolean {
  const week = weekBoundsForMonday(monday);
  if (startDate && week.end < startDate) return false;
  if (endDate && week.start > endDate) return false;
  return true;
}

export function ageOnDate(dateOfBirth: DateOnly, onDate: DateOnly): number {
  const dob = parseDateOnly(dateOfBirth);
  const on = parseDateOnly(onDate);
  if (!dob || !on) return 0;
  let age = on.year - dob.year;
  if (on.month < dob.month || (on.month === dob.month && on.day < dob.day)) age -= 1;
  return Math.max(0, age);
}

export function isClassZAge(age: number, inReceiptOfRetirementBenefit: boolean): boolean {
  if (age < 16 || age >= 65) return true;
  if (age >= 60 && inReceiptOfRetirementBenefit) return true;
  return false;
}

export function isHealthSurchargeAgeExempt(age: number): boolean {
  return age < 16 || age >= 60;
}

export function periodStartDate(year: number, month: number): DateOnly {
  return makeDateOnly(year, month, 1);
}

export function periodEndDate(year: number, month: number): DateOnly {
  return makeDateOnly(year, month, daysInMonth(year, month));
}

export function formatPeriodChip(year: number, month: number): string {
  return `${MONTH_SHORT[month - 1] ?? ''} ${year}`;
}

export function formatMondayShort(date: DateOnly): string {
  const p = parseDateOnly(date);
  if (!p) return date;
  return `${MONTH_SHORT[p.month - 1]} ${p.day}`;
}

export function nextPeriod(period: Period, delta: 1 | -1 = 1): Period {
  let month = period.month + delta;
  let year = period.year;
  if (month > 12) {
    month = 1;
    year += 1;
  } else if (month < 1) {
    month = 12;
    year -= 1;
  }
  return { year, month };
}

export function isSupportedPeriod(period: Period): boolean {
  if (period.month < 1 || period.month > 12) return false;
  if (period.year < SUPPORTED_START.year || period.year > SUPPORTED_END.year) return false;
  if (period.year === SUPPORTED_START.year && period.month < SUPPORTED_START.month) return false;
  if (period.year === SUPPORTED_END.year && period.month > SUPPORTED_END.month) return false;
  return true;
}

export function todayInPortOfSpain(now: Date = new Date()): DateOnly {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Port_of_Spain',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return makeDateOnly(Number(get('year')), Number(get('month')), Number(get('day')));
}

export function currentPeriodInPortOfSpain(now: Date = new Date()): Period {
  const date = todayInPortOfSpain(now);
  const p = parseDateOnly(date);
  return p ? { year: p.year, month: p.month } : { year: 2026, month: 1 };
}

export function daysBetween(a: DateOnly, b: DateOnly): number {
  const msA = dateToUtcMs(a);
  const msB = dateToUtcMs(b);
  if (Number.isNaN(msA) || Number.isNaN(msB)) return 0;
  return Math.round((msB - msA) / DAY_MS);
}

export function computePaidDays(params: {
  year: number;
  month: number;
  startDate?: DateOnly;
  endDate?: DateOnly;
  unpaidDays: number;
}): { daysInMonth: number; paidDays: number; daysBeforeStart: number; daysAfterEnd: number } {
  const { year, month } = params;
  const total = daysInMonth(year, month);
  const monthStart = periodStartDate(year, month);
  const monthEnd = periodEndDate(year, month);
  let daysBeforeStart = 0;
  let daysAfterEnd = 0;

  if (params.startDate && params.startDate > monthStart) {
    if (params.startDate > monthEnd) {
      return { daysInMonth: total, paidDays: 0, daysBeforeStart: total, daysAfterEnd: 0 };
    }
    const p = parseDateOnly(params.startDate);
    daysBeforeStart = p ? Math.min(total, p.day - 1) : 0;
  }
  if (params.endDate && params.endDate < monthEnd) {
    if (params.endDate < monthStart) {
      return { daysInMonth: total, paidDays: 0, daysBeforeStart: 0, daysAfterEnd: total };
    }
    const p = parseDateOnly(params.endDate);
    daysAfterEnd = p ? Math.min(total, total - p.day) : 0;
  }
  const unpaid = Math.min(Math.max(0, Math.round(params.unpaidDays || 0)), total);
  const paidDays = Math.max(0, total - daysBeforeStart - daysAfterEnd - unpaid);
  return { daysInMonth: total, paidDays, daysBeforeStart, daysAfterEnd };
}

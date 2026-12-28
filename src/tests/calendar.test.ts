import { describe, expect, it } from 'vitest';
import {
  daysInMonth,
  mondaysInMonth,
  mondayCount,
  ageOnDate,
  weekBoundsForMonday,
  weekOverlapsEmployment,
  daysBetween,
  addDays,
  isSupportedPeriod,
  formatMondayShort,
} from '@/domain/calendar';
import { formatTTD, parseTTDMoney, roundRational, pdfFilename } from '@/domain/money';

describe('Monday calendar (UTC)', () => {
  it('counts 4 Mondays in Feb 2026 and 5 in Mar 2026', () => {
    expect(mondaysInMonth(2026, 2)).toEqual(['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23']);
    expect(mondaysInMonth(2026, 3)).toEqual([
      '2026-03-02',
      '2026-03-09',
      '2026-03-16',
      '2026-03-23',
      '2026-03-30',
    ]);
  });

  it('counts 2026 and 2027 annual Mondays as 52 with expected 5-Monday months', () => {
    for (const year of [2026, 2027]) {
      const total = Array.from({ length: 12 }, (_, i) => mondayCount(year, i + 1)).reduce((a, b) => a + b, 0);
      expect(total).toBe(52);
    }
    const five2026 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((m) => mondayCount(2026, m) === 5);
    const five2027 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((m) => mondayCount(2027, m) === 5);
    expect(five2026).toEqual([3, 6, 8, 11]);
    expect(five2027).toEqual([3, 5, 8, 11]);
  });

  it('handles leap years and month lengths', () => {
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2026, 12)).toBe(31);
    expect(mondaysInMonth(2027, 2)).toEqual(['2027-02-01', '2027-02-08', '2027-02-15', '2027-02-22']);
  });

  it('computes week overlap and date arithmetic', () => {
    expect(weekBoundsForMonday('2026-02-16')).toEqual({ start: '2026-02-15', end: '2026-02-21' });
    expect(weekOverlapsEmployment('2026-02-16', '2026-02-18')).toBe(true);
    expect(weekOverlapsEmployment('2026-02-09', '2026-02-18')).toBe(false);
    expect(weekOverlapsEmployment('2026-02-16', undefined, '2026-02-15')).toBe(true);
    expect(weekOverlapsEmployment('2026-02-09', undefined, '2026-02-07')).toBe(false);
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(daysBetween('2026-02-01', '2026-02-28')).toBe(27);
  });

  it('computes whole-year ages including birthday days', () => {
    expect(ageOnDate('2010-02-15', '2026-02-02')).toBe(15);
    expect(ageOnDate('2010-02-15', '2026-02-16')).toBe(16);
    expect(ageOnDate('1966-02-10', '2026-02-09')).toBe(59);
    expect(ageOnDate('1966-02-10', '2026-02-16')).toBe(60);
    expect(ageOnDate('1959-11-05', '2026-02-23')).toBe(66);
  });

  it('formats Monday labels and checks supported range', () => {
    expect(formatMondayShort('2026-11-02')).toBe('Nov 2');
    expect(isSupportedPeriod({ year: 2026, month: 1 })).toBe(true);
    expect(isSupportedPeriod({ year: 2027, month: 12 })).toBe(true);
    expect(isSupportedPeriod({ year: 2025, month: 12 })).toBe(false);
    expect(isSupportedPeriod({ year: 2028, month: 1 })).toBe(false);
  });
});

describe('Money rounding and formatting', () => {
  it('formats TT dollars exactly', () => {
    expect(formatTTD(1250000)).toBe('TT$ 12,500.00');
    expect(formatTTD(-123450)).toBe('-TT$ 1,234.50');
    expect(formatTTD(0)).toBe('TT$ 0.00');
    expect(formatTTD(-0)).toBe('TT$ 0.00');
    expect(formatTTD(5)).toBe('TT$ 0.05');
    expect(formatTTD(100000000)).toBe('TT$ 1,000,000.00');
  });

  it('rounds half away from zero using integer rationals', () => {
    expect(roundRational(1n, 2n)).toBe(1);
    expect(roundRational(-1n, 2n)).toBe(-1);
    expect(roundRational(3000000n * 13n, 28n)).toBe(1392857);
    expect(roundRational(600000n * 18n, 28n)).toBe(385714);
    expect(roundRational(420880n, 12n)).toBe(35073);
    expect(roundRational(2995755n, 12n)).toBe(249646);
    expect(roundRational(200446n, 12n)).toBe(16704);
  });

  it('parses money inputs strictly', () => {
    expect(parseTTDMoney('12,500.00')).toEqual({ ok: true, cents: 1250000 });
    expect(parseTTDMoney('TT$ 1,234.5')).toEqual({ ok: true, cents: 123450 });
    expect(parseTTDMoney('0.05')).toEqual({ ok: true, cents: 5 });
    expect(parseTTDMoney('')).toMatchObject({ ok: false });
    expect(parseTTDMoney('-5')).toMatchObject({ ok: false });
    expect(parseTTDMoney('1e3')).toMatchObject({ ok: false });
    expect(parseTTDMoney('12,34')).toMatchObject({ ok: false });
    expect(parseTTDMoney('1.234')).toMatchObject({ ok: false });
  });

  it('builds safe PDF filenames', () => {
    expect(pdfFilename(2026, 3, 'E-0001')).toBe('Payslip_2026-03_E-0001.pdf');
    expect(pdfFilename(2026, 3, '../A B/')).toBe('Payslip_2026-03_A-B.pdf');
  });
});

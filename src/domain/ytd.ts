import type { Calculation, PayslipSnapshot, Ytd } from './types';
import { EMPTY_YTD } from './types';
import { calculationToYtd, sumYtd } from './payroll';
import { parseDateOnly } from './calendar';

export interface PriorYtdResult {
  prior: Required<Ytd>;
  priorMonths: number;
  priorPoolPaidCents: number;
  expectedPriorMonths: number;
  missingMonths: number[];
}

export function expectedEmployedMonths(year: number, beforeMonth: number, startDate?: string, endDate?: string): number[] {
  const months: number[] = [];
  for (let m = 1; m < beforeMonth; m++) {
    if (startDate) {
      const p = parseDateOnly(startDate);
      if (p) {
        if (p.year > year) continue;
        if (p.year === year && p.month > m) continue;
      }
    }
    if (endDate) {
      const p = parseDateOnly(endDate);
      if (p) {
        if (p.year < year) continue;
        if (p.year === year && p.month < m) continue;
      }
    }
    months.push(m);
  }
  return months;
}

export function derivePriorYtd(
  payslips: readonly PayslipSnapshot[],
  employeeId: string,
  taxYear: number,
  beforeMonth: number,
  startDate?: string,
  endDate?: string,
): PriorYtdResult {
  const relevant = payslips
    .filter((p) => p.employeeId === employeeId && p.taxYear === taxYear && p.month < beforeMonth)
    .sort((a, b) => a.month - b.month);
  const rows = relevant.map((p) => calculationToYtd(p.result));
  const prior: Required<Ytd> = rows.length ? sumYtd(rows) : { ...EMPTY_YTD };
  const recordedMonths = new Set(relevant.map((p) => p.month));
  const expected = expectedEmployedMonths(taxYear, beforeMonth, startDate, endDate);
  const missingMonths = expected.filter((m) => !recordedMonths.has(m));
  const priorPoolPaidCents = relevant.reduce((sum, p) => sum + p.result.preTaxDeductionsCents, 0);
  return {
    prior,
    priorMonths: relevant.length,
    priorPoolPaidCents,
    expectedPriorMonths: expected.length,
    missingMonths,
  };
}

export interface YtdTotals extends Required<Ytd> {
  throughMonth: number;
  partial: boolean;
  coverageMonths: number[];
}

export function computeYearToDate(
  payslips: readonly PayslipSnapshot[],
  employeeId: string,
  taxYear: number,
  throughMonth: number,
  startDate?: string,
): YtdTotals {
  const relevant = payslips
    .filter((p) => p.employeeId === employeeId && p.taxYear === taxYear && p.month <= throughMonth)
    .sort((a, b) => a.month - b.month);
  const rows = relevant.map((p) => calculationToYtd(p.result));
  const totals: Required<Ytd> = rows.length ? sumYtd(rows) : { ...EMPTY_YTD };
  const coverageMonths = relevant.map((p) => p.month);
  const expected = expectedEmployedMonths(taxYear, throughMonth + 1, startDate);
  const partial = expected.some((m) => !coverageMonths.includes(m));
  return { ...totals, throughMonth, partial, coverageMonths };
}

export interface YtdAtIssue {
  ytd: Ytd;
  partialCoverage: boolean;
}

export function computeYtdAtIssue(params: {
  prior: Ytd;
  current: Calculation;
  expectedMissingMonths: readonly number[];
}): YtdAtIssue {
  const combined = sumYtd([params.prior, calculationToYtd(params.current)]);
  return { ytd: combined, partialCoverage: params.expectedMissingMonths.length > 0 };
}

export function remittanceTotalsForMonth(payslips: readonly PayslipSnapshot[]): {
  nisEmployeeCents: number;
  nisEmployerCents: number;
  classZEmployerCents: number;
  hsCents: number;
  payeCents: number;
  nibttTotalCents: number;
  irdTotalCents: number;
} {
  let nisEmployeeCents = 0;
  let nisEmployerCents = 0;
  let classZEmployerCents = 0;
  let hsCents = 0;
  let payeCents = 0;
  for (const p of payslips) {
    nisEmployeeCents += p.result.nisEmployeeCents;
    nisEmployerCents += p.result.nisEmployerCents;
    classZEmployerCents += p.result.classZEmployerCents;
    hsCents += p.result.healthSurchargeCents;
    payeCents += p.result.payeCents;
  }
  return {
    nisEmployeeCents,
    nisEmployerCents,
    classZEmployerCents,
    hsCents,
    payeCents,
    nibttTotalCents: nisEmployeeCents + nisEmployerCents,
    irdTotalCents: hsCents + payeCents,
  };
}

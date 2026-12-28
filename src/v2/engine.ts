import type { AppSettings, BrandAsset } from '@/domain/schemas';
import { CONVENTION_VERSION, getRateTableForPeriod } from '@/domain/rates/schedules';
import { calculatePayroll } from '@/domain/payroll';
import { derivePriorYtd, type PriorYtdResult } from '@/domain/ytd';
import type {
  Calculation,
  Draft,
  Employee,
  Period,
  PayslipSnapshot,
  Policy,
  RateTable,
} from '@/domain/types';
import {
  SUPPORTED_END,
  SUPPORTED_START,
  currentPeriodInPortOfSpain,
  isSupportedPeriod,
  periodEndDate,
  periodStartDate,
} from '@/domain/calendar';
import { makeId } from '@/domain/earnings';

export function draftKeyFor(employeeId: string, taxYear: number, month: number): string {
  return `${employeeId}_${taxYear}_${month}`;
}

export function policyFromSettings(settings: AppSettings): Policy {
  return {
    payeMethod: settings.payeMethod,
    belowFloorHS: settings.belowFloorHS,
    conventionVersion: CONVENTION_VERSION,
  };
}

export function createDraftForPeriod(
  employee: Employee,
  taxYear: number,
  month: number,
  isOneOff = false,
): Draft {
  const key = draftKeyFor(employee.id, taxYear, month);
  const pay = payForPeriod(employee, { year: taxYear, month });
  return {
    id: `draft_${key}`,
    draftKey: key,
    employeeId: employee.id,
    taxYear,
    month,
    identity: employee,
    isOneOff,
    payDate: periodEndDate(taxYear, month),
    baseSalaryCents: pay.baseSalaryCents,
    unpaidDays: 0,
    additions: pay.defaultAllowances.map((a) => ({ ...a, id: makeId('earn') })),
    deductions: pay.defaultDeductions.map((d) => ({ ...d, id: makeId('ded') })),
    td1Reliefs: { ...employee.td1Reliefs },
    revision: 1,
    updatedAt: new Date().toISOString(),
  };
}

export interface DraftCalculation {
  result: Calculation;
  prior: PriorYtdResult;
  rates: RateTable;
  policy: Policy;
}

export function calculateDraftPayroll(
  draft: Draft,
  payslips: readonly PayslipSnapshot[],
  settings: AppSettings,
): DraftCalculation {
  const rates = getRateTableForPeriod(draft.taxYear, draft.month);
  if (!rates) throw new Error('This pay period is unavailable.');
  const policy = policyFromSettings(settings);
  const prior = derivePriorYtd(
    payslips,
    draft.employeeId,
    draft.taxYear,
    draft.month,
    draft.identity.startDate,
    draft.identity.endDate,
  );
  const result = calculatePayroll({
    employee: {
      dateOfBirth: draft.identity.dateOfBirth,
      startDate: draft.identity.startDate,
      endDate: draft.identity.endDate,
      inReceiptOfRetirementBenefit: draft.identity.inReceiptOfRetirementBenefit,
      hsExemptPensionOnly: draft.identity.hsExemptPensionOnly,
      hsExemptNibttBenefit: draft.identity.hsExemptNibttBenefit,
    },
    year: draft.taxYear,
    month: draft.month,
    payDate: draft.payDate,
    baseSalaryCents: draft.baseSalaryCents,
    unpaidDays: draft.unpaidDays,
    additions: draft.additions,
    deductions: draft.deductions,
    td1: draft.td1Reliefs,
    policy,
    rates,
    prior: prior.prior,
    priorPoolPaidCents: prior.priorPoolPaidCents,
    priorMonths: prior.priorMonths,
  });
  return { result, prior, rates, policy };
}

export type EmployeePeriodStatus = 'saved' | 'pending';

export function employeePeriodStatus(
  employeeId: string,
  year: number,
  month: number,
  payslips: readonly PayslipSnapshot[],
): EmployeePeriodStatus {
  return payslips.some(
    (p) => p.employeeId === employeeId && p.taxYear === year && p.month === month,
  )
    ? 'saved'
    : 'pending';
}

export function logoDataUrlFor(
  assets: readonly BrandAsset[],
  logoAssetId: string | null | undefined,
): string | undefined {
  if (!logoAssetId) return undefined;
  return assets.find((a) => a.id === logoAssetId)?.dataUrl;
}

export function comparePeriods(a: { year: number; month: number }, b: { year: number; month: number }): number {
  if (a.year !== b.year) return a.year - b.year;
  return a.month - b.month;
}

export function currentMaxPeriod(now: Date = new Date()): Period {
  const current = currentPeriodInPortOfSpain(now);
  if (comparePeriods(current, SUPPORTED_END) > 0) return { ...SUPPORTED_END };
  if (comparePeriods(current, SUPPORTED_START) < 0) return { ...SUPPORTED_START };
  return current;
}

export function isSelectablePayPeriod(period: { year: number; month: number }, now: Date = new Date()): boolean {
  return isSupportedPeriod(period) && comparePeriods(period, currentMaxPeriod(now)) <= 0;
}

export function isEmployeeEligibleForPeriod(
  employee: Pick<Employee, 'startDate' | 'endDate'>,
  period: { year: number; month: number },
): boolean {
  if (!isSupportedPeriod(period)) return false;
  const start = periodStartDate(period.year, period.month);
  const end = periodEndDate(period.year, period.month);
  if (employee.startDate > end) return false;
  if (employee.endDate && employee.endDate < start) return false;
  return true;
}

/** Employees counted for a period; history-only one-off workers count only in months they have a slip or draft. */
export function eligibleEmployeesForPeriod(
  employees: readonly Employee[],
  payslips: readonly PayslipSnapshot[],
  drafts: readonly Draft[],
  period: { year: number; month: number },
): Employee[] {
  return employees.filter((employee) => {
    if (!employee.historyOnly && isEmployeeEligibleForPeriod(employee, period)) return true;
    if (payslips.some(
      (p) => p.employeeId === employee.id && p.taxYear === period.year && p.month === period.month,
    )) return true;
    return Boolean(employee.historyOnly) && drafts.some(
      (d) => d.employeeId === employee.id && d.taxYear === period.year && d.month === period.month,
    );
  });
}

type PayDefaults = Pick<Employee, 'baseSalaryCents' | 'defaultAllowances' | 'defaultDeductions'>;

export function payForPeriod(employee: Employee, period: Period): PayDefaults {
  return employee.paySchedule?.find((entry) => comparePeriods(entry, period) <= 0) ?? employee;
}

export function schedulePay(employee: Employee, updated: Employee, period: Period): Employee {
  const entry = ({ baseSalaryCents, defaultAllowances, defaultDeductions }: PayDefaults, from: Period) =>
    ({ year: from.year, month: from.month, baseSalaryCents, defaultAllowances, defaultDeductions });
  const previous = employee.paySchedule ?? [entry(employee, { year: 2000, month: 1 })];
  const paySchedule = [...previous.filter((p) => comparePeriods(p, period) !== 0), entry(updated, period)]
    .sort((a, b) => comparePeriods(b, a));
  const { baseSalaryCents, defaultAllowances, defaultDeductions } = paySchedule[0];
  return { ...updated, baseSalaryCents, defaultAllowances, defaultDeductions, paySchedule };
}

export function sameEarning(a: Draft['additions'][number], b: Draft['additions'][number]): boolean {
  return (
    a.label === b.label &&
    a.amountCents === b.amountCents &&
    a.recurring === b.recurring &&
    a.isCash === b.isCash &&
    a.treatment === b.treatment &&
    a.payeTaxable === b.payeTaxable &&
    a.nisInsurable === b.nisInsurable &&
    a.hscEmolument === b.hscEmolument &&
    (a.reason ?? '') === (b.reason ?? '') &&
    a.approval?.date === b.approval?.date &&
    a.approval?.ref === b.approval?.ref &&
    a.approval?.eligibleCents === b.approval?.eligibleCents
  );
}

export function sameDeduction(a: Draft['deductions'][number], b: Draft['deductions'][number]): boolean {
  return (
    a.label === b.label &&
    a.amountCents === b.amountCents &&
    a.recurring === b.recurring &&
    a.authorized === b.authorized &&
    a.kind === b.kind &&
    (a.note ?? '') === (b.note ?? '')
  );
}

export function draftDiffersFromDefaults(draft: Draft, employee: Employee): boolean {
  const pay = payForPeriod(employee, { year: draft.taxYear, month: draft.month });
  if (draft.baseSalaryCents !== pay.baseSalaryCents) return true;
  if (draft.unpaidDays !== 0) return true;
  if (draft.additions.length !== pay.defaultAllowances.length) return true;
  for (let i = 0; i < draft.additions.length; i++) {
    if (!sameEarning(draft.additions[i], pay.defaultAllowances[i])) return true;
  }
  if (draft.deductions.length !== pay.defaultDeductions.length) return true;
  for (let i = 0; i < draft.deductions.length; i++) {
    if (!sameDeduction(draft.deductions[i], pay.defaultDeductions[i])) return true;
  }
  const keys = Object.keys(employee.td1Reliefs) as (keyof Employee['td1Reliefs'])[];
  for (const key of keys) {
    if (draft.td1Reliefs[key] !== employee.td1Reliefs[key]) return true;
  }
  return false;
}


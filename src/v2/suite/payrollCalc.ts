import { isValidDateOnly, periodEndDate } from '@/domain/calendar';
import { calculatePayroll } from '@/domain/payroll';
import { CONVENTION_VERSION, getRateTableForPeriod } from '@/domain/rates/schedules';
import { EMPTY_TD1, EMPTY_YTD, type Calculation, type Period, type Policy } from '@/domain/types';
import type { SuiteStaffRow } from './types';

export interface SuiteEmployeePayrollOutcome {
  error: string | null;
  result: Calculation | null;
  estimate: Calculation | null;
}

export function computeSuiteEmployeePayroll(
  row: SuiteStaffRow,
  period: Period,
  opts?: { payDateIncomplete?: boolean; dobIncomplete?: boolean },
): SuiteEmployeePayrollOutcome {
  const payDate = row.payDate?.trim() ?? '';
  const dateOfBirth = row.dateOfBirth?.trim() ?? '';
  const startDate = row.startDate?.trim() ?? '';
  const endDate = row.endDate?.trim() ?? '';

  const hasPayDate = payDate !== '';
  const hasDob = dateOfBirth !== '';
  const hasStartDate = startDate !== '';
  const hasEndDate = endDate !== '';

  const payDateInvalid = Boolean(opts?.payDateIncomplete) || (hasPayDate && !isValidDateOnly(payDate));
  const dobInvalid = Boolean(opts?.dobIncomplete) || (hasDob && !isValidDateOnly(dateOfBirth));
  const startInvalid = hasStartDate && !isValidDateOnly(startDate);
  const endInvalid = hasEndDate && !isValidDateOnly(endDate);
  const datesOrderInvalid =
    hasDob && hasStartDate && !dobInvalid && !startInvalid && dateOfBirth >= startDate;
  const rangeOrderInvalid =
    hasStartDate && hasEndDate && !startInvalid && !endInvalid && endDate < startDate;

  const dateError = payDateInvalid
    ? 'Enter a valid pay date (DD/MM/YYYY) or leave it blank.'
    : dobInvalid
      ? 'Enter a valid date of birth (DD/MM/YYYY) or leave it blank.'
      : datesOrderInvalid
        ? 'Date of birth must be before the start date.'
        : rangeOrderInvalid
          ? 'End date must be on or after the start date.'
          : '';

  if (dateError) return { error: dateError, result: null, estimate: null };

  try {
    const rates = getRateTableForPeriod(period.year, period.month);
    if (!rates) {
      return { error: 'This pay period is unavailable.', result: null, estimate: null };
    }

    const policy: Policy = {
      payeMethod: 'annualized',
      belowFloorHS: 'ird',
      conventionVersion: CONVENTION_VERSION,
    };
    const additions = row.additions.map((line) => ({
      ...line,
      label: line.label.trim() || 'Benefit',
    }));
    const deductions = row.deductions.map((line) => ({
      ...line,
      label: line.label.trim() || 'Deduction',
    }));

    const estimate = calculatePayroll({
      employee: {
        ...(hasDob && !dobInvalid ? { dateOfBirth } : {}),
        ...(hasStartDate && !startInvalid ? { startDate } : {}),
        ...(hasEndDate && !endInvalid ? { endDate } : {}),
        inReceiptOfRetirementBenefit: false,
        hsExemptPensionOnly: false,
        hsExemptNibttBenefit: false,
      },
      year: period.year,
      month: period.month,
      payDate: hasPayDate && !payDateInvalid ? payDate : periodEndDate(period.year, period.month),
      baseSalaryCents: row.grossSalaryCents,
      unpaidDays: 0,
      additions,
      deductions,
      td1: { ...EMPTY_TD1 },
      policy,
      rates,
      prior: EMPTY_YTD,
      priorMonths: 0,
      priorPoolPaidCents: 0,
    });

    const result: Calculation =
      row.includePaye || estimate.payeCents === 0
        ? estimate
        : (() => {
            const statutoryDeductionsCents =
              estimate.nisEmployeeCents + estimate.healthSurchargeCents;
            const totalDeductionsCents =
              statutoryDeductionsCents +
              estimate.preTaxDeductionsCents +
              estimate.postTaxDeductionsCents;
            return {
              ...estimate,
              payeCents: 0,
              paye: { ...estimate.paye, payeForPeriodCents: 0 },
              statutoryDeductionsCents,
              totalDeductionsCents,
              netPayCents: Math.round(estimate.grossCashCents - totalDeductionsCents),
            };
          })();

    return { error: null, result, estimate };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'This payslip could not be calculated.',
      result: null,
      estimate: null,
    };
  }
}

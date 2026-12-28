import type { CompanyProfile, Draft, Calculation } from './types';
import {
  computePaidDays,
  daysInMonth,
  isValidDateOnly,
  periodEndDate,
  periodStartDate,
  isSupportedPeriod,
} from './calendar';
import { formatDateDMY, formatTTD } from './money';
import { getRateTableForPeriod } from './rates/schedules';

export type IssueSeverity = 'block' | 'warn';
export interface Issue {
  path: string;
  label: string;
  severity: IssueSeverity;
  message: string;
  code?: string;
}

export type ValidationResult =
  | { ok: true; value: string }
  | { ok: false; error: string; value?: string };

function onlySeparators(value: string): string {
  return value.trim().replace(/[\s-]/g, '');
}

export function validateNisNumber(raw: string): ValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: '' };
  const cleaned = onlySeparators(trimmed);
  if (!/^\d+$/.test(cleaned)) return { ok: false, error: 'NIS number must contain only digits and separators.' };
  if (cleaned.length !== 9) return { ok: false, error: 'NIS number must be 9 digits.' };
  if (!['0', '1'].includes(cleaned[0]) || !['0', '1'].includes(cleaned[2])) {
    return { ok: false, error: 'NIS number first and third digits must be 0 or 1.' };
  }
  return { ok: true, value: cleaned };
}

export function validateBirNumber(raw: string): ValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: '' };
  const cleaned = onlySeparators(trimmed);
  if (!/^\d+$/.test(cleaned)) return { ok: false, error: 'BIR/TIN must contain only digits.' };
  if (cleaned.length !== 7 && cleaned.length !== 10) {
    return { ok: false, error: 'BIR/TIN must be 7 digits (padded) or 10 digits.' };
  }
  if (/^(\d)\1+$/.test(cleaned)) return { ok: false, error: 'BIR/TIN cannot repeat the same digit.' };
  const padded = cleaned.length === 7 ? cleaned.padStart(10, '0') : cleaned;
  if (/^(\d)\1+$/.test(padded)) return { ok: false, error: 'BIR/TIN cannot be all zeros.' };
  return { ok: true, value: padded };
}

export function normalizeBirNumber(raw: string): string {
  const r = validateBirNumber(raw);
  return r.ok ? r.value : raw.trim();
}

export function sameEmployeeIdentifier(a: Draft['identity'], b: Draft['identity']): boolean {
  if (a.id === b.id) return false;
  const number = a.employeeNumber.trim().toUpperCase();
  const nis = onlySeparators(a.nisNumber);
  const bir = normalizeBirNumber(a.birNumber);
  return (!!number && number === b.employeeNumber.trim().toUpperCase()) ||
    (!!nis && nis === onlySeparators(b.nisNumber)) ||
    (!!bir && bir === normalizeBirNumber(b.birNumber));
}

export function validatePayeAccount(raw: string): ValidationResult {
  const trimmed = raw.trim().toUpperCase();
  if (!trimmed) return { ok: true, value: '' };
  if (trimmed.length !== 12 || !trimmed.startsWith('PYE-')) {
    return { ok: false, error: 'PAYE Account Number must be 12 characters starting with PYE- (e.g. PYE-12345678).' };
  }
  if (!/^PYE-[A-Z0-9]{8}$/.test(trimmed)) {
    return { ok: false, error: 'PAYE Account Number uses PYE- followed by 8 letters or digits.' };
  }
  return { ok: true, value: trimmed };
}

export function validateEmail(raw: string): ValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: '' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return { ok: false, error: 'Enter a valid email address.' };
  return { ok: true, value: trimmed };
}

export function validateIssue(params: {
  draft: Draft;
  company: CompanyProfile | null;
  result: Calculation;
  period: { year: number; month: number };
}): Issue[] {
  const { draft, company, result } = params;
  const period = { year: draft.taxYear, month: draft.month };
  const issues: Issue[] = [];
  const add = (severity: IssueSeverity, path: string, label: string, message: string, code?: string) => {
    issues.push({ severity, path, label, message, code });
  };

  if (!company || !company.legalName.trim()) {
    add('block', 'company.legalName', 'Company profile', 'Add the company legal name before issuing.', 'company_legal_name');
  } else {
    if (!company.birFileNumber.trim()) add('warn', 'company.birFileNumber', 'BIR File Number', 'BIR File Number is missing — acknowledge to issue.', 'missing_bir');
    if (!company.payeAccountNumber?.trim()) add('warn', 'company.payeAccountNumber', 'PAYE Account Number', 'PAYE Account Number is missing — acknowledge to issue.', 'missing_paye');
    if (!company.nisEmployerRegistrationNumber.trim()) add('warn', 'company.nisEmployerRegistrationNumber', 'NIS Employer Registration Number', 'NIS Employer Registration Number is missing — acknowledge to issue.', 'missing_nis_employer');
    if (!company.address.trim()) add('warn', 'company.address', 'Business address', 'Business address is missing.', 'missing_address');
  }

  if (!isSupportedPeriod(period)) {
    add('block', 'period', 'Pay period', 'No verified rates for this month. Choose January 2026 – December 2027.', 'unsupported_period');
  }
  if (!getRateTableForPeriod(period.year, period.month)) {
    add('block', 'period', 'Pay period', 'Rates unavailable. Restore a verified backup or update the app.', 'missing_rates');
  }

  const id = draft.identity;
  if (!id.fullName.trim()) add('block', 'employee.fullName', 'Employee name', 'Employee full name is required.', 'missing_name');
  if (!id.employeeNumber.trim()) add('block', 'employee.employeeNumber', 'Employee number', 'Employee number is required.', 'missing_number');
  if (id.dateOfBirth && !isValidDateOnly(id.dateOfBirth)) {
    add('block', 'employee.dateOfBirth', 'Date of birth', 'Enter a valid date of birth.', 'invalid_dob');
  }
  if (!id.startDate || !isValidDateOnly(id.startDate)) add('block', 'employee.startDate', 'Start date', 'Enter the employment start date.', 'missing_start');
  if (id.startDate && id.endDate && id.endDate < id.startDate) {
    add('block', 'employee.endDate', 'End date', 'End date cannot precede start date.', 'dates_order');
  }
  if (
    id.dateOfBirth &&
    isValidDateOnly(id.dateOfBirth) &&
    id.startDate &&
    isValidDateOnly(id.startDate) &&
    id.dateOfBirth >= id.startDate
  ) {
    add('block', 'employee.dateOfBirth', 'Date of birth', 'Date of birth must precede the start date.', 'dob_after_start');
  }

  if (!id.nisNumber.trim()) {
    add('warn', 'employee.nisNumber', 'NIS number', 'Employee NIS number is missing — acknowledge to issue.', 'missing_emp_nis');
  } else {
    const nis = validateNisNumber(id.nisNumber);
    if (!nis.ok) add('block', 'employee.nisNumber', 'NIS number', nis.error, 'invalid_emp_nis');
  }
  if (!id.birNumber.trim()) {
    add('warn', 'employee.birNumber', 'BIR/TIN', 'Employee BIR/TIN is missing — acknowledge to issue.', 'missing_emp_bir');
  } else {
    const bir = validateBirNumber(id.birNumber);
    if (!bir.ok) add('block', 'employee.birNumber', 'BIR/TIN', bir.error, 'invalid_emp_bir');
  }
  if (company?.payeAccountNumber) {
    const payeCheck = validatePayeAccount(company.payeAccountNumber);
    if (!payeCheck.ok) add('block', 'company.payeAccountNumber', 'PAYE Account Number', payeCheck.error, 'invalid_paye');
  }

  const monthStart = periodStartDate(draft.taxYear, draft.month);
  const monthEnd = periodEndDate(draft.taxYear, draft.month);
  if (id.startDate > monthEnd || (id.endDate && id.endDate < monthStart)) {
    add('block', 'period', 'Employment dates', 'Choose a month during this employee’s employment.', 'outside_employment');
  }
  if (id.residentDeclaration === false) {
    add('block', 'employee.residentDeclaration', 'Tax residency', 'Only resident employees with one employer and no other income are supported.', 'unsupported_residency');
  }
  if (!draft.payDate || !isValidDateOnly(draft.payDate)) {
    add('block', 'payDate', 'Pay date', 'Enter a valid pay date.', 'missing_pay_date');
  } else if (draft.payDate < monthStart) {
    add('block', 'payDate', 'Pay date', 'Pay date cannot be before the month starts.', 'pay_date_early');
  } else if (draft.payDate !== monthEnd) {
    if (draft.payDate < monthEnd) {
      add('warn', 'payDate', 'Pay date', `Pay date is before month end (${formatDateDMY(monthEnd)}).`, 'pay_date_before_end');
    } else {
      add('warn', 'payDate', 'Pay date', `Pay date is after the pay month ends (${formatDateDMY(monthEnd)}).`, 'pay_date_after_end');
    }
  }

  if (draft.baseSalaryCents < 0) add('block', 'baseSalary', 'Base salary', 'Base salary cannot be negative.', 'salary_negative');
  if (draft.unpaidDays < 0 || draft.unpaidDays > daysInMonth(draft.taxYear, draft.month)) {
    add('block', 'unpaidDays', 'Unpaid days', 'Unpaid days must be within the calendar month.', 'unpaid_days_range');
  } else {
    const employed = computePaidDays({
      year: draft.taxYear,
      month: draft.month,
      startDate: id.startDate,
      endDate: id.endDate,
      unpaidDays: 0,
    });
    if (draft.unpaidDays > employed.paidDays) {
      add('block', 'unpaidDays', 'Unpaid days', 'Unpaid days cannot exceed the days employed this month.', 'unpaid_days_over');
    }
  }

  for (const addLine of draft.additions) {
    if (addLine.amountCents < 0) add('block', `addition.${addLine.id}`, addLine.label || 'Earning', 'Amount cannot be negative.', 'negative_line');
    if (!addLine.label.trim()) add('block', `addition.${addLine.id}`, 'Earning label', 'Earning label is required.', 'missing_earning_label');
    if (addLine.treatment === 'NN' && !addLine.reason?.trim()) {
      add('warn', `addition.${addLine.id}`, addLine.label || 'Earning', 'Non-taxable reimbursement needs a documented reason.', 'nn_reason');
    }
    if (addLine.treatment === 'TRAVEL_DISP' && (!addLine.approval || !addLine.approval.ref.trim() || !addLine.approval.date)) {
      add('warn', `addition.${addLine.id}`, addLine.label || 'Travelling', 'Dispensation needs an approval date, reference and eligible amount; the amount is currently taxable.', 'dispensation_missing');
    }
    if (addLine.payeTaxable !== addLine.hscEmolument && !addLine.reason?.trim()) {
      add('warn', `addition.${addLine.id}`, addLine.label || 'Earning', 'PAYE and Health Surcharge treatment differ; add a documented reason.', 'flag_split');
    }
  }
  for (const d of draft.deductions) {
    if (d.amountCents < 0) add('block', `deduction.${d.id}`, d.label || 'Deduction', 'Amount cannot be negative.', 'negative_deduction');
    if (!d.label.trim()) add('block', `deduction.${d.id}`, 'Deduction label', 'Deduction label is required.', 'missing_deduction_label');
    if (!d.authorized) add('block', `deduction.${d.id}`, d.label || 'Deduction', 'Confirm employee authorization before deducting.', 'deduction_unauthorized');
  }

  if (result.netPayCents < 0) {
    add(
      'block',
      'netPay',
      'Net pay',
      `Deductions exceed cash pay by ${formatTTD(Math.abs(result.netPayCents))}. Reduce deductions or adjust pay.`,
      'negative_net',
    );
  } else if (result.netPayCents === 0 && result.grossCashCents > 0) {
    add('warn', 'netPay', 'Net pay', 'Net pay is TT$ 0.00 — review deductions before issuing.', 'zero_net');
  }
  if (result.grossCashCents > 0 && result.totalDeductionsCents * 2 > result.grossCashCents) {
    add('warn', 'deductions', 'Deductions', 'Total deductions exceed 50% of cash gross pay.', 'deductions_over_half');
  }
  if (result.totalDeductionsCents > result.grossCashCents && result.netPayCents >= 0) {
    add('warn', 'deductions', 'Deductions', 'Total deductions exceed cash pay.', 'deductions_over_gross');
  }

  const existing = new Set(issues.map((i) => i.message));
  for (const warning of result.warnings) {
    if (warning.includes('Deductions exceed') && issues.some((i) => i.code === 'negative_net')) continue;
    if (warning.includes('exceed 50%') && issues.some((i) => i.code === 'deductions_over_half')) continue;
    if (!existing.has(warning)) {
      add('warn', 'calculation', 'Review', warning, 'engine_warning');
      existing.add(warning);
    }
  }

  return issues;
}

export function blockingIssues(issues: readonly Issue[]): Issue[] {
  return issues.filter((i) => i.severity === 'block');
}

export function warningIssues(issues: readonly Issue[]): Issue[] {
  return issues.filter((i) => i.severity === 'warn');
}

export function validateCompanyProfile(profile: Partial<CompanyProfile>): Issue[] {
  const issues: Issue[] = [];
  if (!profile.legalName?.trim()) issues.push({ severity: 'block', path: 'legalName', label: 'Legal name', message: 'Company legal name is required.' });
  if (!profile.address?.trim()) issues.push({ severity: 'warn', path: 'address', label: 'Address', message: 'Business address is missing.' });
  if (!profile.birFileNumber?.trim()) issues.push({ severity: 'warn', path: 'birFileNumber', label: 'BIR File Number', message: 'BIR File Number is missing.' });
  if (profile.payeAccountNumber?.trim()) {
    const payeCheck = validatePayeAccount(profile.payeAccountNumber);
    if (!payeCheck.ok) issues.push({ severity: 'block', path: 'payeAccountNumber', label: 'PAYE Account Number', message: payeCheck.error });
  }
  if (profile.email?.trim()) {
    const emailCheck = validateEmail(profile.email);
    if (!emailCheck.ok) issues.push({ severity: 'block', path: 'email', label: 'Email', message: emailCheck.error });
  }
  return issues;
}

export function applyMissingYtdWarning(
  issues: Issue[],
  opts: { year: number; missingMonths: number[]; payeMethod: 'cumulative' | 'annualized' },
): Issue[] {
  if (opts.payeMethod !== 'cumulative' || opts.missingMonths.length === 0) return issues;
  const filtered = issues.filter(
    (i) => !(i.code === 'engine_warning' && i.message.startsWith('No prior YTD records')),
  );
  const monthNames = opts.missingMonths.map((m) =>
    new Date(Date.UTC(opts.year, m - 1, 1)).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }),
  );
  const contiguous =
    opts.missingMonths.length >= 3 &&
    opts.missingMonths.every((m, i) => i === 0 || m === opts.missingMonths[i - 1] + 1);
  const gapLabel = contiguous
    ? `${monthNames[0]}–${monthNames[monthNames.length - 1]} ${opts.year}`
    : `${monthNames.join(', ')} ${opts.year}`;
  const msg = `Missing payroll for ${gapLabel}. Saving confirms no payments were made during that period. If you paid the employee, save the earlier payslips first.`;
  if (!filtered.some((i) => i.message === msg)) {
    filtered.push({
      path: 'paye',
      label: 'PAYE YTD',
      severity: 'warn',
      message: msg,
      code: 'missing_ytd',
    });
  }
  return filtered;
}

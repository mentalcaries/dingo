import { describe, expect, it } from 'vitest';
import {
  buildEmailContent,
  buildShareSummaryText,
  buildWhatsAppUrl,
  isValidEmail,
} from '@/platform/sharing';
import {
  normalizeBirNumber,
  validateBirNumber,
  validateEmail,
  validateNisNumber,
  validatePayeAccount,
  validateIssue,
} from '@/domain/validate';
import { calculatePayroll } from '@/domain/payroll';
import { getRateTableForPeriod } from '@/domain/rates/schedules';
import { projectionFromDraft, projectionA11ySummary, remittanceCopyFor } from '@/paper/projection';
import {
  buildMonthCalendarCells,
  formatDmyInput,
  formatIsoToDmy,
  formatMonthRangeLabel,
  parseDmyToIso,
} from '@/v2/dates';
import { createPresetDeduction, createPresetEarning, resolveEarnings } from '@/domain/earnings';
import { calculationToYtd } from '@/domain/payroll';
import { computeYtdAtIssue, derivePriorYtd, remittanceTotalsForMonth, computeYearToDate } from '@/domain/ytd';
import { formatAmountWithCommas, formatTTD } from '@/domain/money';
import { buildCalculationBreakdown } from '@/v2/breakdown';
import { planPages } from '@/paper/layout';
import { EMPTY_TD1, EMPTY_YTD, type Draft, type Employee, type PayslipSnapshot } from '@/domain/types';
import {
  PayslipSnapshotSchema,
  CompanyProfileSchema,
  EmployeeSchema,
  PayrollInputSchema,
} from '@/domain/schemas';

const employee: Employee = {
  id: 'emp-test',
  employeeNumber: 'E-0001',
  fullName: 'Anika Mohammed',
  jobTitle: 'Operations Manager',
  department: 'Operations',
  nisNumber: '010123456',
  birNumber: '0001234567',
  dateOfBirth: '1994-06-15',
  startDate: '2026-01-01',
  payFrequency: 'monthly',
  baseSalaryCents: 1_000_000,
  defaultAllowances: [],
  defaultDeductions: [],
  td1Reliefs: { ...EMPTY_TD1 },
  inReceiptOfRetirementBenefit: false,
  residentDeclaration: true,
  status: 'active',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const company = CompanyProfileSchema.parse({
  id: 'default',
  legalName: 'Cocoyea Trading Ltd',
  tradeName: 'Cocoyea',
  address: '12 King Street, Port of Spain',
  birFileNumber: '1234567',
  payeAccountNumber: 'PYE-12345678',
  nisEmployerRegistrationNumber: 'NIS-EMP-001',
  logoAssetId: null,
  printBusinessAddress: true,
  updatedAt: '2026-01-01T00:00:00.000Z',
});

const draft: Draft = {
  id: 'draft_emp-test_2026_01',
  draftKey: 'emp-test_2026_01',
  employeeId: employee.id,
  taxYear: 2026,
  month: 1,
  identity: employee,
  isOneOff: false,
  payDate: '2026-01-31',
  baseSalaryCents: 1_000_000,
  unpaidDays: 0,
  additions: [createPresetEarning('travelling', 50_000)],
  deductions: [createPresetDeduction('credit-union', 40_000)],
  td1Reliefs: { ...EMPTY_TD1 },
  revision: 1,
  updatedAt: '2026-01-15T00:00:00.000Z',
};

const policy = { payeMethod: 'annualized' as const, belowFloorHS: 'ird' as const, conventionVersion: 'test' };

function makeCalc(overrides: { unpaidDays?: number; month?: number; additions?: Draft['additions'] } = {}) {
  const rates = getRateTableForPeriod(2026, overrides.month ?? 1)!;
  return calculatePayroll({
    employee: { dateOfBirth: employee.dateOfBirth, startDate: employee.startDate },
    year: 2026,
    month: overrides.month ?? 1,
    baseSalaryCents: draft.baseSalaryCents,
    unpaidDays: overrides.unpaidDays ?? 0,
    additions: overrides.additions ?? draft.additions,
    deductions: draft.deductions,
    td1: draft.td1Reliefs,
    policy,
    rates,
  });
}

describe('Identifier and field validation', () => {
  it('normalizes NIS numbers with 9 digits and first/third 0 or 1', () => {
    expect(validateNisNumber('010-123-456')).toEqual({ ok: true, value: '010123456' });
    expect(validateNisNumber('210123456').ok).toBe(false);
    expect(validateNisNumber('01012345').ok).toBe(false);
    expect(validateNisNumber('01012A456').ok).toBe(false);
    expect(validateNisNumber('')).toEqual({ ok: true, value: '' });
  });

  it('pads 7-digit BIR/TIN to 10 digits and rejects repeated digits', () => {
    expect(validateBirNumber('1234567')).toEqual({ ok: true, value: '0001234567' });
    expect(validateBirNumber('123-4567')).toEqual({ ok: true, value: '0001234567' });
    expect(normalizeBirNumber('1234567')).toBe('0001234567');
    expect(validateBirNumber('1111111').ok).toBe(false);
    expect(validateBirNumber('0000000000').ok).toBe(false);
    expect(validateBirNumber('12345').ok).toBe(false);
  });

  it('validates PAYE account as 12 chars beginning PYE-', () => {
    expect(validatePayeAccount('pye-12345678')).toEqual({ ok: true, value: 'PYE-12345678' });
    expect(validatePayeAccount('PYE-1234').ok).toBe(false);
    expect(validatePayeAccount('123456789012').ok).toBe(false);
    expect(validateEmail('payroll@example.tt').ok).toBe(true);
    expect(validateEmail('not-an-email').ok).toBe(false);
  });

  it('blocks negative net pay and unauthorized deductions; warns for pay date and missing identifiers', () => {
    const calc = calculatePayroll({
      employee: { dateOfBirth: employee.dateOfBirth, startDate: employee.startDate },
      year: 2026,
      month: 1,
      baseSalaryCents: 100_000,
      unpaidDays: 0,
      additions: [],
      deductions: [
        { id: 'd1', label: 'Credit union', amountCents: 200_000, recurring: true, authorized: true, kind: 'post-tax' },
      ],
      td1: { ...EMPTY_TD1 },
      policy,
      rates: getRateTableForPeriod(2026, 1)!,
    });
    const issues = validateIssue({
      draft: { ...draft, baseSalaryCents: 100_000, additions: [], deductions: [{ id: 'd1', label: 'Credit union', amountCents: 200_000, recurring: true, authorized: true, kind: 'post-tax' }] },
      company,
      result: calc,
      period: { year: 2026, month: 1 },
    });
    expect(issues.some((i) => i.severity === 'block' && i.code === 'negative_net')).toBe(true);

    const clean = calculatePayroll({
      employee: { dateOfBirth: employee.dateOfBirth, startDate: employee.startDate },
      year: 2026,
      month: 1,
      baseSalaryCents: 1_000_000,
      unpaidDays: 0,
      additions: [],
      deductions: [{ id: 'd2', label: 'Union dues', amountCents: 10_000, recurring: true, authorized: false, kind: 'post-tax' }],
      td1: { ...EMPTY_TD1 },
      policy,
      rates: getRateTableForPeriod(2026, 1)!,
    });
    const issues2 = validateIssue({
      draft: {
        ...draft,
        payDate: '2026-01-20',
        additions: [],
        deductions: [{ id: 'd2', label: 'Union dues', amountCents: 10_000, recurring: true, authorized: false, kind: 'post-tax' }],
        identity: { ...employee, nisNumber: '', birNumber: '' },
      },
      company: { ...company, birFileNumber: '' },
      result: clean,
      period: { year: 2026, month: 1 },
    });
    expect(issues2.some((i) => i.code === 'deduction_unauthorized' && i.severity === 'block')).toBe(true);
    expect(issues2.some((i) => i.code === 'pay_date_before_end' && i.severity === 'warn')).toBe(true);
    expect(issues2.some((i) => i.code === 'missing_bir' && i.severity === 'warn')).toBe(true);
    expect(issues2.some((i) => i.code === 'missing_emp_nis' && i.severity === 'warn')).toBe(true);
  });
});

describe('Optional date of birth validation', () => {
  const { dateOfBirth: _dateOfBirth, ...employeeWithoutDob } = employee;

  function validateIdentity(identity: Draft['identity']) {
    const result = makeCalc({ month: 1 });
    return validateIssue({
      draft: { ...draft, identity },
      company,
      result,
      period: { year: 2026, month: 1 },
    });
  }

  it('EmployeeSchema accepts omitted dateOfBirth and rejects invalid or non-preceding dates', () => {
    expect(EmployeeSchema.safeParse(employeeWithoutDob).success).toBe(true);
    expect(EmployeeSchema.safeParse({ ...employeeWithoutDob, dateOfBirth: '1994-06-15' }).success).toBe(true);
    expect(EmployeeSchema.safeParse({ ...employeeWithoutDob, dateOfBirth: '' }).success).toBe(false);
    expect(EmployeeSchema.safeParse({ ...employeeWithoutDob, dateOfBirth: '1994-02-30' }).success).toBe(false);
    expect(EmployeeSchema.safeParse({ ...employeeWithoutDob, dateOfBirth: '2026-01-01' }).success).toBe(false);
    expect(EmployeeSchema.safeParse({ ...employeeWithoutDob, dateOfBirth: '2026-06-01' }).success).toBe(false);
  });

  it('PayrollInputSchema accepts omitted dateOfBirth and rejects invalid or non-preceding dates', () => {
    const baseInput = {
      employee: { startDate: employee.startDate },
      year: 2026,
      month: 1,
      baseSalaryCents: 1_000_000,
      unpaidDays: 0,
      additions: [],
      deductions: [],
      td1: { ...EMPTY_TD1 },
      policy,
      rates: getRateTableForPeriod(2026, 1)!,
    };
    expect(PayrollInputSchema.safeParse(baseInput).success).toBe(true);
    expect(
      PayrollInputSchema.safeParse({
        ...baseInput,
        employee: { ...baseInput.employee, dateOfBirth: '1994-06-15' },
      }).success,
    ).toBe(true);
    expect(
      PayrollInputSchema.safeParse({
        ...baseInput,
        employee: { ...baseInput.employee, dateOfBirth: 'not-a-date' },
      }).success,
    ).toBe(false);
    expect(
      PayrollInputSchema.safeParse({
        ...baseInput,
        employee: { ...baseInput.employee, dateOfBirth: employee.startDate },
      }).success,
    ).toBe(false);
    expect(
      PayrollInputSchema.safeParse({
        ...baseInput,
        employee: { ...baseInput.employee, dateOfBirth: '2026-03-01' },
      }).success,
    ).toBe(false);
  });

  it('does not block a missing dateOfBirth, but validates it when entered', () => {
    const withoutDob = validateIdentity(employeeWithoutDob);
    expect(withoutDob.some((i) => i.code === 'missing_dob')).toBe(false);
    expect(withoutDob.some((i) => i.severity === 'block' && i.path === 'employee.dateOfBirth')).toBe(false);
    expect(withoutDob.some((i) => i.code === 'missing_start')).toBe(false);

    const emptyDob = validateIdentity({ ...employeeWithoutDob, dateOfBirth: '' });
    expect(emptyDob.some((i) => i.code === 'missing_dob')).toBe(false);
    expect(emptyDob.some((i) => i.code === 'invalid_dob')).toBe(false);
    expect(emptyDob.some((i) => i.severity === 'block' && i.path === 'employee.dateOfBirth')).toBe(false);

    const invalidDob = validateIdentity({ ...employeeWithoutDob, dateOfBirth: '15/06/1994' });
    expect(invalidDob.some((i) => i.severity === 'block' && i.code === 'invalid_dob')).toBe(true);
    expect(invalidDob.some((i) => i.code === 'dob_after_start')).toBe(false);

    const dobOnStart = validateIdentity({ ...employeeWithoutDob, dateOfBirth: employee.startDate });
    expect(dobOnStart.some((i) => i.severity === 'block' && i.code === 'dob_after_start')).toBe(true);

    const dobAfterStart = validateIdentity({ ...employeeWithoutDob, dateOfBirth: '2026-06-01' });
    expect(dobAfterStart.some((i) => i.severity === 'block' && i.code === 'dob_after_start')).toBe(true);

    const validDob = validateIdentity({ ...employeeWithoutDob, dateOfBirth: '1994-06-15' });
    expect(validDob.some((i) => i.code === 'invalid_dob' || i.code === 'dob_after_start')).toBe(false);
  });

  it('still requires a valid startDate when dateOfBirth is omitted', () => {
    const missingStart = validateIdentity({ ...employeeWithoutDob, startDate: '' });
    expect(missingStart.some((i) => i.severity === 'block' && i.code === 'missing_start')).toBe(true);

    const invalidStart = validateIdentity({ ...employeeWithoutDob, startDate: '2026-13-01' });
    expect(invalidStart.some((i) => i.severity === 'block' && i.code === 'missing_start')).toBe(true);
  });
});

describe('Earnings dispensation and flag resolution', () => {
  it('splits travelling dispensation up to the combined TT$1,500 cap and taxes excess', () => {
    const line1 = createPresetEarning('travelling', 200_000);
    line1.approval = { date: '2026-01-01', ref: 'BIR-1', eligibleCents: 100_000 };
    const line2 = createPresetEarning('vehicle', 150_000);
    line2.approval = { date: '2026-01-01', ref: 'BIR-2', eligibleCents: 150_000 };
    const resolved = resolveEarnings([line1, line2]);
    expect(resolved.lines[0].exemptCents).toBe(100_000);
    expect(resolved.lines[0].taxableCents).toBe(100_000);
    expect(resolved.lines[1].exemptCents).toBe(50_000);
    expect(resolved.lines[1].taxableCents).toBe(100_000);
    expect(resolved.additionsTaxableCents).toBe(200_000);
    expect(resolved.additionsInsurableCents).toBe(350_000);
    expect(resolved.additionsCashCents).toBe(350_000);
  });

  it('warns when dispensation is missing approval and treats it as taxable', () => {
    const line = createPresetEarning('travelling', 50_000);
    const resolved = resolveEarnings([line], '2026-01-31');
    expect(resolved.lines[0].exemptCents).toBe(0);
    expect(resolved.lines[0].taxableCents).toBe(50_000);
    expect(resolved.warnings.length).toBeGreaterThan(0);
  });

  it('handles non-cash benefits as taxable value only with no cash cost', () => {
    const bik = createPresetEarning('bik', 100_000);
    const resolved = resolveEarnings([bik]);
    expect(resolved.nonCashValueCents).toBe(100_000);
    expect(resolved.additionsCashCents).toBe(0);
    expect(resolved.additionsTaxableCents).toBe(100_000);
    expect(resolved.additionsInsurableCents).toBe(0);
  });
});

describe('YTD helpers, projection and sharing', () => {
  it('keeps reimbursement outside statutory bases and non-cash value outside cash gross', () => {
    const reimbursement = { ...createPresetEarning('reimbursement', 100_000), reason: 'Private receipt' };
    const result = makeCalc({ additions: [reimbursement, createPresetEarning('bik', 20_000)] });
    expect(result.grossCashCents).toBe(1_100_000);
    expect(result.grossEmolumentsCents).toBe(1_120_000);
    expect(result.nisInsurableEarningsCents).toBe(1_000_000);
    expect(result.healthEmolumentsCents).toBe(1_020_000);
    expect(result.taxableGrossCents).toBe(1_020_000);
    expect(createPresetDeduction('credit-union').authorized).toBe(false);
  });

  it.each(['A4', 'Letter'] as const)('paginates %s without leaking approval notes or employment dates', paper => {
    const travel = { ...createPresetEarning('travelling', 200_000),
      approval: { date: '2026-01-01', ref: 'Private approval', eligibleCents: 100_000 } };
    const additions = Array.from({ length: 90 }, (_, i) => ({
      ...createPresetEarning('meal', 500), label: `Line ${i}`, reason: 'Private receipt',
    }));
    const result = makeCalc({ month: 2, additions: [travel, ...additions] });
    const projection = projectionFromDraft({
      company, identity: employee, result, paper, payDate: '2026-02-28',
      generatedAt: '2026-03-01T01:00:00Z', ytd: calculationToYtd(result),
    });
    expect(projection.pay.startDate).toBe('2026-02-01');
    expect(projection.pay.endDate).toBe('2026-02-28');
    expect(projection.generatedDate).toBe('2026-02-28');
    expect(JSON.stringify(projection)).not.toContain('Private');
    const pages = planPages(projection);
    expect(pages.length).toBeGreaterThan(1);
    expect(pages.filter(page => page.last)).toHaveLength(1);
    expect(pages.flatMap(page => page.columns[0]).filter(line => line.label.startsWith('Line '))).toHaveLength(90);
  });
  it('derives prior YTD and year-to-date totals in a tax year', () => {
    const jan = makeCalc({ month: 1 });
    const feb = makeCalc({ month: 2 });
    const snapBase = {
      schemaVersion: 1 as const,
      id: 'ps_emp-test_2026_01',
      issueRef: 'PS-202601-TEST1',
      employeeId: employee.id,
      taxYear: 2026,
      month: 1,
      generatedAt: '2026-01-31T12:00:00.000Z',
      company,
      input: {
        employee: { dateOfBirth: employee.dateOfBirth, startDate: employee.startDate },
        year: 2026,
        month: 1,
        baseSalaryCents: 1_000_000,
        unpaidDays: 0,
        additions: draft.additions,
        deductions: draft.deductions,
        td1: draft.td1Reliefs,
        policy,
        rates: getRateTableForPeriod(2026, 1)!,
      },
      result: jan,
      ytd: calculationToYtd(jan),
      startDate: '2026-01-01',
      endDate: '2026-01-31',
      payDate: '2026-01-31',
      mondayDates: jan.mondayDates,
      contributionWeeks: jan.contributionWeeks,
      paper: 'A4' as const,
      logoAssetId: null,
      rateSetId: jan.rateSetId,
      effectiveFrom: jan.rateSetEffectiveFrom,
      verifiedAt: jan.rateSetVerifiedAt,
      acknowledgedWarnings: [],
      layoutVersion: 1,
      identity: employee,
    };
    expect(PayslipSnapshotSchema.safeParse(snapBase).success).toBe(true);
    const prior = derivePriorYtd([snapBase as PayslipSnapshot], employee.id, 2026, 2, employee.startDate);
    expect(prior.priorMonths).toBe(1);
    expect(prior.prior.cashGrossCents).toBe(jan.grossCashCents);
    expect(prior.prior.employeeNisCents).toBe(jan.nisEmployeeCents);
    const ytd = computeYearToDate([snapBase as PayslipSnapshot], employee.id, 2026, 2);
    expect(ytd.cashGrossCents).toBe(jan.grossCashCents);
    expect(computeYtdAtIssue({ prior: prior.prior, current: feb, expectedMissingMonths: [] }).ytd.cashGrossCents).toBe(
      jan.grossCashCents + feb.grossCashCents,
    );
    expect(remittanceTotalsForMonth([snapBase as PayslipSnapshot]).nibttTotalCents).toBe(
      jan.nisEmployeeCents + jan.nisEmployerCents,
    );
  });

  it('projects payslip data without exposing private identifiers', () => {
    const calc = makeCalc({ month: 1 });
    const proj = projectionFromDraft({
      company,
      identity: employee,
      result: calc,
      ytd: calculationToYtd(calc),
      payDate: '2026-01-31',
      paper: 'A4',
      isOneOff: false,
    });
    expect(proj.preview).toBe(true);
    expect(proj.issueRef).toBe('DRAFT');
    expect(proj.employee.fullName).toBe('Anika Mohammed');
    expect(proj.employer.note).toContain('not deducted');
    expect(proj.totals.netPayCents).toBe(calc.netPayCents);
    expect(proj.statutory.nis.label).toBe('NIS (Employee)');
    expect(proj.remittanceCopy).toContain('NIBTT: due month-end, grace to 15 February 2026');
    expect(proj.remittanceCopy).toContain('IRD: PAYE and Health Surcharge due by 15 February 2026');
    expect(JSON.stringify(proj)).not.toContain('1994-06-15');
    expect(projectionA11ySummary(proj)).toContain('Net pay');
    expect(remittanceCopyFor(2026, 12)).toContain('15 January 2027');
  });

  it('builds budget-safe mailto content and strips header newlines', () => {
    const basic = buildEmailContent({
      firstName: 'Anika\r\nBcc: evil@example.com',
      recipientEmail: 'anika@example.com',
      companyName: 'Cocoyea\nTrading',
      year: 2026,
      month: 3,
      includeAmounts: false,
    });
    expect(basic.subject).toBe('Payslip — March 2026');
    expect(basic.body).toContain('Hello Anika Bcc: evil@example.com');
    expect(basic.body).not.toContain('\n');
    expect(basic.mailtoUrl).toContain('mailto:anika%40example.com');
    expect(basic.encodedLength).toBeLessThanOrEqual(1800);
    expect(basic.rawBodyLength).toBeLessThanOrEqual(900);

    const withAmounts = buildEmailContent({
      firstName: 'Anika',
      recipientEmail: 'anika@example.com',
      companyName: 'Cocoyea Trading Ltd',
      year: 2026,
      month: 3,
      includeAmounts: true,
      grossCents: 1_000_000,
      netCents: 881_627,
    });
    expect(withAmounts.body).toContain('Gross pay: TT$ 10,000.00');
    expect(withAmounts.body).toContain('Net pay: TT$ 8,816.27');

    const invalid = buildEmailContent({
      firstName: 'Anika',
      recipientEmail: 'bad',
      companyName: 'Cocoyea',
      year: 2026,
      month: 3,
      includeAmounts: false,
    });
    expect(invalid.mailtoUrl).toBeNull();
    expect(invalid.error).toMatch(/valid recipient/i);
    expect(isValidEmail('a@b.co')).toBe(true);
    expect(isValidEmail('bad')).toBe(false);

    const huge = buildEmailContent({
      firstName: 'A'.repeat(700),
      recipientEmail: 'anika@example.com',
      companyName: 'B'.repeat(500),
      year: 2026,
      month: 3,
      includeAmounts: true,
      grossCents: 1_000_000,
      netCents: 881_627,
    });
    expect(huge.mailtoUrl).toBeNull();
    expect(huge.fallbackCopyOnly).toBe(true);

    const summary = buildShareSummaryText({
      employeeFullName: 'Anika Mohammed',
      employeeNumber: 'E-0001',
      companyName: 'Cocoyea',
      year: 2026,
      month: 3,
      grossCents: 1_000_000,
      netCents: 881_627,
      includeAmounts: false,
    });
    expect(summary).not.toContain('10,000');
    expect(summary).toContain('attach it manually');
    expect(buildWhatsAppUrl('hello world')).toContain('https://wa.me/?text=hello%20world');
  });

  it('formats raw values through formatTTD helper in projections', () => {
    const calc = makeCalc({ month: 1 });
    const proj = projectionFromDraft({
      company,
      identity: employee,
      result: calc,
      ytd: calculationToYtd(calc),
      payDate: '2026-01-31',
      paper: 'Letter',
    });
    expect(proj.paper).toBe('Letter');
    expect(formatTTD(proj.totals.netPayCents)).toBe(formatTTD(calc.netPayCents));
  });
});

describe('Custom date input & month range helpers', () => {
  it('formats and validates DD/MM/YYYY inputs', () => {
    expect(formatIsoToDmy('1989-06-06')).toBe('06/06/1989');
    expect(formatIsoToDmy('')).toBe('');
    expect(formatDmyInput('06061989')).toBe('06/06/1989');
    expect(formatDmyInput('1989-06-06')).toBe('06/06/1989');
    expect(formatDmyInput('abc06def06ghi1989xyz')).toBe('06/06/1989');
    expect(parseDmyToIso('')).toEqual({ ok: true, iso: '' });
    expect(parseDmyToIso('06/06/1989')).toEqual({ ok: true, iso: '1989-06-06' });
    expect(parseDmyToIso('31/02/1990')).toEqual({ ok: false });
    expect(parseDmyToIso('06/06/18')).toEqual({ ok: false });
    expect(parseDmyToIso('06/06/1899')).toEqual({ ok: false });
  });

  it('formats range labels and builds Monday-first month grids', () => {
    expect(formatMonthRangeLabel('', '')).toBe('');
    expect(formatMonthRangeLabel('2026-12-07', '2026-12-07')).toBe('Dec 7');
    expect(formatMonthRangeLabel('2026-12-07', '2026-12-20')).toBe('Dec 7 – Dec 20');
    const cells = buildMonthCalendarCells(2026, 12);
    expect(cells).toHaveLength(35);
    expect(cells[0]).toBeNull();
    expect(cells[1]).toEqual({ iso: '2026-12-01', day: 1 });
    expect(cells[31]).toEqual({ iso: '2026-12-31', day: 31 });
    expect(cells[32]).toBeNull();
  });
});

describe('Calculation breakdown', () => {
  function calcFor(overrides: {
    baseSalaryCents: number;
    payeMethod?: 'annualized' | 'cumulative';
    outsidePoolAnnualCents?: number;
    priorPayeCents?: number;
    bonusCents?: number;
    month?: number;
    dateOfBirth?: string;
    startDate?: string;
    endDate?: string;
  }) {
    const month = overrides.month ?? 1;
    return calculatePayroll({
      employee: {
        dateOfBirth: overrides.dateOfBirth ?? '1994-06-15',
        startDate: overrides.startDate ?? '2026-01-01',
        endDate: overrides.endDate,
      },
      year: 2026,
      month,
      baseSalaryCents: overrides.baseSalaryCents,
      unpaidDays: 0,
      prior: { ...EMPTY_YTD, payeCents: overrides.priorPayeCents ?? 0 },
      additions: overrides.bonusCents ? [createPresetEarning('bonus', overrides.bonusCents)] : [],
      deductions: [],
      td1: { ...EMPTY_TD1, outsidePoolAnnualCents: overrides.outsidePoolAnnualCents ?? 0 },
      policy: { ...policy, payeMethod: overrides.payeMethod ?? policy.payeMethod },
      rates: getRateTableForPeriod(2026, month)!,
    });
  }

  const zeroValueLines = (
    breakdown: NonNullable<ReturnType<typeof buildCalculationBreakdown>>,
  ) => [
    ...breakdown.meta,
    ...breakdown.sections.flatMap((section) => section.lines),
  ].filter(
    (line) =>
      /^[−+-]?0\.00$/.test(line.value.trim()) || /^0\.00\s*[×÷]/.test(line.label.trim()),
  );

  it('returns null for a zero salary', () => {
    expect(buildCalculationBreakdown(calcFor({ baseSalaryCents: 0 }))).toBeNull();
  });

  it('hides PAYE and all zero lines for a salary under the PAYE threshold', () => {
    const result = calcFor({ baseSalaryCents: 620_000 });
    const breakdown = buildCalculationBreakdown(result);
    expect(breakdown).not.toBeNull();
    const headings = breakdown!.sections.map((section) => section.heading);
    expect(headings.some((heading) => heading.startsWith('NIS · CLASS'))).toBe(true);
    expect(headings).toContain('HEALTH SURCHARGE');
    expect(headings).not.toContain('PAYE');
    expect(zeroValueLines(breakdown!)).toEqual([]);
  });

  it('renders contribution weeks, NIS, health surcharge and PAYE for $12,000', () => {
    const result = calcFor({ baseSalaryCents: 1_200_000 });
    const breakdown = buildCalculationBreakdown(result, { estimated: true });
    expect(breakdown).not.toBeNull();
    expect(breakdown!.meta).toContainEqual({
      label: 'Contribution weeks',
      value: String(result.countedMondays.length),
    });
    expect(breakdown!.meta.some((line) => /Mondays in/.test(line.label))).toBe(false);
    const headings = breakdown!.sections.map((section) => section.heading);
    expect(headings).toContain('NIS · CLASS XIV');
    expect(headings).toContain('HEALTH SURCHARGE');
    expect(headings).toContain('PAYE');
    expect(headings.some((heading) => /ESTIMATED/i.test(heading))).toBe(false);
    const paye = breakdown!.sections.find((section) => section.heading === 'PAYE')!;
    expect(paye.lines.at(-1)).toEqual({
      label: `${formatAmountWithCommas(result.paye.payeAnnualCents)} ÷ 12`,
      value: formatAmountWithCommas(result.payeCents),
      strong: true,
    });
  });

  it.each([0, 100_000])('explains cumulative PAYE with a bonus of %i cents', (bonusCents) => {
    const result = calcFor({
      baseSalaryCents: 1_500_000,
      month: 3,
      payeMethod: 'cumulative',
      priorPayeCents: 50_000,
      bonusCents,
    });
    const lines = buildCalculationBreakdown(result)!.sections.at(-1)!.lines;
    expect(lines).toContainEqual({ label: 'Prior PAYE withheld', value: '−500.00' });
    expect(lines).toContainEqual({
      label: 'Regular PAYE (balance ÷ 10)',
      value: formatAmountWithCommas(result.paye.regularWithholdingCents!),
    });
    expect(lines.filter(line => line.label.startsWith('One-off'))).toEqual(
      bonusCents ? [{ label: 'One-off PAYE this month', value: '250.00' }] : [],
    );
    expect(result.paye.regularWithholdingCents! + result.paye.oneOffWithholdingCents!)
      .toBe(result.payeCents);
    expect(lines).toContainEqual({
      label: 'Annual NIS',
      value: formatAmountWithCommas(result.paye.annualEmployeeNisBaseCents),
    });
    expect(lines.at(-1)).toEqual({
      label: 'Monthly PAYE',
      value: formatAmountWithCommas(result.payeCents),
      strong: true,
    });
  });

  it('shows only the allowed relief when combined contributions exceed the cap', () => {
    const result = calcFor({ baseSalaryCents: 2_000_000, outsidePoolAnnualCents: 7_000_000 });
    const lines = buildCalculationBreakdown(result)!.sections.at(-1)!.lines;
    expect(lines.filter(line => line.label.includes('relief'))).toEqual([{
      label: 'NIS and pension relief (capped)',
      value: `−${formatAmountWithCommas(result.paye.combinedAllowedCents)}`,
    }]);
  });

  it('shows only Class Z employer lines for a 65+ employee at $12,000', () => {
    const result = calcFor({ baseSalaryCents: 1_200_000, dateOfBirth: '1958-01-01' });
    const breakdown = buildCalculationBreakdown(result);
    expect(breakdown).not.toBeNull();
    const headings = breakdown!.sections.map((section) => section.heading);
    expect(headings.some((heading) => heading.startsWith('NIS · CLASS'))).toBe(true);
    expect(headings).not.toContain('HEALTH SURCHARGE');
    const nis = breakdown!.sections.find((section) => section.heading.startsWith('NIS · CLASS'))!;
    expect(nis.lines.some((line) => line.label === 'Weekly employee contribution')).toBe(false);
    expect(nis.lines.some((line) => line.label === 'Class Z employer rate')).toBe(true);
    expect(zeroValueLines(breakdown!)).toEqual([]);
  });

  it('shows both 25% and 30% tax bands for $110,000 a month', () => {
    const result = calcFor({ baseSalaryCents: 11_000_000 });
    const breakdown = buildCalculationBreakdown(result);
    expect(breakdown).not.toBeNull();
    const paye = breakdown!.sections.find((section) => section.heading === 'PAYE')!;
    expect(paye).toBeDefined();
    expect(paye.lines.some((line) => line.label.includes('25%'))).toBe(true);
    expect(paye.lines.some((line) => line.label.includes('30%'))).toBe(true);
  });

  it('shows days worked and contribution weeks for a partial month', () => {
    const result = calcFor({
      baseSalaryCents: 620_000,
      month: 12,
      startDate: '2026-12-06',
      endDate: '2026-12-19',
    });
    const breakdown = buildCalculationBreakdown(result);
    expect(breakdown).not.toBeNull();
    expect(breakdown!.meta).toContainEqual({ label: 'Days worked', value: '14 of 31' });
    expect(breakdown!.meta).toContainEqual({ label: 'Contribution weeks', value: '2' });
    expect(breakdown!.meta.some((line) => line.label.startsWith('Mondays in '))).toBe(false);
  });

  it('labels estimated PAYE as not deducted when excluded and still omits zero PAYE', () => {
    const calc12k = calcFor({ baseSalaryCents: 1_200_000, month: 12, payeMethod: 'annualized' });
    const excluded = buildCalculationBreakdown(calc12k, { estimated: true, payeExcluded: true });
    expect(excluded).not.toBeNull();
    const payeSection = excluded!.sections.find((s) => s.heading === 'PAYE (not deducted)');
    expect(payeSection).toBeDefined();
    expect(excluded!.sections.some((s) => /ESTIMATED/i.test(s.heading))).toBe(false);
    expect(payeSection!.lines.at(-1)?.value).toBe(formatAmountWithCommas(calc12k.payeCents));
    expect(zeroValueLines(excluded!)).toEqual([]);

    const calc6k = calcFor({ baseSalaryCents: 620_000, month: 12, payeMethod: 'annualized' });
    const underThreshold = buildCalculationBreakdown(calc6k, { estimated: true, payeExcluded: true });
    expect(underThreshold).not.toBeNull();
    expect(underThreshold!.sections.some((s) => s.heading.startsWith('PAYE'))).toBe(false);
    expect(zeroValueLines(underThreshold!)).toEqual([]);
  });
});

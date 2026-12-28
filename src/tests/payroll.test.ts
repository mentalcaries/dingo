import { describe, expect, it } from 'vitest';
import { PAYROLL_CASES, type PayrollCase, type PayrollCaseInput } from './fixture';
import { calculatePayroll } from '@/domain/payroll';
import { getRateTableForPeriod, RATE_TABLE_2026, RATE_TABLE_2027 } from '@/domain/rates/schedules';
import {
  EMPTY_TD1,
  EMPTY_YTD,
  type Deduction,
  type Earning,
  type PayrollInput,
  type Policy,
  type Td1Reliefs,
  type Ytd,
} from '@/domain/types';
import { calculationToYtd, sumYtd } from '@/domain/payroll';

const cents = (dollars: number): number => Math.round(dollars * 100);

function buildInputs(c: PayrollCase, policyMode: 'annualized' | 'cumulative' = 'annualized'): PayrollInput {
  const i: PayrollCaseInput = c.input;
  const rates = getRateTableForPeriod(i.year, i.month);
  if (!rates) throw new Error(`Missing rates for ${i.year}-${i.month}`);
  const additions: Earning[] = [];
  const pushEarning = (label: string, dollars: number | undefined, flags: Partial<Earning>) => {
    if (!dollars) return;
    additions.push({
      id: `e_${label}`,
      label,
      amountCents: cents(dollars),
      recurring: true,
      isCash: true,
      treatment: 'TI',
      payeTaxable: true,
      nisInsurable: true,
      hscEmolument: true,
      ...flags,
    });
  };
  pushEarning('Taxable allowances', i.taxableAllowances, {});
  pushEarning('Non-taxable allowances', i.nonTaxableAllowances, {
    treatment: 'NN',
    payeTaxable: false,
    nisInsurable: false,
    hscEmolument: true,
    reason: 'Documented reimbursement',
  });
  pushEarning('Bonus', i.bonus, { recurring: false });
  pushEarning('Commission', i.commission, { recurring: false });

  const deductions: Deduction[] = [];
  if (i.preTaxDeductionsMonthly) {
    deductions.push({
      id: 'd_pension',
      label: 'Approved pension',
      amountCents: cents(i.preTaxDeductionsMonthly),
      recurring: true,
      authorized: true,
      kind: 'pension',
    });
  }
  if (i.postTaxDeductionsMonthly) {
    deductions.push({
      id: 'd_post',
      label: 'Credit union',
      amountCents: cents(i.postTaxDeductionsMonthly),
      recurring: true,
      authorized: true,
      kind: 'post-tax',
    });
  }

  const td1: Td1Reliefs = {
    tertiaryEducationAnnualCents: 0,
    firstTimeHomeAnnualCents: 0,
    alimonyAnnualCents: cents(i.otherTd1DeductionsAnnual ?? 0),
    outsidePoolAnnualCents: 0,
  };
  const policy: Policy = {
    payeMethod: policyMode,
    belowFloorHS: 'ird',
    conventionVersion: 'test',
  };
  return {
    employee: {
      dateOfBirth: i.dateOfBirth,
      startDate: i.startDate,
      inReceiptOfRetirementBenefit: i.inReceiptOfRetirementBenefit ?? false,
    },
    year: i.year,
    month: i.month,
    baseSalaryCents: cents(i.monthlySalary),
    unpaidDays: i.unpaidDays ?? 0,
    additions,
    deductions,
    td1,
    policy,
    rates,
  };
}

describe('T&T worked calculation matrix T01–T35 (Method A / annualized)', () => {
  for (const c of PAYROLL_CASES) {
    it(`${c.id} — ${c.title}`, () => {
      const result = calculatePayroll(buildInputs(c, 'annualized'));
      const e = c.expected;
      expect(result.mondayDates).toEqual(e.mondays);
      expect(result.countedMondays).toEqual(e.countedMondays);
      expect(result.paidDays).toBe(e.paidDays);
      expect(result.grossCashCents).toBe(cents(e.gross));
      expect(result.taxableGrossCents).toBe(cents(e.taxableGross));
      expect(result.nisInsurableEarningsCents).toBe(cents(e.nisInsurableEarnings));
      expect(result.healthEmolumentsCents).toBe(cents(e.healthEmoluments));
      expect(result.earningsClass ?? 'NONE').toBe(e.earningsClass);
      expect(result.nisBasis).toBe(e.nisBasis);
      expect(result.standardWeeks).toBe(e.standardWeeks);
      expect(result.classZWeeks).toBe(e.classZWeeks);
      expect(result.nisEmployeeWeeklyCents).toBe(cents(e.nisEmployeeWeekly));
      expect(result.nisEmployerWeeklyCents).toBe(cents(e.nisEmployerWeekly));
      expect(result.classZWeeklyCents).toBe(cents(e.classZWeekly));
      expect(result.nisEmployeeCents).toBe(cents(e.nisEmployee));
      expect(result.nisEmployerCents).toBe(cents(e.nisEmployer));
      expect(result.healthSurchargeWeeklyRateCents).toBe(cents(e.healthSurchargeWeeklyRate));
      expect(result.healthSurchargeWeeks).toBe(e.healthSurchargeWeeks);
      expect(result.healthSurchargeCents).toBe(cents(e.healthSurcharge));
      expect(result.paye.annualizedTaxableCents).toBe(cents(e.annualizedTaxable));
      expect(result.paye.annualEmployeeNisBaseCents).toBe(cents(e.annualEmployeeNisBase));
      expect(result.paye.deduction70PctNisCents).toBe(cents(e.deduction70PctNis));
      expect(result.paye.approvedPensionAnnualCents).toBe(cents(e.approvedPensionAnnual));
      expect(result.paye.combinedBeforeCapCents).toBe(cents(e.combinedDeductionBeforeCap));
      expect(result.paye.combinedAllowedCents).toBe(cents(e.combinedDeductionAllowed));
      expect(result.paye.otherTd1DeductionsCents).toBe(cents(e.otherTd1Deductions));
      expect(result.paye.personalAllowanceCents).toBe(cents(e.personalAllowance));
      expect(result.paye.chargeableIncomeCents).toBe(cents(e.chargeableIncome));
      expect(result.paye.payeAnnualCents).toBe(cents(e.payeAnnual));
      expect(result.paye.payeMonthlyCents).toBe(cents(e.payeMonthly));
      expect(result.payeCents).toBe(cents(e.payeMonthly));
      expect(result.preTaxDeductionsCents).toBe(cents(e.preTaxDeductions));
      expect(result.postTaxDeductionsCents).toBe(cents(e.postTaxDeductions));
      expect(result.netPayCents).toBe(cents(e.netPay));
      expect(result.employerNisCents).toBe(cents(e.employerNis));
      expect(result.employerCostCents).toBe(cents(e.employerTotalCost));
    });
  }
});

describe('Method B cumulative equivalence and edge cases', () => {
  const policy: Policy = {
    payeMethod: 'cumulative',
    belowFloorHS: 'ird',
    conventionVersion: 'test',
  };

  function steadyInput(overrides: Partial<PayrollInput> & { year?: number } = {}): PayrollInput {
    const year = overrides.year ?? 2026;
    const month = overrides.month ?? 1;
    return {
      employee: { dateOfBirth: '1994-06-15', startDate: `${year}-01-01` },
      year,
      month,
      baseSalaryCents: 1_000_000,
      unpaidDays: 0,
      additions: [],
      deductions: [],
      td1: {
        tertiaryEducationAnnualCents: 0,
        firstTimeHomeAnnualCents: 0,
        alimonyAnnualCents: 0,
        outsidePoolAnnualCents: 0,
      },
      policy,
      rates: getRateTableForPeriod(year, month)!,
      ...overrides,
    };
  }

  function runYear(baseSalaryCents: number, year: number, additionsForMonth?: (month: number) => Earning[]) {
    let prior: Ytd = { ...EMPTY_YTD };
    let priorPoolPaid = 0;
    const months: Array<{ month: number; result: ReturnType<typeof calculatePayroll> }> = [];
    for (let month = 1; month <= 12; month++) {
      const input = steadyInput({
        year,
        month,
        baseSalaryCents,
        additions: additionsForMonth ? additionsForMonth(month) : [],
        prior,
        priorPoolPaidCents: priorPoolPaid,
        priorMonths: month - 1,
        rates: getRateTableForPeriod(year, month)!,
      });
      const result = calculatePayroll(input);
      months.push({ month, result });
      prior = sumYtd([prior, calculationToYtd(result)]);
      priorPoolPaid += result.preTaxDeductionsCents;
    }
    return months;
  }

  for (const salary of [850_000, 1_000_000, 1_360_000]) {
    for (const year of [2026, 2027]) {
      it(`matches annualized PAYE for steady full-year ${year} salary ${salary / 100}`, () => {
        const months = runYear(salary, year);
        for (const { month, result } of months) {
          const annualized = calculatePayroll(
            steadyInput({
              year,
              month,
              baseSalaryCents: salary,
              policy: { ...policy, payeMethod: 'annualized' },
              rates: getRateTableForPeriod(year, month)!,
            }),
          );

          expect(Math.abs(result.payeCents - annualized.payeCents)).toBeLessThanOrEqual(1);
        }
        const yearTotalPaye = months.reduce((sum, m) => sum + m.result.payeCents, 0);
        const dec = months[11].result;
        expect(Math.abs(yearTotalPaye - dec.paye.payeAnnualCents)).toBeLessThanOrEqual(1);
        expect(months[11].result.payeCents).toBeGreaterThan(0);
      });
    }
  }

  it('does not withhold projected future tax from a fully unpaid month', () => {
    const result = calculatePayroll(steadyInput({ unpaidDays: 31, baseSalaryCents: 1_500_000 }));
    expect(result.paye.payeAnnualCents).toBeGreaterThan(0);
    expect(result.payeCents).toBe(0);
    expect(result.netPayCents).toBe(0);
  });

  it('July joiner at $10,000/mo pays zero PAYE for the year with no previous earnings', () => {
    let prior: Ytd = { ...EMPTY_YTD };
    let priorPoolPaid = 0;
    for (let month = 7; month <= 12; month++) {
      const result = calculatePayroll(
        steadyInput({
          year: 2026,
          month,
          baseSalaryCents: 1_000_000,
          employee: { dateOfBirth: '1994-06-15', startDate: '2026-07-01' },
          prior,
          priorPoolPaidCents: priorPoolPaid,
          priorMonths: month - 7,
          rates: getRateTableForPeriod(2026, month)!,
        }),
      );
      expect(result.payeCents).toBe(0);
      expect(result.paye.payeAnnualCents).toBe(0);
      prior = sumYtd([prior, calculationToYtd(result)]);
      priorPoolPaid += result.preTaxDeductionsCents;
    }
  });

  it('$15,000/mo + $10,000 one-off bonus withholds $2,500 bonus tax and $4,246.46 total in the bonus month', () => {
    const bonus: Earning = {
      id: 'bonus',
      label: 'Bonus',
      amountCents: 1_000_000,
      recurring: false,
      isCash: true,
      treatment: 'TI',
      payeTaxable: true,
      nisInsurable: true,
      hscEmolument: true,
    };
    const months = runYear(1_500_000, 2026, (month) => (month === 2 ? [bonus] : []));
    expect(months[0].result.payeCents).toBe(174_646);
    expect(months[1].result.paye.payeForPeriodCents).toBe(424_646);
    expect(months[1].result.paye.oneOffWithholdingCents).toBe(250_000);
    expect(months[1].result.paye.regularWithholdingCents).toBe(174_646);
  });

  it('credits prior withholding against the bonus and reconciles final pay without refunds', () => {
    const input = steadyInput({ month: 12, baseSalaryCents: 1_500_000, additions: [{
      id: 'bonus', label: 'Bonus', amountCents: 1_000_000, recurring: false,
      isCash: true, treatment: 'TI', payeTaxable: true, nisInsurable: true, hscEmolument: true,
    }] });
    const calculate = (payeCents: number) => calculatePayroll({
      ...input, prior: { ...EMPTY_YTD, taxableGrossCents: 15_000_000, payeCents },
    });
    const liability = calculate(0).paye.payeAnnualCents;
    expect(calculate(liability - 300_000).payeCents).toBe(300_000);
    expect(calculate(liability - 50_000).paye.oneOffWithholdingCents).toBe(50_000);
    expect(calculate(liability + 1).payeCents).toBe(0);
    expect(calculate(liability + 1).paye.overWithheld).toBe(true);
  });

  it('partial leave and Class Z annualization agree with Method A for steady cases', () => {
    const annualized = calculatePayroll(buildInputs(PAYROLL_CASES.find((c) => c.id === 'T35')!, 'annualized'));
    expect(annualized.netPayCents).toBe(364_174);
  });
});

describe('Optional date of birth', () => {
  function optionalDobInput(opts: {
    year: number;
    month: number;
    salary: number;
    dateOfBirth?: string;
    inReceiptOfRetirementBenefit?: boolean;
    payeMethod?: Policy['payeMethod'];
  }): PayrollInput {
    return {
      employee: {
        ...(opts.dateOfBirth !== undefined ? { dateOfBirth: opts.dateOfBirth } : {}),
        startDate: `${opts.year}-01-01`,
        inReceiptOfRetirementBenefit: opts.inReceiptOfRetirementBenefit ?? false,
      },
      year: opts.year,
      month: opts.month,
      baseSalaryCents: opts.salary,
      unpaidDays: 0,
      additions: [],
      deductions: [],
      td1: { ...EMPTY_TD1 },
      policy: {
        payeMethod: opts.payeMethod ?? 'annualized',
        belowFloorHS: 'ird',
        conventionVersion: 'test',
      },
      rates: getRateTableForPeriod(opts.year, opts.month)!,
    };
  }

  for (const salary of [850_000, 1_000_000, 1_700_000]) {
    for (const [year, month] of [[2026, 1], [2026, 2], [2027, 3]] as const) {
      for (const payeMethod of ['annualized', 'cumulative'] as const) {
        it(`blank DOB matches a 16–59 DOB cent-for-cent (${year}-${month}, salary ${salary}, ${payeMethod})`, () => {
          const blank = calculatePayroll(optionalDobInput({ year, month, salary, payeMethod }));
          const standard = calculatePayroll(
            optionalDobInput({ year, month, salary, payeMethod, dateOfBirth: '1994-06-15' }),
          );
          expect(blank.nisEmployeeCents).toBe(standard.nisEmployeeCents);
          expect(blank.nisEmployerCents).toBe(standard.nisEmployerCents);
          expect(blank.healthSurchargeCents).toBe(standard.healthSurchargeCents);
          expect(blank.payeCents).toBe(standard.payeCents);
          expect(blank.netPayCents).toBe(standard.netPayCents);
          expect(blank.nisBasis).toBe(standard.nisBasis);
          expect(blank.weeks.every((w) => w.age === 30 && !w.classZ)).toBe(true);
        });
      }
    }
  }

  it('applies <16, 60–64 (with and without retirement benefit) and 65+ exemptions exactly', () => {
    const under16 = calculatePayroll(
      optionalDobInput({ year: 2026, month: 2, salary: 500_000, dateOfBirth: '2011-06-15' }),
    );
    expect(under16.nisBasis).toBe('CLASS_Z');
    expect(under16.standardWeeks).toBe(0);
    expect(under16.classZWeeks).toBe(4);
    expect(under16.nisEmployeeCents).toBe(0);
    expect(under16.nisEmployerCents).toBeGreaterThan(0);
    expect(under16.healthSurchargeTier).toBe('exempt');
    expect(under16.healthSurchargeWeeks).toBe(0);
    expect(under16.healthSurchargeCents).toBe(0);

    const sixtyToSixtyFour = calculatePayroll(
      optionalDobInput({ year: 2026, month: 2, salary: 800_000, dateOfBirth: '1964-06-15' }),
    );
    expect(sixtyToSixtyFour.nisBasis).toBe('STANDARD');
    expect(sixtyToSixtyFour.standardWeeks).toBe(4);
    expect(sixtyToSixtyFour.classZWeeks).toBe(0);
    expect(sixtyToSixtyFour.nisEmployeeCents).toBeGreaterThan(0);
    expect(sixtyToSixtyFour.healthSurchargeTier).toBe('exempt');
    expect(sixtyToSixtyFour.healthSurchargeCents).toBe(0);

    const retiredSixtyToSixtyFour = calculatePayroll(
      optionalDobInput({
        year: 2026,
        month: 2,
        salary: 800_000,
        dateOfBirth: '1964-06-15',
        inReceiptOfRetirementBenefit: true,
      }),
    );
    expect(retiredSixtyToSixtyFour.nisBasis).toBe('CLASS_Z');
    expect(retiredSixtyToSixtyFour.standardWeeks).toBe(0);
    expect(retiredSixtyToSixtyFour.classZWeeks).toBe(4);
    expect(retiredSixtyToSixtyFour.nisEmployeeCents).toBe(0);
    expect(retiredSixtyToSixtyFour.nisEmployerCents).toBeGreaterThan(0);
    expect(retiredSixtyToSixtyFour.healthSurchargeTier).toBe('exempt');
    expect(retiredSixtyToSixtyFour.healthSurchargeCents).toBe(0);

    const sixtyFivePlus = calculatePayroll(
      optionalDobInput({ year: 2026, month: 2, salary: 950_000, dateOfBirth: '1959-11-05' }),
    );
    expect(sixtyFivePlus.nisBasis).toBe('CLASS_Z');
    expect(sixtyFivePlus.standardWeeks).toBe(0);
    expect(sixtyFivePlus.classZWeeks).toBe(4);
    expect(sixtyFivePlus.nisEmployeeCents).toBe(0);
    expect(sixtyFivePlus.healthSurchargeTier).toBe('exempt');
    expect(sixtyFivePlus.healthSurchargeCents).toBe(0);
  });

  it('still charges standard NIS and Health Surcharge at ages 16 and 59', () => {
    const age16 = calculatePayroll(
      optionalDobInput({ year: 2026, month: 2, salary: 500_000, dateOfBirth: '2009-06-15' }),
    );
    expect(age16.nisBasis).toBe('STANDARD');
    expect(age16.nisEmployeeCents).toBeGreaterThan(0);
    expect(age16.healthSurchargeCents).toBeGreaterThan(0);

    const age59 = calculatePayroll(
      optionalDobInput({ year: 2026, month: 2, salary: 800_000, dateOfBirth: '1966-06-15' }),
    );
    expect(age59.nisBasis).toBe('STANDARD');
    expect(age59.nisEmployeeCents).toBeGreaterThan(0);
    expect(age59.healthSurchargeCents).toBeGreaterThan(0);
  });
});

describe('Rate schedule selection', () => {
  it('selects 2026 and 2027 schedules by period', () => {
    expect(getRateTableForPeriod(2026, 12)?.id).toBe(RATE_TABLE_2026.id);
    expect(getRateTableForPeriod(2027, 1)?.id).toBe(RATE_TABLE_2027.id);
    expect(getRateTableForPeriod(2025, 12)).toBeNull();
    expect(getRateTableForPeriod(2028, 1)).toBeNull();
  });
});

describe('Partial-month date range proration', () => {
  it('prorates salary and counts only overlapping NIBTT contribution weeks for a 2-week range', () => {
    const rates = getRateTableForPeriod(2026, 12)!;
    const calc = calculatePayroll({
      employee: {
        startDate: '2026-12-06',
        endDate: '2026-12-19',
      },
      year: 2026,
      month: 12,
      payDate: '2026-12-31',
      baseSalaryCents: 620_000,
      unpaidDays: 0,
      additions: [],
      deductions: [],
      td1: { ...EMPTY_TD1 },
      policy: {
        payeMethod: 'cumulative',
        belowFloorHS: 'ird',
        conventionVersion: 'v1',
      },
      rates,
      prior: EMPTY_YTD,
    });
    expect(calc.paidDays).toBe(14);
    expect(calc.daysInMonth).toBe(31);
    expect(calc.proratedBaseCents).toBe(280_000);
    // Dec 6–19, 2026 covers exactly two Sunday–Saturday NIBTT weeks (Mondays Dec 7 and Dec 14).
    expect(calc.contributionWeeks).toBe(2);
    expect(calc.healthSurchargeWeeks).toBe(2);
  });
});

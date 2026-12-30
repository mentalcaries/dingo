import { describe, expect, it } from 'vitest';
import { getUpcomingDeadlines } from '@/domain/deadlines';
import {
  BUSINESS_LEVY_BPS,
  BUSINESS_LEVY_THRESHOLD_CENTS,
  CORPORATION_TAX_BPS,
  GREEN_FUND_LEVY_BPS,
  calculateQuarterlyLevies,
  currentQuarterInPortOfSpain,
  evaluateBusinessLevyAge,
  nextQuarter,
  parseFormationMonth,
  quarterLabel,
} from '@/domain/levies';
import { estimateAnnualIncomeTax } from '@/domain/incomeTax';
import { computeNisMonth, type NisMonthResult } from '@/domain/nis';
import {
  NIBTT_CSV_HEADER,
  buildNibttCsv,
  buildNibttCsvRow,
  nibttCsvFilename,
  serializeNibttCsv,
  validateNibttCsvRows,
  type NibttCsvPersonInput,
} from '@/domain/nibttCsv';
import { getRateTableForPeriod } from '@/domain/rates/schedules';
import { computeSuiteEmployeePayroll } from '@/v2/suite/payrollCalc';
import {
  createBlankStaffRow,
  isRowPopulated,
  parseStaffStorage,
  serializeStaffStorage,
} from '@/v2/suite/staffStorage';
import type { SuiteStaffRow } from '@/v2/suite/types';

describe('T&T filing deadlines', () => {
  it('sorts upcoming deadlines mid-month with exact labels', () => {
    const deadlines = getUpcomingDeadlines('2026-05-10');
    expect(deadlines.map((item) => item.label)).toEqual([
      'Health Surcharge & PAYE',
      'NIS Payments',
      'Quarterly Taxes',
    ]);
    expect(deadlines.map((item) => item.date)).toEqual([
      '2026-05-15',
      '2026-05-15',
      '2026-06-30',
    ]);
    expect(deadlines.map((item) => item.formattedDate)).toEqual(['15 May', '15 May', '30 Jun']);
    expect(deadlines.map((item) => item.targetTool)).toEqual(['bir', 'nis', 'levies']);
    expect(deadlines.some((item) => /grace period/i.test(item.label))).toBe(false);
    expect(deadlines.some((item) => /BIR|NIBTT/i.test(item.label))).toBe(false);
  });

  it('keeps the 15th deadline on the 15th', () => {
    const deadlines = getUpcomingDeadlines('2026-06-15');
    const paye = deadlines.find((item) => item.targetTool === 'bir')!;
    const nis = deadlines.find((item) => item.targetTool === 'nis')!;
    expect(paye.date).toBe('2026-06-15');
    expect(nis.date).toBe('2026-06-15');
    expect(paye.formattedDate).toBe('15 Jun');
  });

  it('moves past the 15th to the following month', () => {
    const deadlines = getUpcomingDeadlines('2026-06-16');
    expect(deadlines.find((item) => item.targetTool === 'bir')!.date).toBe('2026-07-15');
    expect(deadlines.find((item) => item.targetTool === 'nis')!.date).toBe('2026-07-15');
    expect(deadlines.find((item) => item.targetTool === 'levies')!.date).toBe('2026-06-30');
    expect(deadlines[0].targetTool).toBe('levies');
  });

  it('rolls December deadlines into January of the next year', () => {
    const deadlines = getUpcomingDeadlines('2026-12-20');
    expect(deadlines.find((item) => item.targetTool === 'bir')!.date).toBe('2027-01-15');
    expect(deadlines.find((item) => item.targetTool === 'nis')!.date).toBe('2027-01-15');
    expect(deadlines.find((item) => item.targetTool === 'bir')!.formattedDate).toBe('15 Jan');
    expect(deadlines.find((item) => item.targetTool === 'levies')!.date).toBe('2026-12-31');
  });

  it('attaches the filing period before each deadline date', () => {
    const december = getUpcomingDeadlines('2026-12-20');
    expect(december.find((item) => item.targetTool === 'bir')!.period).toEqual({
      kind: 'month',
      year: 2026,
      month: 12,
    });
    expect(december.find((item) => item.targetTool === 'nis')!.period).toEqual({
      kind: 'month',
      year: 2026,
      month: 12,
    });
    expect(december.find((item) => item.targetTool === 'levies')!.period).toEqual({
      kind: 'quarter',
      year: 2026,
      quarter: 4,
    });

    const midMay = getUpcomingDeadlines('2026-05-10');
    expect(midMay.find((item) => item.targetTool === 'bir')!.period).toEqual({
      kind: 'month',
      year: 2026,
      month: 4,
    });
    expect(midMay.find((item) => item.targetTool === 'nis')!.period).toEqual({
      kind: 'month',
      year: 2026,
      month: 4,
    });
    expect(midMay.find((item) => item.targetTool === 'levies')!.period).toEqual({
      kind: 'quarter',
      year: 2026,
      quarter: 2,
    });

    const jan15 = getUpcomingDeadlines('2027-01-15');
    expect(jan15.find((item) => item.targetTool === 'bir')!.period).toEqual({
      kind: 'month',
      year: 2026,
      month: 12,
    });
    expect(jan15.find((item) => item.targetTool === 'nis')!.period).toEqual({
      kind: 'month',
      year: 2026,
      month: 12,
    });
  });

  it.each([
    ['2026-03-31', '2026-03-31'],
    ['2026-04-01', '2026-06-30'],
    ['2026-06-30', '2026-06-30'],
    ['2026-07-01', '2026-09-30'],
    ['2026-09-30', '2026-09-30'],
    ['2026-10-01', '2026-12-31'],
    ['2026-12-31', '2026-12-31'],
    ['2027-01-01', '2027-03-31'],
  ])('aligns levy deadline for %s to %s', (reference, expected) => {
    const deadlines = getUpcomingDeadlines(reference);
    const levies = deadlines.find((item) => item.targetTool === 'levies')!;
    expect(levies.date).toBe(expected);
    expect(levies.label).toBe('Quarterly Taxes');
  });
});

describe('Quarterly Taxes (Green Fund, Business Levy, Corporation Tax)', () => {
  it('uses the published rates and quarter helpers', () => {
    expect(BUSINESS_LEVY_BPS).toBe(60);
    expect(GREEN_FUND_LEVY_BPS).toBe(30);
    expect(CORPORATION_TAX_BPS).toBe(3000);
    expect(BUSINESS_LEVY_THRESHOLD_CENTS).toBe(36_000_000);
    expect(parseFormationMonth('2024-05')).toEqual({ year: 2024, month: 5 });
    expect(parseFormationMonth('2024-13')).toBeNull();
    expect(parseFormationMonth('')).toBeNull();
    expect(quarterLabel(2026, 4)).toBe('Q4 2026 · Oct–Dec');
    expect(quarterLabel(2027, 1)).toBe('Q1 2027 · Jan–Mar');
    expect(nextQuarter(2026, 4, 1)).toEqual({ year: 2027, quarter: 1 });
    expect(nextQuarter(2026, 1, -1)).toEqual({ year: 2025, quarter: 4 });
    expect(nextQuarter(2026, 1, 5)).toEqual({ year: 2027, quarter: 2 });
    expect(currentQuarterInPortOfSpain(new Date('2026-12-15T12:00:00Z'))).toEqual({
      year: 2026,
      quarter: 4,
    });
    expect(currentQuarterInPortOfSpain(new Date('2027-01-10T12:00:00Z'))).toEqual({
      year: 2027,
      quarter: 1,
    });
  });

  it('calculates standard Q4 levies on TT$240,000.00 with zero profit', () => {
    const result = calculateQuarterlyLevies({
      year: 2026,
      quarter: 4,
      grossReceiptsCents: 24_000_000,
      registeredWithinThreeYears: false,
    });
    expect(result.greenFundLevyCents).toBe(72_000);
    expect(result.corporationTaxCents).toBe(0);
    expect(result.businessLevyGrossCents).toBe(144_000);
    expect(result.businessLevyCreditCents).toBe(0);
    expect(result.businessLevyCents).toBe(144_000);
    expect(result.totalCents).toBe(216_000);
    expect(result.lines).toEqual([
      { label: 'Green Fund Levy (0.3%)', amountCents: 72_000 },
      { label: 'Business Levy (0.6%)', amountCents: 144_000 },
    ]);
  });

  it('exempts Business Levy under 3 years (via toggle or formationMonth) while keeping Green Fund Levy from Day 1', () => {
    for (const extra of [
      { registeredWithinThreeYears: true },
      { formationMonth: '2025-01' },
    ]) {
      const result = calculateQuarterlyLevies({
        year: 2026,
        quarter: 4,
        grossReceiptsCents: 24_000_000,
        netProfitCents: 2_000_000,
        ...extra,
      });
      expect(result.threeYearStatus).toBe('exempt');
      expect(result.businessLevyExempt).toBe(true);
      expect(result.businessLevyCents).toBe(0);
      expect(result.greenFundLevyCents).toBe(72_000);
      expect(result.corporationTaxCents).toBe(600_000);
      expect(result.totalCents).toBe(672_000);
      expect(result.lines).toEqual([
        { label: 'Green Fund Levy (0.3%)', amountCents: 72_000 },
        { label: 'Corporation Tax (30%)', amountCents: 600_000 },
      ]);
    }

    // Exact 36-month boundary: formed Jan 2024 -> exempt in Q4 2026, applicable in Q1 2027
    expect(evaluateBusinessLevyAge(2026, 4, '2024-01')).toEqual({
      status: 'exempt',
      source: 'formation',
      anniversaryLabel: 'January 2027',
    });
    expect(evaluateBusinessLevyAge(2027, 1, '2024-01')).toEqual({
      status: 'applicable',
      source: 'formation',
      anniversaryLabel: 'January 2027',
    });

    // Under 3 years with zero profit pays ONLY Green Fund Levy
    const zeroProfitNew = calculateQuarterlyLevies({
      year: 2026,
      quarter: 4,
      grossReceiptsCents: 24_000_000,
      netProfitCents: 0,
      formationMonth: '2024-01',
    });
    expect(zeroProfitNew.businessLevyCents).toBe(0);
    expect(zeroProfitNew.corporationTaxCents).toBe(0);
    expect(zeroProfitNew.greenFundLevyCents).toBe(72_000);
    expect(zeroProfitNew.totalCents).toBe(72_000);
    expect(zeroProfitNew.lines).toEqual([
      { label: 'Green Fund Levy (0.3%)', amountCents: 72_000 },
    ]);
  });

  it('handles mid-quarter 3-year anniversary for Business Levy while applying Green Fund Levy to full revenue', () => {
    const age = evaluateBusinessLevyAge(2027, 2, '2024-05');
    expect(age).toEqual({
      status: 'partial',
      source: 'formation',
      anniversaryLabel: 'May 2027',
    });

    const result = calculateQuarterlyLevies({
      year: 2027,
      quarter: 2,
      grossReceiptsCents: 20_000_000,
      formationMonth: '2024-05',
      postAnniversaryReceiptsCents: 10_000_000,
    });
    expect(result.greenFundLevyCents).toBe(60_000); // 0.3% of full $200,000
    expect(result.businessLevyBaseCents).toBe(10_000_000);
    expect(result.businessLevyCents).toBe(60_000); // 0.6% of post-anniversary $100,000
    expect(result.totalCents).toBe(120_000);
  });

  it('credits Corporation Tax against Business Levy when Corp Tax exceeds Business Levy', () => {
    const result = calculateQuarterlyLevies({
      year: 2026,
      quarter: 4,
      grossReceiptsCents: 20_000_000, // $200k -> BL $1,200, GFL $600
      netProfitCents: 2_000_000, // $20k -> CT $6,000
      formationMonth: '2020-01',
    });
    expect(result.threeYearStatus).toBe('applicable');
    expect(result.greenFundLevyCents).toBe(60_000);
    expect(result.corporationTaxCents).toBe(600_000);
    expect(result.businessLevyGrossCents).toBe(120_000);
    expect(result.businessLevyCreditCents).toBe(120_000);
    expect(result.businessLevyCents).toBe(0);
    expect(result.totalCents).toBe(660_000);
    expect(result.lines).toEqual([
      { label: 'Green Fund Levy (0.3%)', amountCents: 60_000 },
      { label: 'Corporation Tax (30%)', amountCents: 600_000 },
    ]);
  });

  it('adds only the Business Levy balance when Business Levy exceeds Corporation Tax', () => {
    const result = calculateQuarterlyLevies({
      year: 2026,
      quarter: 4,
      grossReceiptsCents: 20_000_000, // $200k -> BL $1,200, GFL $600
      netProfitCents: 200_000, // $2k -> CT $600
      formationMonth: '2020-01',
    });
    expect(result.greenFundLevyCents).toBe(60_000);
    expect(result.corporationTaxCents).toBe(60_000);
    expect(result.businessLevyGrossCents).toBe(120_000);
    expect(result.businessLevyCreditCents).toBe(60_000);
    expect(result.businessLevyCents).toBe(60_000);
    expect(result.totalCents).toBe(180_000);
    expect(result.lines).toEqual([
      { label: 'Green Fund Levy (0.3%)', amountCents: 60_000 },
      { label: 'Corporation Tax (30%)', amountCents: 60_000 },
      { label: 'Business Levy balance', amountCents: 60_000 },
    ]);
  });

  it('exempts Business Levy under TT$360,000 turnover toggle while keeping Green Fund Levy', () => {
    const result = calculateQuarterlyLevies({
      year: 2026,
      quarter: 4,
      grossReceiptsCents: 8_000_000,
      formationMonth: '2020-01',
      underTurnoverThreshold: true,
    });
    expect(result.businessLevyExempt).toBe(true);
    expect(result.businessLevyCents).toBe(0);
    expect(result.greenFundLevyCents).toBe(24_000);
    expect(result.totalCents).toBe(24_000);
  });

  it('returns zero and no lines for zero or negative receipts and profit', () => {
    for (const grossReceiptsCents of [0, -100_000]) {
      const result = calculateQuarterlyLevies({
        year: 2026,
        quarter: 1,
        grossReceiptsCents,
        netProfitCents: 0,
        registeredWithinThreeYears: false,
      });
      expect(result.businessLevyCents).toBe(0);
      expect(result.greenFundLevyCents).toBe(0);
      expect(result.corporationTaxCents).toBe(0);
      expect(result.totalCents).toBe(0);
      expect(result.lines).toEqual([]);
    }
  });

  it('rounds half-up on odd cents and hides zero-value lines', () => {
    const result = calculateQuarterlyLevies({
      year: 2027,
      quarter: 2,
      grossReceiptsCents: 250,
      registeredWithinThreeYears: false,
    });
    expect(result.businessLevyCents).toBe(2);
    expect(result.greenFundLevyCents).toBe(1);
    expect(result.totalCents).toBe(3);
    expect(result.lines).toEqual([
      { label: 'Green Fund Levy (0.3%)', amountCents: 1 },
      { label: 'Business Levy (0.6%)', amountCents: 2 },
    ]);

    const tiny = calculateQuarterlyLevies({
      year: 2027,
      quarter: 2,
      grossReceiptsCents: 1,
      registeredWithinThreeYears: false,
    });
    expect(tiny.totalCents).toBe(0);
    expect(tiny.lines).toEqual([]);
  });
});

describe('Annual income tax estimator', () => {
  it('returns zero tax and empty brackets below the personal allowance', () => {
    const estimate = estimateAnnualIncomeTax({
      taxYear: 2026,
      annualGrossCents: 8_000_000,
    });
    expect(estimate.personalAllowanceCents).toBe(9_000_000);
    expect(estimate.deductibleNisCents).toBe(0);
    expect(estimate.chargeableIncomeCents).toBe(0);
    expect(estimate.annualTaxCents).toBe(0);
    expect(estimate.monthlyEquivalentCents).toBe(0);
    expect(estimate.brackets).toEqual([]);
  });

  it('computes the 25% band for TT$168,000.00 gross with TT$5,856.00 NIS', () => {
    const estimate = estimateAnnualIncomeTax({
      taxYear: 2026,
      annualGrossCents: 16_800_000,
      annualEmployeeNisCents: 585_600,
    });
    expect(estimate.personalAllowanceCents).toBe(9_000_000);
    expect(estimate.deductibleNisCents).toBe(409_920);
    expect(estimate.chargeableIncomeCents).toBe(7_390_080);
    expect(estimate.annualTaxCents).toBe(1_847_520);
    expect(estimate.monthlyEquivalentCents).toBe(153_960);
    expect(estimate.brackets).toEqual([
      { label: '25%', rateBps: 2500, taxableCents: 7_390_080, taxCents: 1_847_520 },
    ]);
  });

  it('shows both 25% and 30% brackets above TT$1,000,000.00 chargeable income', () => {
    const estimate = estimateAnnualIncomeTax({
      taxYear: 2027,
      annualGrossCents: 130_000_000,
    });
    expect(estimate.chargeableIncomeCents).toBe(121_000_000);
    expect(estimate.brackets).toEqual([
      { label: '25%', rateBps: 2500, taxableCents: 100_000_000, taxCents: 25_000_000 },
      { label: '30%', rateBps: 3000, taxableCents: 21_000_000, taxCents: 6_300_000 },
    ]);
    expect(estimate.annualTaxCents).toBe(31_300_000);
    expect(estimate.monthlyEquivalentCents).toBe(2_608_333);
  });

  it('caps the 70% NIS deduction at TT$60,000.00', () => {
    const estimate = estimateAnnualIncomeTax({
      taxYear: 2026,
      annualGrossCents: 30_000_000,
      annualEmployeeNisCents: 10_000_000,
    });
    expect(estimate.deductibleNisCents).toBe(6_000_000);
    expect(estimate.chargeableIncomeCents).toBe(15_000_000);
  });

  it('rounds monthly equivalent half-up', () => {
    const estimate = estimateAnnualIncomeTax({
      taxYear: 2026,
      annualGrossCents: 9_000_128,
    });
    expect(estimate.chargeableIncomeCents).toBe(128);
    expect(estimate.annualTaxCents).toBe(32);
    expect(estimate.monthlyEquivalentCents).toBe(3);
  });
});

const EMPLOYEE_YEAR = 2026;
const EMPLOYEE_MONTH = 2;
const EMPLOYEE_SALARY_CENTS = 1_000_000;

function nisMonth(params: {
  year: number;
  month: number;
  salaryCents?: number;
  dateOfBirth?: string;
  startDate?: string;
  endDate?: string;
}): NisMonthResult {
  const salaryCents = params.salaryCents ?? EMPLOYEE_SALARY_CENTS;
  const rates = getRateTableForPeriod(params.year, params.month)!;
  return computeNisMonth({
    year: params.year,
    month: params.month,
    rates,
    insurableCents: salaryCents,
    cashGrossCents: salaryCents,
    dateOfBirth: params.dateOfBirth,
    startDate: params.startDate,
    endDate: params.endDate,
  });
}

function person(overrides: Partial<NibttCsvPersonInput> = {}): NibttCsvPersonInput {
  return {
    nisNumber: '010 123 456',
    fullName: 'Asha Mohammed',
    dateOfBirth: '1994-06-15',
    dateEmployed: '2026-01-05',
    salaryForPeriodCents: EMPLOYEE_SALARY_CENTS,
    nis: nisMonth({ year: EMPLOYEE_YEAR, month: EMPLOYEE_MONTH }),
    ...overrides,
  };
}

function weekTotal(result: NisMonthResult, index: number): string {
  const week = result.weeks[index];
  return String(week ? week.employeeCents + week.employerCents : 0);
}

describe('NIBTT Online NI Payment CSV', () => {
  it('uses the exact 11-column header', () => {
    expect(NIBTT_CSV_HEADER).toBe(
      'NationalInsuranceNumber,Surname,FirstName,DateOfBirth,DateEmployed,SalaryForPeriod,Week1,Week2,Week3,Week4,Week5',
    );
    const lines = buildNibttCsv([person()]).split('\n');
    expect(lines[0]).toBe(NIBTT_CSV_HEADER);
    expect(lines[0]).not.toMatch(/ $/);
    expect(lines[1].split(',')).toHaveLength(11);
  });

  it('fills Week5 with 0 in a 4-Monday month', () => {
    const result = nisMonth({ year: 2026, month: 2 });
    expect(result.weeks).toHaveLength(4);
    const row = buildNibttCsvRow(person({ nis: result }));
    expect(row.Week1).toBe(weekTotal(result, 0));
    expect(row.Week2).toBe(weekTotal(result, 1));
    expect(row.Week3).toBe(weekTotal(result, 2));
    expect(row.Week4).toBe(weekTotal(result, 3));
    expect(row.Week5).toBe('0');
    expect(Number(row.Week1)).toBeGreaterThan(0);
  });

  it('fills all five weeks in a 5-Monday month', () => {
    const result = nisMonth({ year: 2026, month: 3 });
    expect(result.weeks).toHaveLength(5);
    const row = buildNibttCsvRow(person({ nis: result }));
    for (const key of ['Week1', 'Week2', 'Week3', 'Week4', 'Week5'] as const) {
      expect(row[key]).toBe(weekTotal(result, Number(key.slice(4)) - 1));
      expect(Number(row[key])).toBeGreaterThan(0);
    }
  });

  it('serializes zeros for unworked weeks in a partial-month worked range', () => {
    const result = nisMonth({
      year: 2026,
      month: 12,
      startDate: '2026-12-06',
      endDate: '2026-12-19',
    });
    expect(result.weeks).toHaveLength(4);
    const row = buildNibttCsvRow(person({ nis: result }));
    expect(row.Week1).toBe(weekTotal(result, 0));
    expect(row.Week2).toBe(weekTotal(result, 1));
    expect(row.Week3).toBe('0');
    expect(row.Week4).toBe('0');
    expect(row.Week5).toBe('0');
    expect(Number(row.Week1)).toBeGreaterThan(0);
    expect(Number(row.Week2)).toBeGreaterThan(0);
  });

  it('uses employee + employer totals for Class Z weeks', () => {
    const result = nisMonth({
      year: 2026,
      month: 2,
      dateOfBirth: '1958-01-01',
    });
    expect(result.classZWeeks).toBe(4);
    expect(result.nisEmployeeCents).toBe(0);
    const row = buildNibttCsvRow(person({ nis: result }));
    expect(row.Week1).toBe(String(result.classZWeeklyCents));
    expect(Number(row.Week1)).toBeGreaterThan(0);
    expect(row.Week4).toBe(String(result.classZWeeklyCents));
    expect(row.Week5).toBe('0');
  });

  it('applies distinct 2026 and 2027 NIS rate tables', () => {
    const result2026 = nisMonth({ year: 2026, month: 1 });
    const result2027 = nisMonth({ year: 2027, month: 1 });
    const row2026 = buildNibttCsvRow(person({ nis: result2026 }));
    const row2027 = buildNibttCsvRow(person({ nis: result2027 }));
    expect(row2026.Week1).toBe(weekTotal(result2026, 0));
    expect(row2027.Week1).toBe(weekTotal(result2027, 0));
    expect(Number(row2027.Week1)).toBeGreaterThan(Number(row2026.Week1));
    expect(row2026.Week5).toBe('0');
    expect(row2027.Week5).toBe('0');
  });

  it('zero-fills omitted or invalid DOB and date employed', () => {
    const row = buildNibttCsvRow(
      person({ dateOfBirth: undefined, dateEmployed: 'not-a-date' }),
    );
    expect(row.DateOfBirth).toBe('0');
    expect(row.DateEmployed).toBe('0');
    expect(row.SalaryForPeriod).toBe('1000000');
  });

  it('strips punctuation, formats dates, and splits names', () => {
    const row = buildNibttCsvRow(
      person({
        nisNumber: '010-123-456',
        fullName: "O'Brien-Smith, José",
        dateOfBirth: '1994-06-15',
        dateEmployed: '2026-01-05',
        salaryForPeriodCents: 1_234_567,
      }),
    );
    expect(row.NationalInsuranceNumber).toBe('010123456');
    expect(row.Surname).toBe('JOSE');
    expect(row.FirstName).toBe('OBRIENSMITH');
    expect(row.DateOfBirth).toBe('19940615');
    expect(row.DateEmployed).toBe('20260105');
    expect(row.SalaryForPeriod).toBe('1234567');
    const serialized = serializeNibttCsv([row]);
    expect(serialized).not.toContain('$');
    expect(serialized.split('\n')[1].split(',').every((field) => field !== '' && field !== '-')).toBe(
      true,
    );
  });

  it('handles single-word names, multi-word first names, and explicit overrides', () => {
    const single = buildNibttCsvRow(person({ fullName: 'Cher' }));
    expect(single.Surname).toBe('CHER');
    expect(single.FirstName).toBe('0');

    const multi = buildNibttCsvRow(person({ fullName: 'Mary Ann Smith' }));
    expect(multi.Surname).toBe('SMITH');
    expect(multi.FirstName).toBe('MARY ANN');

    const override = buildNibttCsvRow(
      person({
        fullName: 'Asha Mohammed',
        surname: "O'Neil",
        firstName: 'Mary-Jane',
      }),
    );
    expect(override.Surname).toBe('ONEIL');
    expect(override.FirstName).toBe('MARYJANE');
  });

  it('formats the filename with a safe employer name and fallback', () => {
    expect(nibttCsvFilename('Kestrel Studio Ltd.', 2026, 1)).toBe(
      'KestrelStudioLtd_NI184_2026-01.csv',
    );
    expect(nibttCsvFilename('   ', 2026, 12)).toBe('Dingo_NI184_2026-12.csv');
    expect(nibttCsvFilename('!!!', 2027, 3)).toBe('Dingo_NI184_2027-03.csv');
  });

  it('validates rows with structured blocking errors and permits omitted dates', () => {
    const valid = validateNibttCsvRows([
      person({
        nisNumber: '010-123-456',
        dateOfBirth: undefined,
        dateEmployed: undefined,
      }),
    ]);
    expect(valid).toEqual([]);

    const issues = validateNibttCsvRows([
      person({ nisNumber: '' }),
      person({ nisNumber: '12345' }),
      person({ fullName: '   ' }),
      person({ nisNumber: '1234567890' }),
    ]);
    expect(issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          rowIndex: 0,
          rowNumber: 1,
          field: 'NationalInsuranceNumber',
        }),
        expect.objectContaining({
          rowIndex: 1,
          rowNumber: 2,
          field: 'NationalInsuranceNumber',
        }),
        expect.objectContaining({ rowIndex: 2, rowNumber: 3, field: 'FullName' }),
        expect.objectContaining({
          rowIndex: 3,
          rowNumber: 4,
          field: 'NationalInsuranceNumber',
        }),
      ]),
    );
    expect(issues).toHaveLength(4);
  });

  it('skips completely blank rows during validation and export', () => {
    const blank: NibttCsvPersonInput = {
      nisNumber: '',
      fullName: '',
      dateOfBirth: undefined,
      dateEmployed: undefined,
      salaryForPeriodCents: 0,
      nis: { weeks: [] },
    };
    expect(validateNibttCsvRows([person(), blank, blank])).toEqual([]);
    const lines = buildNibttCsv([person(), blank, blank]).split('\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe(NIBTT_CSV_HEADER);
    expect(lines[1]).toContain('MOHAMMED,ASHA');
  });

  it('rejects a non-blank named row with zero or negative salary', () => {
    for (const salaryForPeriodCents of [0, -100]) {
      const issues = validateNibttCsvRows([person({ salaryForPeriodCents })]);
      expect(issues).toEqual([
        expect.objectContaining({
          rowIndex: 0,
          rowNumber: 1,
          field: 'SalaryForPeriod',
          message: 'Gross salary must be greater than zero',
        }),
      ]);
    }
  });

  it('returns a clean blocking error when no employee rows remain', () => {
    const blank: NibttCsvPersonInput = {
      nisNumber: '',
      fullName: '',
      dateOfBirth: undefined,
      dateEmployed: undefined,
      salaryForPeriodCents: 0,
      nis: { weeks: [] },
    };
    for (const inputs of [[blank], []]) {
      expect(validateNibttCsvRows(inputs)).toEqual([
        {
          rowIndex: -1,
          rowNumber: 0,
          field: 'Rows',
          message: 'Add at least one employee with a salary before exporting CSV.',
        },
      ]);
    }
  });
});

describe('Connected monthly payroll workflow', () => {
  it('computes exact-cent parity across Payslips, NIS, BIR, and NIBTT CSV for partial-month employees', () => {
    const row: SuiteStaffRow = {
      ...createBlankStaffRow({ id: 'emp-1', includePaye: true }),
      fullName: 'Asha Mohammed',
      nisNumber: '010123456',
      dateOfBirth: '1994-06-15',
      dateEmployed: '2026-01-05',
      startDate: '2026-12-01',
      endDate: '2026-12-14',
      grossSalaryCents: 1_800_000,
      additions: [
        {
          id: 'add-1',
          label: 'Bonus',
          amountCents: 100_000,
          recurring: false,
          isCash: true,
          treatment: 'TI',
          payeTaxable: true,
          nisInsurable: true,
          hscEmolument: true,
        },
      ],
      deductions: [],
    };

    const withPaye = computeSuiteEmployeePayroll(row, { year: 2026, month: 12 });
    expect(withPaye.error).toBeNull();
    expect(withPaye.result).not.toBeNull();
    const res = withPaye.result!;

    // Dec 1–14, 2026 has exactly 2 Mondays (Dec 7 and Dec 14)
    expect(res.contributionWeeks).toBe(2);
    expect(res.healthSurchargeWeeks).toBe(2);
    expect(res.healthSurchargeCents).toBe(1_650); // 2 × TT$ 8.25
    expect(res.nisEmployeeCents).toBeGreaterThan(0);
    expect(res.nisEmployerCents).toBeGreaterThan(0);
    expect(res.payeCents).toBeGreaterThan(0);

    // NIBTT CSV uses the exact same insurable salary and weekly totals
    const csvRow = buildNibttCsvRow({
      nisNumber: row.nisNumber,
      fullName: row.fullName,
      dateOfBirth: row.dateOfBirth,
      dateEmployed: row.dateEmployed,
      salaryForPeriodCents: res.nisInsurableEarningsCents,
      nis: { weeks: res.weeks },
    });
    expect(Number(csvRow.SalaryForPeriod)).toBe(res.nisInsurableEarningsCents);
    const csvWeekSum =
      Number(csvRow.Week1) +
      Number(csvRow.Week2) +
      Number(csvRow.Week3) +
      Number(csvRow.Week4) +
      Number(csvRow.Week5);
    expect(csvWeekSum).toBe(res.nisEmployeeCents + res.nisEmployerCents);
    expect(csvRow.Week3).toBe('0');
    expect(csvRow.Week4).toBe('0');
    expect(csvRow.Week5).toBe('0');

    // When includePaye is false, PAYE is excluded from result while estimate keeps it
    const withoutPaye = computeSuiteEmployeePayroll(
      { ...row, includePaye: false },
      { year: 2026, month: 12 },
    );
    expect(withoutPaye.result!.payeCents).toBe(0);
    expect(withoutPaye.estimate!.payeCents).toBe(res.payeCents);
    expect(withoutPaye.result!.nisEmployeeCents).toBe(res.nisEmployeeCents);
    expect(withoutPaye.result!.nisEmployerCents).toBe(res.nisEmployerCents);
    expect(withoutPaye.result!.healthSurchargeCents).toBe(res.healthSurchargeCents);
    expect(withoutPaye.result!.netPayCents).toBe(res.netPayCents + res.payeCents);
  });

  it('keeps December 2026 and January 2027 rate tables distinct on the same employee', () => {
    const base: SuiteStaffRow = {
      ...createBlankStaffRow({ id: 'emp-rate', includePaye: true }),
      fullName: 'Goonthor',
      grossSalaryCents: 1_000_000,
    };
    const dec2026 = computeSuiteEmployeePayroll(base, { year: 2026, month: 12 }).result!;
    const jan2027 = computeSuiteEmployeePayroll(base, { year: 2027, month: 1 }).result!;
    expect(jan2027.nisEmployeeCents).toBeGreaterThan(dec2026.nisEmployeeCents);
    expect(jan2027.nisEmployerCents).toBeGreaterThan(dec2026.nisEmployerCents);
  });

  it('round-trips per-month storage and safely handles corrupted data', () => {
    const populated: SuiteStaffRow = {
      ...createBlankStaffRow({ id: 'emp-store', includePaye: true }),
      fullName: 'Asha Mohammed',
      nisNumber: '010123456',
      dateOfBirth: '1994-06-15',
      dateEmployed: '2026-01-05',
      startDate: '2026-12-01',
      endDate: '2026-12-14',
      grossSalaryCents: 800_000,
      additions: [
        {
          id: 'earn-1',
          label: 'Travel',
          amountCents: 50_000,
          recurring: true,
          isCash: true,
          treatment: 'TI',
          payeTaxable: true,
          nisInsurable: true,
          hscEmolument: true,
        },
      ],
      deductions: [],
    };
    const blank = createBlankStaffRow({ id: 'emp-blank' });
    expect(isRowPopulated(populated)).toBe(true);
    expect(isRowPopulated(blank)).toBe(false);

    const raw = serializeStaffStorage({
      period: { year: 2026, month: 12 },
      rowsByPeriod: {
        '2026-12': [populated],
        '2026-11': [blank],
      },
      activeRowIdByPeriod: {
        '2026-12': 'emp-store',
        '2026-11': 'emp-blank',
      },
    });
    const parsed = parseStaffStorage(raw)!;
    expect(parsed.period).toEqual({ year: 2026, month: 12 });
    expect(Object.keys(parsed.rowsByPeriod)).toEqual(['2026-12']);
    expect(parsed.rowsByPeriod['2026-12'][0].fullName).toBe('Asha Mohammed');
    expect(parsed.rowsByPeriod['2026-12'][0].grossSalaryCents).toBe(800_000);
    expect(parsed.rowsByPeriod['2026-12'][0].includePaye).toBe(true);
    expect(parsed.activeRowIdByPeriod['2026-12']).toBe('emp-store');

    expect(parseStaffStorage(null)).toBeNull();
    expect(parseStaffStorage('{not-json')).toBeNull();
    expect(parseStaffStorage('[]')).toBeNull();

    const sanitized = parseStaffStorage(
      JSON.stringify({
        period: { year: 2026, month: 12 },
        rowsByPeriod: {
          '2026-12': [
            {
              id: 'bad-1',
              fullName: 'Test',
              nisNumber: '010-123-456',
              grossSalaryCents: -500,
              dateOfBirth: 'bad-date',
              includePaye: 'yes',
            },
          ],
          invalid: [],
        },
      }),
    )!;
    expect(sanitized.rowsByPeriod['2026-12'][0].nisNumber).toBe('010123456');
    expect(sanitized.rowsByPeriod['2026-12'][0].grossSalaryCents).toBe(0);
    expect(sanitized.rowsByPeriod['2026-12'][0].dateOfBirth).toBe('');
    expect(sanitized.rowsByPeriod.invalid).toBeUndefined();
  });
});

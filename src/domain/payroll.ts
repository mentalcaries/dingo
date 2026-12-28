import type {
  Calculation,
  Deduction,
  Earning,
  PayeDetails,
  Period,
  RateTable,
  ResolvedEarningLine,
  Td1Reliefs,
  Week,
  Ytd,
} from './types';
import { EMPTY_YTD } from './types';
import { computePaidDays, daysInMonth as calendarDaysInMonth, periodEndDate, parseDateOnly } from './calendar';
import { formatTTD, roundRational } from './money';
import { resolveEarnings } from './earnings';
import { computeNisMonth, type NisMonthResult } from './nis';
import { computeHealthSurchargeMonth, type HealthSurchargeMonthResult } from './health';
import { computePayeAnnualized, computePayeCumulative } from './paye';
import { buildExplanations } from './explanations';
import { CONVENTION_VERSION, getRateTableForPeriod } from './rates/schedules';
import type { Policy, PayrollInput } from './types';

type EmployeeAgeInfo = PayrollInput['employee'];

export interface MonthParts {
  year: number;
  month: number;
  daysInMonth: number;
  paidDays: number;
  unpaidDays: number;
  proratedBaseCents: number;
  earningsLines: ResolvedEarningLine[];
  grossCashCents: number;
  nonCashValueCents: number;
  taxableGrossCents: number;
  nisInsurableEarningsCents: number;
  healthEmolumentsCents: number;
  nis: NisMonthResult;
  health: HealthSurchargeMonthResult;
  weeks: Week[];
  preTaxDeductionsCents: number;
  postTaxDeductionsCents: number;
  deductionWarnings: string[];
  resolvedWarnings: string[];
}

function isPreTax(d: Deduction): boolean {
  return d.kind !== 'post-tax';
}

function computeMonthParts(args: {
  year: number;
  month: number;
  rates: RateTable;
  baseSalaryCents: number;
  unpaidDays: number;
  additions: Earning[];
  deductions: Deduction[];
  employee: EmployeeAgeInfo;
  policy: Policy;
}): MonthParts {
  const { year, month, rates, baseSalaryCents, unpaidDays, additions, deductions, employee, policy } = args;
  const totalDays = calendarDaysInMonth(year, month);
  const paidInfo = computePaidDays({
    year,
    month,
    startDate: employee.startDate,
    endDate: employee.endDate,
    unpaidDays,
  });
  const proratedBaseCents =
    paidInfo.paidDays >= totalDays
      ? Math.max(0, Math.round(baseSalaryCents))
      : paidInfo.paidDays <= 0
        ? 0
        : roundRational(BigInt(Math.max(0, Math.round(baseSalaryCents))) * BigInt(paidInfo.paidDays), BigInt(totalDays));

  const unpaid = Math.min(Math.max(0, Math.round(unpaidDays || 0)), totalDays);
  const resolved = resolveEarnings(additions, periodEndDate(year, month));

  const grossCashCents = proratedBaseCents + resolved.additionsCashCents;
  const taxableGrossCents = proratedBaseCents + resolved.additionsTaxableCents;
  const nisInsurableEarningsCents = proratedBaseCents + resolved.additionsInsurableCents;
  const healthEmolumentsCents = proratedBaseCents + resolved.additionsHscCents;

  const nis = computeNisMonth({
    year,
    month,
    rates,
    insurableCents: nisInsurableEarningsCents,
    cashGrossCents: grossCashCents,
    dateOfBirth: employee.dateOfBirth,
    startDate: employee.startDate,
    endDate: employee.endDate,
    inReceiptOfRetirementBenefit: employee.inReceiptOfRetirementBenefit,
  });

  const health = computeHealthSurchargeMonth({
    schedule: rates.healthSurcharge,
    healthEmolumentsCents,
    weeks: nis.weeks,
    countedMondays: nis.countedMondays,
    dateOfBirth: employee.dateOfBirth,
    hsExemptPensionOnly: employee.hsExemptPensionOnly,
    hsExemptNibttBenefit: employee.hsExemptNibttBenefit,
    belowFloorHsPolicy: policy.belowFloorHS,
    nisHasClass: nis.classRow !== null,
  });

  const weeks: Week[] = nis.weeks.map((w, i) => ({
    ...w,
    hsCents: health.weekRateByIdx.get(i) ?? 0,
    hsRateCents: health.weekRateByIdx.has(i) ? health.weeklyRateCents : 0,
  }));

  let preTaxDeductionsCents = 0;
  let postTaxDeductionsCents = 0;
  const deductionWarnings: string[] = [];
  for (const d of deductions) {
    const amount = Math.max(0, Math.round(d.amountCents));
    if (isPreTax(d)) preTaxDeductionsCents += amount;
    else postTaxDeductionsCents += amount;
    if (!d.authorized) {
      deductionWarnings.push(`${d.label}: employee authorization is required before deducting.`);
    }
  }

  return {
    year,
    month,
    daysInMonth: totalDays,
    paidDays: paidInfo.paidDays,
    unpaidDays: unpaid,
    proratedBaseCents,
    earningsLines: resolved.lines,
    grossCashCents,
    nonCashValueCents: resolved.nonCashValueCents,
    taxableGrossCents,
    nisInsurableEarningsCents,
    healthEmolumentsCents,
    nis,
    health,
    weeks,
    preTaxDeductionsCents,
    postTaxDeductionsCents,
    deductionWarnings,
    resolvedWarnings: resolved.warnings,
  };
}

function finalEmploymentMonth(args: {
  year: number;
  month: number;
  endDate?: string;
}): number {
  const { year, month, endDate } = args;
  let finalMonth = 12;
  if (endDate) {
    const p = parseDateOnly(endDate);
    if (p) {
      if (p.year < year) finalMonth = month;
      else if (p.year === year && p.month < finalMonth) finalMonth = Math.max(month, p.month);
    }
  }
  return finalMonth;
}

function round0(n: number): number {
  return n === 0 ? 0 : n;
}

export function calculatePayroll(input: PayrollInput): Calculation {
  const { year, month } = input;
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new Error('Invalid pay period');
  }
  const rates = input.rates ?? getRateTableForPeriod(year, month);
  if (!rates) throw new Error(`Rates unavailable for ${year}-${String(month).padStart(2, '0')}`);
  const policy: Policy = input.policy ?? {
    payeMethod: 'cumulative',
    belowFloorHS: 'ird',
    conventionVersion: CONVENTION_VERSION,
  };
  const td1: Td1Reliefs = {
    tertiaryEducationAnnualCents: Math.max(0, Math.round(input.td1?.tertiaryEducationAnnualCents ?? 0)),
    firstTimeHomeAnnualCents: Math.max(0, Math.round(input.td1?.firstTimeHomeAnnualCents ?? 0)),
    alimonyAnnualCents: Math.max(0, Math.round(input.td1?.alimonyAnnualCents ?? 0)),
    outsidePoolAnnualCents: Math.max(0, Math.round(input.td1?.outsidePoolAnnualCents ?? 0)),
  };
  const prior: Ytd = input.prior ?? EMPTY_YTD;
  const priorPoolPaid = Math.max(
    0,
    Math.round(input.priorPoolPaidCents ?? prior.preTaxDeductionsCents ?? 0),
  );

  const actual = computeMonthParts({
    year,
    month,
    rates,
    baseSalaryCents: input.baseSalaryCents,
    unpaidDays: input.unpaidDays,
    additions: input.additions,
    deductions: input.deductions,
    employee: input.employee,
    policy,
  });

  const annualizedCheck = computePayeAnnualized({
    taxableGrossCents: actual.taxableGrossCents,
    annualEmployeeNisBaseCents: actual.nis.annualEmployeeNisBaseCents,
    monthlyPreTaxPoolCents: actual.preTaxDeductionsCents,
    td1,
    paye: rates.paye,
  });

  let payeDetails: PayeDetails;
  if (policy.payeMethod === 'annualized') {
    payeDetails = {
      method: 'annualized',
      annualizedTaxableCents: annualizedCheck.annualizedTaxableCents,
      annualEmployeeNisBaseCents: annualizedCheck.annualEmployeeNisBaseCents,
      deduction70PctNisCents: annualizedCheck.deduction70PctNisCents,
      approvedPensionAnnualCents: annualizedCheck.approvedPensionAnnualCents,
      combinedBeforeCapCents: annualizedCheck.combinedBeforeCapCents,
      combinedAllowedCents: annualizedCheck.combinedAllowedCents,
      capApplied: annualizedCheck.capApplied,
      otherTd1DeductionsCents: annualizedCheck.otherTd1DeductionsCents,
      personalAllowanceCents: annualizedCheck.personalAllowanceCents,
      chargeableIncomeCents: annualizedCheck.chargeableIncomeCents,
      payeAnnualCents: annualizedCheck.payeAnnualCents,
      payeMonthlyCents: annualizedCheck.payeMonthlyCents,
      payeForPeriodCents: annualizedCheck.payeMonthlyCents,
      payeAnnualizedCheckMonthlyCents: annualizedCheck.payeMonthlyCents,
      bands: annualizedCheck.bands,
    };
  } else {
    const recurringAdditions = input.additions.filter((a) => a.recurring);
    const recurringDeductions = input.deductions.filter((d) => d.recurring);
    const regular = computeMonthParts({
      year,
      month,
      rates,
      baseSalaryCents: input.baseSalaryCents,
      unpaidDays: input.unpaidDays,
      additions: recurringAdditions,
      deductions: recurringDeductions,
      employee: input.employee,
      policy,
    });

    const finalMonth = finalEmploymentMonth({ year, month, endDate: input.employee.endDate });
    const futureRegular: Array<{ taxableCents: number; employeeNisCents: number; poolCents: number }> = [];
    for (let m = month + 1; m <= finalMonth; m++) {
      const future = computeMonthParts({
        year,
        month: m,
        rates,
        baseSalaryCents: input.baseSalaryCents,
        unpaidDays: 0,
        additions: recurringAdditions,
        deductions: recurringDeductions,
        employee: input.employee,
        policy,
      });
      futureRegular.push({
        taxableCents: future.taxableGrossCents,
        employeeNisCents: future.nis.nisEmployeeCents,
        poolCents: future.preTaxDeductionsCents,
      });
    }

    const remainingPeriods = Math.max(1, finalMonth - month + 1);
    const cumulative = computePayeCumulative({
      priorTaxableCents: prior.taxableGrossCents,
      priorEmployeeNisCents: prior.employeeNisCents,
      priorPayeCents: prior.payeCents,
      priorPoolPaidCents: priorPoolPaid,
      currentRegularTaxableCents: regular.taxableGrossCents,
      currentRegularEmployeeNisCents: regular.nis.nisEmployeeCents,
      currentRegularPoolCents: regular.preTaxDeductionsCents,
      currentActualTaxableCents: actual.taxableGrossCents,
      currentActualEmployeeNisCents: actual.nis.nisEmployeeCents,
      currentActualPoolCents: actual.preTaxDeductionsCents,
      futureRegular,
      remainingPeriods,
      td1,
      paye: rates.paye,
    });

    const withAnnual = cumulative.withAnnual;
    payeDetails = {
      method: 'cumulative',
      annualizedTaxableCents: withAnnual.annualizedTaxableCents,
      annualEmployeeNisBaseCents: withAnnual.annualEmployeeNisBaseCents,
      deduction70PctNisCents: withAnnual.deduction70PctNisCents,
      approvedPensionAnnualCents: withAnnual.approvedPensionAnnualCents,
      combinedBeforeCapCents: withAnnual.combinedBeforeCapCents,
      combinedAllowedCents: withAnnual.combinedAllowedCents,
      capApplied: withAnnual.capApplied,
      otherTd1DeductionsCents: withAnnual.otherTd1DeductionsCents,
      personalAllowanceCents: withAnnual.personalAllowanceCents,
      chargeableIncomeCents: withAnnual.chargeableIncomeCents,
      payeAnnualCents: withAnnual.payeAnnualCents,
      payeMonthlyCents: roundRational(BigInt(withAnnual.payeAnnualCents), 12n),
      payeForPeriodCents: cumulative.payeForPeriodCents,
      payeAnnualizedCheckMonthlyCents: annualizedCheck.payeMonthlyCents,
      bands: withAnnual.bands,
      priorPayeCents: prior.payeCents,
      priorTaxableCents: prior.taxableGrossCents,
      priorEmployeeNisCents: prior.employeeNisCents,
      regularWithholdingCents: cumulative.regularWithholdingCents,
      baseAnnualTaxCents: cumulative.baseAnnual.payeAnnualCents,
      oneOffWithholdingCents: cumulative.oneOffWithholdingCents,
      remainingPeriods,
      overWithheld: cumulative.overWithheld,
    };
  }

  const payeCents = payeDetails.payeForPeriodCents;
  const nisEmployeeCents = actual.nis.nisEmployeeCents;
  const nisEmployerCents = actual.nis.nisEmployerCents;
  const healthSurchargeCents = actual.health.totalCents;
  const statutoryDeductionsCents = nisEmployeeCents + healthSurchargeCents + payeCents;
  const totalDeductionsCents =
    statutoryDeductionsCents + actual.preTaxDeductionsCents + actual.postTaxDeductionsCents;
  const rawNet = actual.grossCashCents - totalDeductionsCents;
  const netPayCents = round0(rawNet);
  const employerCostCents = round0(actual.grossCashCents + nisEmployerCents);

  const warnings: string[] = [...actual.resolvedWarnings, ...actual.deductionWarnings];
  if (netPayCents < 0) {
    warnings.push(`Deductions exceed cash pay by ${formatTTD(Math.abs(netPayCents))}.`);
  }
  if (actual.grossCashCents > 0 && totalDeductionsCents * 2 > actual.grossCashCents) {
    warnings.push('Total deductions exceed 50% of cash gross pay — review before issuing.');
  }
  const startParsed = input.employee.startDate ? parseDateOnly(input.employee.startDate) : null;
  const priorMonthsExpected =
    month > 1 && (!startParsed || startParsed.year < year || (startParsed.year === year && startParsed.month < month));
  if (
    policy.payeMethod === 'cumulative' &&
    priorMonthsExpected &&
    prior.taxableGrossCents === 0 &&
    prior.payeCents === 0 &&
    (input.priorMonths ?? 0) === 0
  ) {
    warnings.push(
      'No prior YTD records were found for this tax year. Cumulative PAYE projects from this month; backfill earlier periods or enter opening totals if the employee was paid earlier.',
    );
  }
  if (payeDetails.overWithheld) {
    warnings.push('Prior PAYE withholding exceeds the projected annual liability; review before final period.');
  }

  const assumptions: string[] = [
    'Resident individual, single employer, no other income; monthly-paid.',
    'NIS class uses the published Monthly Earnings column directly; more than 4 or 5 Mondays are never inferred.',
    'Public holidays do not reduce counted Mondays.',
    'Partial-month class/proration, week overlap and birthday splits follow the documented convention; confirm unusual cases with NIBTT/IRD.',
  ];

  const calc: Calculation = {
    year,
    month,
    rateSetId: rates.id,
    rateSetLabel: rates.label,
    rateSetEffectiveFrom: rates.effectiveFrom,
    rateSetVerifiedAt: rates.verifiedAt,
    daysInMonth: actual.daysInMonth,
    paidDays: actual.paidDays,
    unpaidDays: actual.unpaidDays,
    baseSalaryCents: Math.max(0, Math.round(input.baseSalaryCents)),
    proratedBaseCents: actual.proratedBaseCents,
    grossCashCents: actual.grossCashCents,
    grossEmolumentsCents: actual.grossCashCents + actual.nonCashValueCents,
    taxableGrossCents: actual.taxableGrossCents,
    nisInsurableEarningsCents: actual.nisInsurableEarningsCents,
    healthEmolumentsCents: actual.healthEmolumentsCents,
    nonCashValueCents: actual.nonCashValueCents,
    earningsLines: actual.earningsLines,
    deductionsLines: input.deductions,
    mondayDates: actual.nis.mondayDates,
    countedMondays: actual.nis.countedMondays,
    weeks: actual.weeks,
    contributionWeeks: actual.nis.contributionWeeks,
    earningsClass: actual.nis.earningsClass,
    nisBasis: actual.nis.nisBasis,
    standardWeeks: actual.nis.standardWeeks,
    classZWeeks: actual.nis.classZWeeks,
    nisEmployeeWeeklyCents: actual.nis.nisEmployeeWeeklyCents,
    nisEmployerWeeklyCents: actual.nis.nisEmployerWeeklyCents,
    classZWeeklyCents: actual.nis.classZWeeklyCents,
    nisEmployeeCents,
    nisEmployerCents,
    nisEmployeeRegularCents: actual.nis.nisEmployeeRegularCents,
    classZEmployerCents: actual.nis.classZEmployerCents,
    healthSurchargeWeeklyRateCents: actual.health.weeklyRateCents,
    healthSurchargeTier: actual.health.tier,
    healthSurchargeWeeks: actual.health.weeksCharged,
    healthSurchargeCents,
    healthSurchargeExemptReason: actual.health.exemptionReason,
    paye: payeDetails,
    payeCents,
    preTaxDeductionsCents: actual.preTaxDeductionsCents,
    postTaxDeductionsCents: actual.postTaxDeductionsCents,
    statutoryDeductionsCents,
    totalDeductionsCents,
    netPayCents,
    employerNisCents: nisEmployerCents,
    employerCostCents,
    rawPoolCents: payeDetails.combinedBeforeCapCents,
    allowedPoolCents: payeDetails.combinedAllowedCents,
    disallowedPoolCents: Math.max(0, payeDetails.combinedBeforeCapCents - payeDetails.combinedAllowedCents),
    annualizedCheckMonthlyCents: annualizedCheck.payeMonthlyCents,
    annualizedChargeableCents: annualizedCheck.chargeableIncomeCents,
    explanations: [],
    warnings,
    assumptions,
  };
  calc.explanations = buildExplanations(calc, rates);
  return calc;
}

export function sumYtd(rows: readonly Partial<Ytd>[]): Required<Ytd> {
  const acc: Required<Ytd> = {
    cashGrossCents: 0,
    taxableGrossCents: 0,
    employeeNisCents: 0,
    employerNisCents: 0,
    hsCents: 0,
    payeCents: 0,
    netCents: 0,
    preTaxDeductionsCents: 0,
    postTaxDeductionsCents: 0,
  };
  for (const r of rows) {
    acc.cashGrossCents += r.cashGrossCents ?? 0;
    acc.taxableGrossCents += r.taxableGrossCents ?? 0;
    acc.employeeNisCents += r.employeeNisCents ?? 0;
    acc.employerNisCents += r.employerNisCents ?? 0;
    acc.hsCents += r.hsCents ?? 0;
    acc.payeCents += r.payeCents ?? 0;
    acc.netCents += r.netCents ?? 0;
    acc.preTaxDeductionsCents += r.preTaxDeductionsCents ?? 0;
    acc.postTaxDeductionsCents += r.postTaxDeductionsCents ?? 0;
  }
  return acc;
}

export function calculationToYtd(c: Calculation): Required<Ytd> {
  return {
    cashGrossCents: c.grossCashCents,
    taxableGrossCents: c.taxableGrossCents,
    employeeNisCents: c.nisEmployeeCents,
    employerNisCents: c.nisEmployerCents,
    hsCents: c.healthSurchargeCents,
    payeCents: c.payeCents,
    netCents: c.netPayCents,
    preTaxDeductionsCents: c.preTaxDeductionsCents,
    postTaxDeductionsCents: c.postTaxDeductionsCents,
  };
}

export type { Period };

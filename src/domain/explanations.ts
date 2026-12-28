import type { Calculation, Explanation, ExplanationStep, RateTable } from './types';
import { formatTTD, monthHeading, formatDateShort } from './money';

function step(label: string, substitution: string, result?: number): ExplanationStep {
  return { label, substitution, result };
}

function listMondays(calc: Calculation): string {
  if (calc.countedMondays.length === 0) return 'none';
  return calc.countedMondays.map((d) => formatDateShort(d)).join(', ');
}

export function buildNisExplanation(calc: Calculation, rates: RateTable): Explanation {
  const classLabel = calc.earningsClass ?? 'no class';
  const row = calc.earningsClass ? rates.classes.find((c) => c.classId === calc.earningsClass) : undefined;
  const steps: ExplanationStep[] = [
    step('Monthly insurable earnings', formatTTD(calc.nisInsurableEarningsCents)),
    step(
      'Published monthly earnings band',
      calc.earningsClass
        ? `${classLabel} (${formatTTD(row?.monthlyEarningsMinCents ?? 0)} ${
            row?.monthlyEarningsMaxCents ? `to ${formatTTD(row.monthlyEarningsMaxCents)}` : 'and over'
          })`
        : `Below ${formatTTD(86700)} floor — no NIS class or contribution`,
    ),
    step(
      'Contribution Mondays',
      `${calc.contributionWeeks} of ${calc.mondayDates.length} calendar Mondays (${listMondays(calc)}); public holidays still count`,
    ),
  ];

  if (calc.earningsClass) {
    steps.push(step('Published weekly table row', `Employee ${formatTTD(calc.nisEmployeeWeeklyCents)} · Employer ${formatTTD(calc.nisEmployerWeeklyCents)} · Class Z ${formatTTD(calc.classZWeeklyCents)}`));
    if (calc.classZWeeks > 0) {
      steps.push(
        step(
          'Class Z weeks (employer-only)',
          `${calc.classZWeeks} Monday${calc.classZWeeks === 1 ? '' : 's'} at ${formatTTD(calc.classZWeeklyCents)} employer; employee TT$ 0.00`,
          calc.classZEmployerCents,
        ),
      );
    }
    if (calc.standardWeeks > 0) {
      steps.push(
        step(
          'Employee NIS — regular weeks',
          `${calc.standardWeeks} × ${formatTTD(calc.nisEmployeeWeeklyCents)}`,
          calc.nisEmployeeRegularCents,
        ),
      );
      steps.push(
        step(
          'Employer NIS — regular weeks',
          `${calc.standardWeeks} × ${formatTTD(calc.nisEmployerWeeklyCents)}`,
          calc.nisEmployerCents - calc.classZEmployerCents,
        ),
      );
    }
  }
  steps.push(step('Employee NIS total', formatTTD(calc.nisEmployeeCents), calc.nisEmployeeCents));
  steps.push(step('Employer NIS total', formatTTD(calc.nisEmployerCents), calc.nisEmployerCents));

  return {
    topic: 'nis',
    title: 'National Insurance (NIS)',
    steps,
    assumptions: [
      'Class is matched to the published Monthly Earnings column for monthly-paid employees.',
      'Every Monday in the calendar month counts, including public holidays.',
      'Class Z (under 16, age 65+, or age 60–64 receiving a NIBTT retirement benefit and returned to work) is employer-only employment injury coverage.',
      'Partial months use calendar-day proration and count Mondays whose Sunday–Saturday week overlaps employment; obtain NIBTT confirmation for unusual cases.',
    ],
    sourceIds: ['NIBTT 2026/2027 tables A10/A11', 'Finance Act 2025 §8', "NIBTT Employer's Guide"],
  };
}

export function buildEmployerExplanation(calc: Calculation, rates: RateTable): Explanation {
  const steps: ExplanationStep[] = [
    step('Employer NIS — regular weeks', `${calc.standardWeeks} × ${formatTTD(calc.nisEmployerWeeklyCents)}`, calc.nisEmployerCents - calc.classZEmployerCents),
    step('Employer NIS — Class Z weeks', `${calc.classZWeeks} × ${formatTTD(calc.classZWeeklyCents)}`, calc.classZEmployerCents),
    step('Employer statutory contributions', formatTTD(calc.nisEmployerCents), calc.nisEmployerCents),
    step('Employer cash cost', `${formatTTD(calc.grossCashCents)} cash gross + ${formatTTD(calc.nisEmployerCents)} employer NIS`, calc.employerCostCents),
  ];
  return {
    topic: 'employer',
    title: 'Employer statutory contributions',
    steps,
    assumptions: [
      'Paid by the employer — not deducted from employee pay.',
      'Health Surcharge is employee-only; there is no employer match.',
      'Employer NIS is the only employer statutory contribution in v1.',
    ],
    sourceIds: ['NIBTT 2026/2027 tables A10/A11', rates.statutorySource],
  };
}

export function buildHealthExplanation(calc: Calculation, rates: RateTable): Explanation {
  const threshold = rates.healthSurcharge.monthlyThresholdCents;
  const rateLabel = calc.healthSurchargeWeeklyRateCents === rates.healthSurcharge.higherWeeklyCents ? 'TT$ 8.25' : 'TT$ 4.80';
  const steps: ExplanationStep[] = [
    step(
      'Monthly health emoluments',
      `${formatTTD(calc.healthEmolumentsCents)} ${calc.healthEmolumentsCents > threshold ? '>' : '≤'} ${formatTTD(threshold)}`,
    ),
    step('Weekly rate tier', `${rateLabel} per week (strictly more than TT$ 469.99 attracts TT$ 8.25)`),
    step(
      'Chargeable Mondays',
      `${calc.healthSurchargeWeeks} Monday${calc.healthSurchargeWeeks === 1 ? '' : 's'} after age exemptions (${calc.mondayDates
        .filter((d) => {
          const w = calc.weeks.find((x) => x.monday === d);
          return w?.hsCents && w.hsCents > 0;
        })
        .map(formatDateShort)
        .join(', ') || 'none'})`,
    ),
    step('Health Surcharge total', `${formatTTD(calc.healthSurchargeWeeklyRateCents)} × ${calc.healthSurchargeWeeks}`, calc.healthSurchargeCents),
  ];
  if (calc.healthSurchargeExemptReason) {
    steps.splice(2, 0, step('Exemption', calc.healthSurchargeExemptReason));
  }
  return {
    topic: 'hs',
    title: 'Health Surcharge',
    steps,
    assumptions: [
      'Employee-only; no employer match and never deductible for PAYE.',
      'Exempt under age 16 and age 60+; tested on each counted Monday.',
      'Below the NIS floor follows IRD operational practice unless the company chooses the require-NIS policy.',
      'Strict threshold: TT$ 469.99 attracts the lower TT$ 4.80 weekly rate; TT$ 470.00 attracts TT$ 8.25.',
    ],
    sourceIds: ['Health Surcharge Act Chap. 75:05 §3(4)(a)', 'IRD Health Surcharge guidance'],
  };
}

function buildPayeExplanation(calc: Calculation): Explanation {
  const p = calc.paye;
  const steps: ExplanationStep[] = [];
  const isCumulative = p.method === 'cumulative';
  if (isCumulative) {
    steps.push(
      step(
        'Projected annual taxable emoluments',
        `YTD actual + current + projected recurring pay through December = ${formatTTD(p.annualizedTaxableCents)}`,
      ),
    );
    steps.push(
      step(
        'Prior PAYE already withheld',
        `${formatTTD(p.priorPayeCents ?? 0)} across prior periods in this tax year`,
      ),
    );
  } else {
    steps.push(step('Annualized taxable emoluments', `${formatTTD(calc.taxableGrossCents)} × 12 = ${formatTTD(p.annualizedTaxableCents)}`));
  }
  steps.push(
    step('70% of annual employee NIS', `70% × ${formatTTD(p.annualEmployeeNisBaseCents)}`, p.deduction70PctNisCents),
    step('Approved payroll / outside pool contributions', formatTTD(p.approvedPensionAnnualCents)),
    step(
      's.28(15) combined pool (TT$ 60,000 annual cap)',
      `${formatTTD(p.deduction70PctNisCents)} + ${formatTTD(p.approvedPensionAnnualCents)} = ${formatTTD(p.combinedBeforeCapCents)}; allowed ${formatTTD(p.combinedAllowedCents)}${p.capApplied ? ' (cap applied)' : ''}`,
      p.combinedAllowedCents,
    ),
    step('Other approved TD1 deductions', formatTTD(p.otherTd1DeductionsCents)),
    step('Resident personal allowance', formatTTD(p.personalAllowanceCents)),
    step(
      'Annual chargeable income',
      `max(0, ${formatTTD(p.annualizedTaxableCents)} − ${formatTTD(p.personalAllowanceCents)} − ${formatTTD(p.combinedAllowedCents)} − ${formatTTD(p.otherTd1DeductionsCents)})`,
      p.chargeableIncomeCents,
    ),
    step('Annual income tax (25% up to TT$ 1,000,000; 30% above)', describeBands(p), p.payeAnnualCents),
  );
  if (isCumulative) {
    const baseline = p.baseAnnualTaxCents ?? (p.payeAnnualCents - (p.oneOffWithholdingCents ?? 0));
    steps.push(
      step(
        'Regular withholding for this period',
        calc.taxableGrossCents === 0 ? 'No taxable pay this period' :
          `round(max(0, ${formatTTD(baseline)} − ${formatTTD(p.priorPayeCents ?? 0)}) ÷ ${p.remainingPeriods ?? 1})`,
        p.regularWithholdingCents ?? 0,
      ),
    );
    steps.push(
      step('One-off marginal withholding (bonus / commission / overtime)', `max(0, ${formatTTD(p.payeAnnualCents)} − ${formatTTD(baseline)})${p.baseAnnualTaxCents === undefined ? '' : ', limited to tax still due after prior and regular PAYE'}`, p.oneOffWithholdingCents ?? 0),
    );
  } else {
    steps.push(step('Monthly PAYE', `${formatTTD(p.payeAnnualCents)} ÷ 12`, p.payeMonthlyCents));
  }
  steps.push(step('PAYE withheld this period', formatTTD(p.payeForPeriodCents), p.payeForPeriodCents));

  return {
    topic: 'paye',
    title: 'PAYE Income Tax',
    steps,
    assumptions: [
      'Resident individual, single employer, no other income; personal allowance TT$ 90,000/year.',
      '70% of the employee NIS contribution sits inside the single TT$ 60,000 pool with approved pension/annuity/W&O items.',
      'Health Surcharge is never deductible for PAYE; employer NIS is not deductible to the employee.',
      p.method === 'cumulative'
        ? 'Cumulative method projects prior actuals, current pay and recurring future months; one-off pay is withheld at its marginal change. Final period absorbs rounding residual.'
        : 'Annualized check uses the current month taxable pay × 12; irregular bonuses or joiners should use Cumulative.',
      'The proposed 2027 pensioner-only TT$ 102,000 allowance is not applied to ordinary salaried employees.',
      'Return-only deductions (animal shelters, s.43 funds, covenants) are excluded from payroll PAYE.',
    ],
    sourceIds: ['Income Tax Act s.18, s.31(1)(c), s.28(15)', 'Third Schedule Part I para 1', 'IRD TD-1 (2023)'],
  };
}

function describeBands(p: Calculation['paye']): string {
  if (p.bands.length === 0) return 'TT$ 0.00 chargeable — no tax';
  return p.bands
    .map(
      (b) =>
        `${(b.rateBps / 100).toFixed(0)}% × ${formatTTD(b.taxableInBandCents)} = ${formatTTD(b.taxCents)}`,
    )
    .join(' + ');
}

export function buildCalendarExplanation(calc: Calculation): Explanation {
  const weeks = calc.weeks
    .map((w) => {
      const days = formatDateShort(w.monday);
      if (!w.overlapsEmployment) return `${days}: excluded (outside employment)`;
      if (!w.counted) return `${days}: no emoluments`;
      if (w.nis === 'Z') return `${days}: Class Z employer-only; HS ${formatTTD(w.hsCents)}`;
      if (w.nis === 'regular') return `${days}: regular employee ${formatTTD(w.employeeCents)} / employer ${formatTTD(w.employerCents)}; HS ${formatTTD(w.hsCents)}`;
      return `${days}: no NIS class${w.hsCents ? `; HS ${formatTTD(w.hsCents)}` : ''}`;
    })
    .join(' · ');

  return {
    topic: 'calendar',
    title: 'Calendar & Mondays',
    steps: [
      step('Calendar Mondays', `${calc.mondayDates.length} in ${monthHeading(calc.year, calc.month)}: ${calc.mondayDates.map(formatDateShort).join(', ') || 'none'}`),
      step('Counted contribution weeks', `${calc.contributionWeeks} (public holidays still count; excluded weeks do not)`),
      step('Per-Monday detail', weeks),
      step('Employee NIS', formatTTD(calc.nisEmployeeCents), calc.nisEmployeeCents),
      step('Health Surcharge', formatTTD(calc.healthSurchargeCents), calc.healthSurchargeCents),
    ],
    assumptions: [
      'A monthly NIS contribution is based on the Mondays in that calendar month; every Monday counts regardless of public holidays.',
      'A Sunday–Saturday contribution week counts when it overlaps employment; partial unpaid leave reduces pay without removing weeks.',
      'Age exemptions and Class Z are tested on each counted Monday using whole years of age.',
    ],
    sourceIds: ["NIBTT Employer's Guide", 'NIBTT Contribution Regulations reg. 3'],
  };
}

export function buildExplanations(calc: Calculation, rates: RateTable): Explanation[] {
  return [
    buildCalendarExplanation(calc),
    buildNisExplanation(calc, rates),
    buildHealthExplanation(calc, rates),
    buildPayeExplanation(calc),
    buildEmployerExplanation(calc, rates),
  ];
}

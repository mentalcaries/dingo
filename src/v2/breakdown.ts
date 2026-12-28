import { formatAmountWithCommas, monthHeading } from '@/domain/money';
import type { Calculation } from '@/domain/types';

export interface BreakdownLine {
  label: string;
  value: string;
  strong?: boolean;
}

export interface BreakdownSection {
  heading: string;
  lines: BreakdownLine[];
}

export interface CalculationBreakdown {
  meta: BreakdownLine[];
  sections: BreakdownSection[];
}

function weeklyLines(
  label: string,
  rateCents: number,
  weeks: number,
  totalCents: number,
): BreakdownLine[] {
  if (rateCents <= 0 || weeks <= 0 || totalCents <= 0) return [];
  const rate = formatAmountWithCommas(rateCents);
  return [
    { label, value: rate },
    { label: `${rate} × ${weeks}`, value: formatAmountWithCommas(totalCents), strong: true },
  ];
}

export function buildCalculationBreakdown(
  result: Calculation,
  opts?: { estimated?: boolean; payeExcluded?: boolean },
): CalculationBreakdown | null {
  const meta: BreakdownLine[] = [];
  const fullMonth =
    result.paidDays === result.daysInMonth &&
    result.countedMondays.length === result.mondayDates.length;

  if (fullMonth) {
    if (result.countedMondays.length > 0) {
      meta.push({
        label: `Mondays in ${monthHeading(result.year, result.month)}`,
        value: String(result.countedMondays.length),
      });
    }
  } else {
    if (result.paidDays > 0 && result.paidDays < result.daysInMonth) {
      meta.push({
        label: 'Days worked',
        value: `${result.paidDays} of ${result.daysInMonth}`,
      });
    }
    if (result.countedMondays.length > 0) {
      meta.push({
        label: 'Contribution weeks',
        value: String(result.countedMondays.length),
      });
    }
  }

  const sections: BreakdownSection[] = [];

  if (result.earningsClass) {
    const lines = [
      ...weeklyLines(
        'Weekly employee contribution',
        result.nisEmployeeWeeklyCents,
        result.standardWeeks,
        result.nisEmployeeCents,
      ),
      ...weeklyLines(
        'Class Z employer rate',
        result.classZWeeklyCents,
        result.classZWeeks,
        result.classZEmployerCents,
      ),
    ];
    if (lines.length > 0) {
      sections.push({ heading: `NIS · CLASS ${result.earningsClass}`, lines });
    }
  }

  const healthLines = weeklyLines(
    'Weekly rate',
    result.healthSurchargeWeeklyRateCents,
    result.healthSurchargeWeeks,
    result.healthSurchargeCents,
  );
  if (healthLines.length) {
    sections.push({ heading: 'HEALTH SURCHARGE', lines: healthLines });
  }

  if (result.payeCents > 0) {
    const p = result.paye;
    const lines: BreakdownLine[] = [];

    if (p.annualizedTaxableCents > 0) {
      lines.push({
        label:
          p.annualizedTaxableCents === result.grossCashCents * 12
            ? 'Annual gross pay'
            : 'Annual taxable pay',
        value: formatAmountWithCommas(p.annualizedTaxableCents),
      });
    }
    if (p.personalAllowanceCents > 0) {
      lines.push({
        label: 'Personal allowance',
        value: `−${formatAmountWithCommas(p.personalAllowanceCents)}`,
      });
    }
    if (p.annualEmployeeNisBaseCents > 0) {
      lines.push({
        label:
          p.method === 'annualized' && result.classZWeeks === 0 && result.nisEmployeeWeeklyCents > 0
            ? `Annual NIS (${formatAmountWithCommas(result.nisEmployeeWeeklyCents)} × 52)`
            : 'Annual NIS',
        value: formatAmountWithCommas(p.annualEmployeeNisBaseCents),
      });
    }
    if (p.capApplied && p.combinedAllowedCents > 0) {
      lines.push({
        label: 'NIS and pension relief (capped)',
        value: `−${formatAmountWithCommas(p.combinedAllowedCents)}`,
      });
    }
    if (!p.capApplied && p.deduction70PctNisCents > 0) {
      lines.push({
        label: 'NIS relief (70%)',
        value: `−${formatAmountWithCommas(p.deduction70PctNisCents)}`,
      });
    }
    if (!p.capApplied && p.approvedPensionAnnualCents > 0) {
      lines.push({
        label: 'Approved pension / pool relief',
        value: `−${formatAmountWithCommas(p.approvedPensionAnnualCents)}`,
      });
    }
    if (p.otherTd1DeductionsCents > 0) {
      lines.push({
        label: 'Other TD1 reliefs',
        value: `−${formatAmountWithCommas(p.otherTd1DeductionsCents)}`,
      });
    }
    if (p.chargeableIncomeCents > 0) {
      lines.push({
        label: 'Chargeable income',
        value: formatAmountWithCommas(p.chargeableIncomeCents),
      });
    }
    for (const band of p.bands) {
      if (band.taxCents <= 0) continue;
      const rate = band.rateBps / 100;
      lines.push({
        label:
          p.bands.length === 1
            ? `Annual tax (${rate}%)`
            : `Annual tax (${rate}% · ${band.bandLabel})`,
        value: formatAmountWithCommas(band.taxCents),
      });
    }

    const fullYearEstimate =
      p.remainingPeriods === 12 &&
      !p.priorPayeCents &&
      !p.oneOffWithholdingCents &&
      p.payeMonthlyCents === result.payeCents;
    if (p.method === 'annualized' || fullYearEstimate) {
      lines.push({
        label: `${formatAmountWithCommas(p.payeAnnualCents)} ÷ 12`,
        value: formatAmountWithCommas(result.payeCents),
        strong: true,
      });
    } else {
      if (p.baseAnnualTaxCents && p.baseAnnualTaxCents !== p.payeAnnualCents) {
        lines.push({
          label: 'Annual tax before one-offs',
          value: formatAmountWithCommas(p.baseAnnualTaxCents),
        });
      }
      if (p.priorPayeCents && p.priorPayeCents > 0) {
        lines.push({
          label: 'Prior PAYE withheld',
          value: `−${formatAmountWithCommas(p.priorPayeCents)}`,
        });
      }
      if (p.regularWithholdingCents && p.remainingPeriods) {
        lines.push({
          label: p.remainingPeriods === 1
            ? 'Regular PAYE (final period)'
            : `Regular PAYE (balance ÷ ${p.remainingPeriods})`,
          value: formatAmountWithCommas(p.regularWithholdingCents),
        });
      }
      if (p.oneOffWithholdingCents && p.oneOffWithholdingCents > 0) {
        lines.push({
          label: 'One-off PAYE this month',
          value: formatAmountWithCommas(p.oneOffWithholdingCents),
        });
      }
      lines.push({
        label: 'Monthly PAYE',
        value: formatAmountWithCommas(result.payeCents),
        strong: true,
      });
    }

    const payeHeading = opts?.estimated
      ? opts.payeExcluded
        ? 'PAYE · ESTIMATED (NOT DEDUCTED)'
        : 'PAYE · ESTIMATED'
      : 'PAYE';
    sections.push({ heading: payeHeading, lines });
  }

  if (sections.length === 0) return null;
  return { meta, sections };
}

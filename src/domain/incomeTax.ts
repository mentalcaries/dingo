import { PAYE_2026_2027 } from './rates/schedules';

export interface IncomeTaxInput {
  taxYear: number;
  annualGrossCents: number;
  annualEmployeeNisCents?: number;
}

export interface IncomeTaxBracketLine {
  label: string;
  rateBps: number;
  taxableCents: number;
  taxCents: number;
}

export interface IncomeTaxEstimate {
  annualTaxCents: number;
  monthlyEquivalentCents: number;
  personalAllowanceCents: number;
  deductibleNisCents: number;
  chargeableIncomeCents: number;
  brackets: IncomeTaxBracketLine[];
}

function normalizeCents(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.trunc(value));
}

export function estimateAnnualIncomeTax(input: IncomeTaxInput): IncomeTaxEstimate {
  const grossCents = normalizeCents(input.annualGrossCents);
  const nisCents = normalizeCents(input.annualEmployeeNisCents ?? 0);

  const personalAllowanceCents = PAYE_2026_2027.personalAllowanceAnnualCents;
  const deductibleNisCents = Math.min(
    PAYE_2026_2027.combinedPoolCapAnnualCents,
    Math.floor((nisCents * PAYE_2026_2027.nisDeductibleBps + 5000) / 10000),
  );
  const chargeableIncomeCents = Math.max(0, grossCents - personalAllowanceCents - deductibleNisCents);

  const brackets: IncomeTaxBracketLine[] = [];
  let annualTaxCents = 0;
  let floor = 0;

  for (const bracket of PAYE_2026_2027.brackets) {
    if (chargeableIncomeCents <= floor) break;
    const upper = bracket.upToAnnualCents;
    const sliceEnd = upper === null ? chargeableIncomeCents : Math.min(chargeableIncomeCents, upper);
    const taxableCents = sliceEnd - floor;
    if (taxableCents > 0) {
      const taxCents = Math.floor((taxableCents * bracket.rateBps + 5000) / 10000);
      annualTaxCents += taxCents;
      if (taxCents > 0) {
        brackets.push({
          label: `${bracket.rateBps / 100}%`,
          rateBps: bracket.rateBps,
          taxableCents,
          taxCents,
        });
      }
    }
    if (upper === null) break;
    floor = upper;
  }

  return {
    annualTaxCents,
    monthlyEquivalentCents: Math.floor((annualTaxCents + 6) / 12),
    personalAllowanceCents,
    deductibleNisCents,
    chargeableIncomeCents,
    brackets,
  };
}

import type { Cents, PayeBandResult, PayeParams, Td1Reliefs } from './types';
import { roundRational } from './money';

export interface AnnualLiabilityParts {
  annualizedTaxableCents: Cents;
  annualEmployeeNisBaseCents: Cents;
  annualPoolContributionsCents: Cents;
  td1: Td1Reliefs;
  paye: PayeParams;
}

export interface AnnualLiabilityResult {
  annualizedTaxableCents: Cents;
  annualEmployeeNisBaseCents: Cents;
  deduction70PctNisCents: Cents;
  approvedPensionAnnualCents: Cents;
  combinedBeforeCapCents: Cents;
  combinedAllowedCents: Cents;
  capApplied: boolean;
  otherTd1DeductionsCents: Cents;
  personalAllowanceCents: Cents;
  chargeableIncomeCents: Cents;
  payeAnnualCents: Cents;
  bands: PayeBandResult[];
}

export function computeOtherTd1Deductions(td1: Td1Reliefs, paye: PayeParams): Cents {
  const tertiary = Math.min(Math.max(0, td1.tertiaryEducationAnnualCents), paye.tertiaryEducationCapAnnualCents);
  const home = Math.min(Math.max(0, td1.firstTimeHomeAnnualCents), paye.firstTimeHomeCapAnnualCents);
  const alimony = Math.max(0, td1.alimonyAnnualCents);
  return tertiary + home + alimony;
}

/**
 * Compute annual PAYE liability from annualized taxable emoluments, using the
 * 70% employee-NIS deduction inside the single TT$60,000 s.28(15) pool cap,
 * the resident TT$90,000 personal allowance and 25%/30% brackets.
 */
export function computeAnnualLiability(params: AnnualLiabilityParts): AnnualLiabilityResult {
  const { annualizedTaxableCents, annualEmployeeNisBaseCents, annualPoolContributionsCents, td1, paye } = params;

  const deduction70PctNisCents = roundRational(
    BigInt(Math.max(0, annualEmployeeNisBaseCents)) * BigInt(paye.nisDeductibleBps),
    10000n,
  );
  const approvedPensionAnnualCents = Math.max(0, Math.round(annualPoolContributionsCents));
  const combinedBeforeCapCents = deduction70PctNisCents + approvedPensionAnnualCents;
  const combinedAllowedCents = Math.min(paye.combinedPoolCapAnnualCents, combinedBeforeCapCents);
  const otherTd1DeductionsCents = computeOtherTd1Deductions(td1, paye);
  const personalAllowanceCents = paye.personalAllowanceAnnualCents;
  const rawChargeable =
    Math.max(0, annualizedTaxableCents) -
    personalAllowanceCents -
    combinedAllowedCents -
    otherTd1DeductionsCents;
  const chargeableIncomeCents = Math.max(0, rawChargeable);

  const bands: PayeBandResult[] = [];
  let floor = 0;
  let payeAnnualCents = 0;
  for (let i = 0; i < paye.brackets.length; i++) {
    const bracket = paye.brackets[i];
    const upper = bracket.upToAnnualCents;
    if (chargeableIncomeCents <= floor) break;
    const taxableInBand = upper === null ? chargeableIncomeCents - floor : Math.min(chargeableIncomeCents, upper) - floor;
    if (taxableInBand <= 0) {
      if (upper !== null) floor = upper;
      continue;
    }
    const taxCents = roundRational(BigInt(taxableInBand) * BigInt(bracket.rateBps), 10000n);
    bands.push({
      bandLabel:
        upper === null
          ? 'Above TT$1,000,000'
          : `First TT$${Math.round(upper / 100).toLocaleString('en-US')}`,
      rateBps: bracket.rateBps,
      taxableInBandCents: taxableInBand,
      taxCents,
    });
    payeAnnualCents += taxCents;
    if (upper !== null) floor = upper;
  }

  return {
    annualizedTaxableCents,
    annualEmployeeNisBaseCents,
    deduction70PctNisCents,
    approvedPensionAnnualCents,
    combinedBeforeCapCents,
    combinedAllowedCents,
    capApplied: combinedBeforeCapCents > combinedAllowedCents,
    otherTd1DeductionsCents,
    personalAllowanceCents,
    chargeableIncomeCents,
    payeAnnualCents,
    bands,
  };
}

export function computePayeAnnualized(params: {
  taxableGrossCents: Cents;
  annualEmployeeNisBaseCents: Cents;
  monthlyPreTaxPoolCents: Cents;
  td1: Td1Reliefs;
  paye: PayeParams;
}): AnnualLiabilityResult & { payeMonthlyCents: Cents } {
  const annualizedTaxableCents = Math.max(0, Math.round(params.taxableGrossCents)) * 12;
  const annualPoolContributionsCents =
    Math.max(0, Math.round(params.monthlyPreTaxPoolCents)) * 12 +
    Math.max(0, Math.round(params.td1.outsidePoolAnnualCents));
  const res = computeAnnualLiability({
    annualizedTaxableCents,
    annualEmployeeNisBaseCents: params.annualEmployeeNisBaseCents,
    annualPoolContributionsCents,
    td1: params.td1,
    paye: params.paye,
  });
  const payeMonthlyCents = roundRational(BigInt(res.payeAnnualCents), 12n);
  return { ...res, payeMonthlyCents };
}

export interface CumulativePayeParams {
  priorTaxableCents: Cents;
  priorEmployeeNisCents: Cents;
  priorPayeCents: Cents;
  priorPoolPaidCents: Cents;
  currentRegularTaxableCents: Cents;
  currentRegularEmployeeNisCents: Cents;
  currentRegularPoolCents: Cents;
  currentActualTaxableCents: Cents;
  currentActualEmployeeNisCents: Cents;
  currentActualPoolCents: Cents;
  futureRegular: Array<{ taxableCents: Cents; employeeNisCents: Cents; poolCents: Cents }>;
  remainingPeriods: number;
  td1: Td1Reliefs;
  paye: PayeParams;
}

export interface CumulativePayeResult {
  baseAnnual: AnnualLiabilityResult;
  withAnnual: AnnualLiabilityResult;
  regularWithholdingCents: Cents;
  oneOffWithholdingCents: Cents;
  payeForPeriodCents: Cents;
  overWithheld: boolean;
}

export function computePayeCumulative(params: CumulativePayeParams): CumulativePayeResult {
  const remaining = Math.max(1, Math.round(params.remainingPeriods));
  const futureTaxable = params.futureRegular.reduce((sum, m) => sum + m.taxableCents, 0);
  const futureNis = params.futureRegular.reduce((sum, m) => sum + m.employeeNisCents, 0);
  const futurePool = params.futureRegular.reduce((sum, m) => sum + m.poolCents, 0);
  const outsidePool = Math.max(0, Math.round(params.td1.outsidePoolAnnualCents));

  const baseAnnualTaxable =
    params.priorTaxableCents + params.currentRegularTaxableCents + futureTaxable;
  const baseAnnualNis =
    params.priorEmployeeNisCents + params.currentRegularEmployeeNisCents + futureNis;
  const baseAnnualPool =
    params.priorPoolPaidCents + params.currentRegularPoolCents + futurePool + outsidePool;

  const withAnnualTaxable =
    params.priorTaxableCents + params.currentActualTaxableCents + futureTaxable;
  const withAnnualNis =
    params.priorEmployeeNisCents + params.currentActualEmployeeNisCents + futureNis;
  const withAnnualPool =
    params.priorPoolPaidCents + params.currentActualPoolCents + futurePool + outsidePool;

  const baseAnnual = computeAnnualLiability({
    annualizedTaxableCents: baseAnnualTaxable,
    annualEmployeeNisBaseCents: baseAnnualNis,
    annualPoolContributionsCents: baseAnnualPool,
    td1: params.td1,
    paye: params.paye,
  });
  const withAnnual = computeAnnualLiability({
    annualizedTaxableCents: withAnnualTaxable,
    annualEmployeeNisBaseCents: withAnnualNis,
    annualPoolContributionsCents: withAnnualPool,
    td1: params.td1,
    paye: params.paye,
  });

  const regularDifference = Math.max(0, baseAnnual.payeAnnualCents - params.priorPayeCents);
  const outstanding = Math.max(0, withAnnual.payeAnnualCents - params.priorPayeCents);
  const regularWithholdingCents = params.currentActualTaxableCents === 0
    ? 0
    : Math.min(outstanding, roundRational(BigInt(regularDifference), BigInt(remaining)));
  const oneOffWithholdingCents = Math.min(outstanding - regularWithholdingCents,
    Math.max(0, withAnnual.payeAnnualCents - baseAnnual.payeAnnualCents));
  const payeForPeriodCents = regularWithholdingCents + oneOffWithholdingCents;
  const overWithheld = params.priorPayeCents > withAnnual.payeAnnualCents;

  return {
    baseAnnual,
    withAnnual,
    regularWithholdingCents,
    oneOffWithholdingCents,
    payeForPeriodCents,
    overWithheld,
  };
}

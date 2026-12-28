import type { HealthSurchargeParams, PayeParams, RateTable, RateTableSource } from '../types';
import {
  NIS_2026_EFFECTIVE_FROM,
  NIS_2026_EFFECTIVE_TO,
  NIS_2026_NIBTT_SOURCE,
  NIS_2026_STATUTORY_SOURCE,
  NIS_2026_TOTAL_RATE_BPS,
  NIS_2026_TOTAL_RATE_PCT,
  NIS_CLASSES_2026,
} from './nis2026';
import {
  NIS_2027_EFFECTIVE_FROM,
  NIS_2027_NIBTT_SOURCE,
  NIS_2027_STATUTORY_SOURCE,
  NIS_2027_TOTAL_RATE_BPS,
  NIS_2027_TOTAL_RATE_PCT,
  NIS_CLASSES_2027,
} from './nis2027';

export const VERIFIED_DATE = '2026-12-23';
export const CONVENTION_VERSION = '2026.12-r1';

export const HEALTH_SURCHARGE_2026_2027: HealthSurchargeParams = {
  lowerWeeklyCents: 480,
  higherWeeklyCents: 825,
  monthlyThresholdCents: 46999,
  weeklyThresholdCents: 10900,
  exemptUnderAgeYears: 16,
  exemptFromAgeYears: 60,
};

export const PAYE_2026_2027: PayeParams = {
  personalAllowanceAnnualCents: 9_000_000,
  brackets: [
    { upToAnnualCents: 100_000_000, rateBps: 2500 },
    { upToAnnualCents: null, rateBps: 3000 },
  ],
  nisDeductibleBps: 7000,
  combinedPoolCapAnnualCents: 6_000_000,
  healthSurchargeDeductible: false,
  tertiaryEducationCapAnnualCents: 7_200_000,
  firstTimeHomeCapAnnualCents: 3_000_000,
};

export const RATE_SOURCES: RateTableSource[] = [
  {
    title: 'NIBTT — Earnings Classes and Contributions from 05 January 2026 (16.2%, Table A10)',
    url: 'https://www.nibtt.net/Contribution_Rates/NISContributions20260105.pdf',
    retrievedAt: VERIFIED_DATE,
  },
  {
    title: 'NIBTT — Earnings Classes and Contributions from 4 January 2027 (19.2%, Table A11)',
    url: 'https://www.nibtt.net/Contribution_Rates/NISContributions20270104.pdf',
    retrievedAt: VERIFIED_DATE,
  },
  {
    title: 'Finance Act 2025 (Act No. 14 of 2025) §8',
    url: 'https://www.ttparliament.org/wp-content/uploads/2025/12/a2025-14g.pdf',
    retrievedAt: VERIFIED_DATE,
  },
  {
    title: "NIBTT Employer's Guide",
    url: 'https://www.nibtt.net/Downloads/emp-guide-rev.pdf',
    retrievedAt: VERIFIED_DATE,
  },
  {
    title: 'IRD — Health Surcharge',
    url: 'https://www.ird.gov.tt/health-surcharge',
    retrievedAt: VERIFIED_DATE,
  },
  {
    title: 'Health Surcharge Act Chap. 75:05 §3',
    url: 'https://rgd.legalaffairs.gov.tt/laws2/alphabetical_list/lawspdfs/75.05.pdf',
    retrievedAt: VERIFIED_DATE,
  },
  {
    title: 'IRD — PAYE',
    url: 'https://www.ird.gov.tt/PAYE',
    retrievedAt: VERIFIED_DATE,
  },
  {
    title: 'Income Tax Act Chap. 75:01',
    url: 'https://rgd.legalaffairs.gov.tt/laws2/alphabetical_list/lawspdfs/75.01.pdf',
    retrievedAt: VERIFIED_DATE,
  },
  {
    title: 'IRD — TD1 (2023)',
    url: 'https://www.ird.gov.tt/Media/Default/IRDForms/F-TD1--2023.pdf',
    retrievedAt: VERIFIED_DATE,
  },
];

export const RATE_TABLE_2026: RateTable = {
  id: 'nis-hs-paye-2026-r1',
  taxYear: 2026,
  revision: 1,
  label: '2026 · 16.2%',
  effectiveFrom: NIS_2026_EFFECTIVE_FROM,
  effectiveTo: NIS_2026_EFFECTIVE_TO,
  totalRatePct: NIS_2026_TOTAL_RATE_PCT,
  totalRateBps: NIS_2026_TOTAL_RATE_BPS,
  classes: NIS_CLASSES_2026,
  healthSurcharge: HEALTH_SURCHARGE_2026_2027,
  paye: PAYE_2026_2027,
  statutorySource: NIS_2026_STATUTORY_SOURCE,
  nibttSource: NIS_2026_NIBTT_SOURCE,
  sources: RATE_SOURCES,
  verifiedAt: VERIFIED_DATE,
  bundled: true,
};

export const RATE_TABLE_2027: RateTable = {
  id: 'nis-hs-paye-2027-r1',
  taxYear: 2027,
  revision: 1,
  label: '2027 · 19.2%',
  effectiveFrom: NIS_2027_EFFECTIVE_FROM,
  effectiveTo: undefined,
  totalRatePct: NIS_2027_TOTAL_RATE_PCT,
  totalRateBps: NIS_2027_TOTAL_RATE_BPS,
  classes: NIS_CLASSES_2027,
  healthSurcharge: HEALTH_SURCHARGE_2026_2027,
  paye: PAYE_2026_2027,
  statutorySource: NIS_2027_STATUTORY_SOURCE,
  nibttSource: NIS_2027_NIBTT_SOURCE,
  sources: RATE_SOURCES,
  verifiedAt: VERIFIED_DATE,
  bundled: true,
};

export const BUNDLED_RATE_TABLES: readonly RateTable[] = [RATE_TABLE_2026, RATE_TABLE_2027];

export function getRateTableForPeriod(year: number, month: number): RateTable | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) return null;
  if (year === 2026) return RATE_TABLE_2026;
  if (year === 2027) return RATE_TABLE_2027;
  return null;
}

export function findNisClassRowByMonthly(
  classes: RateTable['classes'],
  monthlyInsurableCents: number,
) {
  if (monthlyInsurableCents < 86700) return null;
  return (
    classes.find((row) => {
      const min = row.monthlyEarningsMinCents;
      const max = row.monthlyEarningsMaxCents;
      return monthlyInsurableCents >= min && (max === null || monthlyInsurableCents <= max);
    }) ?? null
  );
}

export const DISCLAIMER_COPY =
  'Estimates based on published NIBTT/IRD rates. This is not legal or tax advice. The employer is responsible for verifying rates and filing and remitting statutory returns.';

export const UI_SOURCES = {
  nibtt2026: 'https://www.nibtt.net/Contribution_Rates/NISContributions20260105.pdf',
  nibtt2027: 'https://www.nibtt.net/Contribution_Rates/NISContributions20270104.pdf',
  financeAct2025: 'https://www.ttparliament.org/wp-content/uploads/2025/12/a2025-14g.pdf',
  employersGuide: 'https://www.nibtt.net/Downloads/emp-guide-rev.pdf',
  irdHealthSurcharge: 'https://www.ird.gov.tt/health-surcharge',
  healthSurchargeAct: 'https://rgd.legalaffairs.gov.tt/laws2/alphabetical_list/lawspdfs/75.05.pdf',
  irdPaye: 'https://www.ird.gov.tt/PAYE',
  incomeTaxAct: 'https://rgd.legalaffairs.gov.tt/laws2/alphabetical_list/lawspdfs/75.01.pdf',
  td1: 'https://www.ird.gov.tt/Media/Default/IRDForms/F-TD1--2023.pdf',
} as const;

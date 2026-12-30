import { currentPeriodInPortOfSpain } from './calendar';

export type Quarter = 1 | 2 | 3 | 4;

export const BUSINESS_LEVY_BPS = 60;
export const GREEN_FUND_LEVY_BPS = 30;
export const CORPORATION_TAX_BPS = 3000;
export const BUSINESS_LEVY_THRESHOLD_CENTS = 36_000_000;

export type ThreeYearStatus = 'exempt' | 'partial' | 'applicable';
export type ThreeYearSource = 'formation' | 'toggle';

export interface QuarterlyLevyInput {
  year: number;
  quarter: Quarter;
  grossReceiptsCents: number;
  netProfitCents?: number;
  formationMonth?: string;
  postAnniversaryReceiptsCents?: number;
  registeredWithinThreeYears?: boolean;
  underTurnoverThreshold?: boolean;
}

export interface LevyLine {
  label: string;
  amountCents: number;
}

export interface BusinessLevyAgeInfo {
  status: ThreeYearStatus;
  source: ThreeYearSource;
  anniversaryLabel: string | null;
}

export interface QuarterlyLevies {
  greenFundLevyCents: number;
  corporationTaxCents: number;
  businessLevyBaseCents: number;
  businessLevyGrossCents: number;
  businessLevyCreditCents: number;
  businessLevyCents: number;
  businessLevyExempt: boolean;
  threeYearStatus: ThreeYearStatus;
  threeYearSource: ThreeYearSource;
  anniversaryLabel: string | null;
  totalCents: number;
  lines: LevyLine[];
}

const QUARTER_MONTHS: Record<Quarter, string> = {
  1: 'Jan–Mar',
  2: 'Apr–Jun',
  3: 'Jul–Sep',
  4: 'Oct–Dec',
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const FORMATION_RE = /^(\d{4})-(\d{2})$/;

export function parseFormationMonth(raw?: string): { year: number; month: number } | null {
  if (!raw || typeof raw !== 'string') return null;
  const match = FORMATION_RE.exec(raw.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (!Number.isInteger(year) || year < 1900 || year > 2100) return null;
  if (!Number.isInteger(month) || month < 1 || month > 12) return null;
  return { year, month };
}

export function formatFormationMonthLabel(year: number, month: number): string {
  const name = MONTH_NAMES[month - 1];
  return name ? `${name} ${year}` : `${String(month).padStart(2, '0')}/${year}`;
}

export function evaluateBusinessLevyAge(
  year: number,
  quarter: Quarter,
  formationMonth?: string,
  registeredWithinThreeYears?: boolean,
): BusinessLevyAgeInfo {
  const formed = parseFormationMonth(formationMonth);
  if (formed) {
    const anniversaryIdx = formed.year * 12 + (formed.month - 1) + 36;
    const anniversaryYear = Math.floor(anniversaryIdx / 12);
    const anniversaryMonth = (anniversaryIdx % 12) + 1;
    const anniversaryLabel = formatFormationMonthLabel(anniversaryYear, anniversaryMonth);
    const qStartIdx = year * 12 + (quarter - 1) * 3;
    const qEndIdx = qStartIdx + 2;

    if (qEndIdx < anniversaryIdx) {
      return { status: 'exempt', source: 'formation', anniversaryLabel };
    }
    if (qStartIdx >= anniversaryIdx) {
      return { status: 'applicable', source: 'formation', anniversaryLabel };
    }
    return { status: 'partial', source: 'formation', anniversaryLabel };
  }

  return {
    status: registeredWithinThreeYears ? 'exempt' : 'applicable',
    source: 'toggle',
    anniversaryLabel: null,
  };
}

export function currentQuarterInPortOfSpain(now: Date = new Date()): { year: number; quarter: Quarter } {
  const { year, month } = currentPeriodInPortOfSpain(now);
  const quarter = (Math.floor((month - 1) / 3) + 1) as Quarter;
  return { year, quarter };
}

export function quarterLabel(year: number, quarter: Quarter): string {
  return `Q${quarter} ${year} · ${QUARTER_MONTHS[quarter]}`;
}

export function nextQuarter(year: number, quarter: Quarter, delta: number = 1): { year: number; quarter: Quarter } {
  const zeroBased = year * 4 + (quarter - 1) + Math.trunc(delta);
  const nextYear = Math.floor(zeroBased / 4);
  const nextQ = ((zeroBased % 4) + 4) % 4 + 1;
  return { year: nextYear, quarter: nextQ as Quarter };
}

function applyBps(cents: number, bps: number): number {
  return Math.floor((cents * bps + 5000) / 10000);
}

function normalizeCents(value: number | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.trunc(value));
}

export function calculateQuarterlyLevies(input: QuarterlyLevyInput): QuarterlyLevies {
  const gross = normalizeCents(input.grossReceiptsCents);
  const profit = normalizeCents(input.netProfitCents);
  const age = evaluateBusinessLevyAge(
    input.year,
    input.quarter,
    input.formationMonth,
    input.registeredWithinThreeYears,
  );

  // Green Fund Levy applies from Day 1 regardless of Business Levy exemption.
  const greenFundLevyCents = gross > 0 ? applyBps(gross, GREEN_FUND_LEVY_BPS) : 0;
  const corporationTaxCents = profit > 0 ? applyBps(profit, CORPORATION_TAX_BPS) : 0;

  const businessLevyExempt = age.status === 'exempt' || Boolean(input.underTurnoverThreshold);
  const businessLevyBaseCents = businessLevyExempt
    ? 0
    : age.status === 'partial' && input.postAnniversaryReceiptsCents !== undefined
      ? Math.min(gross, normalizeCents(input.postAnniversaryReceiptsCents))
      : gross;
  const businessLevyGrossCents =
    businessLevyBaseCents > 0 ? applyBps(businessLevyBaseCents, BUSINESS_LEVY_BPS) : 0;

  // Corporation Tax credits against Business Levy (CTA s. 3A / s. 109(3)).
  const businessLevyCreditCents = Math.min(corporationTaxCents, businessLevyGrossCents);
  const businessLevyCents = Math.max(0, businessLevyGrossCents - corporationTaxCents);
  const totalCents = greenFundLevyCents + corporationTaxCents + businessLevyCents;

  const lines: LevyLine[] = [];
  if (greenFundLevyCents > 0) {
    lines.push({ label: 'Green Fund Levy (0.3%)', amountCents: greenFundLevyCents });
  }
  if (corporationTaxCents > 0) {
    lines.push({ label: 'Corporation Tax (30%)', amountCents: corporationTaxCents });
  }
  if (businessLevyCents > 0) {
    lines.push({
      label: corporationTaxCents > 0 ? 'Business Levy balance' : 'Business Levy (0.6%)',
      amountCents: businessLevyCents,
    });
  }

  return {
    greenFundLevyCents,
    corporationTaxCents,
    businessLevyBaseCents,
    businessLevyGrossCents,
    businessLevyCreditCents,
    businessLevyCents,
    businessLevyExempt,
    threeYearStatus: age.status,
    threeYearSource: age.source,
    anniversaryLabel: age.anniversaryLabel,
    totalCents,
    lines,
  };
}

export const calculateQuarterlyTaxes = calculateQuarterlyLevies;

import {
  SUPPORTED_END,
  SUPPORTED_START,
  currentPeriodInPortOfSpain,
  isSupportedPeriod,
  isValidDateOnly,
  todayInPortOfSpain,
} from '@/domain/calendar';
import type { Deduction, DeductionKind, Earning, EarningTreatment, Period } from '@/domain/types';
import type { SuiteStaffRow } from './types';

export const STAFF_STORAGE_KEY = 'dingo.web.payroll.v1';

const START_INDEX = SUPPORTED_START.year * 12 + (SUPPORTED_START.month - 1);
const END_INDEX = SUPPORTED_END.year * 12 + (SUPPORTED_END.month - 1);
const PERIOD_KEY_RE = /^(\d{4})-(\d{2})$/;
const EARNING_TREATMENTS = new Set<EarningTreatment>(['TI', 'TN', 'NN', 'TRAVEL_DISP', 'CUSTOM']);
const DEDUCTION_KINDS = new Set<DeductionKind>(['pension', 'annuity', 'provident', 'wando', 'post-tax']);

export interface PersistedStaffState {
  period: Period;
  rowsByPeriod: Record<string, SuiteStaffRow[]>;
  activeRowIdByPeriod: Record<string, string>;
}

export function clampPeriod(period: Period): Period | null {
  if (!Number.isInteger(period.year) || !Number.isInteger(period.month)) return null;
  if (isSupportedPeriod(period)) return { year: period.year, month: period.month };
  const index = period.year * 12 + (period.month - 1);
  const clamped = Math.min(END_INDEX, Math.max(START_INDEX, index));
  return { year: Math.floor(clamped / 12), month: (clamped % 12) + 1 };
}

export function initialPeriod(): Period {
  return clampPeriod(currentPeriodInPortOfSpain()) ?? { ...SUPPORTED_START };
}

export function periodKey(period: Period): string {
  return `${period.year}-${String(period.month).padStart(2, '0')}`;
}

export function parsePeriodKey(key: string): Period | null {
  const match = PERIOD_KEY_RE.exec(key);
  if (!match) return null;
  const period = { year: Number(match[1]), month: Number(match[2]) };
  return isSupportedPeriod(period) ? period : null;
}

export function periodIndex(period: Period): number {
  return period.year * 12 + (period.month - 1);
}

let fallbackId = 0;

export function makeStaffId(prefix = 'staff'): string {
  const cryptoApi = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') return cryptoApi.randomUUID();
  fallbackId += 1;
  return `${prefix}-${Date.now().toString(36)}-${fallbackId.toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createBlankStaffRow(opts?: { id?: string; includePaye?: boolean }): SuiteStaffRow {
  const includePaye = Boolean(opts?.includePaye);
  return {
    id: opts?.id ?? makeStaffId('staff'),
    fullName: '',
    nisNumber: '',
    dateOfBirth: '',
    dateEmployed: '',
    payDate: todayInPortOfSpain(),
    startDate: '',
    endDate: '',
    grossSalaryCents: 0,
    additions: [],
    deductions: [],
    includePaye,
    ...(includePaye ? { payeTouched: true } : {}),
  };
}

export function isRowPopulated(row: SuiteStaffRow): boolean {
  return Boolean(
    row.fullName.trim() ||
      (row.nisNumber ?? '').trim() ||
      row.grossSalaryCents > 0 ||
      (row.dateOfBirth ?? '').trim() ||
      (row.dateEmployed ?? '').trim() ||
      (row.startDate ?? '').trim() ||
      (row.endDate ?? '').trim() ||
      row.additions.length > 0 ||
      row.deductions.length > 0,
  );
}

function nonNegInt(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return 0;
  return Math.trunc(value);
}

function optString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function optDate(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return trimmed && isValidDateOnly(trimmed) ? trimmed : '';
}

function sanitizeEarning(input: unknown): Earning | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const r = input as Record<string, unknown>;
  const treatment =
    typeof r.treatment === 'string' && EARNING_TREATMENTS.has(r.treatment as EarningTreatment)
      ? (r.treatment as EarningTreatment)
      : 'TI';
  return {
    id: typeof r.id === 'string' && r.id.trim() ? r.id : makeStaffId('earn'),
    label: optString(r.label),
    amountCents: nonNegInt(r.amountCents),
    recurring: Boolean(r.recurring),
    isCash: r.isCash !== false,
    treatment,
    payeTaxable: Boolean(r.payeTaxable),
    nisInsurable: Boolean(r.nisInsurable),
    hscEmolument: Boolean(r.hscEmolument),
    ...(typeof r.reason === 'string' ? { reason: r.reason } : {}),
  };
}

function sanitizeDeduction(input: unknown): Deduction | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const r = input as Record<string, unknown>;
  const kind =
    typeof r.kind === 'string' && DEDUCTION_KINDS.has(r.kind as DeductionKind)
      ? (r.kind as DeductionKind)
      : 'post-tax';
  return {
    id: typeof r.id === 'string' && r.id.trim() ? r.id : makeStaffId('ded'),
    label: optString(r.label),
    amountCents: nonNegInt(r.amountCents),
    recurring: Boolean(r.recurring),
    authorized: r.authorized !== false,
    kind,
    ...(typeof r.note === 'string' ? { note: r.note } : {}),
  };
}

function sanitizeRow(input: unknown): SuiteStaffRow | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const r = input as Record<string, unknown>;
  const id = typeof r.id === 'string' && r.id.trim() ? r.id : makeStaffId('staff');
  const additions = Array.isArray(r.additions)
    ? r.additions.map(sanitizeEarning).filter((item): item is Earning => item !== null)
    : [];
  const deductions = Array.isArray(r.deductions)
    ? r.deductions.map(sanitizeDeduction).filter((item): item is Deduction => item !== null)
    : [];
  const payDateRaw = typeof r.payDate === 'string' ? r.payDate.trim() : '';
  return {
    id,
    fullName: optString(r.fullName),
    nisNumber: optString(r.nisNumber).replace(/\D/g, '').slice(0, 9),
    dateOfBirth: optDate(r.dateOfBirth),
    dateEmployed: optDate(r.dateEmployed),
    payDate: payDateRaw === '' ? '' : optDate(payDateRaw) || todayInPortOfSpain(),
    startDate: optDate(r.startDate),
    endDate: optDate(r.endDate),
    grossSalaryCents: nonNegInt(r.grossSalaryCents),
    additions,
    deductions,
    includePaye: Boolean(r.includePaye),
    ...(r.payeTouched ? { payeTouched: true } : {}),
  };
}

export function serializeStaffStorage(state: PersistedStaffState): string {
  const activeKey = periodKey(state.period);
  const rowsByPeriod: Record<string, SuiteStaffRow[]> = {};
  const activeRowIdByPeriod: Record<string, string> = {};

  for (const [key, list] of Object.entries(state.rowsByPeriod)) {
    if (!parsePeriodKey(key) || !Array.isArray(list)) continue;
    const hasData = list.some(isRowPopulated) || list.length > 1;
    if (!hasData && key !== activeKey) continue;
    if (hasData) {
      rowsByPeriod[key] = list;
      const activeId = state.activeRowIdByPeriod[key];
      if (activeId && list.some((row) => row.id === activeId)) {
        activeRowIdByPeriod[key] = activeId;
      }
    }
  }

  return JSON.stringify({
    version: 1,
    period: state.period,
    rowsByPeriod,
    activeRowIdByPeriod,
  });
}

export function parseStaffStorage(raw: string | null | undefined): PersistedStaffState | null {
  if (!raw || typeof raw !== 'string') return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const record = parsed as Record<string, unknown>;

  let period = initialPeriod();
  if (record.period && typeof record.period === 'object' && !Array.isArray(record.period)) {
    const p = record.period as Record<string, unknown>;
    if (typeof p.year === 'number' && typeof p.month === 'number') {
      const clamped = clampPeriod({ year: p.year, month: p.month });
      if (clamped) period = clamped;
    }
  }

  const rowsByPeriod: Record<string, SuiteStaffRow[]> = {};
  if (record.rowsByPeriod && typeof record.rowsByPeriod === 'object' && !Array.isArray(record.rowsByPeriod)) {
    for (const [key, value] of Object.entries(record.rowsByPeriod as Record<string, unknown>)) {
      if (!parsePeriodKey(key) || !Array.isArray(value)) continue;
      const rows = value.map(sanitizeRow).filter((item): item is SuiteStaffRow => item !== null);
      if (rows.length > 0) rowsByPeriod[key] = rows;
    }
  }

  const activeRowIdByPeriod: Record<string, string> = {};
  if (
    record.activeRowIdByPeriod &&
    typeof record.activeRowIdByPeriod === 'object' &&
    !Array.isArray(record.activeRowIdByPeriod)
  ) {
    for (const [key, value] of Object.entries(record.activeRowIdByPeriod as Record<string, unknown>)) {
      if (typeof value !== 'string' || !rowsByPeriod[key]?.some((row) => row.id === value)) continue;
      activeRowIdByPeriod[key] = value;
    }
  }

  const key = periodKey(period);
  if (!rowsByPeriod[key]?.length) {
    rowsByPeriod[key] = [createBlankStaffRow()];
  }

  return { period, rowsByPeriod, activeRowIdByPeriod };
}

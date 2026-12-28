import type { Cents } from './types';

export type { Cents };

export const MAX_SAFE_CENTS = Number.MAX_SAFE_INTEGER;

export function roundRational(numerator: bigint, denominator: bigint): Cents {
  if (denominator === 0n) throw new Error('Division by zero');
  if (denominator < 0n) {
    numerator = -numerator;
    denominator = -denominator;
  }
  const negative = numerator < 0n;
  const abs = negative ? -numerator : numerator;

  const q = (abs * 2n + denominator) / (denominator * 2n);
  const signed = negative ? -q : q;
  if (signed > BigInt(MAX_SAFE_CENTS) || signed < -BigInt(MAX_SAFE_CENTS)) {
    throw new RangeError('Amount exceeds safe integer cents');
  }
  const n = Number(signed);
  return n === 0 ? 0 : n;
}

function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatTTD(cents: Cents): string {
  const n = Math.round(cents);
  if (!Number.isFinite(n) || n === 0) return 'TT$ 0.00';
  const negative = n < 0;
  const abs = Math.abs(n);
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  return `${negative ? '-' : ''}TT$ ${groupThousands(String(whole))}.${frac}`;
}

export function formatCentsPlain(cents: Cents): string {
  const n = Math.round(cents);
  if (!Number.isFinite(n) || n === 0) return '0.00';
  const negative = n < 0;
  const abs = Math.abs(n);
  return `${negative ? '-' : ''}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

export function formatAmountWithCommas(cents: Cents): string {
  const n = Math.round(cents);
  if (!Number.isFinite(n) || n === 0) return '0.00';
  const negative = n < 0;
  const abs = Math.abs(n);
  return `${negative ? '-' : ''}${groupThousands(String(Math.floor(abs / 100)))}.${String(abs % 100).padStart(2, '0')}`;
}

export type ParseMoneyResult =
  | { ok: true; cents: Cents }
  | { ok: false; error: string };

export function parseTTDMoney(raw: string): ParseMoneyResult {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: 'Enter an amount.' };
  if (trimmed.length > 22) return { ok: false, error: 'Amount is too large.' };
  let s = trimmed.replace(/^TT\$\s*/i, '').trim();
  if (/^[-+]/.test(s)) return { ok: false, error: 'Amount cannot be negative.' };
  if (!/^\d[\d,]*(\.\d{0,2})?$/.test(s)) {
    return { ok: false, error: 'Use digits with up to two decimal places.' };
  }
  let whole = s;
  let frac = '';
  const dot = s.indexOf('.');
  if (dot >= 0) {
    whole = s.slice(0, dot);
    frac = s.slice(dot + 1);
  }
  if (whole.includes(',')) {
    if (!/^\d{1,3}(,\d{3})+$/.test(whole)) {
      return { ok: false, error: 'Check the comma grouping.' };
    }
    whole = whole.replace(/,/g, '');
  }
  if (whole.length > 13) return { ok: false, error: 'Amount is too large.' };
  const fracPadded = (frac + '00').slice(0, 2);
  const cents = Number(whole) * 100 + Number(fracPadded);
  if (!Number.isSafeInteger(cents)) return { ok: false, error: 'Amount is too large.' };

  return { ok: true, cents };
}

export function parseMoneyOrZero(raw: string): ParseMoneyResult {
  if (!raw.trim()) return { ok: true, cents: 0 };
  return parseTTDMoney(raw);
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function monthHeading(year: number, month: number): string {
  const name = MONTH_NAMES[month - 1] ?? String(month);
  return `${name} ${year}`;
}

export function monthShort(year: number, month: number): string {
  const name = MONTH_SHORT[month - 1] ?? String(month);
  return `${name} ${year}`;
}

export function formatDateDMY(date: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  const [y, m, d] = date.split('-');
  return `${d}/${m}/${y}`;
}

export function formatDateShort(date: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  const [, m, d] = date.split('-').map(Number);
  return `${MONTH_SHORT[m - 1]} ${d}`;
}

export function sanitizeFilenamePart(value: string): string {
  const cleaned = value.replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  return cleaned || 'payslip';
}

export function pdfFilename(year: number, month: number, employeeNumber: string): string {
  const mm = String(month).padStart(2, '0');
  return `Payslip_${year}-${mm}_${sanitizeFilenamePart(employeeNumber)}.pdf`;
}

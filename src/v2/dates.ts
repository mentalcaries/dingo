import { daysInMonth, isValidDateOnly, makeDateOnly, parseDateOnly } from '@/domain/calendar';

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatIsoToDmy(iso: string): string {
  const parsed = parseDateOnly(iso);
  if (!parsed) return '';
  return `${String(parsed.day).padStart(2, '0')}/${String(parsed.month).padStart(2, '0')}/${String(parsed.year).padStart(4, '0')}`;
}

export function formatDmyInput(raw: string): string {
  const trimmed = raw.trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function parseDmyToIso(display: string): { ok: true; iso: string } | { ok: false } {
  const trimmed = display.trim();
  if (!trimmed) return { ok: true, iso: '' };
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (!match) return { ok: false };
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (year < 1900 || year > 2100) return { ok: false };
  const iso = makeDateOnly(year, month, day);
  if (!isValidDateOnly(iso)) return { ok: false };
  return { ok: true, iso };
}

export function formatMonthRangeLabel(startIso: string, endIso: string): string {
  const start = startIso ? parseDateOnly(startIso) : null;
  const end = endIso ? parseDateOnly(endIso) : null;
  if (!start && !end) return '';
  if (start && !end) return `${MONTH_SHORT[start.month - 1]} ${start.day}`;
  if (!start && end) return `${MONTH_SHORT[end.month - 1]} ${end.day}`;
  if (!start || !end) return '';
  if (startIso === endIso) return `${MONTH_SHORT[start.month - 1]} ${start.day}`;
  return `${MONTH_SHORT[start.month - 1]} ${start.day} – ${MONTH_SHORT[end.month - 1]} ${end.day}`;
}

export interface CalendarCell {
  iso: string;
  day: number;
}

/** Monday-first 7-column calendar cells for the given year and 1-indexed month. */
export function buildMonthCalendarCells(year: number, month: number): Array<CalendarCell | null> {
  const total = daysInMonth(year, month);
  const firstDow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const leadingBlanks = (firstDow + 6) % 7;
  const cells: Array<CalendarCell | null> = [];
  for (let i = 0; i < leadingBlanks; i++) cells.push(null);
  for (let day = 1; day <= total; day++) {
    cells.push({ iso: makeDateOnly(year, month, day), day });
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

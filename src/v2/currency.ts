/**
 * Normalizes raw keyboard or clipboard input for the currency fields.
 * Keeps digits, commas and a single decimal point with at most two decimals.
 */
export function sanitizeCurrencyText(raw: string): string {
  if (typeof raw !== 'string') return '';
  const filtered = raw.replace(/[^\d,.]/g, '');

  const firstDot = filtered.indexOf('.');
  if (firstDot === -1) return filtered;
  const whole = filtered.slice(0, firstDot);
  const fraction = filtered.slice(firstDot + 1).replace(/[.,]/g, '').slice(0, 2);
  return `${whole}.${fraction}`;
}

/**
 * Parses sanitized currency text into integer cents. Returns 0 for empty,
 * punctuation-only, or unsafe/out-of-range input.
 */
export function parseCurrencyCents(raw: string): number {
  const s = sanitizeCurrencyText(raw);
  if (!s || s === '.') return 0;
  const dot = s.indexOf('.');
  const wholeRaw = dot >= 0 ? s.slice(0, dot) : s;
  const fractionRaw = dot >= 0 ? s.slice(dot + 1) : '';
  const whole = wholeRaw.replace(/,/g, '');
  const fraction = `${fractionRaw}00`.slice(0, 2);
  if (!/\d/.test(whole) && !/\d/.test(fraction)) return 0;

  const wholeNumber = whole ? Number(whole) : 0;
  const fractionNumber = Number(fraction);
  if (!Number.isFinite(wholeNumber) || !Number.isFinite(fractionNumber)) return 0;
  const cents = wholeNumber * 100 + fractionNumber;
  if (!Number.isSafeInteger(cents)) return 0;
  return cents;
}

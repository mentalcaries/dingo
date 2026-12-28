# Track 14 — Financial Precision, Currency Formatting & Input Validation

**Status:** Research complete — recommendations, copy-ready implementation, and verified test outputs
**Date:** 2026-12-23
**Scope:** TTD money representation, rounding, formatting, date handling, Zod validation, T&T identification-number formats, logo upload safety, disclaimer copy
**Applies to:** Web + Tauri v2 desktop, local-first IndexedDB store, PDF payslip export

---

## 1. Executive summary (locked-in decisions)

| Topic | Decision |
|---|---|
| Money representation | **Integer cents** (`type Cents = number`, always a safe integer) for storage, IndexedDB, JSON snapshots and all calculations. Intermediates use **BigInt rationals** (`divRoundHalfAwayFromZero`). No floating-point dollars in the data model. |
| Library | **None required** for money. `decimal.js` / `decimal.js-light` are not needed; if arbitrary-precision rates are ever wanted, `decimal.js-light` is enough, but it must not leak into stored data. |
| Rounding mode | **Half away from zero** ("half-up" for positive amounts; `ROUND_HALF_UP` in decimal.js, `halfExpand` in ECMA-402). **Not** banker's rounding (`half-even`). Symmetric for negatives. |
| Rounding points | Round **once per computed line item** (and once at each explicitly documented statutory step). Totals are **sums of already-rounded lines** — never rounded again. `Net = Gross − Σ deductions`, derived, never independently rounded. |
| Formatting | Custom `formatTTD(cents)` → `TT$ 12,500.00`, `-TT$ 1,234.50`, `TT$ 0.00`, optional `(TT$ 1,234.50)` accounting style. **Do not use** `Intl.NumberFormat('en-TT', {style:'currency', currency:'TTD'})` for the visible symbol — it returned `$12,500.00` in Node 26/ICU 78.3, not `TT$`. |
| Dates | Pay period as `{ year, month }` (month 1–12). All date-only values are `YYYY-MM-DD` strings; all arithmetic in **UTC** (`Date.UTC` + `getUTCDay()`). "Today" in T&T comes from `Intl.DateTimeFormat(..., { timeZone: 'America/Port_of_Spain' })`. |
| Timezone | T&T = **AST, UTC−4, no DST**; IANA zone `America/Port_of_Spain`. |
| NIS number | **9 digits**, no check letter; NIBTT guide: "first and third digits should be no greater than 1". Allow blank with "pending — file NI 4" warning. |
| BIR number / TIN | **10 digits** canonical; 7-digit BIR numbers are left-padded with 3 zeros (`1234567` → `0001234567`); reject all-identical-digit values. No check digit. |
| PAYE number | **12 characters**, first four `PYE-` (e.g. `PYE-12345678`). |
| Validation | Zod 4 schemas; parse money strings directly to cents via `transform`; block negative net pay (no clamping); warn on zero net or >50% deductions. |
| Logo upload | Prefer **PNG/JPEG/WebP**; sniff **magic bytes** (don't trust MIME/extension); if SVG is ever enabled, sanitize with **DOMPurify 3.5.x** SVG profile and **rasterize to PNG via canvas** before storing. PDF generator only ever sees the stored PNG blob. |
| Disclaimers | Rate-set ID + effective date + last verified date on every payslip snapshot; "estimates only… not legal/tax advice… employer responsible for verification and remittances" copy in §8. |

### Verification performed for this report

All TypeScript helpers in §4, §6 and §7 were written to a scratch project and executed:

- Node **v26.15.1** (ICU 78.3, CLDR 48.0, Unicode 17.0), native TypeScript type stripping.
- `node --test` — **19 tests, 19 pass** (10 money/date tests + 9 Zod/reconciliation tests).
- TypeScript **7.1.2** `tsc --strict --noEmit` — clean on `money.ts`, `dates.ts`, `schemas.ts`.
- **Zod 4.6.7** exercised at runtime; **DOMPurify 3.5.2** + jsdom exercised for the SVG sanitizer config.
- `decimal.js` current version checked: **10.6.0**; `decimal.js-light`: **2.5.1**.

---

## 2. Monetary representation: options compared

### 2.1 The three candidates

| Approach | Precision | Pros | Cons | Verdict |
|---|---|---|---|---|
| **Integer cents** (`1250000` = TT$12,500.00) + BigInt rational helpers | Exact for addition/subtraction; exact rounding for × rational | Zero deps; JSON/IndexedDB-native; integer indexes; trivially reconciles; deterministic snapshots; safe up to ±TT$90,071,992,547,409.91 (`Number.MAX_SAFE_INTEGER` cents) | Caller must keep units straight; multiplication/percentage needs an explicit helper | ✅ **Recommended** |
| `decimal.js` (10.6.0) | Arbitrary precision, configurable rounding (`ROUND_HALF_UP` = 4 default) | Great for complex financial algebra, many rounding modes | Objects are not JSON/IndexedDB-native; must serialize to strings; precision/rounding are global mutable config; bundle size; easy to accidentally mix with `number`; overkill for payroll (inputs are already cents + fixed rates) | Only if doing ad-hoc interest/actuarial math |
| `decimal.js-light` (2.5.1) | Same precision core, smaller | Smaller bundle than decimal.js | Same serialization/boundary issues; lacks some trig/log functions (irrelevant here) | Acceptable fallback, not needed |
| Floating-point dollars + `round2(x) = Math.round(x*100)/100` | **Not exact** | Simplest to write | `1.005*100 = 100.49999999999999` → rounds to 1.00; `Math.round` is asymmetric for negatives (`Math.round(-0.5)` is `-0`); drift compounds; totals may differ from sum of lines; `-0.00` display risk | ❌ **Reject** |

### 2.2 IEEE-754 drift evidence (measured in Node 26)

| Expression | JS result | `Math.round(v*100)` | `v.toFixed(2)` | Correct half-up to cents |
|---|---|---|---|---|
| `1.005 * 100` | `100.49999999999999` | `100` (wrong) | `"1.00"` (wrong) | **1.01** (`101` cents) |
| `10.075 * 100` | `1007.4999999999999` | `1007` (wrong) | `"10.07"` (wrong) | **10.08** (`1008` cents) |
| `4.015 * 100` | `401.49999999999994` | `401` (wrong) | `"4.01"` (wrong) | **4.02** (`402` cents) |
| `8.165 * 100` | `816.4999999999999` | `816` (wrong) | `"8.16"` (wrong) | **8.17** (`817` cents) |
| `19.99 * 100` | `1998.9999999999998` | `1999` (coincidentally right) | `"19.99"` | **19.99** |
| `0.1 + 0.2` | `0.30000000000000004` | — | — | **0.30** |
| `Math.round(-0.5)` | `-0` (`Object.is(…, -0) === true`) | — | — | **−1** when half away from zero |
| `Math.round(-1.5)` | `-1` (asymmetric!) | — | — | **−2** when half away from zero |

`(1.005).toFixed(20)` = `"1.00499999999999989342"` — the float isn't even "almost right"; `toFixed` uses binary value semantics. `toFixed` is never a calculation tool.

### 2.3 Rounding-mode choice: half away from zero (not banker's)

- **Chosen: half away from zero** (`ROUND_HALF_UP` in decimal.js, `halfExpand` in ECMA-402/`Intl` — the default for `Intl.NumberFormat`, observed via `resolvedOptions().roundingMode`).
  - `0.005` → `0.01`; `-0.005` → `-0.01`; `1.005` → `1.01`; `2.675` → `2.68`; `1.135` → `1.14`.
  - Symmetric around zero: `pctOfCents(-12345, 7000)` = `-8642`, the exact negative of the positive result.
  - Matches normal commercial/taxpayer intuition and how `Intl.NumberFormat` rounds if ever used for display.
- **Rejected: half-even (banker's)** — `0.005 → 0.00` while `0.015 → 0.02`; surprising on a payslip and diverges from `toFixed`-style expectations. The only observable difference in this app is exact half-cent ties after dividing by 12 (see §3.4).
- **Rejected for derived amounts: floor/truncate** — would systematically under-deduct PAYE by up to a cent per month. If IRD ever publishes a table with a specific convention, the **table value in cents wins** and is stored as a lookup, not recomputed.
- **Never use `Math.round` on dollar floats.** If you must round a `number` for non-money display, use the string/BigInt path; for money, always `Cents`.

### 2.4 Why not decimal.js for this app

Payroll here is additive: sum earning lines, look up a weekly NIS table (already cents), multiply by an integer Monday count, take percentages to cents (25%, 30%, 70%, 15%), divide annual tax by 12. Every one of those is exactly handled by `Cents × integer` or `divRoundHalfAwayFromZero(BigInt, BigInt)`. The resulting values are plain JSON integers, which means:

- IndexedDB/Dexie snapshots, JSON export/import, and Zod schemas need no custom serializer.
- One cent is one integer; sum invariants are exact in JS (`Number.isSafeInteger`).
- No global precision config to forget; rounding is explicit at named call sites.
- Every computed figure is reproducible from the stored inputs (hours, rate, rate-set ID).

---

## 3. Where rounding happens in the payroll chain

### 3.1 Canonical pipeline

| # | Step | Representation / operation | Rounding rule |
|---|---|---|---|
| 1 | User enters amount text (`"12500.5"`, `"TT$ 1,234.50"`) | `parseAmountToCents(text)` → integer cents | If pasted with >2 decimals, round half-up once (UI should prefer `inputMode="decimal"` and max 2 decimals; show "Rounded to TT$ X" if changed) |
| 2 | Earning lines: basic pay, overtime, allowances, bonus | Basic/allowance amounts are already cents. **Overtime:** compute `hours × rate × multiplier` as one exact `mulDivRoundHalfUp` and round **once at the line**, not at the hourly-rate step | One rounding per line |
| 3 | **Gross pay** | `Σ earnings[].amountCents` | **No rounding** (sum of rounded lines) |
| 4 | NIS employee / employer / Class Z | **Lookup published weekly table value in cents**; `weeklyCents × mondays.length` (`mulCentsExact`) | None (exact integer cents). If a rate must be applied to a computed weekly amount, round the *weekly* figure to cents first, then multiply by Mondays, so it ties to NI 184 column 6 |
| 5 | Health Surcharge | `weeklyRateCents × mondays.length` (weekly rate tier in cents) | None |
| 6 | Pre-tax deductions (approved pension, etc.) | Fixed: input cents. Percentage-based: `pctOfCents(grossOrBasic, bps)` | One rounding per deduction line |
| 7 | 70% NIS tax-deductibility | `pctOfCents(annualEmployeeNisCents, 7000)` | Rounded to cents once, then added to pension and capped at `6_000_000` cents (TT$60,000) — sum is exact |
| 8 | Annualization | `monthlyCents × 12`, bracket thresholds in cents | Exact, no rounding |
| 9 | Chargeable income | `max(0, annualTaxable − personalAllowanceCents − reliefsCents)` | Exact |
| 10 | Annual PAYE | Per bracket: `pctOfCents(bracketCents, 2500 | 3000)`, then sum bracket taxes | Rounded per bracket portion; sum exact |
| 11 | Monthly PAYE | `mulDivRoundHalfUp(annualTaxCents, 1n, 12n)` | **One rounding to cents** |
| 12 | Voluntary / post-tax deductions (loan, credit union, union dues) | Fixed: cents input. Percentage: `pctOfCents(gross, bps)` | One rounding per line |
| 13 | Totals | `statutory = Σ`, `voluntary = Σ`, `totalDeductions = statutory + voluntary` | **No rounding** |
| 14 | **Net pay** | `gross − totalDeductions` | **No rounding** — derived from totals, asserted ≥ 0 |
| 15 | Employer NIS / Class Z | `weeklyEmployerCents × mondays.length` | None; **never** mixed into net pay |
| 16 | YTD totals | Sum of stored per-payslip integer totals | None |

**Golden rules**

1. **Round line items, sum totals.** Never compute a total from unrounded values and never re-round a total.
2. **One rounding per derived line, at the end of its formula.** Do not round intermediate sub-results (overtime premium, bracket slices, weekly equivalents) unless the law/table defines that step.
3. **Statutory table values are authoritative cents.** If NIBTT says employee weekly contribution is $X.YZ, store `XYZ` cents; do not recompute `16.2% × earnings` at runtime.
4. **No "adjust the last line by a cent" hacks.** Each deduction line represents a real remittance amount. If totals appear off by a cent, the bug is a double rounding or a rounded total — fix the pipeline, not the data.
5. **Snapshot everything**: input strings/cents, hours, rate-set ID, Monday dates, per-line cents, totals, formulas/text, rounding mode, generated-at UTC, app version.

### 3.2 Premature-rounding trap (verified)

Overtime: 7.5 hours at TT$25.33/hour, ×1.5:

- Correct (round once at line end): `7.5 × 25.33 × 1.5 = 284.9625` → **TT$284.96** (`mulDivRoundHalfUp(2533, 225n, 20n)` = `28496`).
- Wrong (round the premium rate first): `25.33 × 1.5 = 37.995 → 38.00`; `38.00 × 7.5 = 285.00` → TT$285.00. **4 cents difference.**

Store overtime inputs as exact values (hours in hundredths of an hour, or a rational), and compute the line with one `mulDivRoundHalfUp`.

### 3.3 Illustrative worked reconciliation (not statutory rates)

| Line | Cents | Display |
|---|---:|---:|
| Basic pay | 1,250,000 | TT$ 12,500.00 |
| Overtime (example above) | 28,496 | TT$ 284.96 |
| **Gross** | **1,278,496** | **TT$ 12,784.96** |
| NIS employee (illustrative weekly × 5) | 24,300 | TT$ 243.00 |
| Health Surcharge (illustrative weekly × 5) | 4,125 | TT$ 41.25 |
| PAYE (illustrative) | 199,583 | TT$ 1,995.83 |
| Credit union (voluntary) | 20,000 | TT$ 200.00 |
| **Total deductions** | **248,008** | **TT$ 2,480.08** |
| **Net pay** | **1,030,488** | **TT$ 10,304.88** |

Check: `1,278,496 − (24,300 + 4,125 + 199,583 + 20,000) = 1,030,488`. All lines are integers; totals are sums.

### 3.4 Boundary examples (verified)

| Case | Computation | Result |
|---|---|---|
| Monthly PAYE from annual tax TT$23,950.00 | `2,395,000 / 12 = 199,583.33…` | **TT$1,995.83** (`199583` cents) |
| Half-cent tie: annual tax TT$100.14 | `10,014 / 12 = 834.5` cents | Half-up → **835 cents = TT$8.35**; banker's would give 834 = TT$8.34 |
| 70% NIS: annual employee NIS TT$1,234.55 | `123,455 × 70% = 86,418.5` cents | **86419 cents = TT$864.19** |
| Negative tie (symmetry) | `pctOfCents(-12345, 7000)` | **−8642 cents** (= −TT$86.42) |
| 15% donation cap on TT$12,345.67 | `1,234,567 × 1500 / 10000 = 185,185.05` | **185185 cents = TT$1,851.85** |
| Weekly NIS $10.48 × 5 Mondays | `10480 × 5` (exact) | **5240 cents = TT$52.40** |
| `pctOfCents(1, 5000)` | 0.5 cent | **1 cent** (TT$0.01) |
| `pctOfCents(1, 4999)` | 0.4999 cent | **0 cents** (TT$0.00) |

### 3.5 Employer NIS / Class Z rounding

- NIBTT's NI 184 asks for the **weekly** contribution in column 6 and weekly × weeks as the total. Therefore compute/round the weekly employer amount to whole cents **once per week**, then multiply by the number of Mondays (`mulCentsExact`). Do not round a monthly percentage.
- Employer NIS is stored on the payslip under "Employer statutory contributions" and added to neither gross nor deductions; `net = gross − employee deductions` only.
- If the table gives weekly employer = weekly total − weekly employee, subtract in cents (exact); never reintroduce floats.

### 3.6 Guaranteeing `Σ lines == total`

The only supported way to produce totals is `reconcilePayslip()` in §7.5 (also returned in the snapshot). It:

1. Validates every line amount is a safe integer and ≥ 0.
2. Computes each group total by integer summation.
3. Derives `netCents = grossCents − totalDeductionsCents`.
4. Blocks `netCents < 0` with the exact shortfall (`formatTTD(-netCents)`); never clamps.
5. Warns on zero net or when deductions exceed 50% of gross.

Because totals are outputs of the same pure function that the engine uses, `sum(lines) == total` is true by construction. Unit tests assert this plus an exhaustive integer property check (e.g. 10,000 random cent values round-trip through `formatTTD` and back through `parseAmountToCents`).

---

## 4. Copy-ready implementation — `src/lib/money.ts`

Tested with Node 26 and TypeScript 7.1.2 strict (see §9 for tests).

```ts
/**
 * TT dollars ↔ integer cents. All monetary values in the app are integer
 * cents (`Cents`), never floating-point dollars.
 */
export type Cents = number;

const MAX_SAFE_CENTS = BigInt(Number.MAX_SAFE_INTEGER);
const AMOUNT_RE = /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))$/;
export class MoneyParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MoneyParseError";
  }
}

/** Strip spaces / an optional TT$ or $ prefix, and only *well-formed* thousands commas. */
export function normalizeAmountText(raw: string): string {
  let s = raw.trim().replace(/^(?:TT\$|\$)[\s\u00a0]*/i, "").trim();
  if (s.includes(",")) {
    // Accept only 1,234 / 12,345,678.90 style grouping; anything else stays malformed and is rejected.
    if (/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d*)?$/.test(s)) s = s.replace(/,/g, "");
  }
  return s;
}

/**
 * Round a signed rational to an integer, half away from zero.
 * Exact: uses BigInt, so no IEEE-754 drift and no "-0".
 */
export function divRoundHalfAwayFromZero(numerator: bigint, denominator: bigint): bigint {
  if (denominator === 0n) throw new RangeError("Division by zero");
  const negative = numerator < 0n !== denominator < 0n;
  const n = numerator < 0n ? -numerator : numerator;
  const d = denominator < 0n ? -denominator : denominator;
  const q = n / d;
  const r = n % d;
  const rounded = r * 2n >= d ? q + 1n : q;
  return negative ? -rounded : rounded;
}

export function assertCents(value: number, label = "amount"): asserts value is Cents {
  if (typeof value !== "number" || !Number.isSafeInteger(value)) {
    throw new TypeError(`${label} must be a safe integer number of cents, got ${String(value)}`);
  }
}

function toSafeCents(value: bigint): Cents {
  if (value > MAX_SAFE_CENTS || value < -MAX_SAFE_CENTS) {
    throw new RangeError("Amount is outside the supported range");
  }
  return Number(value); // BigInt has no -0, so this can never produce -0
}

/**
 * Parse a decimal amount (major units, e.g. "12500.5") into integer cents,
 * rounding half away from zero at the third decimal digit.
 * Accepts "TT$ 1,234.50", "-0.005", ".5"; rejects "", "1,2", "1e3", "NaN".
 */
export function parseAmountToCents(raw: string): Cents {
  if (typeof raw !== "string") throw new MoneyParseError("Amount must be text");
  const text = normalizeAmountText(raw);
  const match = AMOUNT_RE.exec(text);
  if (!match) throw new MoneyParseError(`Not a valid dollar amount: "${raw}"`);
  const [, sign, intPartA, fracA, fracB] = match;
  const intPart = intPartA ?? "0";
  const frac = fracA ?? fracB ?? "";
  const padded = (frac + "00").slice(0, 2);
  let cents = BigInt(intPart) * 100n + BigInt(padded);
  // Round half away from zero: only the third decimal digit decides (0.005 -> up).
  if (frac.length > 2 && frac[2] >= "5") cents += 1n;
  if (sign === "-") cents = -cents;
  return toSafeCents(cents);
}

/** Convenience for number inputs: converts via decimal string, never via `n * 100`. */
export function numberToCents(value: number): Cents {
  if (!Number.isFinite(value)) throw new MoneyParseError("Amount must be finite");
  const text = String(value);
  if (/e/i.test(text)) throw new MoneyParseError("Use a decimal string for very small/large amounts");
  return parseAmountToCents(text);
}

/**
 * Exact cents × rational, rounded half away from zero to whole cents.
 * Used for percentages (basis points), 70% NIS deductibility, /12, etc.
 */
export function mulDivRoundHalfUp(cents: Cents, numerator: number | bigint, denominator: number | bigint = 1n): Cents {
  assertCents(cents);
  const num = typeof numerator === "bigint" ? numerator : BigInt(numerator);
  const den = typeof denominator === "bigint" ? denominator : BigInt(denominator);
  return toSafeCents(divRoundHalfAwayFromZero(BigInt(cents) * num, den));
}

/** Percentage of a cents amount using basis points (100 bps = 1%, 1620 bps = 16.2%). */
export function pctOfCents(cents: Cents, basisPoints: number): Cents {
  if (!Number.isSafeInteger(basisPoints)) throw new TypeError("basisPoints must be an integer");
  return mulDivRoundHalfUp(cents, basisPoints, 10_000n);
}

/** Exact integer multiple (e.g. weekly NIS cents × number of Mondays). */
export function mulCentsExact(cents: Cents, integer: number): Cents {
  assertCents(cents);
  if (!Number.isSafeInteger(integer)) throw new TypeError("integer multiplier required");
  return toSafeCents(BigInt(cents) * BigInt(integer));
}

export function sumCents(...values: Cents[]): Cents {
  let total = 0n;
  for (const v of values) {
    assertCents(v);
    total += BigInt(v);
  }
  return toSafeCents(total);
}

/* ------------------------------- Formatting ------------------------------- */

function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** "1234567" -> "12,345.67"; negatives "-12.34"; zero "0.00" (never "-0.00"). */
export function formatCentsPlain(cents: Cents): string {
  assertCents(cents, "cents");
  const n = cents === 0 ? 0 : cents; // normalizes -0
  const abs = Math.abs(n);
  const whole = Math.floor(abs / 100);
  const frac = abs % 100;
  const sign = n < 0 ? "-" : "";
  return `${sign}${groupThousands(String(whole))}.${String(frac).padStart(2, "0")}`;
}

export type TTDSignDisplay = "auto" | "always" | "never" | "accounting";

export interface TTDFormatOptions {
  signDisplay?: TTDSignDisplay;
}

/**
 * Single source of truth for T&T dollar display: "TT$ 12,500.00".
 * ASCII space after TT$ (safe in every PDF font), minus before the prefix,
 * optional accounting parentheses for statements.
 */
export function formatTTD(cents: Cents, options: TTDFormatOptions = {}): string {
  assertCents(cents, "cents");
  const signDisplay = options.signDisplay ?? "auto";
  const n = cents === 0 ? 0 : cents;
  const absPlain = formatCentsPlain(Math.abs(n));
  const negative = n < 0;
  if (negative) {
    if (signDisplay === "accounting") return `(TT$ ${absPlain})`;
    if (signDisplay === "never") return `TT$ ${absPlain}`;
    return `-TT$ ${absPlain}`;
  }
  if (signDisplay === "always" && n > 0) return `+TT$ ${absPlain}`;
  return `TT$ ${absPlain}`;
}

/** Plain editable value for <input>: "-1234.50", "0.00". */
export function centsToInputValue(cents: Cents): string {
  assertCents(cents, "cents");
  const n = cents === 0 ? 0 : cents;
  const abs = Math.abs(n);
  return `${n < 0 ? "-" : ""}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}
```

**Input handling notes**

- The regex rejects `.` alone, `-`, `+`, `1e3`, `Infinity`, `NaN`, full-width digits, internal spaces (`1 234`), malformed commas (`12,34`, `1,23,456`). It accepts `.5`, `5.`, `+12.34`, valid grouping (`1,234`, `-1,234.5`, `TT$1,234,567.89`).
- Because decimals are parsed digit-by-digit, `"1.005"` → `101` and `"-0.005"` → `-1` exactly, independent of float representation.
- `parseAmountToCents` returns `0` for `"-0"`, `"-0.00"`, `"-0.001"` — never `-0`.
- Out-of-range values throw `RangeError`; no silent overflow.

---

## 5. Currency formatting for T&T dollars

### 5.1 What `Intl` actually does (measured)

```js
new Intl.NumberFormat('en-TT', { style: 'currency', currency: 'TTD' }).format(12500)
// Node v26.15.1 (ICU 78.3, CLDR 48.0): "$12,500.00"   ← NOT TT$
// formatToParts: [{type:"currency",value:"$"},{type:"integer",value:"12"}, …]
```

| Options | `format(12500)` | `format(-1234.5)` | `format(0)` | `format(-0)` |
|---|---|---|---|---|
| `{style:'currency', currency:'TTD'}` | `$12,500.00` | `-$1,234.50` | `$0.00` | `-$0.00` |
| `+ currencyDisplay:'narrowSymbol'` | `$12,500.00` | `-$1,234.50` | `$0.00` | `-$0.00` |
| `+ currencyDisplay:'code'` | `TTD 12,500.00` | `-TTD 1,234.50` | `TTD 0.00` | `-TTD 0.00` |
| `+ currencyDisplay:'name'` | `12,500.00 Trinidad & Tobago dollars` | `-1,234.50 Trinidad & Tobago dollars` | `0.00 …` | `-0.00 …` |

- `resolvedOptions()`: `locale: 'en-TT'`, `currency: 'TTD'`, `currencyDisplay: 'symbol'`, `minimumFractionDigits: 2`, `maximumFractionDigits: 2`, `useGrouping: 'auto'`, `roundingMode: 'halfExpand'`.
- The `'code'` output uses a **non-breaking space** (U+00A0) after `TTD`; the `name` output contains `&` and long text.
- **Locale-data variance is real**: one third-party reference (localization.guide, "CLDR 49") claims `en-TT` + TTD renders as `TT$1,234,567.89`, while the tested Node 26 runtime renders `$12,500.00`. Browser/ICU/CLDR version differences would change the printed currency mark on a legal-ish document. That alone disqualifies `Intl` currency display as the single source of truth for payslips.
- Also note `Intl` formatting `-0` yields `"-$0.00"`, and uses a locale-specific minus sign (U+2212 in some ICU versions) that can be missing from embedded PDF fonts.

### 5.2 Recommended format contract

`formatTTD(cents)` output (ASCII hyphen-minus `-`, ASCII space U+0020, dot decimal, comma grouping, always 2 decimals):

| Cents | `formatTTD` | With `signDisplay: 'accounting'` |
|---:|---|---|
| `1250000` | `TT$ 12,500.00` | `TT$ 12,500.00` |
| `123450` | `TT$ 1,234.50` | `TT$ 1,234.50` |
| `123456789012` | `TT$ 1,234,567,890.12` | `TT$ 1,234,567,890.12` |
| `5` | `TT$ 0.05` | `TT$ 0.05` |
| `0`, `-0` | `TT$ 0.00` | `TT$ 0.00` |
| `-1` | `-TT$ 0.01` | `(TT$ 0.01)` |
| `-123450` | `-TT$ 1,234.50` | `(TT$ 1,234.50)` |
| `500` with `signDisplay:'always'` | `+TT$ 5.00` | — |

**Why prefix + space?** `TT$ 12,500.00` unambiguously distinguishes TTD from USD/CAD/etc., reads cleanly in tables and email bodies, and the ASCII space avoids NBSP/line-break weirdness in PDF libraries. If a compact layout needs `TT$12,500.00` (no space), change only the literal in `formatTTD`; tests should pin the chosen style. `TT$` is the CLDR/TTD customary symbol.

**Negative and zero policy**

- Negative amounts are only legitimate in correction/credit notes or variance displays; payslip earnings/deductions are non-negative by schema. Format negative as `-TT$ 1,234.50` (clearer than red color alone; never rely on color only — accessibility).
- Zero always formats `TT$ 0.00`, never `-TT$ 0.00`, `TT$ -0.00`, or empty. `formatTTD(-0)` → `TT$ 0.00`.
- Never round inside the formatter: it accepts only integer cents; non-integers throw `TypeError`. Display rounding cannot silently alter a value.
- Use `font-variant-numeric: tabular-nums` and right-align amounts in HTML payslip preview; use a font with `TT$` glyphs (all ASCII) in the PDF (see Track 10).
- **Number-to-words is not needed** for T&T payslips; there is no common requirement to spell TTD amounts in words. Skip it (if ever added, drive it from `cents` integers and add tests for "and", hyphens, and zero).
- Formatting for inputs: use `centsToInputValue` (`-1234.50`) in edit forms; parse back via `parseAmountToCents`.

**Optional dev/test check** (not for app output): verify the runtime's `Intl` behavior in tests so an upgrade that changes symbols is noticed, but don't assert `TT$` from `Intl`:

```ts
// Documents the runtime's CLDR data; do not use for displayed payslip text.
const nf = new Intl.NumberFormat("en-TT", { style: "currency", currency: "TTD" });
expect(nf.resolvedOptions().currency).toBe("TTD");
expect(nf.format(12500)).toMatch(/\$12,500\.00$/); // "$12,500.00" in Node 26/ICU 78.3
```

---

## 6. Dates, pay periods and timezone safety

### 6.1 Rules

- **Pay period** = `{ year: number; month: 1..12 }`. Never store a JS `Date` for a period; derive `startDate`, `endDate` and the Monday list deterministically from year/month.
- **Date-only strings** are `YYYY-MM-DD` (ISO 8601 calendar date, no time, no zone). Store and compare them as strings; `YYYY-MM-DD` sorts chronologically.
- **All civil date arithmetic is UTC**: construct with `Date.UTC(y, m-1, d)` and read with `getUTCDay()`, `getUTCDate()`, `getUTCFullYear()`. This makes Monday counting and day addition independent of the user's machine timezone.
- Never do `new Date("2026-02-01")` then `.getDate()`/`.getDay()`: the string parses as UTC midnight, but local getters in negative-offset zones (e.g. America/New_York) return Jan 31 / Saturday. T&T is UTC−4, so local getters happen to work there, but tests/CI/dev machines elsewhere will break; always use UTC getters.
- **Never** use `new Date("2026-02-30")` for validation: it silently rolls over to 2026-03-02. Validate with the regex + `daysInMonth` round-trip in `parseISODate`.
- **T&T timezone**: `America/Port_of_Spain`, AST, UTC−4 all year, no DST (verified: Jan 15 and Jul 15 both render `GMT-4`; IANA tzdb has no DST rule for Port of Spain). To get "today in T&T" for a pay date default, format `new Date()` with `timeZone: 'America/Port_of_Spain'` and read parts.
- **Timestamps** ("generated at", audit log, export files): store UTC ISO-8601 with `Z` (`new Date().toISOString()`); display with `timeZone: 'America/Port_of_Spain'`. Payslip *dates* (pay date, period, DOB, start date) stay date-only strings.
- Age-based statutory rules must be evaluated on the correct date (e.g. period end or birthday/day rules per Tracks 2–3). `ageOnDate(dobISO, referenceISO)` gives completed years and handles leap-day DOBs (`2000-02-29` → 25 on `2026-02-28`, 26 on `2026-03-01`).
- Contribution weeks = **Mondays in the calendar month** (see Track 2 for the statutory rule): `mondayDatesInMonth(2026, 2)` → 4 Mondays (`02, 09, 16, 23`); `2026-03` → 5 (`02, 09, 16, 23, 30`); `2026-11` → 5 (`02, 09, 16, 23, 30`).

### 6.2 Copy-ready implementation — `src/lib/dates.ts`

```ts
/** Civil (date-only) helpers. All arithmetic is UTC; T&T is UTC-4 year-round (AST). */

export interface YearMonth {
  year: number; // e.g. 2026
  month: number; // 1..12
}

export interface ISODateParts {
  year: number;
  month: number;
  day: number;
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TT_TIME_ZONE = "America/Port_of_Spain";

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError(`Invalid year/month: ${year}-${month}`);
  }
  const lengths = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return lengths[month - 1];
}

export function parseISODate(value: string): ISODateParts | null {
  const m = ISO_DATE_RE.exec(value);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

export function isValidISODate(value: string): boolean {
  return parseISODate(value) !== null;
}

function pad(n: number, width: number): string {
  return String(n).padStart(width, "0");
}

function toISODateFromUTC(date: Date): string {
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1, 2)}-${pad(date.getUTCDate(), 2)}`;
}

/** UTC midnight Date for a validated YYYY-MM-DD string. */
export function isoDateToUTC(value: string): Date {
  const p = parseISODate(value);
  if (!p) throw new RangeError(`Invalid ISO date: ${value}`);
  return new Date(Date.UTC(p.year, p.month - 1, p.day));
}

/** Mondays in the month, as YYYY-MM-DD strings (contribution weeks). */
export function mondayDatesInMonth(year: number, month: number): string[] {
  const out: string[] = [];
  const total = daysInMonth(year, month);
  for (let day = 1; day <= total; day++) {
    const d = new Date(Date.UTC(year, month - 1, day));
    if (d.getUTCDay() === 1) out.push(toISODateFromUTC(d));
  }
  return out;
}

export function countMondays(year: number, month: number): number {
  return mondayDatesInMonth(year, month).length;
}

/** Calendar-add days to a date-only string (DST-free because everything is UTC). */
export function addDaysISO(value: string, days: number): string {
  const d = isoDateToUTC(value);
  d.setUTCDate(d.getUTCDate() + days);
  return toISODateFromUTC(d);
}

/** Whole days from `fromISO` to `toISO` (negative if `toISO` is earlier). */
export function diffDaysISO(fromISO: string, toISO: string): number {
  return Math.round((isoDateToUTC(toISO).getTime() - isoDateToUTC(fromISO).getTime()) / 86_400_000);
}

/** Chronological comparison for validated YYYY-MM-DD strings (-1 / 0 / 1). */
export function compareISODate(a: string, b: string): -1 | 0 | 1 {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Completed years of age on `onISO` (both dates valid YYYY-MM-DD, DOB <= on). */
export function ageOnDate(dobISO: string, onISO: string): number {
  const dob = parseISODate(dobISO);
  const on = parseISODate(onISO);
  if (!dob || !on) throw new RangeError("Invalid date");
  if (dobISO > onISO) throw new RangeError("Date of birth is after reference date");
  let age = on.year - dob.year;
  if (on.month < dob.month || (on.month === dob.month && on.day < dob.day)) age -= 1;
  return age;
}

/** Today's date in Trinidad & Tobago (AST, UTC-4, no DST) as YYYY-MM-DD. */
export function todayInTrinidad(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TT_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes): string => parts.find((p) => p.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** "2026-03-02" -> "Monday 2 March 2026" (pure UTC lookups: the civil date never shifts). */
export function formatISODateLong(value: string): string {
  const p = parseISODate(value);
  if (!p) throw new RangeError(`Invalid ISO date: ${value}`);
  const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const weekday = weekdays[new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()];
  return `${weekday} ${p.day} ${months[p.month - 1]} ${p.year}`;
}
```

**Notes**

- `formatISODateLong` deliberately uses fixed English weekday/month tables instead of `Intl` long dates: in Node 26, `en-GB` long format rendered `"Monday, 2 March 2026"` (with a comma), which varies by ICU version. Fixed tables keep payslip PDFs byte-stable.
- `todayInTrinidad(new Date("2026-06-15T03:30:00Z"))` → `"2026-06-14"` (23:30 AST on Jun 14).
- Pay date default: `todayInTrinidad()` (or period end if issuing in advance); validate `payDate >= startDate` and warn if `payDate < endDate`.

---

## 7. Validation rules, T&T identifier formats, Zod schemas and logo safety

### 7.1 T&T identification numbers (researched)

| Identifier | Format | Evidence | App treatment |
|---|---|---|---|
| **NIS number** (employee) | **9 digits**, no check letter. NIBTT: "first and third digits should be no greater than 1." | NIBTT *Completing the NI 184* (Employer Guide NI 184/187): "Remember an NI number consists of 9 digits. The first and third digits should be no greater than 1." NIBTT claims guides: "National Insurance number … (this is a 9-digit number)." | Accept digits with optional spaces/hyphens; strip and validate `^\d{9}$` + `d[0] <= '1' && d[2] <= '1'`. Blank allowed with warning "NIS number pending — file NI 4"; do not block payslip generation for a pending number, but flag it. |
| **BIR number / TIN** | **10 digits** canonical (digits only). 7-digit BIR numbers exist and are left-padded with 3 zeros (`1234567` → `0001234567`). No check digit. All-identical-digit values are invalid. | IRD PAYE Annual Return Supplemental File Guide: "Employer/Employee BIR Number: Ten (10) digits only. Leading zeros must be included e.g. 0009999990"; "Lead or left pad with zeros (0) for seven (7) digit BIR numbers"; "cannot contain any continuous digits e.g. 000000000, 11111111". IRD e-Tax FAQ: pad BIR numbers shorter than ten digits with leading zeros. OECD/CRS TIN leaflet: TIN for T&T is the BIR file number, 10 digits. | Accept 7–10 digits, strip spaces/hyphens, pad to 10, reject all-same-digit. Store canonical 10-digit string. For employees with no BIR yet, warning (IRD: "All employees MUST have a BIR Number" per IRD small-business page); don't silently invent one. |
| **PAYE account number** (employer) | **12 characters**, first four are `PYE-`, e.g. `PYE-12345678`. | IRD PAYE Annual Return Supplemental File Guide, field 3: "Twelve (12) characters only. The first four (4) characters are PYE-." IRD Small Business Person page: PAYE number "will be preceded by the letters PYE". | Normalize to uppercase, no spaces; validate `^PYE-[A-Z0-9]{8}$`. |
| **NIBTT employer registration number** | No published digit format found. | NIBTT NI 184/187 forms show an "EMPLOYER REGISTRATION NO." field with no stated pattern. | Keep permissive: 3–20 chars `[A-Za-z0-9/-]`; do not invent a checksum. |
| **VAT registration** (not on payslip) | Out of scope | — | Not collected. |

> ⚠️ **Test data warning:** because of the NIBTT first/third-digit rule, synthetic NIS numbers for tests/fixtures must use `0`/`1` in positions 1 and 3 — e.g. `100234567`, `010234567`, `101234567`. A casual `123456789` is invalid under NIBTT's guide and was used in this report's negative tests. The validator enforces the guide, so seed data must comply (or be left blank/pending).

### 7.2 Validation matrix

| Area | Rule | Severity | Message / behavior |
|---|---|---|---|
| Earning/deduction amounts | Must parse as a decimal amount; non-numeric, exponent notation, multiple dots, empty, `NaN` rejected | **Block** (field) | `"Not a valid dollar amount: …"` |
| Amount decimals | More than 2 decimals on paste | Round half-up, show a notice | `"Rounded to TT$ 1.01 from 1.005"`; inputs should prefer max 2 decimals |
| Negative amounts | Any earning/deduction/contribution line < 0 | **Block** | `"Amount cannot be negative"` (refunds/corrections are separate document types) |
| Base salary | Required and > 0 for a paid payslip | **Block** | `"Enter the employee's basic pay"`; zero only via an explicit no-pay/unpaid-leave flow (not in v1) |
| Overtime hours | 0–744 (31×24), up to 2 decimals; rate ≥ 0 | **Block** | `"Hours cannot exceed 744 in a month"` / `"Enter hours as a number with up to 2 decimals"` |
| Percentages (voluntary deductions, reliefs) | 0–100 inclusive; >100 blocked | **Block** | `"Percentage cannot exceed 100%"` |
| Gross pay | Must be > 0 after summing earnings | **Block** | `"Gross pay must be greater than TT$ 0.00"` |
| Total deductions vs gross | If `Σ statutory + Σ voluntary > gross` | **Block** | `"Deductions (TT$ X) exceed gross pay (TT$ Y) by TT$ Z. Reduce deductions or increase earnings; net pay cannot be negative."` Show per-line maximum allowable for discretionary deductions |
| Net pay = 0 | Exactly zero after deductions | **Warn** (confirm) | `"Net pay is TT$ 0.00 after deductions. Confirm this is intended before issuing the payslip."` |
| Deductions > 50% of gross | Statutory + voluntary > gross/2 | **Warn** | `"Deductions are N% of gross pay (more than 50%). Check the deduction lines."` (warning only — statutory lines are authoritative and are never blocked or edited) |
| Statutory lines | NIS/HS/PAYE lines are engine-calculated, not user-editable; shown read-only with formula breakdown | **Info** | No manual override in v1 |
| Pay period | `year` 2000–2100 integer, `month` 1–12 integer | **Block** | `"Month must be 1-12"`, `"Year looks too early/late"` |
| Date format | All dates `YYYY-MM-DD`, must be a real calendar date (no Feb 30, no Apr 31, leap years honored) | **Block** | `"Enter a real calendar date (YYYY-MM-DD)"` |
| Start date | Required; `startDate <= periodEnd` | **Block** | `"Start date cannot be after the end of the pay period"` |
| Mid-month start | `periodStart < startDate <= periodEnd` | **Info / warn** | Allowed; statutory engine applies joining rules from Tracks 2–3; show note on payslip |
| End date (termination) | If present: `startDate <= endDate`; `endDate >= periodStart`; if `endDate < periodStart` employee is inactive for this period | **Block** | `"End date cannot be before the start date"` / `"This employee's employment ended before this pay period started"` |
| Date of birth | Required; valid date; not after period end; age ≤ 120 | **Block** | `"Date of birth cannot be after the end of the pay period"` / `"Check the date of birth: age would be over 120"` |
| Age under 16 | `ageOnDate(dob, periodEnd) < 16` | **Info** | Allowed; NIS/Health Surcharge exemptions handled by statutory engine (Class Z/HS rules); do not block employment |
| Pay date | Optional default `todayInTrinidad()`; valid date; `payDate >= startDate`; warn if `payDate < periodEnd` | **Warn** | `"Pay date is before the end of the pay period — confirm this is intentional"` |
| NIS number | Blank or 9 digits with 1st & 3rd digits 0/1 | **Block** if malformed; **warn** if blank | `"NIS number must be exactly 9 digits"`; `"NIS number: the 1st and 3rd digits must be 0 or 1"`; blank → `"NIS number pending — file NI 4 for this employee"` |
| BIR number | 7–10 digits → 10-digit padded, not all identical | **Block** if malformed; **warn** if blank | `"BIR number must be 7 to 10 digits…"`; `"BIR number cannot be all the same digit"`; blank → flag for employee master data |
| PAYE number | 12 chars `PYE-` + 8 alphanumerics | **Block** (company setup) | `"PAYE number must be 12 characters starting with PYE- (e.g. PYE-12345678)"` |
| Employer NIS registration | 3–20 chars `[A-Za-z0-9/-]` | **Block** if empty at export | No published format; permissive |
| Company / employee names | Trimmed, 1–80/120 chars, required | **Block** | `"First name is required"`, etc. |
| Email (optional) | Empty or valid email | **Block** if non-empty and invalid | `"Enter a valid email address"` |
| Logo | PNG/JPEG/WebP magic bytes; ≤2 MB input; ≤1024 px longest edge; rasterized PNG; SVG rejected by default | **Block** | See §7.6 |
| Reconciliation | Stored/displayed totals must equal sums of stored lines | **Block** (assert before save/PDF) | Throw/disable export if mismatch (indicates a bug or tampered snapshot) |

### 7.3 Copy-ready Zod schemas — `src/lib/schemas.ts` (Zod 4.6.7)

Tested at runtime with Zod 4.6.7 (`z.iso.date()` rejects `2026-02-30`, `2026-02-29`, `2026-04-31`, `2026-13-01` already; the `isValidISODate` refine is kept for stability across Zod versions).

```ts
import { z } from "zod";
import { parseAmountToCents, formatTTD, type Cents } from "./money";
import { ageOnDate, daysInMonth, isValidISODate, mondayDatesInMonth } from "./dates";

/* ------------------------------ Money inputs ------------------------------ */

export const centsSchema = z.number().refine(Number.isSafeInteger, "Must be a whole number of cents");

export const nonNegativeCentsSchema = centsSchema.refine((n) => n >= 0, "Amount cannot be negative");

export const moneyInputSchema = z
  .string()
  .trim()
  .min(1, "Enter an amount")
  .max(24, "Amount is too long")
  .transform((raw, ctx) => {
    try {
      return parseAmountToCents(raw);
    } catch (e) {
      ctx.addIssue({ code: "custom", message: e instanceof Error ? e.message : "Enter a valid amount" });
      return z.NEVER;
    }
  });

export const nonNegativeMoneyInputSchema = moneyInputSchema.pipe(
  centsSchema.refine((n) => n >= 0, "Amount cannot be negative"),
);

export const positiveMoneyInputSchema = moneyInputSchema.pipe(
  centsSchema.refine((n) => n > 0, "Amount must be greater than TT$ 0.00"),
);

export const optionalMoneyInputSchema = z
  .string()
  .trim()
  .max(24)
  .transform((raw, ctx) => {
    if (raw === "") return 0;
    try {
      return parseAmountToCents(raw);
    } catch (e) {
      ctx.addIssue({ code: "custom", message: e instanceof Error ? e.message : "Enter a valid amount" });
      return z.NEVER;
    }
  })
  .pipe(centsSchema.refine((n) => n >= 0, "Amount cannot be negative"));

export const hoursInputSchema = z
  .string()
  .trim()
  .regex(/^\d{1,3}(?:\.\d{1,2})?$/, "Enter hours as a number with up to 2 decimals (0-744)")
  .transform(Number)
  .pipe(z.number().min(0, "Hours cannot be negative").max(744, "Hours cannot exceed 744 in a month"));

export const percentageInputSchema = z
  .string()
  .trim()
  .regex(/^\d{1,3}(?:\.\d{1,2})?$/, "Enter a percentage such as 5 or 12.5")
  .transform(Number)
  .pipe(z.number().min(0, "Percentage cannot be negative").max(100, "Percentage cannot exceed 100%"));

/* ------------------------------- Pay period ------------------------------- */

export const yearMonthSchema = z.object({
  year: z.number().int().min(2000, "Year looks too early").max(2100, "Year looks too late"),
  month: z.number().int().min(1, "Month must be 1-12").max(12, "Month must be 1-12"),
});

export const payPeriodSchema = yearMonthSchema.transform(({ year, month }) => {
  const mm = String(month).padStart(2, "0");
  const mondays = mondayDatesInMonth(year, month);
  return {
    year,
    month,
    startDate: `${year}-${mm}-01`,
    endDate: `${year}-${mm}-${String(daysInMonth(year, month)).padStart(2, "0")}`,
    mondays,
    contributionWeeks: mondays.length,
  };
});

/* ------------------------- Identification numbers ------------------------- */

const stripSeparators = (s: string): string => s.replace(/[\s-]/g, "");

/** NIBTT: "an NI number consists of 9 digits. The first and third digits should be no greater than 1." */
export const nisNumberSchema = z
  .string()
  .trim()
  .transform(stripSeparators)
  .superRefine((s, ctx) => {
    if (!/^\d{9}$/.test(s)) {
      ctx.addIssue({ code: "custom", message: "NIS number must be exactly 9 digits" });
      return;
    }
    if (!(s[0] <= "1" && s[2] <= "1")) {
      ctx.addIssue({ code: "custom", message: "NIS number: the 1st and 3rd digits must be 0 or 1" });
    }
  });

export const optionalNisNumberSchema = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? "" : v),
  z.union([z.literal(""), nisNumberSchema]),
);

/** Normalizes a BIR number to the IRD's canonical 10-digit form (7-digit numbers get 3 leading zeros). */
export function normalizeBirNumber(raw: string): string | null {
  const digits = stripSeparators(raw);
  if (!/^\d{7,10}$/.test(digits)) return null;
  const padded = digits.padStart(10, "0");
  if (/^(\d)\1{9}$/.test(padded)) return null;
  return padded;
}

export const birNumberSchema = z
  .string()
  .trim()
  .transform(stripSeparators)
  .superRefine((digits, ctx) => {
    if (!/^\d{7,10}$/.test(digits)) {
      ctx.addIssue({ code: "custom", message: "BIR number must be 7 to 10 digits (use the 10-digit number from IRD)" });
      return;
    }
    if (/^(\d)\1{9}$/.test(digits.padStart(10, "0"))) {
      ctx.addIssue({ code: "custom", message: "BIR number cannot be all the same digit" });
    }
  })
  .transform((digits) => digits.padStart(10, "0"));

/** IRD PAYE file guide: 12 characters only, first four characters are "PYE-". */
export const payeNumberSchema = z
  .string()
  .trim()
  .transform((s) => s.toUpperCase().replace(/\s/g, ""))
  .refine((s) => /^PYE-[A-Z0-9]{8}$/.test(s), "PAYE number must be 12 characters starting with PYE- (e.g. PYE-12345678)");

/** NIBTT publishes no digit format for the employer registration number; keep it permissive. */
export const employerNisRegistrationSchema = z
  .string()
  .trim()
  .min(3, "Enter the NIBTT employer registration number")
  .max(20, "Employer registration number is too long")
  .regex(/^[A-Za-z0-9/-]+$/, "Use letters, digits, hyphens or slashes only");

/* --------------------------------- Dates ---------------------------------- */

export const calendarDateSchema = z.iso
  .date()
  .refine(isValidISODate, "Enter a real calendar date (YYYY-MM-DD)");

export const optionalCalendarDateSchema = z.union([z.literal(""), calendarDateSchema]).optional();

/* -------------------------------- Employee -------------------------------- */

export const employeeSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(80, "First name is too long"),
  lastName: z.string().trim().min(1, "Last name is required").max(80, "Last name is too long"),
  employeeId: z.string().trim().max(30, "Employee ID is too long").optional(),
  jobTitle: z.string().trim().max(80).optional(),
  dateOfBirth: calendarDateSchema,
  startDate: calendarDateSchema,
  endDate: optionalCalendarDateSchema,
  nisNumber: optionalNisNumberSchema,
  birNumber: birNumberSchema,
  email: z.union([z.literal(""), z.email("Enter a valid email address")]).optional(),
});

export type EmployeeInput = z.infer<typeof employeeSchema>;

/**
 * Date guards that need the pay period. Call from the employee form with the
 * selected period. Returns a Zod schema whose parse() runs the base + period checks.
 */
export function employeeForPeriodSchema(periodStart: string, periodEnd: string) {
  return employeeSchema.superRefine((emp, ctx) => {
    const add = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });

    if (emp.dateOfBirth > periodEnd) {
      add("dateOfBirth", "Date of birth cannot be after the end of the pay period");
    } else if (ageOnDate(emp.dateOfBirth, periodEnd) > 120) {
      add("dateOfBirth", "Check the date of birth: age would be over 120");
    }
    if (emp.startDate > periodEnd) {
      add("startDate", "Start date cannot be after the end of the pay period");
    }
    if (emp.endDate) {
      if (emp.endDate < emp.startDate) {
        add("endDate", "End date cannot be before the start date");
      } else if (emp.endDate < periodStart) {
        add("endDate", "This employee's employment ended before this pay period started");
      }
    }
  });
}

/* -------------------------------- Company --------------------------------- */

export const companySchema = z.object({
  legalName: z.string().trim().min(1, "Registered business name is required").max(120),
  tradeName: z.string().trim().max(120).optional(),
  address: z.string().trim().min(1, "Business address is required").max(240),
  phone: z
    .string()
    .trim()
    .max(30)
    .refine((s) => s === "" || /^\+?[0-9()\-\s]{7,20}$/.test(s), "Enter a valid phone number")
    .optional(),
  email: z.union([z.literal(""), z.email("Enter a valid email address")]).optional(),
  birNumber: birNumberSchema,
  payeNumber: payeNumberSchema,
  nisEmployerNumber: employerNisRegistrationSchema,
});

/* --------------------------- Payslip reconciliation ----------------------- */

export interface PayslipLine {
  code: string;
  label: string;
  amountCents: Cents;
}

export interface PayslipLinesInput {
  earnings: PayslipLine[];
  statutory: PayslipLine[];
  voluntary: PayslipLine[];
  employer: PayslipLine[];
}

export interface PayslipTotals {
  grossCents: Cents;
  statutoryCents: Cents;
  voluntaryCents: Cents;
  totalDeductionsCents: Cents;
  netCents: Cents;
  employerCents: Cents;
}

export interface PayslipBalanceResult {
  totals: PayslipTotals | null;
  errors: string[];
  warnings: string[];
}

const DEDUCTION_WARNING_RATIO = 0.5;

/**
 * Totals are ALWAYS the sum of already-rounded line items. Nothing is rounded
 * here, so sum(lines) == total by construction. Blocks negative net pay.
 */
export function reconcilePayslip(input: PayslipLinesInput): PayslipBalanceResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const groups: Array<[keyof PayslipLinesInput, string]> = [
    ["earnings", "Earnings"],
    ["statutory", "Statutory deductions"],
    ["voluntary", "Other deductions"],
    ["employer", "Employer contributions"],
  ];
  const sums: Record<keyof PayslipLinesInput, number> = {
    earnings: 0, statutory: 0, voluntary: 0, employer: 0,
  };

  for (const [key, label] of groups) {
    let total = 0;
    input[key].forEach((line, i) => {
      if (!Number.isSafeInteger(line.amountCents) || Math.abs(line.amountCents) > Number.MAX_SAFE_INTEGER) {
        errors.push(`${label} line ${i + 1} (${line.label || line.code}): amount must be a whole number of cents`);
        return;
      }
      if (line.amountCents < 0) {
        errors.push(`${label} line ${i + 1} (${line.label || line.code}): amount cannot be negative`);
        return;
      }
      total += line.amountCents;
    });
    sums[key] = total;
  }

  const grossCents = sums.earnings;
  const totalDeductionsCents = sums.statutory + sums.voluntary;
  const netCents = grossCents - totalDeductionsCents;

  if (grossCents <= 0) errors.push("Gross pay must be greater than TT$ 0.00");
  if (netCents < 0) {
    errors.push(
      `Deductions (${formatTTD(totalDeductionsCents)}) exceed gross pay (${formatTTD(grossCents)}) ` +
        `by ${formatTTD(-netCents)}. Reduce deductions or increase earnings; net pay cannot be negative.`,
    );
  } else if (netCents === 0 && grossCents > 0) {
    warnings.push("Net pay is TT$ 0.00 after deductions. Confirm this is intended before issuing the payslip.");
  }
  if (grossCents > 0 && totalDeductionsCents * 2 > grossCents) {
    warnings.push(
      `Deductions are ${Math.round((totalDeductionsCents / grossCents) * 100)}% of gross pay ` +
        `(more than ${DEDUCTION_WARNING_RATIO * 100}%). Check the deduction lines.`,
    );
  }

  if (errors.length > 0) return { totals: null, errors, warnings };
  return {
    totals: {
      grossCents,
      statutoryCents: sums.statutory,
      voluntaryCents: sums.voluntary,
      totalDeductionsCents,
      netCents,
      employerCents: sums.employer,
    },
    errors,
    warnings,
  };
}
```

**Schema design notes**

- Money text is transformed directly to `Cents`; downstream code never sees dollars as floats. The required-error path returns `z.NEVER` after pushing an issue (Zod 4 transform semantics).
- `z.iso.date()` needs Zod 4. For Zod 3 the equivalent is `z.string().date()`.
- `employeeForPeriodSchema(periodStart, periodEnd)` is a factory because start/DOB/end checks depend on the selected pay period; `employeeSchema` stays reusable for the employee master form.
- Optional NIS number: `""` or whitespace is allowed (pending), but any non-empty value must pass the 9-digit rule. Treat blank as a **warning** at payslip review, not a schema error, so new hires can be paid while NI 4 is processed.
- If you prefer not to allow blank BIR numbers, wrap `birNumberSchema` in a union with `z.literal("")` and handle the pending state in the form; the sample keeps BIR required since IRD states all employees must have one.
- `reconcilePayslip` returns `totals: null` when any error exists; **block save/PDF export** on `errors.length > 0`, and show warnings as a confirm step. Never auto-adjust lines to force a balance.

### 7.4 Input UX rules that back up the schema

- Amount inputs: `type="text" inputMode="decimal"` (not `type="number"` — number inputs allow `e`, `+`, lose trailing zeros and report `""` for invalid partial input), `autoComplete="off"`, right-aligned, placeholder `0.00`. Accept `TT$ 1,234.50` on paste, then show `formatTTD(cents)`. Validate on blur/submit; don't block typing; show error text below the field and set `aria-invalid`.
- Show a computed summary strip (Gross, Total deductions, Net) that updates live from the same `reconcilePayslip` used at save time. If net would be negative, disable "Save & Generate" and display the shortfall inline with which lines are editable.
- Percent inputs are text + `%` suffix (`inputMode="decimal"`), not range sliders.
- For voluntary deductions, show "Maximum for this payslip: TT$ X" = `gross − statutory`.
- Never `parseFloat` user input directly; always `parseAmountToCents` / `moneyInputSchema`.

### 7.5 Reconcile invariant tests (verified)

- Normal case: earnings `[1,000,000, 50,000]`, statutory `[5,240, 3,300, 0]`, voluntary `[20,000]`, employer `[10,480]` → gross `1,050,000`, statutory `8,540`, voluntary `20,000`, total deductions `28,540`, net `1,021,460`, employer `10,480`.
- Over-deducted: earnings `[100,000]`, voluntary loan `[98,000]`, statutory `[3,000]` → error `"Deductions (TT$ 1,010.00) exceed gross pay (TT$ 1,000.00) by TT$ 10.00…"`, totals `null`.
- Zero net: earnings `[100,000]`, voluntary `[100,000]` → allowed with 2 warnings (zero net + 100% deductions).
- Just over 50%: earnings `[100,000]`, voluntary `[51,000]` → warning `"Deductions are 51% of gross pay (more than 50%)…"`, net `49,000`.
- Negative line: `[-1]` → totals `null`, 2 errors (negative line + gross ≤ 0).
- Non-integer cents `[100.5]` → error `"amount must be a whole number of cents"`.

### 7.6 Logo upload pipeline (MIME sniffing, SVG sanitization, rasterization)

**Threat model.** A logo is user-provided content that lands in IndexedDB and then in generated PDFs. Risks: active content in SVG (scripts, event handlers, `javascript:`/external `href`, `<foreignObject>`, CSS `@import`/`url()` exfiltration), spoofed MIME/extension, decompression bombs, oversized images blowing memory or IndexedDB quota, PNG metadata leakage, and parser bugs in the PDF renderer.

**Recommended pipeline (defense in depth):**

1. `accept="image/png,image/jpeg,image/webp"` (SVG disabled by default — most logos export fine as PNG).
2. Size guard **before reading**: `file.size > 0 && file.size <= 2 MB`.
3. Read `ArrayBuffer`; **sniff magic bytes** — never trust `file.type` or the extension: PNG `89 50 4E 47 0D 0A 1A 0A`, JPEG `FF D8 FF`, WebP `RIFF....WEBP`. (OWASP File Upload Cheat Sheet: content-type is spoofable; file signature validation should accompany it; re-encode images.)
4. If SVG is enabled (opt-in "Allow SVG logo"):
   - decode with fatal-tolerant UTF-8, cap length (e.g. 300,000 chars);
   - sanitize with DOMPurify 3.5.x SVG profile plus an explicit deny-list;
   - decode the sanitized SVG through `new Image()` (scripts disabled, external resources blocked in `<img>` context), then **draw to canvas and re-encode as PNG**. This strips all metadata and active content; the stored/PDF asset is always PNG.
   - Never insert logo SVG via `dangerouslySetInnerHTML`; never pass raw SVG to the PDF library.
5. For PNG/JPEG/WebP: decode via `Image`/`createImageBitmap`, draw to canvas with longest edge ≤ 1024 px (or 512 px), re-encode as **PNG** (`canvas.toBlob('image/png')`) — PNG keeps transparency and is universally supported by PDF engines. Re-encoding also normalizes MIME for later exports.
6. Store the resulting PNG `Blob` (IndexedDB handles Blobs; convert to data URL only at PDF generation). Show a preview + dimensions/size; allow removal.
7. Tauri/web CSP: `img-src 'self' blob: data:; object-src 'none'; script-src 'self'` (no remote image fetch); PDF output embeds the PNG bytes only.

**Verified DOMPurify configuration (DOMPurify 3.5.2 + jsdom, tested):**

```ts
const dirty = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
  onload="alert(1)"><script>alert(2)</script>
  <foreignObject><iframe src="javascript:alert(3)"></iframe></foreignObject>
  <a xlink:href="javascript:alert(4)"><rect width="10" height="10" fill="red"/></a>
  <image href="https://evil.example/x.png"/>
  <style>@import url(https://evil.example/a.css)</style>
  <use href="https://evil.example/s.svg#x"/>
  <rect width="50" height="50" style="fill:url(https://evil.example/s.svg#g)"/>
</svg>`;

const clean = DOMPurify.sanitize(dirty, {
  USE_PROFILES: { svg: true, svgFilters: true },
  FORBID_TAGS: ["script", "foreignObject", "animate", "animateTransform", "animateMotion",
                "set", "handler", "a", "image", "style", "use"],
  FORBID_ATTR: ["href", "xlink:href", "src", "style"],
});
// Output (verified): <svg xmlns="http://www.w3.org/2000/svg"><rect width="50" height="50"></rect></svg>
// DOMPurify.removed: onload attr, script, foreignObject, a, image, style elements/attrs
```

Note: removing the `style` attribute also strips `fill="url(...)"`-style CSS, so logos that rely on inline CSS should be exported as PNG by the user (another reason PNG is the default path). Presentation attributes like `fill="red"` survive.

**Copy-ready `src/lib/logo.ts`:**

```ts
import DOMPurify from "dompurify";

export const MAX_LOGO_BYTES = 2 * 1024 * 1024; // 2 MB input limit
export const MAX_LOGO_SVG_CHARS = 300_000;
export const MAX_LOGO_DIMENSION = 1024; // longest stored edge, px
export type LogoMime = "image/png" | "image/jpeg" | "image/webp";

/** File-signature validation (never trust File.type or the extension). */
export function sniffRasterMime(bytes: Uint8Array): LogoMime | null {
  const b = bytes;
  if (
    b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 &&
    b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a
  ) return "image/png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 12) {
    const tag = (start: number, end: number) => String.fromCharCode(...b.subarray(start, end));
    if (tag(0, 4) === "RIFF" && tag(8, 12) === "WEBP") return "image/webp";
  }
  return null;
}

export function looksLikeSvg(bytes: Uint8Array): boolean {
  const head = new TextDecoder("utf-8").decode(bytes.subarray(0, 1024)).replace(/^\uFEFF/, "").trimStart();
  return /^(?:<\?xml[\s\S]*?\?>\s*)?(?:<!--[\s\S]*?-->\s*)*(?:<!DOCTYPE\s+svg[^>]*>\s*)?<svg[\s>]/i.test(head);
}

/** SVG-only defense in depth; the sanitized result is rasterized immediately and never stored as SVG. */
export function sanitizeSvg(svgText: string): string {
  return DOMPurify.sanitize(svgText, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS: ["script", "foreignObject", "animate", "animateTransform", "animateMotion",
                  "set", "handler", "a", "image", "style", "use"],
    FORBID_ATTR: ["href", "xlink:href", "src", "style"],
  });
}

async function rasterizeToPng(source: Blob, maxDimension: number): Promise<Blob> {
  const url = URL.createObjectURL(source);
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("The image could not be decoded"));
      img.src = url;
    });
    if (!img.naturalWidth || !img.naturalHeight) throw new Error("The image has no dimensions");
    const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is not available");
    ctx.drawImage(img, 0, 0, width, height);
    const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!png) throw new Error("Could not convert the logo");
    return png;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export type LogoResult = { ok: true; blob: Blob } | { ok: false; error: string };

/** Validate, sanitize (SVG only, opt-in), downscale and re-encode any logo to PNG for storage/PDF. */
export async function prepareLogo(file: File, opts: { allowSvg?: boolean } = {}): Promise<LogoResult> {
  try {
    if (file.size === 0) return { ok: false, error: "The file is empty" };
    if (file.size > MAX_LOGO_BYTES) return { ok: false, error: "Logo must be 2 MB or smaller" };
    const bytes = new Uint8Array(await file.arrayBuffer());
    const raster = sniffRasterMime(bytes);
    let source: Blob;
    if (raster) {
      source = file; // sniffed type is authoritative; we re-encode to PNG below
    } else if (looksLikeSvg(bytes)) {
      if (!opts.allowSvg) return { ok: false, error: "Use a PNG, JPEG or WebP logo (SVG is not accepted)" };
      const text = new TextDecoder("utf-8").decode(bytes);
      if (text.length > MAX_LOGO_SVG_CHARS) {
        return { ok: false, error: "SVG logo is too large; export it as a PNG instead" };
      }
      const clean = sanitizeSvg(text);
      if (!/<svg[\s>]/i.test(clean)) {
        return { ok: false, error: "SVG logo could not be read safely; export it as a PNG instead" };
      }
      source = new Blob([clean], { type: "image/svg+xml;charset=utf-8" });
    } else {
      return { ok: false, error: "Unsupported image type. Use PNG, JPEG or WebP" };
    }
    const png = await rasterizeToPng(source, MAX_LOGO_DIMENSION);
    if (png.size > MAX_LOGO_BYTES) {
      return { ok: false, error: "Logo is too detailed after conversion; use a smaller image" };
    }
    return { ok: true, blob: png };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not read the logo" };
  }
}
```

**Notes**

- `prepareLogo` returns a PNG blob; store it directly in IndexedDB (`companyProfile.logoBlob`) with a `logoMime: "image/png"` field, plus optional width/height if you want to display dimensions.
- Animated WebP is decoded to a single static frame by the canvas path; no special handling needed.
- DOMPurify's README warns sanitization is only valid in the same document context (don't parse untrusted markup with `setHTMLUnsafe`); we only pass a string and output a string, then rasterize. On the server side, DOMPurify requires jsdom (not relevant for this client-only app).
- For tests: `sniffRasterMime` is pure and easily unit-tested with magic-byte fixtures (text starting with `<svg>` returns `null`, PNG header returns `"image/png"`, etc.); the SVG sanitizer can be tested with jsdom exactly as verified above.

---

## 8. Disclaimer and rate-version copy

### 8.1 Copy-ready strings

**A. In-app "About / Disclaimer" block and Settings footer (long form):**

> **Estimates only.** This app calculates National Insurance (NIS), Health Surcharge and PAYE using rates, earnings classes and thresholds published by the National Insurance Board of Trinidad and Tobago (NIBTT) and the Inland Revenue Division (IRD) for the rate set shown below. Rates, bands, allowances and rounding rules can change.
>
> **Rate set in use:** `{rateSetId}` — {rateSetLabel}. NIBTT schedule effective `{nisEffectiveFrom}`; IRD PAYE / Health Surcharge year of assessment `{taxYear}`; last verified `{verifiedOn}`.
>
> This app does not provide legal, tax or accounting advice and is not affiliated with or endorsed by NIBTT, the IRD or the Government of the Republic of Trinidad and Tobago. You remain responsible for checking the current rates and rules, for reviewing every payslip before issuing it, and for filing all returns and remitting NIS contributions, Health Surcharge and PAYE to NIBTT and the IRD by the applicable due dates. Each saved payslip keeps the rate set it was issued with; changing rates for new payslips does not alter history.

**B. Payslip PDF / print footer (short form, small type):**

> Calculated using rate set `{rateSetId}` (NIBTT effective `{nisEffectiveFrom}`; IRD `{taxYear}`). Estimates only — not legal or tax advice. Employer must verify current rates and remit NIS, Health Surcharge and PAYE by the due dates. Not affiliated with NIBTT or the IRD.

**C. Rate-set changed / new year banner:**

> New rates and thresholds may apply to this pay period. This app uses the rate set `{rateSetId}` (effective `{nisEffectiveFrom}`). Confirm the latest NIBTT and IRD publications before issuing payslips; payslips already saved keep their original rates.

**D. Remittance reminder (informational, in the payroll summary — not a filing feature):**

> Reminder: employers remit NIS contributions to NIBTT and PAYE / Health Surcharge to the IRD by the applicable due dates. This app does not file returns or make payments.

### 8.2 Fields every payslip snapshot must carry for traceability

```ts
export interface RateSetSnapshot {
  rateSetId: string;          // e.g. "TT-2026.1" — immutable identifier
  rateSetLabel: string;       // e.g. "NIS schedule effective 2026-01-05; PAYE YA 2026"
  nisEffectiveFrom: string;   // YYYY-MM-DD from the NIBTT schedule
  taxYear: number;            // IRD year of assessment
  verifiedOn: string;         // YYYY-MM-DD when rate data was last checked against sources
  sourceUrls: string[];       // NIBTT / IRD pages used for the rate set
  roundingMode: "half_away_from_zero";
}
```

Payslip snapshot should also store `appVersion`, `generatedAt` (UTC ISO string), `calculationMethod` (e.g. `"annualized monthly PAYE; 70% NIS deduction capped at TT$60,000"`), and the display `disclaimer` text used at generation time. Saving the disclaimer string in the snapshot guarantees old payslips re-render with the exact wording that applied when issued.

### 8.3 Placement

- On the PDF: footer of every page + a small "Rates & disclaimer" note under the YTD/remittance block. Do not hide the rate-set ID; use at least 7–8 pt ink.
- In the app: About/Settings always visible; a dismissible one-time notice on first run and whenever the rate set changes.
- In email/`mailto:` body: one-line short disclaimer equivalent (copy B condensed) so the message itself doesn't imply an official filing.

---

## 9. Unit-test edge cases (verified) and Vitest-ready test code

### 9.1 Edge-case checklist

**Parsing & rounding**

| Input / case | Expected |
|---|---|
| `"0"`, `"-0"`, `"-0.00"` | `0` (never `-0`; `formatTTD` → `TT$ 0.00`) |
| `"0.005"` / `"-0.005"` | `1` / `-1` |
| `"0.004"` / `"-0.004"` | `0` / `0` |
| `"1.005"` / `"-1.005"` | `101` / `-101` |
| `"1.004999"` / `"1.0050001"` | `100` / `101` |
| `"2.675"`, `"1.135"` | `268`, `114` |
| `".5"`, `"5."`, `"+12.34"` | `50`, `500`, `1234` |
| `"TT$ 1,234.50"`, `"$ 1,234.5"`, `"1,234"` | `123450` |
| `""`, `" "`, `"-"`, `"."`, `"+"`, `"1.2.3"`, `"1e3"`, `"NaN"`, `"Infinity"`, `"abc"`, `"12,34"`, `"1,23,456"`, `"1 234"`, `"1 2 3"`, `"--1"`, full-width digits | throw `MoneyParseError` |
| `numberToCents(1.005)` / `(2.675)` / `(0.1+0.2)` | `101` / `268` / `30` |
| `numberToCents(1e-7)`, `NaN`, `Infinity` | throw `MoneyParseError` |
| `divRoundHalfAwayFromZero`: `1/2`, `-1/2`, `5/2`, `-5/2`, `-4/3`, `4/3` | `1n`, `-1n`, `3n`, `-3n`, `-1n`, `1n` |
| `pctOfCents(1, 5000)` / `pctOfCents(1, 4999)` | `1` / `0` |
| `pctOfCents(12345, 7000)` / `pctOfCents(-12345, 7000)` | `8642` / `-8642` |
| `mulDivRoundHalfUp(150, 1n, 12n)` | `13` (half-up, not 12) |
| `mulCentsExact(1048, 5)` | `5240` |
| `sumCents(1000, 250, -50)` | `1200` |
| `formatTTD` on `0.5` cents / `NaN` / `12.5` | throws `TypeError` |

**Formatting**

| Cents | Expected |
|---:|---|
| `1250000` | `TT$ 12,500.00` |
| `-123450` | `-TT$ 1,234.50` |
| `0`, `-0` | `TT$ 0.00` |
| `-1` | `-TT$ 0.01` |
| `123456789012` | `TT$ 1,234,567,890.12` |
| `-123450` with `signDisplay: "accounting"` | `(TT$ 1,234.50)` |
| `500` with `signDisplay: "always"` | `+TT$ 5.00` |
| `-500` with `signDisplay: "never"` | `TT$ 5.00` |
| `centsToInputValue(-123450)` / `(5)` | `"-1234.50"` / `"0.05"` |

**Dates** (all verified)

| Case | Expected |
|---|---|
| Mondays Feb 2026 | `2026-02-02, 09, 16, 23` (4) |
| Mondays Mar 2026 | `2026-03-02, 09, 16, 23, 30` (5) |
| Mondays Nov 2026 | `2026-11-02, 09, 16, 23, 30` (5) |
| Mondays Jun 2026 / Jan 2027 | 5 (1, 8, 15, 22, 29) / 4 (4, 11, 18, 25) |
| `daysInMonth(2026, 2)` / `(2024, 2)` / invalid month 13 | `28` / `29` / throws `RangeError` |
| Invalid ISO dates: `2026-02-29`, `2026-02-30`, `2026-13-01`, `2026-00-10`, `2026-04-31`, `2026-2-3`, `""`, ISO datetime strings | rejected |
| `addDaysISO("2026-02-28", 1)` / `("2026-12-31", 1)` / `("2026-03-01", -1)` | `2026-03-01` / `2027-01-01` / `2026-02-28` |
| `diffDaysISO("2026-02-01","2026-03-01")` | `28` (opposite sign when reversed) |
| `ageOnDate("1961-03-15","2026-03-14" / "2026-03-15")` | `64` / `65` |
| `ageOnDate("2010-03-31","2026-03-30" / "2026-03-31")` | `15` / `16` |
| `ageOnDate("2000-02-29","2026-02-28" / "2026-03-01")` | `25` / `26` |
| `todayInTrinidad(new Date("2026-06-15T03:30:00Z"))` | `2026-06-14` (23:30 AST) |
| `todayInTrinidad(new Date("2026-01-01T04:00:00Z"))` | `2026-01-01` (00:00 AST) |
| AST offset in Jan and Jul | both `GMT-4` (no DST) |
| `formatISODateLong("2026-03-02")` | `Monday 2 March 2026` |

**Zod** (verified)

| Case | Expected |
|---|---|
| `moneyInputSchema.parse("1,234.50")` | `123450` |
| `nonNegativeMoneyInputSchema.safeParse("-0.01")` | fail |
| `positiveMoneyInputSchema.safeParse("0")` | fail |
| `payPeriodSchema.parse({year: 2026, month: 2})` | `startDate "2026-02-01"`, `endDate "2026-02-28"`, `contributionWeeks 4` |
| NIS `"100234567"` / `"101-234-567"` / `"010234567"` | pass |
| NIS `"123456789"`, `"215234567"`, `"107234567"`, `"10023456"`, `""` | fail (strict schema) |
| `optionalNisNumberSchema.parse("")` / `"  "` | `""` (pending) |
| BIR `"1234567"` → `"0001234567"`, `"000-123-4567"` → `"0001234567"`, `"1234567890"` → same | pass |
| BIR `"0000000000"`, `"1111111111"`, `"123456"` | fail |
| PAYE `"pye-12345678"` → `"PYE-12345678"`; `"PYE-1234567"` / `"123456789012"` | pass / fail |
| Employee start date after period end | fail (`employeeForPeriodSchema`) |
| Employee start mid-period (`2026-02-15`) | pass |
| DOB after period end / age >120 / under 16 | fail / fail / pass (statutory engine handles exemption) |
| End date before start / ended before period start / in-period end date | fail / fail / pass |
| Company with valid fields | BIR normalized, PAYE uppercased |
| `reconcilePayslip` normal case | totals as in §7.5 |
| `reconcilePayslip` over-deducted by TT$10 | totals `null`, error names TT$10.00 shortfall |
| `reconcilePayslip` zero net | totals present, warnings include zero-net and 100% |
| `reconcilePayslip` 51% deductions | warning includes "51%" |

### 9.2 Vitest test file (copy from the verified suite)

These tests mirror the executed suite; import paths assume `src/lib/money.ts` and `src/lib/dates.ts`. (Use `node --test` with `tsx`/type stripping or Vitest — semantics are the same.)

```ts
import { describe, expect, it } from "vitest";
import {
  parseAmountToCents, numberToCents, pctOfCents, mulDivRoundHalfUp, mulCentsExact, sumCents,
  formatTTD, formatCentsPlain, centsToInputValue, divRoundHalfAwayFromZero, MoneyParseError,
} from "./money";
import {
  daysInMonth, mondayDatesInMonth, countMondays, parseISODate, isValidISODate, addDaysISO,
  diffDaysISO, ageOnDate, todayInTrinidad, formatISODateLong, compareISODate,
} from "./dates";

describe("parseAmountToCents", () => {
  const ok: Array<[string, number]> = [
    ["0", 0], ["-0", 0], ["-0.00", 0], ["0.004", 0], ["-0.004", 0], ["-0.005", -1],
    ["0.005", 1], ["1.005", 101], ["-1.005", -101], ["1.004999", 100], ["1.0050001", 101],
    ["2.675", 268], ["1.135", 114], ["0.1", 10], [".5", 50], ["5.", 500],
    ["19.99", 1999], ["1234.56", 123456], ["12500", 1250000], ["8.25", 825],
    ["TT$ 1,234.50", 123450], ["$ 1,234.5", 123450], ["+12.34", 1234], ["-12.34", -1234],
    ["1,234", 123400], ["-1,234.5", -123450], ["12,345,678.90", 1234567890],
    ["TT$1,234,567.89", 123456789], ["-0.001", 0], ["0.009", 1],
  ];
  it.each(ok)("parses %s → %i cents", (input, expected) => {
    const actual = parseAmountToCents(input);
    expect(actual).toBe(expected);
    expect(Object.is(actual, -0)).toBe(false);
  });

  const bad = ["", " ", "-", ".", "+", "1.2.3", "1e3", "NaN", "Infinity", "abc", "12,34",
               "1,23,456", "1 234", "1 2 3", "--1", "1-"];
  it.each(bad)("rejects %j", (input) => {
    expect(() => parseAmountToCents(input)).toThrow(MoneyParseError);
  });

  it("throws on values beyond the safe range", () => {
    expect(() => parseAmountToCents("100000000000000000")).toThrow(RangeError);
  });
});

describe("numberToCents (no n*100 drift)", () => {
  it.each([[1.005, 101], [2.675, 268], [0.1 + 0.2, 30], [-1.005, -101], [-0, 0], [8.25, 825]])(
    "%s → %i", (input, expected) => expect(numberToCents(input as number)).toBe(expected),
  );
  it.each([NaN, Infinity, 1e-7])("rejects %s", (v) => expect(() => numberToCents(v)).toThrow(MoneyParseError));
});

describe("rational rounding (half away from zero)", () => {
  it.each([
    [1n, 2n, 1n], [-1n, 2n, -1n], [5n, 2n, 3n], [-5n, 2n, -3n], [4n, 2n, 2n], [-4n, 3n, -1n],
  ])("divRoundHalfAwayFromZero(%s, %s) → %s", (n, d, expected) => {
    expect(divRoundHalfAwayFromZero(n, d)).toBe(expected);
  });
  it("throws on division by zero", () => expect(() => divRoundHalfAwayFromZero(1n, 0n)).toThrow(RangeError));

  it("70% NIS and 25% PAYE examples", () => {
    expect(pctOfCents(12345, 7000)).toBe(8642);   // 86.415 → 86.42
    expect(pctOfCents(-12345, 7000)).toBe(-8642); // symmetric
    expect(pctOfCents(1, 5000)).toBe(1);          // 0.005 → 0.01
    expect(pctOfCents(1, 4999)).toBe(0);          // 0.004999 → 0.00
    expect(pctOfCents(10000, 2500)).toBe(2500);
    expect(pctOfCents(0, 7000)).toBe(0);
    expect(mulDivRoundHalfUp(123456, 1n, 12n)).toBe(10288); // 102.88
    expect(mulDivRoundHalfUp(150, 1n, 12n)).toBe(13);       // 12.5 cents → 13 (not banker's 12)
    expect(mulDivRoundHalfUp(-150, 1n, 12n)).toBe(-13);
    expect(mulDivRoundHalfUp(10014, 1n, 12n)).toBe(835);    // TT$8.35, banker's would be TT$8.34
    expect(pctOfCents(123455, 7000)).toBe(86419);           // TT$864.19
  });

  it("overtime is rounded once at the line end", () => {
    expect(mulDivRoundHalfUp(2533, 225n, 20n)).toBe(28496); // TT$284.96
    const premRate = mulDivRoundHalfUp(2533, 3n, 2n);        // 3799.5 → 3800 (WRONG)
    expect(mulDivRoundHalfUp(premRate, 15n, 2n)).toBe(28500); // TT$285.00, 4c drift
  });

  it("integer multiples and sums", () => {
    expect(mulCentsExact(1048, 5)).toBe(5240);
    expect(mulCentsExact(825, 4)).toBe(3300);
    expect(sumCents(1000, 250, -50)).toBe(1200);
    expect(sumCents()).toBe(0);
    expect(() => mulCentsExact(1.5, 2)).toThrow(TypeError);
    expect(() => sumCents(0.1, 0.2)).toThrow(TypeError);
  });
});

describe("formatTTD", () => {
  it("formats positive, negative, zero and -0", () => {
    expect(formatTTD(1250000)).toBe("TT$ 12,500.00");
    expect(formatTTD(-123450)).toBe("-TT$ 1,234.50");
    expect(formatTTD(0)).toBe("TT$ 0.00");
    expect(formatTTD(-0)).toBe("TT$ 0.00");
    expect(formatTTD(-1)).toBe("-TT$ 0.01");
    expect(formatTTD(1)).toBe("TT$ 0.01");
    expect(formatTTD(123456789012)).toBe("TT$ 1,234,567,890.12");
  });
  it("supports signDisplay options", () => {
    expect(formatTTD(-123450, { signDisplay: "accounting" })).toBe("(TT$ 1,234.50)");
    expect(formatTTD(0, { signDisplay: "accounting" })).toBe("TT$ 0.00");
    expect(formatTTD(500, { signDisplay: "always" })).toBe("+TT$ 5.00");
    expect(formatTTD(-500, { signDisplay: "never" })).toBe("TT$ 5.00");
  });
  it("plain / input helpers", () => {
    expect(formatCentsPlain(123456789)).toBe("1,234,567.89");
    expect(centsToInputValue(-123450)).toBe("-1234.50");
    expect(centsToInputValue(5)).toBe("0.05");
    expect(centsToInputValue(0)).toBe("0.00");
  });
  it("refuses non-integer cents instead of rounding", () => {
    expect(() => formatTTD(12.5)).toThrow(TypeError);
    expect(() => formatTTD(NaN)).toThrow(TypeError);
  });
});

describe("dates & Mondays", () => {
  it("counts Mondays in a month using UTC", () => {
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(() => daysInMonth(2026, 13)).toThrow(RangeError);
    expect(mondayDatesInMonth(2026, 2)).toEqual(["2026-02-02", "2026-02-09", "2026-02-16", "2026-02-23"]);
    expect(mondayDatesInMonth(2026, 3)).toEqual(["2026-03-02", "2026-03-09", "2026-03-16", "2026-03-23", "2026-03-30"]);
    expect(mondayDatesInMonth(2026, 11)).toEqual(["2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23", "2026-11-30"]);
    expect(countMondays(2026, 2)).toBe(4);
    expect(countMondays(2026, 3)).toBe(5);
    expect(countMondays(2026, 6)).toBe(5);
    expect(countMondays(2027, 1)).toBe(4);
  });

  it("validates and manipulates ISO dates without rollover", () => {
    expect(parseISODate("2026-02-28")).toEqual({ year: 2026, month: 2, day: 28 });
    for (const bad of ["2026-02-29", "2026-02-30", "2026-13-01", "2026-00-10", "2026-04-31",
                       "2026-2-3", "2026-02-28T00:00:00Z", ""]) {
      expect(isValidISODate(bad)).toBe(false);
    }
    expect(isValidISODate("2024-02-29")).toBe(true);
    expect(addDaysISO("2026-02-28", 1)).toBe("2026-03-01");
    expect(addDaysISO("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDaysISO("2026-12-31", 1)).toBe("2027-01-01");
    expect(diffDaysISO("2026-02-01", "2026-03-01")).toBe(28);
    expect(diffDaysISO("2026-03-01", "2026-02-01")).toBe(-28);
    expect(compareISODate("2026-02-09", "2026-02-10")).toBe(-1);
  });

  it("computes age at a reference date", () => {
    expect(ageOnDate("1961-03-15", "2026-03-14")).toBe(64);
    expect(ageOnDate("1961-03-15", "2026-03-15")).toBe(65);
    expect(ageOnDate("2010-03-31", "2026-03-30")).toBe(15);
    expect(ageOnDate("2010-03-31", "2026-03-31")).toBe(16);
    expect(ageOnDate("2000-02-29", "2026-02-28")).toBe(25);
    expect(ageOnDate("2000-02-29", "2026-03-01")).toBe(26);
  });

  it("uses T&T time (AST, UTC-4, no DST) for 'today' and never shifts a civil date", () => {
    expect(todayInTrinidad(new Date("2026-06-15T03:30:00Z"))).toBe("2026-06-14");
    expect(todayInTrinidad(new Date("2026-01-01T04:00:00Z"))).toBe("2026-01-01");
    expect(formatISODateLong("2026-03-02")).toBe("Monday 2 March 2026");
    const fmt = new Intl.DateTimeFormat("en-US", { timeZone: "America/Port_of_Spain", timeZoneName: "shortOffset" });
    expect(fmt.format(new Date("2026-01-15T12:00:00Z"))).toContain("GMT-4");
    expect(fmt.format(new Date("2026-07-15T12:00:00Z"))).toContain("GMT-4");
  });
});
```

### 9.3 Suggested extra property/fuzz tests (not yet run)

- **Round-trip:** for random integer cents `c` in `[-10^11, 10^11]`, `parseAmountToCents(formatCentsPlain(c)) === c`, and `formatTTD(c)` never contains `-TT$ 0.00`.
- **Monotonicity:** for random `c` and `bps`, `pctOfCents(c, bps)` is within 0.5 cent of the exact rational value — compare against BigInt cross-multiplication (`|result*10000 − c*bps| ≤ 5000`).
- **Sum invariant:** for random line arrays, `reconcilePayslip(...).totals.grossCents === lines.reduce(...)`.
- **Monday count:** for every month 2000–2100, the number of Mondays is 4 or 5, the dates are strictly increasing, all have `getUTCDay() === 1`, and all fall inside the month.
- **Daylight independence:** run date tests with `TZ=America/New_York`, `TZ=Asia/Tokyo`, `TZ=Pacific/Kiritimati`, `TZ=America/Port_of_Spain`; results must be identical.

---

## 10. Open questions and caveats

1. **`Intl` `en-TT` currency symbol differs by ICU/CLDR build**: Node 26 (ICU 78.3 / CLDR 48) gave `$12,500.00`; a third-party CLDR 49 reference claims `TT$…`. This is exactly why the report recommends `formatTTD` as the single formatter. If you later want localized number grouping, use `Intl.NumberFormat('en-TT', { useGrouping: true, minimumFractionDigits: 2, maximumFractionDigits: 2 })` on `cents / 100` (since cents are already 2-decimal exact) and prepend `TT$ ` yourself — but the custom formatter is simpler and test-pinned.
2. **NIS number rule** ("first and third digits no greater than 1") comes from NIBTT's NI 184 completion guide; it is a presentation/structural rule, not a checksum. If NIBTT later changes numbering, relax the digit-position refine while keeping the 9-digit rule. Blank/pending numbers must be supported (NI 4 workflow; NIBTT tells employers to submit NI 4 when the number is unknown).
3. **BIR number lengths**: official IRD documents require ten digits in files and state seven-digit numbers are padded. Some third-party sites claim 6/9/10 digits; the schema accepts 7–10 digits and pads to 10, which covers the official cases. If IRD later documents other short forms, widen the accepted input length range (padding still produces 10 digits).
4. **PAYE number characters 5–12**: IRD only states "twelve characters, first four are PYE-". The schema restricts the remaining 8 to uppercase alphanumerics; if real PAYE numbers can contain other characters, loosen to `^PYE-.{8}$` (still 12 total).
5. **Employer NIS registration number**: no published pattern found; kept permissive. Don't add a checksum.
6. **Statutory rounding conventions**: this track defines the generic half-up policy. If NIBTT/IRD published tables imply different rounding or truncation for a specific step (e.g. PAYE tax deduction tables), Tracks 1–5 and 9 should supply the authoritative cents; the engine should treat those table values as inputs rather than recomputing. The reconciliation layer is agnostic to how a line's cents were derived.
7. **SVG logos**: DOMPurify + `<img>` + canvas rasterization removes active content in tested cases, but browser SVG parsers are a large attack surface. Default-deny SVG; if enabled, keep the deny-list and re-encode. If product decides SVG support is required, add regression tests for each new DOMPurify CVE/bump and treat DOMPurify as a security-critical dependency.
8. **Maximum amounts**: helpers safely support up to ±TT$90 trillion, which is far beyond payroll needs. Consider a UI/business sanity cap (e.g. reject a single earning line above TT$10,000,000 with "Check this amount") to catch extra-zero typos; don't bake it into `money.ts`.
9. **T&T timezone**: `America/Port_of_Spain` is the IANA zone (AST, UTC−4, no DST). Even if T&T ever introduced DST, all civil-date helpers use UTC and would remain correct; only `todayInTrinidad` and timestamp display use the zone.

---

## 11. Sources

**T&T statutory / official**

- NIBTT, *Completing the NI 184* (Employer Guide NI 184/187), https://www.nibtt.net/Downloads/Employer_Guide_184_187.pdf — "an NI number consists of 9 digits. The first and third digits should be no greater than 1"; NI 184 weekly contribution reporting.
- NIBTT NI 184 form, https://www.nibtt.net/NI_Forms/NI184.pdf — weekly contribution column, employer registration number field.
- NIBTT claims guides (example: Retirement), https://www.nibtt.net/benefits_09/Claims-App-Guidelines/Retirement.pdf — "National Insurance number of the applicant (this is a 9-digit number)".
- NIBTT registration/contributions, https://www.nibtt.net/Registration_09/emp_contribution_2.html — NI 4 process where employee NI number is unknown.
- IRD, *PAYE Annual Return — File Guide — Supplemental File Preparation*, https://www.ird.gov.tt/PAYE/AnnualReturn/Guide/file/supplemental — Employer/Employee BIR Number: "Ten (10) digits only. Leading zeros must be included e.g. 0009999990"; "Lead or left pad with zeros (0) for seven (7) digit BIR numbers"; "cannot contain any continuous digits e.g. 000000000, 11111111"; Employer PAYE Number: "Twelve (12) characters only. The first four (4) characters are PYE-."
- IRD, *View Account Status FAQs* (e-Tax), https://ird.gov.tt/etax/view-account-status/faqs — "What do I do if my BIR Number is less than ten (10) digits? … insert leading zeros (0) … E.g. if your BIR number is 1234567 then you need to pad the number with three…"
- IRD, *Small Business Person*, https://www.ird.gov.tt/small-business-person — PAYE Account No. "will be preceded by the letters PYE"; "All employees MUST have a BIR Number".
- IRD, *Board of Inland Revenue (BIR) Number*, https://www.ird.gov.tt/BIR_Number — BIR number types (Individual, Company, PAYE, VAT).
- OECD / Global Forum CRS, TIN leaflet for Trinidad & Tobago — TIN is the BIR file number, 10 digits (reproduced at https://www.etoro.com/wp-content/uploads/2023/06/New-TAX-ID-table-1.pdf and referenced in php-stdnum https://php-stdnum.org/library/docs/reference/tt.html).
- Time and Date, *Time Zones in Trinidad and Tobago*, https://www.timeanddate.com/time/zone/trinidad-and-tobago — AST UTC−4 all year, no DST; IANA `America/Port_of_Spain` (https://www.timeanddate.com/time/zone/trinidad-and-tobago/port-of-spain; IANA tzdb https://data.iana.org/time-zones/tzdb/northamerica).

**Standards, libraries, security**

- MDN, `Intl.NumberFormat()` constructor, https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/NumberFormat — `style`, `currency`, `currencyDisplay` (`symbol`, `narrowSymbol`, `code`, `name`), `currencySign`, resolved options.
- MDN, `Intl.NumberFormat.prototype.resolvedOptions()`, https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/resolvedOptions — includes `roundingMode` (observed `halfExpand`).
- Unicode CLDR, UTS #35 Part 3: Numbers, https://unicode.org/reports/tr35/tr35-numbers.html — currency symbol/display semantics.
- localization.guide, *Trinidad and Tobago Number Format*, https://www.localization.guide/country/tt — reference showing `en-TT`/TTD as `TT$` (conflicts with tested Node 26 output of `$`; evidence of ICU variance).
- decimal.js API documentation, https://mikemcl.github.io/decimal.js/ — rounding modes (`ROUND_HALF_UP = 4`, `ROUND_HALF_EVEN = 6`), `precision`, `toDecimalPlaces`; current version 10.6.0. Light version: https://mikemcl.github.io/decimal.js-light/ (2.5.1).
- Zod documentation, https://zod.dev/api — ISO dates (`z.iso.date()`), refinements (`.refine`, `.superRefine`), transforms, `z.NEVER`; tested with zod 4.6.7.
- DOMPurify README, https://github.com/cure53/DOMPurify — SVG profile, `USE_PROFILES`, `FORBID_TAGS`, `FORBID_ATTR`, server-side/jsdom notes; tested with dompurify 3.5.2 + jsdom.
- OWASP File Upload Cheat Sheet, https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html — content-type is spoofable, file signature validation, image decode/re-encode, size limits.
- Node.js v26.15.1 runtime measurements (ICU 78.3, CLDR 48.0) and `node --test` results — recorded in §1, §2.2, §5.1, §9.

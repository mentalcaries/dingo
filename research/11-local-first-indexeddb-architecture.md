# Track 11 — Local-First Persistence Architecture (IndexedDB: Dexie vs idb)

**Project:** Trinidad & Tobago payslip application — React 19 + Vite + TypeScript, shipped as a web app and a Tauri v2 desktop app (WebView2 / WKWebView / WebKitGTK).  
**Scope:** local-first persistence only — no backend, no account system, no sync.  
**Research date:** 23 December 2026. Versions verified against the npm registry on that date: `dexie@4.4.7`, `dexie-react-hooks@4.4.0`, `idb@8.0.4`, `zod@4.6.7`.

---

## 0. Executive summary

1. **Use Dexie 4, not `idb`.** Dexie gives declarative schema + version upgrades, compound indexes and range queries, multi-table ACID transactions, bulk operations, an update hook for payslip immutability, and first-class React 19 live queries via `dexie-react-hooks`. `idb` is tiny (~1.5 KB gzip vs Dexie's ~31 KB gzip) but is only a Promise wrapper over IndexedDB; this app would have to hand-roll schema migration, reactive invalidation, update guards, and compound query ergonomics.
2. **Store money as integer cents**, calendar dates as `YYYY-MM-DD` strings, and instants as UTC ISO timestamps. No floating-point money in IndexedDB.
3. **Payslips are immutable snapshots.** Each payslip embeds the employer details, employee details, the *entire* rate-table snapshot, Monday dates, line items, calculated statutory figures, totals, and YTD-at-issue. It has a deterministic ID (`ps_<employeeId>_<taxYear>_<MM>`) and a unique compound index on `[employeeId+taxYear+month]`. A Dexie `hook('updating')` rejects in-place updates.
4. **T&T's tax year is the calendar year (1 Jan–31 Dec).** Store `taxYear` explicitly on every payslip (equal to the period year). Year-to-date resets on 1 January. Compound indexes serve tax-year YTD, month-range YTD, a single month across employees, and lifetime/cumulative totals across tax years.
5. **Store the company logo once in a separate immutable `brandAssets` table** (compressed WebP/PNG DataURL, max 512 px and max 160 KB). `companyProfile.logoAssetId` and `payslip.employer.logoAssetId` point at it. This keeps historical reprints faithful without duplicating a 100 KB image into every payslip. **Never index the DataURL.**
6. **Seed bundled statutory rate tables idempotently at startup** into an immutable `rateTables` table. New rates or corrections create a new `revision` / ID (`nis-hs-paye-2026-r2`); existing rows are never updated. Old payslips keep their embedded rate-table snapshot.
7. **Backup format is domain JSON, not a raw IndexedDB dump**, validated by Zod 4 and versioned with `schemaVersion`. Import supports **Replace** (destructive, single transaction, auto safety backup) and **Merge** (additive, conflict-reporting, single transaction). Backup `schemaVersion` and Dexie DB version are separate version axes.
8. **Tauri storage is still WebView-managed IndexedDB.** It is origin/data-directory scoped and is not exposed as a portable file. Keep `identifier`, URL scheme and data-directory settings stable; treat uninstall, OS cleanup, WebView profile clearing and browser "clear site data" as data-loss events. Request `navigator.storage.persist()` opportunistically, but rely on **periodic JSON backups**, not persistence, for data safety.
9. **Use `navigator.storage.estimate()`** for a Settings storage meter and catch `QuotaExceededError` (including as `AbortError.inner`). Data volume is modest: a few thousand payslips at roughly 8–15 KB each per snapshot is tens of MB, not GBs — provided the logo is not duplicated into every payslip.

---

## 1. Library decision: Dexie 4 vs `idb`

### 1.1 Comparison

| Criterion | Dexie 4.4.7 | idb 8.0.4 |
|---|---|---|
| Abstraction level | High-level tables, schemas, queries, hooks | Thin Promise-based wrapper around raw IndexedDB |
| Schema + upgrades | Declarative `db.version(n).stores({...})`; `.upgrade(tx => ...)`; old versions kept for upgraders | Manual `upgrade(db, oldVersion, newVersion, tx)` with `if` chains; schema creation with raw `createObjectStore` / `createIndex` |
| Compound indexes + range queries | First-class: `where('[a+b]').between([...], [...])`, `equals`, virtual prefix indexes | Possible, but raw `IDBKeyRange.bound` and index names by hand |
| Transactions | `db.transaction('rw', ...tables, async () => ...)`; nested transactions; scoped Dexie calls reused automatically | `db.transaction([stores], 'readwrite')`; must respect auto-close rules and use `tx.done` |
| Bulk writes | `bulkAdd`, `bulkPut`, `bulkDelete`, `bulkGet`, `bulkUpdate` | Loop inside a transaction or manual `Promise.all` of requests |
| React reactivity | `useLiveQuery` from `dexie-react-hooks`; reruns when queried ranges change | Build your own invalidation / refresh layer |
| Immutability guard | `table.hook('updating', ...)` can throw and abort/reject updates | No hook; enforce in repository code only |
| Typed schema | `EntityTable<T, 'id'>` + TypeScript inference from Zod types | Generic `DBSchema` interface; good but manual |
| Bundle cost | Bundlephobia: ~97.9 KB min / **~31.1 KB gzip** for 4.4.7 | Bundlephobia: ~3.65 KB min / **~1.5 KB gzip** for 8.0.4 (README says ~1.19 KB brotli) |
| Runtime dependencies | None | None |
| Best fit | This app: relational-ish payroll data, indexed YTD queries, backups, migrations, UI reactivity | Minimal key-value wrapper or tiny bundle with a simple schema |

### 1.2 Recommendation

**Adopt Dexie 4.4.x + `dexie-react-hooks` 4.x.** This app needs:

- a multi-table schema that will evolve after release (new fields, indexes, snapshot versions);
- compound-key YTD queries and month/employee reports;
- atomic "generate everyone for this month" and backup restore operations across 6–7 tables;
- live UI after generation, deletion, undo, or restore;
- a guard against accidental mutation of historical payslips.

Those are precisely Dexie's differentiators. Paying ~30 KB gzip in a Tauri/web app is negligible compared with the PDF library and UI bundle, and it removes substantial custom IndexedDB code. Keep the `idb` option only if bundle-size constraints become extreme and the scope shrinks to a trivial single-table store.

### 1.3 Version axes — keep them separate

There are four independent versions. Do not conflate them:

| Axis | Where it lives | What it controls | Change rule |
|---|---|---|---|
| IndexedDB/Dexie schema | `db.version(n)` in `src/db/db.ts` | Object stores and indexes | Never edit a released version; bump `n`, add `.stores(...)` and optional `.upgrade(tx => ...)`. Dexie/IndexedDB applies it atomically on next open. |
| Payslip snapshot contract | `payslip.snapshotVersion` (currently `1`) + `engineVersion` | Shape and meaning of stored payslips | Treat existing payslips as immutable. If the shape must change, add a new schema version and migrate via Dexie `.upgrade` or backup migration; do not silently reinterpret old fields. |
| Statutory rate data | `rateTables.id` + `revision` (`nis-hs-paye-2026-r1`) | NIBTT/IRD numbers and tables | Immutable rows. New rates or a correction = new revision/ID; payslips embed a full copy of the table used. |
| Backup JSON contract | `BackupEnvelope.schemaVersion` (currently `1`) | External JSON format, separate from IndexedDB | Bump when backup shape changes; keep old schema + migration functions and upgrade on import before Zod-validating the latest shape. |

Also treat `DB_NAME = 'tt-payslip'` as immutable: renaming it creates a new, empty database.

---

## 2. Dependencies and module layout

```jsonc
// package.json (relevant dependencies)
{
  "dependencies": {
    "dexie": "^4.4.7",
    "dexie-react-hooks": "^4.4.0",
    "zod": "^4.6.7"
  },
  "devDependencies": {
    "fake-indexeddb": "^6"
  }
}
```

Suggested layout:

```
src/db/
  db.ts               # Dexie instance, schema versions, update guard
  schema.ts           # Zod schemas + inferred TS types + constants
  bootstrap.ts        # open DB, idempotent rate-table seeding, default settings
  storage.ts          # estimate / persist / QuotaExceededError helpers
  repositories/       # company.ts, employees.ts, payslips.ts, rateTables.ts, settings.ts
  backupFormat.ts     # backup envelope Zod schemas, parse + migration chain
  backupService.ts    # export, preview, merge, replace
  queries/ytd.ts      # YTD / lifetime queries
src/domain/payroll/
  engine.ts           # pure calculation engine (Track 9 formulas), no DB access
src/data/statutory/
  2026.ts, 2027.ts    # bundled RateTable constants from Track 1/3/4
src/features/company/
  logo.ts             # image compression + asset storage
```

**Dependency direction:** React → repositories/`useLiveQuery` → Dexie; pure engine → no DB imports; backup service → format + Dexie; no Tauri APIs inside DB transactions or vice versa (do file I/O outside transactions).

Zod is used as the single source of truth: domain schemas in `schema.ts` infer TypeScript types, and the same schemas validate backups. Code below targets **Zod 4** syntax (`z.strictObject`, `z.iso.date()`, `z.iso.datetime()`).

---

## 3. Database schema and domain types

### 3.1 Data conventions

- **Money:** `Cents = integer` number of TT cents (`$12,500.00` → `1250000`). Never store decimal dollars. All persisted amounts are generated using integer arithmetic or the Track 14 rounding helper; Zod enforces integer cents.
- **Calendar dates:** `IsoDate = 'YYYY-MM-DD'` string. This avoids UTC/local timezone drift in DOB, start dates, pay dates and Monday lists.
- **Instants:** `IsoDateTime` = UTC ISO 8601 (`new Date().toISOString()`), used for `createdAt`, `updatedAt`, `generatedAt`.
- **IDs:** string UUIDs for employees/assets; deterministic IDs for payslips and singletons. `newId()` uses `crypto.randomUUID()` with a fallback for environments where it is unavailable.
- **`taxYear`:** integer calendar year, always equal to the pay month's year (see §4).
- **No `Date`/`Blob` objects inside indexed fields.** A `Date` is a valid IndexedDB key, but strings are simpler for JSON backups; no index touches binary data.

### 3.2 Dexie schema (version 1)

```ts
// src/db/schema.ts — constants + pure helpers (no DB import)
export const DB_NAME = 'tt-payslip';
export const BACKUP_FORMAT = 'tt-payslip-backup';
export const BACKUP_SCHEMA_VERSION = 1;

export const MAX_LOGO_OUTPUT_BYTES = 160 * 1024; // 163,840 bytes
export const MAX_LOGO_DATA_URL_CHARS = 250_000;  // enough for 160 KB base64 + header

export const pad2 = (n: number): string => String(n).padStart(2, '0');

export const newId = (): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `id_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

export const makePayslipId = (employeeId: string, taxYear: number, month: number): string =>
  `ps_${employeeId}_${taxYear}_${pad2(month)}`;
```

```ts
// src/db/db.ts
import Dexie, { type EntityTable } from 'dexie';
import {
  DB_NAME,
  type AppSettings,
  type AuditEntry,
  type BrandAsset,
  type CompanyProfile,
  type Employee,
  type Payslip,
  type RateTable,
} from './schema';

export class AppDatabase extends Dexie {
  companyProfile!: EntityTable<CompanyProfile, 'id'>;
  brandAssets!: EntityTable<BrandAsset, 'id'>;
  employees!: EntityTable<Employee, 'id'>;
  rateTables!: EntityTable<RateTable, 'id'>;
  payslips!: EntityTable<Payslip, 'id'>;
  settings!: EntityTable<AppSettings, 'id'>;
  auditLog!: EntityTable<AuditEntry, 'id'>;

  constructor() {
    super(DB_NAME);

    this.version(1).stores({
      companyProfile: 'id',
      brandAssets: 'id',
      employees: 'id, &employeeNumber, status, fullName',
      rateTables: 'id, [taxYear+effectiveFrom+revision]',
      payslips:
        'id, employeeId, [employeeId+taxYear], &[employeeId+taxYear+month], [taxYear+month], batchId, generatedAt',
      settings: 'id',
      auditLog: '++id, at, batchId, [entity+entityId]',
    });

    // Payslips are historical documents: block in-place updates from any path.
    // Deletes (delete/bulkDelete) and restore-replace (clear + bulkAdd) still work.
    this.payslips.hook('updating', () => {
      throw new Error('Payslips are immutable. Delete and re-issue instead of editing.');
    });
  }
}

export const db = new AppDatabase();
```

**Schema notes**

- `&` marks a **unique** index; `[...]` marks a **compound** index; `++id` is auto-increment (`auditLog`).
- An object store only indexes properties with valid IndexedDB keys (string, number, date, binary, array of keys). Booleans, `null`, `undefined` and objects are not indexable — none of our indexed fields use them. Optional fields are not indexed. See [Dexie schema syntax](https://dexie.org/docs/Version/Version.stores()) and [indexable types](https://dexie.org/docs/Indexable-Type).
- `brandAssets.dataUrl` is deliberately **not indexed**. Indexing large base64 strings or binary values bloats the B-tree and degrades/crashes IndexedDB; Dexie's own guidance is "store it, don't index it" ([Dexie: keep storing large images](https://dexie.org/blog/keep-storing-large-images-just-dont-index-the-binary-data-itself)).
- `payslips` has both `[employeeId+taxYear]` (whole tax-year aggregation) and `&[employeeId+taxYear+month]` (one payslip per employee-month and bounded month-range scans). `[taxYear+month]` serves monthly registers/exports across all employees. `batchId` serves atomic undo. `generatedAt` supports recent-history views.
- `employeeId` is also declared as a single-column index for the simple "all payslips for this employee" query. It is technically a leading prefix of both compound indexes; listing it explicitly keeps the repository code obvious, at negligible cost for this data volume. If you want zero redundant indexes, remove the standalone `employeeId` entry and use the Dexie virtual prefix index instead ([compound index prefix behavior](https://dexie.org/docs/Compound-Index)).
- `companyProfile` and `settings` are **singletons**: key `id: 'default'`, so `get('default')`/`put()` cannot accidentally create two rows.
- The `updating` hook is a belt-and-braces guard. The repository API also never exposes an update path for payslips. See [Table.hook('updating')](<https://dexie.org/docs/Table/Table.hook('updating')>).

### 3.3 Domain schemas (Zod → TypeScript)

This is the core of `src/db/schema.ts`. The inferred types are the types used by Dexie and the UI.

```ts
import { z } from 'zod';
// ... DB_NAME / BACKUP_* / MAX_LOGO_* / newId / pad2 / makePayslipId from §3.2 ...

const Id = z.string().min(1).max(200);

const IsoDate = z.iso.date().refine((s) => {
  const d = new Date(`${s}T00:00:00.000Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}, 'Invalid calendar date');

const IsoDateTime = z.iso.datetime();
const Cents = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const Bps = z.number().int().min(0).max(10_000); // 100 = 1.00%; 16.2% = 1620 bps
const Month = z.number().int().min(1).max(12);
const TaxYear = z.number().int().min(2000).max(2100);
const WeekCount = z.number().int().min(0).max(5); // counted Mondays; a full month has 4 or 5, partial-month policies may count fewer

// ---------- Company / branding ----------

export const LogoMimeSchema = z.enum(['image/webp', 'image/png', 'image/jpeg']);

export const BrandAssetSchema = z.strictObject({
  id: Id,
  mime: LogoMimeSchema,
  dataUrl: z
    .string()
    .max(MAX_LOGO_DATA_URL_CHARS)
    .regex(/^data:image\/(webp|png|jpeg);base64,/),
  width: z.number().int().min(1).max(1024),
  height: z.number().int().min(1).max(1024),
  byteSize: z.number().int().min(1).max(MAX_LOGO_OUTPUT_BYTES),
  createdAt: IsoDateTime,
});
export type BrandAsset = z.infer<typeof BrandAssetSchema>;

export const CompanyProfileSchema = z.strictObject({
  id: z.literal('default'),
  legalName: z.string().trim().min(1).max(200),
  tradeName: z.string().trim().max(200).optional(),
  address: z.string().trim().min(1).max(500),
  phone: z.string().trim().max(50).optional(),
  email: z.string().trim().max(254).optional(),
  birFileNumber: z.string().trim().min(1).max(50),
  payeAccountNumber: z.string().trim().max(50).optional(),
  nisEmployerRegistrationNumber: z.string().trim().min(1).max(50),
  // Points to an immutable BrandAsset row; null means no logo.
  logoAssetId: Id.nullable(),
  updatedAt: IsoDateTime,
});
export type CompanyProfile = z.infer<typeof CompanyProfileSchema>;

// ---------- Employees ----------

export const AllowanceTreatmentSchema = z.strictObject({
  taxableForPaye: z.boolean(),
  insurableForNis: z.boolean(),
  includedInHealthSurcharge: z.boolean(),
});
export type AllowanceTreatment = z.infer<typeof AllowanceTreatmentSchema>;

export const DefaultAllowanceSchema = z.strictObject({
  id: Id,
  name: z.string().trim().min(1).max(100),
  amountCents: Cents, // monthly default amount; may be overridden per pay run
  treatment: AllowanceTreatmentSchema,
});
export type DefaultAllowance = z.infer<typeof DefaultAllowanceSchema>;

export const DefaultDeductionSchema = z.strictObject({
  id: Id,
  name: z.string().trim().min(1).max(100),
  amountCents: Cents,
});
export type DefaultDeduction = z.infer<typeof DefaultDeductionSchema>;

// Annual TD1 / relief claim inputs. Exact caps and interaction rules live in the
// calculation engine (Tracks 5 & 7); this table stores the employee's elections.
export const Td1ReliefsSchema = z.strictObject({
  approvedPensionAnnuityCents: Cents,
  firstTimeHomeownerCents: Cents,
  tertiaryEducationCents: Cents,
  charitableDonationsCents: Cents,
  alimonyMaintenanceCents: Cents,
  otherApprovedCents: Cents,
});
export type Td1Reliefs = z.infer<typeof Td1ReliefsSchema>;

export const EMPTY_TD1_RELIEFS: Td1Reliefs = {
  approvedPensionAnnuityCents: 0,
  firstTimeHomeownerCents: 0,
  tertiaryEducationCents: 0,
  charitableDonationsCents: 0,
  alimonyMaintenanceCents: 0,
  otherApprovedCents: 0,
};

export const BankInfoSchema = z.strictObject({
  bankName: z.string().trim().max(100).optional(),
  branch: z.string().trim().max(100).optional(),
  accountName: z.string().trim().max(100).optional(),
  // Privacy minimisation: only the last four digits are needed for payslips.
  accountNumberLast4: z.string().regex(/^\d{4}$/).optional(),
});
export type BankInfo = z.infer<typeof BankInfoSchema>;

// V1 supports monthly payroll only. Widen this enum when other cycles ship.
export const PayFrequencySchema = z.literal('monthly');
export type PayFrequency = z.infer<typeof PayFrequencySchema>;

export const EmployeeStatusSchema = z.enum(['active', 'inactive', 'terminated']);
export type EmployeeStatus = z.infer<typeof EmployeeStatusSchema>;

export const EmployeeSchema = z
  .strictObject({
    id: Id,
    employeeNumber: z.string().trim().min(1).max(50),
    fullName: z.string().trim().min(1).max(200),
    jobTitle: z.string().trim().max(100).optional(),
    department: z.string().trim().max(100).optional(),
    nisNumber: z.string().trim().min(1).max(50),
    birNumber: z.string().trim().min(1).max(50),
    dateOfBirth: IsoDate, // age-based NIS/Health Surcharge exemptions
    startDate: IsoDate,
    endDate: IsoDate.optional(),
    payFrequency: PayFrequencySchema,
    baseSalaryCents: Cents,
    defaultAllowances: z.array(DefaultAllowanceSchema).max(50),
    defaultDeductions: z.array(DefaultDeductionSchema).max(50),
    td1Reliefs: Td1ReliefsSchema,
    bankInfo: BankInfoSchema,
    status: EmployeeStatusSchema,
    notes: z.string().max(2000).optional(),
    createdAt: IsoDateTime,
    updatedAt: IsoDateTime,
  })
  .superRefine((e, ctx) => {
    if (e.endDate && e.endDate < e.startDate) {
      ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'endDate cannot be before startDate' });
    }
    if (e.dateOfBirth >= e.startDate) {
      ctx.addIssue({ code: 'custom', path: ['dateOfBirth'], message: 'dateOfBirth must be before startDate' });
    }
  });
export type Employee = z.infer<typeof EmployeeSchema>;

// ---------- Statutory rate tables ----------

export const NisClassRowSchema = z.strictObject({
  classCode: z.string().min(1).max(8), // 'I' .. 'XVI'
  lowerWeeklyEarningsCents: Cents,
  upperWeeklyEarningsCents: Cents.nullable(), // null = top/open-ended class if applicable
  assumedWeeklyEarningsCents: Cents,
  employeeWeeklyCents: Cents,
  employerWeeklyCents: Cents,
  totalWeeklyCents: Cents,
  classZEmployerWeeklyCents: Cents, // employer-only Class Z weekly amount for THIS earnings class
});
export type NisClassRow = z.infer<typeof NisClassRowSchema>;

export const NisScheduleSchema = z.strictObject({
  employeeRateBps: Bps,
  employerRateBps: Bps,
  totalRateBps: Bps,
  classes: z.array(NisClassRowSchema).min(1).max(20),
});
export type NisSchedule = z.infer<typeof NisScheduleSchema>;

export const HealthSurchargeScheduleSchema = z.strictObject({
  lowerTierWeeklyRateCents: Cents,
  higherTierWeeklyRateCents: Cents,
  lowerTierMonthlyEmolumentsUpToCents: Cents, // inclusive ceiling; above -> higher tier
  lowerTierWeeklyEmolumentsUpToCents: Cents,
  exemptUnderAgeYears: z.number().int().min(0).max(100),
  exemptFromAgeYears: z.number().int().min(0).max(100),
});
export type HealthSurchargeSchedule = z.infer<typeof HealthSurchargeScheduleSchema>;

export const PayeBracketSchema = z.strictObject({
  upToChargeableAnnualCents: Cents.nullable(), // null = top bracket
  rateBps: Bps,
});
export type PayeBracket = z.infer<typeof PayeBracketSchema>;

export const PayeScheduleSchema = z.strictObject({
  personalAllowanceAnnualCents: Cents,
  brackets: z.array(PayeBracketSchema).min(1),
  nisDeductibleBps: Bps, // 70% => 7000 bps
  pensionNisCombinedCapAnnualCents: Cents,
  healthSurchargeDeductible: z.boolean(),
});
export type PayeSchedule = z.infer<typeof PayeScheduleSchema>;

export const RateTableSourceSchema = z.strictObject({
  title: z.string().min(1).max(200),
  url: z.url(),
  retrievedAt: IsoDate,
});

export const RateTableSchema = z
  .strictObject({
    id: Id, // e.g. 'nis-hs-paye-2026-r1' — immutable revision identifier
    taxYear: TaxYear,
    revision: z.number().int().min(1),
    effectiveFrom: IsoDate,
    effectiveTo: IsoDate.optional(),
    label: z.string().min(1).max(200),
    nis: NisScheduleSchema,
    healthSurcharge: HealthSurchargeScheduleSchema,
    paye: PayeScheduleSchema,
    sources: z.array(RateTableSourceSchema).min(1),
    bundled: z.boolean(),
    createdAt: IsoDateTime,
  })
  .superRefine((t, ctx) => {
    if (t.effectiveTo && t.effectiveTo < t.effectiveFrom) {
      ctx.addIssue({ code: 'custom', path: ['effectiveTo'], message: 'effectiveTo cannot precede effectiveFrom' });
    }
  });
export type RateTable = z.infer<typeof RateTableSchema>;

// ---------- Payslip snapshot ----------

export const EarningLineSchema = z.strictObject({
  id: Id,
  code: z.string().min(1).max(50), // 'BASIC', 'ALLOW_TRAVEL', 'OVERTIME', 'BONUS', ...
  label: z.string().min(1).max(100),
  amountCents: Cents,
  treatment: AllowanceTreatmentSchema,
});
export type EarningLine = z.infer<typeof EarningLineSchema>;

// Voluntary / other take-home deductions (post-tax cash deductions).
// Statutory deductions are displayed from `statutory` below, not from this array.
export const DeductionLineSchema = z.strictObject({
  id: Id,
  code: z.string().min(1).max(50),
  label: z.string().min(1).max(100),
  amountCents: Cents,
  category: z.enum(['voluntary', 'other']),
});
export type DeductionLine = z.infer<typeof DeductionLineSchema>;

// NIS is snapshotted per counted Monday: age transitions can make some weeks standard
// and other weeks Class Z, and Class Z's employer-only weekly amount varies by earnings class.
export const NisWeekResultSchema = z.strictObject({
  monday: IsoDate,
  classCode: z.string().min(1).max(8), // earnings class 'I'..'XVI' used to price this week
  status: z.enum(['standard', 'class_z']),
  assumedWeeklyEarningsCents: Cents,
  employeeCents: Cents, // 0 when status === 'class_z'
  employerCents: Cents, // employerWeeklyCents or classZEmployerWeeklyCents
  totalCents: Cents, // employeeCents + employerCents
});
export type NisWeekResult = z.infer<typeof NisWeekResultSchema>;

const NisTotalsShape = {
  contributionWeeks: WeekCount,
  weeks: z.array(NisWeekResultSchema).max(5), // one entry per counted NIS Monday, sorted by monday
  employeeTotalCents: Cents,
  employerTotalCents: Cents,
};

// Discriminated result: either NIS is contributed per counted Monday, or no NIS class
// applies (e.g. below the Class I floor) and all NIS totals/weeks are zero.
export const NisResultSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('contributing'),
    classCode: z.string().min(1).max(8), // month's earnings class 'I'..'XVI' (prices both standard and Class Z weeks)
    assumedWeeklyEarningsCents: Cents,
    ...NisTotalsShape,
  }),
  z.strictObject({
    kind: z.literal('none'),
    reason: z.enum(['below_class_i_floor', 'not_insurable']),
    ...NisTotalsShape,
  }),
]);
export type NisResult = z.infer<typeof NisResultSchema>;

export const HealthSurchargeResultSchema = z.strictObject({
  tier: z.enum(['lower', 'higher', 'exempt']),
  weeklyRateCents: Cents,
  weeksCharged: z.number().int().min(0).max(5), // 0 when exempt
  chargeableMondays: z.array(IsoDate).max(5), // sorted subset of mondayDates actually charged
  totalCents: Cents,
  exemptionReason: z.string().max(200).optional(),
});
export type HealthSurchargeResult = z.infer<typeof HealthSurchargeResultSchema>;

export const PayeBandResultSchema = z.strictObject({
  bandLabel: z.string().min(1).max(100),
  rateBps: Bps,
  taxableInBandCents: Cents,
  taxCents: Cents,
});
export type PayeBandResult = z.infer<typeof PayeBandResultSchema>;

export const PayeResultSchema = z.strictObject({
  method: z.enum(['annualized_monthly', 'cumulative_monthly']),
  taxableGrossAnnualCents: Cents,
  personalAllowanceCents: Cents,
  nisDeductibleCents: Cents, // amount actually allowed for the period
  approvedPensionAnnuityCents: Cents,
  pensionNisCapApplied: z.boolean(),
  otherTd1ReliefsCents: Cents,
  chargeableIncomeAnnualCents: Cents,
  bands: z.array(PayeBandResultSchema).max(10),
  annualTaxCents: Cents,
  payeForPeriodCents: Cents,
});
export type PayeResult = z.infer<typeof PayeResultSchema>;

export const StatutoryResultSchema = z.strictObject({
  nis: NisResultSchema,
  healthSurcharge: HealthSurchargeResultSchema,
  paye: PayeResultSchema,
});
export type StatutoryResult = z.infer<typeof StatutoryResultSchema>;

export const PayslipTotalsSchema = z.strictObject({
  grossCents: Cents,
  taxableGrossCents: Cents,
  nisInsurableEarningsCents: Cents,
  healthSurchargeEmolumentsCents: Cents,
  employeeStatutoryCents: Cents,
  voluntaryDeductionsCents: Cents,
  totalEmployeeDeductionsCents: Cents,
  netPayCents: Cents, // schema rejects negative net pay; block at generation
  employerNisCents: Cents,
  totalEmployerCostCents: Cents,
});
export type PayslipTotals = z.infer<typeof PayslipTotalsSchema>;

export const YtdSnapshotSchema = z.strictObject({
  taxYear: TaxYear,
  throughMonth: Month,
  grossCents: Cents,
  taxableGrossCents: Cents,
  nisEmployeeCents: Cents,
  nisEmployerCents: Cents,
  healthSurchargeCents: Cents,
  payeCents: Cents,
  voluntaryDeductionsCents: Cents,
  netPayCents: Cents,
});
export type YtdSnapshot = z.infer<typeof YtdSnapshotSchema>;
export type YtdTotals = Omit<YtdSnapshot, 'taxYear' | 'throughMonth'>;

export const EmployerSnapshotSchema = z.strictObject({
  legalName: z.string().min(1),
  tradeName: z.string().optional(),
  address: z.string().min(1),
  phone: z.string().optional(),
  email: z.string().optional(),
  birFileNumber: z.string().min(1),
  payeAccountNumber: z.string().optional(),
  nisEmployerRegistrationNumber: z.string().min(1),
  // Reference into immutable brandAssets; reprints resolve the historical logo.
  logoAssetId: Id.nullable(),
});
export type EmployerSnapshot = z.infer<typeof EmployerSnapshotSchema>;

export const EmployeeSnapshotSchema = z.strictObject({
  employeeId: Id,
  employeeNumber: z.string().min(1),
  fullName: z.string().min(1),
  jobTitle: z.string().optional(),
  department: z.string().optional(),
  nisNumber: z.string().min(1),
  birNumber: z.string().min(1),
  dateOfBirth: IsoDate, // preserved so age-based exemptions on a historical slip remain auditable
  payFrequency: PayFrequencySchema,
  startDate: IsoDate,
  bankName: z.string().optional(),
  bankAccountLast4: z.string().regex(/^\d{4}$/).optional(),
});
export type EmployeeSnapshot = z.infer<typeof EmployeeSnapshotSchema>;

export const CalculationStepSchema = z.strictObject({
  label: z.string().min(1).max(100),
  detail: z.string().min(1).max(500),
  resultCents: Cents.optional(),
});
export type CalculationStep = z.infer<typeof CalculationStepSchema>;

const sumCents = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);
const isMonday = (d: string): boolean => new Date(`${d}T00:00:00.000Z`).getUTCDay() === 1;

export const PayslipSchema = z
  .strictObject({
    id: Id, // must equal makePayslipId(employeeId, taxYear, month)
    snapshotVersion: z.literal(1),
    engineVersion: z.string().min(1).max(50),
    employeeId: Id,
    taxYear: TaxYear,
    month: Month,
    periodStart: IsoDate,
    periodEnd: IsoDate,
    payDate: IsoDate,
    mondayDates: z.array(IsoDate).min(4).max(5), // all Mondays in the pay month (4-5), sorted
    contributionWeeks: WeekCount, // NIS weeks actually counted (0-5; normally 4-5 for a full-month employee)
    batchId: Id, // groups a bulk generation for undo
    rateTableId: Id,
    rateTable: RateTableSchema, // full snapshot, not a live reference
    employer: EmployerSnapshotSchema,
    employee: EmployeeSnapshotSchema,
    earnings: z.array(EarningLineSchema).min(1).max(50),
    deductions: z.array(DeductionLineSchema).max(50),
    statutory: StatutoryResultSchema,
    totals: PayslipTotalsSchema,
    ytd: YtdSnapshotSchema, // YTD-at-issue, not a live query result
    calculationTrace: z.array(CalculationStepSchema).max(100),
    generatedAt: IsoDateTime,
  })
  .superRefine((p, ctx) => {
    const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message });
    const ym = `${p.taxYear}-${pad2(p.month)}`;

    if (p.id !== makePayslipId(p.employeeId, p.taxYear, p.month)) {
      issue(['id'], 'id must equal makePayslipId(employeeId, taxYear, month)');
    }
    if (p.periodStart.slice(0, 7) !== ym || p.periodEnd.slice(0, 7) !== ym || p.periodEnd < p.periodStart) {
      issue(['periodStart'], 'pay period must be inside the payslip month');
    }
    const mondayOk = p.mondayDates.every((d, i) => {
      const sortedUnique = i === 0 || d > p.mondayDates[i - 1];
      return (
        d.slice(0, 7) === ym &&
        d >= p.periodStart &&
        d <= p.periodEnd &&
        sortedUnique &&
        isMonday(d)
      );
    });
    if (!mondayOk) issue(['mondayDates'], 'must be sorted unique Mondays within the pay period');

    if (p.employee.employeeId !== p.employeeId || p.employee.employeeNumber.length === 0) {
      issue(['employee'], 'employee snapshot does not match employeeId');
    }
    if (p.rateTableId !== p.rateTable.id || p.rateTable.taxYear !== p.taxYear) {
      issue(['rateTable'], 'rate table snapshot mismatch');
    }
    if (p.ytd.taxYear !== p.taxYear || p.ytd.throughMonth !== p.month) {
      issue(['ytd'], 'YTD snapshot must be for the payslip tax year and month');
    }
    if (p.statutory.nis.contributionWeeks !== p.contributionWeeks) {
      issue(['statutory.nis.contributionWeeks'], 'NIS weeks must equal contributionWeeks');
    }
    const nisWeekDatesOk =
      p.statutory.nis.weeks.length === p.statutory.nis.contributionWeeks &&
      p.statutory.nis.weeks.every((w, i) => p.mondayDates.includes(w.monday) && (i === 0 || w.monday > p.statutory.nis.weeks[i - 1].monday));
    if (!nisWeekDatesOk) {
      issue(['statutory.nis.weeks'], 'must be sorted unique Mondays from mondayDates, one per contribution week');
    }

    // Totals must be derived exactly from lines/statutory figures.
    const gross = sumCents(p.earnings.map((e) => e.amountCents));
    const taxable = sumCents(p.earnings.filter((e) => e.treatment.taxableForPaye).map((e) => e.amountCents));
    const insurable = sumCents(p.earnings.filter((e) => e.treatment.insurableForNis).map((e) => e.amountCents));
    const hsEmoluments = sumCents(
      p.earnings.filter((e) => e.treatment.includedInHealthSurcharge).map((e) => e.amountCents),
    );

    const nis = p.statutory.nis;
    const hs = p.statutory.healthSurcharge;
    const paye = p.statutory.paye;
    const voluntary = sumCents(p.deductions.map((d) => d.amountCents));
    const employeeStatutory = nis.employeeTotalCents + hs.totalCents + paye.payeForPeriodCents;

    // NIS is either "contributing" (validated per counted Monday against the snapshotted
    // rate table, including Class Z weeks) or "none" (below Class I floor / not insurable).
    if (nis.kind === 'contributing') {
      const nisRow = p.rateTable.nis.classes.find((c) => c.classCode === nis.classCode);
      if (!nisRow || nis.assumedWeeklyEarningsCents !== nisRow.assumedWeeklyEarningsCents) {
        issue(['statutory.nis.classCode'], 'NIS class/assumed earnings does not match the snapshotted rate table');
      }
      nis.weeks.forEach((w, index) => {
        if (!nisRow || w.classCode !== nis.classCode || w.assumedWeeklyEarningsCents !== nisRow.assumedWeeklyEarningsCents) {
          issue(['statutory.nis.weeks', index], 'NIS week class/assumed earnings mismatch');
          return;
        }
        const expectedEmployee = w.status === 'standard' ? nisRow.employeeWeeklyCents : 0;
        const expectedEmployer = w.status === 'standard' ? nisRow.employerWeeklyCents : nisRow.classZEmployerWeeklyCents;
        if (w.employeeCents !== expectedEmployee || w.employerCents !== expectedEmployer) {
          issue(['statutory.nis.weeks', index], 'NIS week amount does not match the snapshotted rate table');
        }
        if (w.totalCents !== w.employeeCents + w.employerCents) {
          issue(['statutory.nis.weeks', index], 'NIS week total mismatch');
        }
      });
      if (nis.employeeTotalCents !== sumCents(nis.weeks.map((w) => w.employeeCents))) {
        issue(['statutory.nis.employeeTotalCents'], 'must equal sum of weekly employee amounts');
      }
      if (nis.employerTotalCents !== sumCents(nis.weeks.map((w) => w.employerCents))) {
        issue(['statutory.nis.employerTotalCents'], 'must equal sum of weekly employer amounts');
      }
    } else if (
      nis.contributionWeeks !== 0 ||
      nis.weeks.length !== 0 ||
      nis.employeeTotalCents !== 0 ||
      nis.employerTotalCents !== 0
    ) {
      issue(['statutory.nis'], 'kind "none" requires zero weeks and zero totals');
    }

    // Health Surcharge chargeable Mondays are a subset of the month's Mondays; zero weeks => exempt.
    const hsMondaysOk =
      hs.chargeableMondays.length === hs.weeksCharged &&
      hs.chargeableMondays.every((d, i) => p.mondayDates.includes(d) && (i === 0 || d > hs.chargeableMondays[i - 1]));
    if (!hsMondaysOk) {
      issue(['statutory.healthSurcharge.chargeableMondays'], 'must be a sorted unique subset of mondayDates, matching weeksCharged');
    }
    if (hs.totalCents !== hs.weeklyRateCents * hs.weeksCharged) {
      issue(['statutory.healthSurcharge.totalCents'], 'weekly rate x chargeable weeks mismatch');
    }
    if (hs.weeksCharged === 0) {
      if (hs.tier !== 'exempt' || hs.weeklyRateCents !== 0) {
        issue(['statutory.healthSurcharge'], 'zero chargeable weeks require tier "exempt" and weeklyRateCents 0');
      }
    } else {
      const expectedHsRate =
        hs.tier === 'lower'
          ? p.rateTable.healthSurcharge.lowerTierWeeklyRateCents
          : hs.tier === 'higher'
            ? p.rateTable.healthSurcharge.higherTierWeeklyRateCents
            : null;
      if (expectedHsRate === null || hs.weeklyRateCents !== expectedHsRate) {
        issue(['statutory.healthSurcharge.weeklyRateCents'], 'weekly rate does not match tier / snapshotted rate table');
      }
    }

    if (sumCents(paye.bands.map((b) => b.taxCents)) !== paye.annualTaxCents)
      issue(['statutory.paye.bands'], 'band tax must sum to annualTaxCents');

    if (p.totals.grossCents !== gross) issue(['totals.grossCents'], 'must equal sum of earnings');
    if (p.totals.taxableGrossCents !== taxable) issue(['totals.taxableGrossCents'], 'taxable earnings mismatch');
    if (p.totals.nisInsurableEarningsCents !== insurable)
      issue(['totals.nisInsurableEarningsCents'], 'insurable earnings mismatch');
    if (p.totals.healthSurchargeEmolumentsCents !== hsEmoluments)
      issue(['totals.healthSurchargeEmolumentsCents'], 'health surcharge emoluments mismatch');
    if (p.totals.employeeStatutoryCents !== employeeStatutory)
      issue(['totals.employeeStatutoryCents'], 'statutory total mismatch');
    if (p.totals.voluntaryDeductionsCents !== voluntary)
      issue(['totals.voluntaryDeductionsCents'], 'other deductions mismatch');
    if (p.totals.totalEmployeeDeductionsCents !== employeeStatutory + voluntary)
      issue(['totals.totalEmployeeDeductionsCents'], 'deductions total mismatch');
    if (p.totals.netPayCents !== gross - employeeStatutory - voluntary)
      issue(['totals.netPayCents'], 'net pay mismatch');
    if (p.totals.employerNisCents !== nis.employerTotalCents)
      issue(['totals.employerNisCents'], 'employer NIS mismatch');
    if (p.totals.totalEmployerCostCents !== gross + nis.employerTotalCents)
      issue(['totals.totalEmployerCostCents'], 'employer cost mismatch');
  });
export type Payslip = z.infer<typeof PayslipSchema>;

// ---------- Settings and audit log ----------

export const AppSettingsSchema = z.strictObject({
  id: z.literal('default'),
  locale: z.literal('en-TT'),
  currency: z.literal('TTD'),
  theme: z.enum(['system', 'light', 'dark']),
  onboardingComplete: z.boolean(),
  lastBackupAt: IsoDateTime.nullable(),
  updatedAt: IsoDateTime,
});
export type AppSettings = z.infer<typeof AppSettingsSchema>;

export interface AuditEntry {
  id: number;
  at: z.infer<typeof IsoDateTime>;
  action:
    | 'generate_batch'
    | 'undo_batch'
    | 'delete_payslips'
    | 'backup_replace'
    | 'backup_merge'
    | 'rate_table_seed';
  entity: string;
  entityId?: string;
  batchId?: string;
  detail?: string;
}
```

### 3.4 Why the payslip snapshot is shaped this way

- **Immutable historical truth.** Reprinting a 2026 payslip after the 2027 NIBTT table takes effect must reproduce the original numbers and table. Embedding `rateTable` (not just `rateTableId`) makes the snapshot self-contained even if rate tables are later migrated or the backup is inspected on its own.
- **Employer/employee details at issue time.** Name changes, address changes, a new logo, a title promotion, or a bank switch must not alter an already-issued payslip. `employer` and `employee` snapshots capture exactly what was printed. The logo is the one exception handled by reference: `logoAssetId` points to an immutable asset row, so reprints show the logo version in force when the payslip was issued without duplicating bytes.
- **Statutory vs voluntary deductions.** Statutory results are structured (`nis`, `healthSurcharge`, `paye`), and voluntary/other take-home deductions are itemized in `deductions`. The renderer can build the standard "Statutory Deductions" section from `statutory` and "Other Deductions" from `deductions` without parsing free-text labels.
- **Per-Monday NIS and Health Surcharge detail.** `mondayDates` lists all Mondays in the pay month (4–5), while `contributionWeeks` is the number of NIS weeks actually counted. NIS is stored as one entry per counted week (`nis.weeks[]`) with its earnings class, `standard` vs `class_z` status, and amounts; Class Z's employer-only weekly amount varies by earnings class, so a single "weekly amount × weeks" for the month would be wrong for mid-month 16th/65th birthdays or a 60–64 retirement-benefit earner. `nis.kind === 'none'` represents below-Class-I-floor / uninsurable employees with zero weeks and zero totals. `healthSurcharge.chargeableMondays` records the exact subset of the month's Mondays charged, so a mid-month 60th/16th birthday is reproducible. `classCode` is always the month's earnings class `I–XVI`; Class Z status sits on each week (`status: 'class_z'`), and the summary `nis.classCode` plus `weeks` is enough to render both a one-line full-month summary and a split-month breakdown.
- **Calculation transparency.** `calculationTrace` stores human-readable derivation steps (for example, per-Monday NIS class/status lookup, HS chargeable Mondays × weekly rate, PAYE annualization/cap steps). The UI can show the "why is this amount X?" drawer from the stored snapshot, not by re-running a changed engine.
- **Engine version.** `engineVersion` makes it possible to tell which calculation engine produced a historical slip if a bug fix ships later.
- **Drafts are ephemeral.** Per-run tweaks (overtime, bonus, one-off deduction, allowance amount) stay in form state / engine input and are persisted only when the finished payslip line items are issued. There is no mutable "draft payslip" table that could drift from issued history.
- **Validation duplicates business rules at rest.** Backup import re-checks that totals equal sums, `nis.weeks[]` is a sorted subset of `mondayDates` matching `contributionWeeks` with per-week amounts matching the snapshotted rate table, `healthSurcharge.chargeableMondays` is a sorted subset of `mondayDates`, and every `mondayDates` entry is a Monday in the period. This catches truncated/corrupted backups and bugs before they become data.
- **Net pay cannot be negative.** `Cents` is non-negative, so `netPayCents` must be ≥ 0. The generation flow must block issuing a payslip whose deductions exceed earnings, show a clear validation error, and let the user correct the inputs. (If negative adjustments are ever needed, introduce signed amount schemas and a new `snapshotVersion` deliberately — do not quietly relax this invariant.)

### 3.5 Seeding defaults and bootstrap

```ts
// src/db/bootstrap.ts
import { db } from './db';
import { AppSettingsSchema, RateTableSchema, type RateTable } from './schema';
import { RATE_TABLES } from '../data/statutory';

export async function bootstrapDatabase(): Promise<void> {
  // Applies Dexie/IndexedDB version upgrades atomically before any query.
  await db.open();
  await seedBundledRateTables(RATE_TABLES);
  await ensureDefaultSettings();
}

export async function seedBundledRateTables(tables: readonly RateTable[]): Promise<void> {
  await db.transaction('rw', db.rateTables, async () => {
    for (const input of tables) {
      const table = RateTableSchema.parse(input);
      const existing = await db.rateTables.get(table.id);
      if (existing) continue; // immutable: never overwrite a stored revision
      await db.rateTables.add(table);
    }
  });
}

export async function ensureDefaultSettings(): Promise<void> {
  await db.transaction('rw', db.settings, async () => {
    if (await db.settings.get('default')) return;
    const settings = AppSettingsSchema.parse({
      id: 'default',
      locale: 'en-TT',
      currency: 'TTD',
      theme: 'system',
      onboardingComplete: false,
      lastBackupAt: null,
      updatedAt: new Date().toISOString(),
    });
    await db.settings.add(settings);
  });
}
```

`companyProfile` has no placeholder row: it is `null` until onboarding saves a validated `CompanyProfileSchema`; payslip generation and logo upload refuse to proceed without it. Call `bootstrapDatabase()` once before mounting React; if it rejects, render a blocking error screen (do not let components query a half-initialized database).

---

## 4. T&T tax year and YTD aggregation

### 4.1 Tax year = calendar year

For Trinidad & Tobago employment income, the tax year (year of income) is the **calendar year, 1 January–31 December**. PwC's T&T tax administration summary states "The tax year corresponds to the calendar year", and the IRD PAYE Annual Return covers "the income and taxes paid in the preceding calendar year" ([PwC T&T Individual — Tax administration](https://taxsummaries.pwc.com/trinidad-and-tobago/individual/tax-administration), [IRD — PAYE Annual Return](https://www.ird.gov.tt/paye/annualreturn)). Therefore:

- `taxYear` on a payslip is always the calendar year of the pay month (`taxYear = year`); the Zod schema enforces the period dates are in that year/month.
- A **tax-year YTD** resets at 1 January. January 2027's YTD includes only January 2027; it does **not** continue 2026 totals.
- A **cumulative/lifetime total since hire** is a different report: it sums across multiple `taxYear` groups. It must **never** be fed into a PAYE, NIS or Health Surcharge annual calculation as if it were one tax year's YTD.
- There is no April–March fiscal year to handle for employee PAYE. Do not introduce a "fiscal year" concept into payslip queries.

### 4.2 YTD helper types and queries

`YtdTotals` is derived from the payslip `totals`/`statutory` blocks, not from `payslip.ytd`. That distinction matters after deletions or backfills: `payslip.ytd` is a historical "as issued" snapshot; live YTD is computed by summing the payslips that currently exist.

```ts
// src/db/queries/ytd.ts
import { db } from '../db';
import type { Payslip, YtdSnapshot, YtdTotals } from '../schema';

export const EMPTY_YTD: YtdTotals = {
  grossCents: 0,
  taxableGrossCents: 0,
  nisEmployeeCents: 0,
  nisEmployerCents: 0,
  healthSurchargeCents: 0,
  payeCents: 0,
  voluntaryDeductionsCents: 0,
  netPayCents: 0,
};

export function ytdFromPayslips(slips: readonly Payslip[]): YtdTotals {
  return slips.reduce<YtdTotals>(
    (acc, s) => ({
      grossCents: acc.grossCents + s.totals.grossCents,
      taxableGrossCents: acc.taxableGrossCents + s.totals.taxableGrossCents,
      nisEmployeeCents: acc.nisEmployeeCents + s.statutory.nis.employeeTotalCents,
      nisEmployerCents: acc.nisEmployerCents + s.statutory.nis.employerTotalCents,
      healthSurchargeCents: acc.healthSurchargeCents + s.statutory.healthSurcharge.totalCents,
      payeCents: acc.payeCents + s.statutory.paye.payeForPeriodCents,
      voluntaryDeductionsCents: acc.voluntaryDeductionsCents + s.totals.voluntaryDeductionsCents,
      netPayCents: acc.netPayCents + s.totals.netPayCents,
    }),
    EMPTY_YTD,
  );
}

/** Whole tax year (Jan-Dec), using the [employeeId+taxYear] index. */
export async function getYtdForTaxYear(employeeId: string, taxYear: number): Promise<YtdTotals> {
  const slips = await db.payslips
    .where('[employeeId+taxYear]')
    .equals([employeeId, taxYear])
    .toArray();
  return ytdFromPayslips(slips);
}

/** Tax-year YTD through a selected month, using the unique [employeeId+taxYear+month] index. */
export async function getYtdThroughMonth(
  employeeId: string,
  taxYear: number,
  throughMonth: number,
): Promise<YtdTotals> {
  if (throughMonth < 1) return EMPTY_YTD; // January has no prior months
  const slips = await db.payslips
    .where('[employeeId+taxYear+month]')
    .between([employeeId, taxYear, 1], [employeeId, taxYear, throughMonth], true, true)
    .toArray();
  return ytdFromPayslips(slips);
}

/** Cumulative since hire: group by taxYear, never blend years into a single statutory YTD. */
export async function getTotalsByTaxYear(employeeId: string): Promise<Map<number, YtdTotals>> {
  const slips = await db.payslips.where('employeeId').equals(employeeId).toArray();
  slips.sort((a, b) => a.taxYear - b.taxYear || a.month - b.month);

  const byYear = new Map<number, Payslip[]>();
  for (const slip of slips) {
    const list = byYear.get(slip.taxYear) ?? [];
    list.push(slip);
    byYear.set(slip.taxYear, list);
  }
  return new Map([...byYear.entries()].map(([year, list]) => [year, ytdFromPayslips(list)]));
}

export async function getLifetimeTotals(employeeId: string): Promise<YtdTotals> {
  const byYear = await getTotalsByTaxYear(employeeId);
  const total = { ...EMPTY_YTD };
  for (const ytd of byYear.values()) {
    for (const key of Object.keys(total) as (keyof YtdTotals)[]) total[key] += ytd[key];
  }
  return total;
}
```

**How the compound indexes work**

| Query | Index used | Why it is fast |
|---|---|---|
| One employee's whole tax year | `[employeeId+taxYear]` | Equality on the full compound key; Dexie can use `getAll()` internally for simple ranges/equalities ([Dexie performance notes](https://dexie.org/docs/WhereClause/WhereClause.between())) |
| One employee's YTD through month M | `[employeeId+taxYear+month]` | Fixed `employeeId` + `taxYear`, numeric range on month `1..M`. Index order is `(employeeId, taxYear, month)`, so all rows are contiguous. |
| One employee's exact month (duplicate guard) | `&[employeeId+taxYear+month]` | Equality on the exact compound key; unique constraint enforces one payslip per employee-month. |
| All employees for a month (register/CSV) | `[taxYear+month]` | Leading `taxYear` + `month` range; retrieves only that month. |
| All payslips for an employee (lifetime) | `employeeId` (also first part of the YTD indexes) | Equality on `employeeId`. |
| Undo a generated batch | `batchId` | Equality; gets primary keys to delete. |
| Recent history | `generatedAt` | Ordered scan. |

`where(...).between(lower, upper, includeLower, includeUpper)` includes both endpoints by default only for lower; the code passes `true, true` to include both month `1` and month `M` ([WhereClause.between()](<https://dexie.org/docs/WhereClause/WhereClause.between()>)). Because `month` is a number (not a zero-padded string), range comparisons are numeric. IndexedDB compound keys compare lexicographically by component; all components here are valid keys ([MDN IndexedDB key characteristics](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Basic_Terminology)).

Because T&T's tax year is the calendar year, `taxYear` **is** the year; there is no separate `year` property. The `[taxYear+month]` index is therefore the `[year+month]` index requested for monthly registers, and `taxYear === periodStart` year is enforced by the payslip schema. Keeping one canonical field avoids the classic bug where `year` and `taxYear` disagree at a boundary.

**Year-boundary example**

- Employee E has payslips for Jan–Dec 2026 and Jan 2027.
- `getYtdForTaxYear(E, 2027)` → Jan 2027 only.
- `getYtdForTaxYear(E, 2026)` → Jan–Dec 2026.
- `getTotalsByTaxYear(E)` → two map entries: `2026` and `2027`, each with its own sums.
- `getLifetimeTotals(E)` → sum of both years, for "total paid since hire" displays/CSV, not for statutory recalculations.
- A rolling 12-month figure (e.g., Feb 2026–Jan 2027) is **not** a tax-year YTD. If a report needs it, query by `periodStart`/`[taxYear+month]` over the explicit month list and label it clearly as a rolling total.

### 4.3 YTD-at-issue vs live YTD

When generating a payslip, compute `priorYtd` from existing payslips for the same employee and tax year through the previous month, then add the new payslip's totals and store the result in `payslip.ytd`. This is the YTD figure printed on the payslip and is **never updated afterward**.

For screens and CSV summaries, always use `getYtdForTaxYear`/`getYtdThroughMonth` (live sums of currently stored payslips). If a payslip is deleted or a month is backfilled, existing later payslips' `ytd` snapshots intentionally remain as issued. The UI should label the two accordingly:

- **"YTD on this payslip (as issued)"** — from `payslip.ytd`.
- **"Current YTD"** — from live queries; updates automatically via `useLiveQuery`.

This also means **order of generation matters for the snapshot**: generate months chronologically where possible. If the user backfills or deletes an earlier month, warn that later payslips' `ytd` snapshots are historical artifacts and do not change; "Current YTD" will reflect the change. Do not silently rewrite later payslips — that would break immutability and the audit trail.

### 4.4 React hook

```ts
// src/db/queries/useYtd.ts
import { useLiveQuery } from 'dexie-react-hooks';
import { getYtdThroughMonth, getYtdForTaxYear } from './ytd';

export function useYtdThroughMonth(employeeId: string | undefined, taxYear: number, throughMonth: number) {
  return useLiveQuery(
    () => (employeeId ? getYtdThroughMonth(employeeId, taxYear, throughMonth) : undefined),
    [employeeId, taxYear, throughMonth],
  );
}

export function useYtdForTaxYear(employeeId: string | undefined, taxYear: number) {
  return useLiveQuery(
    () => (employeeId ? getYtdForTaxYear(employeeId, taxYear) : undefined),
    [employeeId, taxYear],
  );
}
```

`useLiveQuery` returns `undefined` while loading; render skeletons, not zeros, to avoid flashing `TT$ 0.00`. Queries are reactive to all writes through Dexie, including backup restore and batch undo ([dexie-react-hooks](https://dexie.org/docs/libs/dexie-react-hooks), [Dexie + React tutorial](https://dexie.org/docs/Tutorial/React)).

---

## 5. Rate-table seeding and versioning

### 5.1 Bundled seed modules

Each tax year's statutory data lives in its own pure data module, generated/maintained from the authoritative Track 1/3/4 findings. The architecture does not hard-code numbers in components:

```ts
// src/data/statutory/2026.ts (illustrative shell; populate values from Tracks 1, 3, 4)
import { RateTableSchema, type RateTable } from '../../db/schema';

export const RATE_TABLE_2026: RateTable = RateTableSchema.parse({
  id: 'nis-hs-paye-2026-r1',
  taxYear: 2026,
  revision: 1,
  effectiveFrom: '2026-01-05', // first Monday of the 2026 NIBTT schedule
  // effectiveTo omitted or set from the next schedule's effective date
  label: 'NIBTT/IRD schedules effective 5 January 2026',
  nis: NIBTT_2026_NIS,             // exact I-XVI rows (including each class's Class Z weekly amount) from Track 1
  healthSurcharge: IRD_2026_HS,    // rates/thresholds/exemptions from Track 3
  paye: IRD_2026_PAYE,             // allowance, brackets, NIS/pension cap from Tracks 4-5
  sources: [
    { title: 'NIBTT contribution rates', url: 'https://www.nibtt.net/', retrievedAt: '2026-12-23' },
    { title: 'IRD PAYE', url: 'https://www.ird.gov.tt/PAYE', retrievedAt: '2026-12-23' },
  ],
  bundled: true,
  createdAt: '2026-12-23T00:00:00.000Z',
});
```

```ts
// src/data/statutory/index.ts
import { RATE_TABLE_2026 } from './2026';
import { RATE_TABLE_2027 } from './2027';
export const RATE_TABLES = [RATE_TABLE_2026, RATE_TABLE_2027] as const;
```

### 5.2 Selecting the table for a pay month

**Subtlety — effective date vs month start.** NIBTT's 2026 table takes effect Monday 5 January 2026, and the 2027 table is scheduled for Monday 4 January 2027. A January monthly pay period starts on 1 January, *before* the effective date. Do **not** select the rate table with `effectiveFrom <= periodStart` (1 January) — that would find no table, or the previous year's table. Select by `taxYear` and the contribution Mondays, using `periodEnd`/last Monday as the upper bound:

```ts
// src/db/repositories/rateTables.ts
import Dexie from 'dexie';
import { db } from '../db';
import { pad2, type RateTable } from '../schema';

/** Pure helper: all Mondays in a calendar month, as YYYY-MM-DD (UTC-safe). */
export function mondayDatesInMonth(year: number, month: number): string[] {
  const dates: string[] = [];
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate(); // day 0 of next month
  for (let day = 1; day <= lastDay; day++) {
    const d = new Date(Date.UTC(year, month - 1, day));
    if (d.getUTCDay() === 1) dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

/**
 * Pick the latest revision for the employee's tax year that covers all contribution
 * Mondays. Throws if no table covers the month (e.g., 2028 before rates are added)
 * or if a future mid-month rate change would require splitting one payslip across
 * two tables (out of scope for monthly v1).
 */
export async function getRateTableForMonth(
  year: number,
  month: number,
  mondayDates: readonly string[] = mondayDatesInMonth(year, month),
): Promise<RateTable> {
  if (mondayDates.length === 0) throw new Error(`No Mondays found for ${year}-${pad2(month)}.`);
  const firstMonday = mondayDates[0];
  const lastMonday = mondayDates[mondayDates.length - 1];

  const table = await db.rateTables
    .where('[taxYear+effectiveFrom+revision]')
    .between([year, Dexie.minKey, Dexie.minKey], [year, lastMonday, Dexie.maxKey], true, true)
    .last();

  if (!table) throw new Error(`No rate table configured for ${year}-${pad2(month)}.`);

  const coversFirst = table.effectiveFrom <= firstMonday;
  const coversLast = !table.effectiveTo || table.effectiveTo >= lastMonday;
  if (!coversFirst || !coversLast) {
    throw new Error(
      `Pay period ${year}-${pad2(month)} spans a rate-table change; split-month payroll is not supported in v1.`,
    );
  }
  return table;
}
```

`[taxYear+effectiveFrom+revision]` is ordered by year, then effective date, then revision. `.last()` returns the newest revision on or before the month's last Monday. The explicit `coversFirst` check prevents silently applying a mid-month table to Mondays that occurred under the previous table. When a 2028 table is not yet shipped, generation fails with a clear message rather than guessing rates.

### 5.3 Adding 2027 and future rate changes without mutating history

- The 2027 table ships as a second `RateTable` (`id: 'nis-hs-paye-2027-r1'`, `taxYear: 2027`, `effectiveFrom: '2027-01-04'`), populated from Track 1/SUMMARY. On startup after an app update, `seedBundledRateTables` sees it is missing and `add`s it. It never touches 2026 rows or existing payslips.
- **Correction to a bundled table:** if a bundled revision has already shipped or been used, do not edit its numbers under the same ID. Add a new revision (`nis-hs-paye-2026-r2`, `revision: 2`) with the same effective range and corrected values. New payslips pick the higher revision; historical payslips keep their embedded `r1` snapshot. If a correction is needed for an already-issued month, the user must explicitly delete/re-issue those payslips after review.
- **Never** implement a "rates updated" routine that runs `put()` over existing `rateTables` rows or walks `payslips` to recalculate them. Both are forbidden by design. The only writer for `rateTables` besides backup restore is `seedBundledRateTables` using `add` for missing IDs.
- **Idempotent seed:** same ID is skipped; different content with the same ID is a programming error (in development, log/assert that the bundled content matches the stored row). Release checklist: change `id` and `revision` together.
- **No table for a period:** fail generation with an actionable message ("No rate table for 2028-01. Update the app or add a rate table.") rather than falling back to the previous year's rates.
- **Backup semantics:** `rateTables` are exported with the backup, and merging never overwrites a local table with the same ID but different content (see §8).

---

## 6. Atomic transactions: generate, undo, delete, export CSV

### 6.1 Transaction rules for this codebase

- All multi-write operations run in one `db.transaction('rw', ...tables, async () => ...)`.
- **Do not `await` non-Dexie async work inside the transaction** (file reads, `fetch`, image decoding, `navigator.storage` calls, timers, user prompts). IndexedDB auto-commits when the transaction has no pending requests; awaiting foreign promises produces `TransactionInactiveError`/`PrematureCommitError` or premature commits ([Dexie transaction docs](<https://dexie.org/docs/Dexie/Dexie.transaction()>), [PrematureCommitError](https://dexie.org/docs/DexieErrors/Dexie.PrematureCommitError)). Prepare/validate/encode inputs first; then start the transaction containing only synchronous computation and Dexie operations.
- Do not swallow errors from `bulkAdd`/`bulkPut` inside a transaction. Catching them lets successful partial writes commit. Let the transaction promise reject, catch it outside, and rely on rollback. `bulkAdd` outside a transaction persists successful rows even if others fail — always wrap it ([bulkAdd docs](https://dexie.org/docs/Table/Table.bulkAdd())). 
- Reuse query helpers inside the transaction (as below): Dexie's zone routes their table calls through the active transaction automatically, which is why nested helper calls are atomic. If you call them outside any transaction, they run as normal requests.
- For the 6–7-table backup transactions use the array form `db.transaction('rw', [db.a, db.b, ...], fn)`; Dexie's rest-argument overloads are typed for up to five tables, while the array overload handles any number.

### 6.2 Generate payslips for a month (all active employees)

```ts
// src/db/repositories/payslips.ts
import { db } from '../db';
import {
  PayslipSchema,
  pad2,
  makePayslipId,
  newId,
  type Payslip,
  type YtdSnapshot,
  type YtdTotals,
} from '../schema';
import { getRateTableForMonth, mondayDatesInMonth } from './rateTables';
import { getYtdThroughMonth } from '../queries/ytd';
import { calculatePayslip } from '../../domain/payroll/engine';

// Engine contract (implemented in src/domain/payroll/engine.ts, pure + synchronous):
// calculatePayslip(input: {
//   employee: Employee; year: number; month: number; payDate: string;
//   mondayDates: string[]; rateTable: RateTable; priorYtd: YtdTotals;
//   batchId: string; generatedAt: string;
// }): Omit<Payslip, 'ytd'>
// The engine imports its input types from src/db/schema.ts; no other DB access.

function accumulateYtd(prior: YtdTotals, draft: Omit<Payslip, 'ytd'>): YtdTotals {
  return {
    grossCents: prior.grossCents + draft.totals.grossCents,
    taxableGrossCents: prior.taxableGrossCents + draft.totals.taxableGrossCents,
    nisEmployeeCents: prior.nisEmployeeCents + draft.statutory.nis.employeeTotalCents,
    nisEmployerCents: prior.nisEmployerCents + draft.statutory.nis.employerTotalCents,
    healthSurchargeCents: prior.healthSurchargeCents + draft.statutory.healthSurcharge.totalCents,
    payeCents: prior.payeCents + draft.statutory.paye.payeForPeriodCents,
    voluntaryDeductionsCents: prior.voluntaryDeductionsCents + draft.totals.voluntaryDeductionsCents,
    netPayCents: prior.netPayCents + draft.totals.netPayCents,
  };
}

export interface GenerateMonthInput {
  year: number;
  month: number;
  payDate: string; // YYYY-MM-DD
  employeeIds?: string[]; // optional subset; default = all active employees
  skipExisting?: boolean; // true = generate missing only; false = fail if any exist
}

export interface GenerateBatchResult {
  batchId: string;
  payslipIds: string[];
  skippedExistingEmployeeIds: string[];
}

export async function generatePayslipsForMonth(input: GenerateMonthInput): Promise<GenerateBatchResult> {
  if (!Number.isInteger(input.year) || !Number.isInteger(input.month) || input.month < 1 || input.month > 12) {
    throw new Error('Invalid pay month.');
  }

  // Pure/async prep that does NOT touch the database happens before the transaction.
  const mondayDates = mondayDatesInMonth(input.year, input.month);
  const batchId = newId();
  const generatedAt = new Date().toISOString();

  return db.transaction('rw', db.employees, db.rateTables, db.payslips, db.auditLog, async () => {
    const rateTable = await getRateTableForMonth(input.year, input.month, mondayDates);

    let employees = await db.employees.where('status').equals('active').sortBy('employeeNumber');
    if (input.employeeIds?.length) {
      const wanted = new Set(input.employeeIds);
      employees = employees.filter((e) => wanted.has(e.id));
    }
    if (employees.length === 0) throw new Error('No active employees selected.');

    // Existing slips for the month, via the [taxYear+month] index.
    const existing = await db.payslips
      .where('[taxYear+month]')
      .equals([input.year, input.month])
      .toArray();
    const existingByEmployee = new Map(existing.map((p) => [p.employeeId, p]));

    if (existing.length > 0 && !input.skipExisting) {
      const names = existing.map((p) => p.employee.fullName).join(', ');
      throw new Error(
        `Payslips already exist for ${input.year}-${pad2(input.month)} (${names}). ` +
          'Delete them first or choose "generate missing only".',
      );
    }

    const drafts: Payslip[] = [];
    const skippedExistingEmployeeIds: string[] = [];

    for (const employee of employees) {
      if (existingByEmployee.has(employee.id)) {
        skippedExistingEmployeeIds.push(employee.id);
        continue;
      }

      // YTD through the previous month in the same calendar tax year.
      // getYtdThroughMonth reuses the current transaction automatically.
      const priorYtd: YtdTotals = await getYtdThroughMonth(employee.id, input.year, input.month - 1);

      // calculatePayslip must be pure and synchronous; no fetches/timers inside.
      const draft = calculatePayslip({
        employee,
        year: input.year,
        month: input.month,
        payDate: input.payDate,
        mondayDates,
        rateTable,
        priorYtd,
        batchId,
        generatedAt,
      });

      const ytd: YtdSnapshot = {
        taxYear: input.year,
        throughMonth: input.month,
        ...accumulateYtd(priorYtd, draft),
      };

      // Validates the engine's output and all arithmetic invariants before persisting.
      drafts.push(PayslipSchema.parse({ ...draft, ytd }));
    }

    if (drafts.length === 0) {
      return { batchId, payslipIds: [], skippedExistingEmployeeIds };
    }

    // No .catch() here: if any add fails, the whole transaction (including all
    // earlier writes and the audit entry) rolls back.
    await db.payslips.bulkAdd(drafts);
    await db.auditLog.add({
      at: generatedAt,
      action: 'generate_batch',
      entity: 'payslip',
      batchId,
      detail: `Generated ${drafts.length} payslip(s) for ${input.year}-${pad2(input.month)}${
        skippedExistingEmployeeIds.length ? `; skipped ${skippedExistingEmployeeIds.length} existing` : ''
      }`,
    });

    return { batchId, payslipIds: drafts.map((p) => p.id), skippedExistingEmployeeIds };
  });
}
```

**Why this is safe**

- `PayslipSchema.parse` runs before any write; if one employee's engine output is invalid (negative net pay, totals mismatch, engine bug), the loop throws and nothing is written. Because the throw happens inside the transaction scope, any pending writes in that scope also abort.
- `bulkAdd` adds all slips with one call and no per-item `catch`; duplicate primary keys or unique index collisions abort the transaction. `add` (not `put`) guarantees a payslip cannot silently overwrite an existing one even if the pre-check is bypassed by a concurrent tab; the deterministic ID and `&[employeeId+taxYear+month]` index provide two layers of protection.
- **Pre-existing slips in the month:** if *any* employee already has a slip for the month and `skipExisting` is false, the operation fails before writing. If `skipExisting` is true, those employees are skipped and only missing slips are created. The returned `skippedExistingEmployeeIds` lets the UI explain exactly what happened.
- **Undo is scoped to `batchId`:** every slip created in this batch shares the batch ID, so a user can undo a mistaken batch without touching earlier months or manually generated slips. Audit history records the batch.
- **Backfilling / out-of-order generation:** `getYtdThroughMonth` sums only existing months up to `month - 1` in that tax year. If the user generates March before February, March's snapshot simply omits February (which did not exist at issue time). Warn in the UI; see §4.3.
- **Full-month scope in the generator:** every active employee is assumed employed for the whole month, so the engine counts all 4–5 calendar Mondays as NIS weeks. Track 2 partial-month policies (joiners/leavers, unpaid leave) leave the schema ready: `mondayDates` stays the month's Mondays while the engine's `contributionWeeks` / `nis.weeks` (and `healthSurcharge.chargeableMondays`) include only the weeks it counts. Do not enable partial-month generation until the engine returns that filtered detail.
- **Rate table is selected inside the transaction** and frozen into each slip. New tables seeded later cannot change this batch.

### 6.3 Undo a batch and delete individual payslips

```ts
// src/db/repositories/payslips.ts (continued)

/** Undo a just-generated batch. Returns the number of deleted payslips. */
export async function undoGenerationBatch(batchId: string): Promise<number> {
  return db.transaction('rw', db.payslips, db.auditLog, async () => {
    const ids = await db.payslips.where('batchId').equals(batchId).primaryKeys();
    if (ids.length === 0) return 0;

    await db.payslips.bulkDelete(ids);
    await db.auditLog.add({
      at: new Date().toISOString(),
      action: 'undo_batch',
      entity: 'payslip',
      batchId,
      detail: `Deleted ${ids.length} payslip(s)`,
    });
    return ids.length;
  });
}

/** Explicit delete of selected payslips (e.g. correction/re-issue). */
export async function deletePayslips(ids: readonly string[]): Promise<number> {
  if (ids.length === 0) return 0;
  return db.transaction('rw', db.payslips, db.auditLog, async () => {
    const existing = await db.payslips.bulkGet([...ids]);
    const found = existing.filter((p): p is Payslip => Boolean(p));
    if (found.length === 0) return 0;

    await db.payslips.bulkDelete(found.map((p) => p.id));
    await db.auditLog.add({
      at: new Date().toISOString(),
      action: 'delete_payslips',
      entity: 'payslip',
      detail: `Deleted ${found.map((p) => p.id).join(', ')}`.slice(0, 1000),
    });
    return found.length;
  });
}
```

**Deletion semantics and limitations**

- Deletion is a hard delete from `payslips`; `auditLog` retains the event. This is what makes "Undo last generation" a simple, reliable delete-by-`batchId`.
- **Do not** recalculate later payslips' `ytd`/`totals`. Live YTD queries update immediately; historical `ytd` stays as issued. If the deleted batch was already sent to employees or used for remittance, warn before deletion and suggest exporting/archiving first.
- **Employees are never hard-deleted while payslips exist.** In the employee repository, deleting an employee must first check `db.payslips.where('employeeId').equals(id).count()` inside a transaction and refuse if non-zero; set `status: 'terminated'`/`'inactive'` instead. This avoids orphaned history and keeps employee-number uniqueness meaningful.
- **Brand assets and rate tables are never deleted by normal UI.** Deleting an old logo asset would break reprints of historical payslips that reference its ID.

### 6.4 CSV export from immutable snapshots

```ts
// src/db/repositories/payslips.ts (continued)

const money = (cents: number): string => (cents / 100).toFixed(2);

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Payroll register CSV for one month, built from issued payslip snapshots only. */
export async function exportPayslipsCsv(taxYear: number, month: number): Promise<string> {
  const slips = await db.payslips
    .where('[taxYear+month]')
    .equals([taxYear, month])
    .toArray();

  // Use the snapshot identity, not the live employee table: the CSV must match
  // what was issued even if an employee was later renamed or moved department.
  slips.sort((a, b) => a.employee.employeeNumber.localeCompare(b.employee.employeeNumber));

  const header = [
    'Employee No',
    'Employee',
    'NIS No',
    'NIS Class',
    'Gross',
    'NIS Employee',
    'Health Surcharge',
    'PAYE',
    'Other Deductions',
    'Net Pay',
    'Employer NIS',
    'Contribution Weeks',
    'Pay Date',
  ];

  // Show Class Z/mixed status or "no NIS" without hiding the reason.
  const nisClassLabel = (p: Payslip): string => {
    const nis = p.statutory.nis;
    if (nis.kind === 'none') {
      return nis.reason === 'below_class_i_floor' ? 'None (below Class I floor)' : 'None (not insurable)';
    }
    const hasStandard = nis.weeks.some((w) => w.status === 'standard');
    const hasClassZ = nis.weeks.some((w) => w.status === 'class_z');
    if (hasClassZ && hasStandard) return `${nis.classCode} + Z`;
    if (hasClassZ) return `${nis.classCode} (Z)`;
    return nis.classCode;
  };

  const rows = slips.map((p) => [
    p.employee.employeeNumber,
    p.employee.fullName,
    p.employee.nisNumber,
    nisClassLabel(p),
    money(p.totals.grossCents),
    money(p.statutory.nis.employeeTotalCents),
    money(p.statutory.healthSurcharge.totalCents),
    money(p.statutory.paye.payeForPeriodCents),
    money(p.totals.voluntaryDeductionsCents),
    money(p.totals.netPayCents),
    money(p.statutory.nis.employerTotalCents),
    p.contributionWeeks,
    p.payDate,
  ]);

  // Leading BOM helps Excel open UTF-8 correctly (names may contain accented characters).
  return '\uFEFF' + [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
```

File saving (Tauri native Save-As dialog or browser Blob download) happens **after** the query returns, outside any transaction. Tauri file-system/dialog integration belongs to Track 12.

---

## 7. Logo storage, compression, and DataURL vs Blob

### 7.1 Why a separate `brandAssets` table?

If `companyProfile.logoDataUrl` were snapshotted into every payslip's `employer` block, a 100 KB logo would be duplicated once per payslip: 100 employees × 12 months × 10 years = 12,000 payslips → roughly **1.2 GB** of duplicate logo strings. Instead:

- `brandAssets` stores each compressed logo **once**, keyed by UUID, immutable.
- `companyProfile.logoAssetId` points at the current logo.
- `payslip.employer.logoAssetId` points at the logo in force when that payslip was issued.
- After a logo change, new payslips reference the new asset; old payslips still resolve the old asset for reprints. The `brandAssets` table is tiny (one row per logo version), and `dataUrl` is never indexed.

If the product insists on the simplest possible model for a single-user prototype, `logoDataUrl` could live directly on `companyProfile` for current rendering, but the payslip snapshot should still reference an immutable asset ID. The separate table is the clean version and is used throughout this report. For UI convenience, the company repository can return a resolved view without duplicating storage:

```ts
export type CompanyProfileView = CompanyProfile & { logo: BrandAsset | null };
// load: get('default') + (logoAssetId ? brandAssets.get(logoAssetId) : null)
```

### 7.2 DataURL vs Blob for the logo

| Aspect | DataURL string (recommended for this logo) | Binary `Blob` in IndexedDB |
|---|---|---|
| IndexedDB/Dexie support | Plain string; trivially stored and read | Natively supported by structured clone; Dexie stores/reads Blobs fine |
| Storage overhead | Base64 ~33% larger than binary; a 160 KB WebP is ~213 KB of base64 text | Compact binary-ish storage; no base64 overhead |
| JSON backup | Already serializable; Zod regex/max checks work directly | Must convert to/from base64 with FileReader/Blob; more import/export code |
| PDF rendering (Track 10) | Most PDF libraries accept data URLs/base64 directly; no async decode | Needs base64 conversion or array buffer for embedding |
| Browser/WebView consistency | Uniform string semantics; no Blob lifetime/revocation concerns | Historically more Safari/WKWebView IndexedDB edge cases (old WebKit Blob bugs); generally fine on modern engines |
| Large-data suitability | Bad for many MB strings; base64 expansion and memory cost. **Do not use for bulk files.** | Better for large binaries/images; store as Blob, never index |
| This app | Single/deduplicated logo asset capped at 160 KB: simple, portable, backup-friendly | Valid alternative, but forces conversion at backup/PDF boundaries for no meaningful saving at this size |

**Decision:** store the compressed logo as a **DataURL string** in `brandAssets.dataUrl` (WebP preferred, PNG fallback), capped at 160 KB / 250,000 data-URL characters. This keeps backups self-contained JSON and PDF embedding direct. Do not index `dataUrl`, and do not store uncompressed originals. Dexie/browser engines store Blobs fine ([Dexie API reference — storing binary data](https://dexie.org/docs/API-Reference)); if the asset catalog later grows to large images, switch to Blob values in a new Dexie version. There is no need for `Blob` for this single small logo.

### 7.3 Compression pipeline

Goals: bound memory/storage, rasterize SVG safely, fit a crisp payslip header, and reject anything that still exceeds the budget.

- Accepted input: PNG, JPEG, WebP, SVG; reject everything else. Input file ≤ **2 MB**.
- Rasterize to at most **512 px** on the longest side. 512 px is enough for a logo printed ~35–45 mm wide at 250–300 dpi (roughly 413–531 px).
- Prefer **WebP** (supports transparency, smaller than PNG); quality ladder `0.90 → 0.40`; downscale to 75% / 50% of the 512-fit size if still over budget.
- Fallback to **PNG** only if the browser/WebView cannot encode WebP; downscale until ≤ budget or reject.
- Output budget: **≤ 160 KB binary** and **≤ 250,000 chars** as a DataURL. PNG fallback may reject complex photo-like logos with a clear message; WebP on WebView2/modern WKWebView/WebKitGTK handles typical logos well.
- Encoding runs **outside** any Dexie transaction (`canvas.toBlob` is async and may be slow on large inputs).

```ts
// src/features/company/logo.ts
import { db } from '../../db/db';
import {
  MAX_LOGO_DATA_URL_CHARS,
  MAX_LOGO_OUTPUT_BYTES,
  newId,
  type BrandAsset,
} from '../../db/schema';

const MAX_INPUT_BYTES = 2 * 1024 * 1024;
const MAX_DIMENSION = 512;
const ACCEPTED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']);
const QUALITIES = [0.9, 0.82, 0.72, 0.62, 0.5, 0.4] as const;
const DOWNSCALE_STEPS = [1, 0.75, 0.5] as const;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read this image file.'));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Image encoding failed.'))),
      mime,
      quality,
    );
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Could not read encoded image.'));
    reader.readAsDataURL(blob);
  });
}

function supportsWebp(): boolean {
  try {
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    return c.toDataURL('image/webp', 0.8).startsWith('data:image/webp');
  } catch {
    return false;
  }
}

export type CompressedLogo = Omit<BrandAsset, 'id' | 'createdAt'>;

export async function compressLogo(file: File): Promise<CompressedLogo> {
  if (!ACCEPTED_TYPES.has(file.type)) throw new Error('Choose a PNG, JPG, WebP or SVG logo.');
  if (file.size > MAX_INPUT_BYTES) throw new Error('Logo file is too large before compression (maximum 2 MB).');

  const img = await loadImage(file);
  const srcW = img.naturalWidth || 512;
  const srcH = img.naturalHeight || 512;
  const fitScale = Math.min(1, MAX_DIMENSION / Math.max(srcW, srcH));
  const mime = supportsWebp() ? 'image/webp' : 'image/png';
  const qualities: readonly (number | undefined)[] = mime === 'image/webp' ? QUALITIES : [undefined];

  for (const factor of DOWNSCALE_STEPS) {
    const width = Math.max(1, Math.round(srcW * fitScale * factor));
    const height = Math.max(1, Math.round(srcH * fitScale * factor));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available in this WebView.');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);

    for (const quality of qualities) {
      const blob = await canvasToBlob(canvas, mime, quality);
      const dataUrl = await blobToDataUrl(blob);
      const outMime = blob.type === 'image/webp' ? 'image/webp' : 'image/png';

      if (blob.size <= MAX_LOGO_OUTPUT_BYTES && dataUrl.length <= MAX_LOGO_DATA_URL_CHARS) {
        return { dataUrl, mime: outMime, width, height, byteSize: blob.size };
      }
    }
  }

  throw new Error('Logo is still too large after compression. Try a simpler image (limit 160 KB at 512 px).');
}

/** Compress (outside tx), then persist asset + link profile in one small transaction. */
export async function setCompanyLogo(file: File): Promise<void> {
  const processed = await compressLogo(file); // async image work is outside the DB transaction

  await db.transaction('rw', db.companyProfile, db.brandAssets, async () => {
    // Deduplicate identical logo content by scanning the tiny asset table.
    // Do NOT add an index on dataUrl.
    const existing = await db.brandAssets.toCollection().filter((a) => a.dataUrl === processed.dataUrl).first();
    const asset: BrandAsset = existing ?? {
      id: newId(),
      ...processed,
      createdAt: new Date().toISOString(),
    };
    if (!existing) await db.brandAssets.add(asset);

    const profile = await db.companyProfile.get('default');
    if (!profile) throw new Error('Save the company profile before uploading a logo.');
    await db.companyProfile.put({
      ...profile,
      logoAssetId: asset.id,
      updatedAt: new Date().toISOString(),
    });
  });
}
```

**Render resolution**

```ts
// For a historical payslip reprint, read the asset via the slip's snapshot reference:
const logo = payslip.employer.logoAssetId
  ? await db.brandAssets.get(payslip.employer.logoAssetId)
  : undefined;
// For the current company header, use companyProfile.logoAssetId instead.
```

If `logoAssetId` is non-null but the asset is missing, that is data corruption: show a neutral "logo unavailable" placeholder and a warning; do not silently substitute the current logo in a historical reprint.

**SVG note:** loading an SVG into an `<img>` and drawing it to canvas rasterizes it; only the raster WebP/PNG is stored. This avoids shipping raw SVG into PDFs/backups. Reject SVG inputs over 2 MB; never store raw SVG XML in `brandAssets`.

---

## 8. Storage quota, durability, and Tauri v2 facts

### 8.1 Quota estimation and persistence request

```ts
// src/db/storage.ts
export interface StorageStatus {
  usage: number | null;
  quota: number | null;
  ratio: number | null;
  persisted: boolean;
}

export async function getStorageStatus(): Promise<StorageStatus> {
  const sm = typeof navigator !== 'undefined' ? navigator.storage : undefined;
  const persisted = sm?.persisted ? await sm.persisted().catch(() => false) : false;

  if (!sm?.estimate) return { usage: null, quota: null, ratio: null, persisted };
  try {
    const { usage = 0, quota = 0 } = await sm.estimate();
    return { usage, quota, ratio: quota > 0 ? usage / quota : null, persisted };
  } catch {
    return { usage: null, quota: null, ratio: null, persisted };
  }
}

/** Call after a user gesture (e.g. onboarding complete) or from Settings, not during render. */
export async function requestPersistentStorage(): Promise<boolean> {
  const sm = typeof navigator !== 'undefined' ? navigator.storage : undefined;
  if (!sm?.persisted || !sm?.persist) return false;
  try {
    if (await sm.persisted()) return true;
    return await sm.persist();
  } catch {
    return false; // unsupported / insecure context / denied; treat storage as best-effort
  }
}

/** Quota errors may surface directly or as AbortError.inner; unwrap both. */
export function isQuotaError(error: unknown): boolean {
  const e = error as { name?: string; inner?: { name?: string } } | null | undefined;
  return e?.name === 'QuotaExceededError' || e?.inner?.name === 'QuotaExceededError';
}
```

- `navigator.storage.estimate()` returns approximate `usage` and `quota` in bytes; `usageDetails` is optional. Treat the numbers as conservative estimates, not exact disk accounting ([MDN estimate()](https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/estimate)).
- `persist()` asks the browser/WebView to mark the origin's bucket as persistent so it is not evicted automatically under storage pressure. It may return `false`, may be auto-granted or heuristically granted, and requires a secure context; it is not a guaranteed backup ([MDN persist()](https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist), [Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)). Show a small "Storage: best-effort / persistent" hint in Settings and always keep the JSON backup feature visible.
- Show the storage meter in Settings: "Using ~X MB of ~Y GB estimate". Suggest a backup and cleanup if `ratio > 0.8` or if free bytes are less than roughly `3 ×` the estimated next month's batch size.
- Wrap generation, logo upload, and backup restore errors with `isQuotaError`. Show: "The device's browser storage is full. Export a backup, then free disk space or remove old data." Do not leave a batch half-generated — the transaction already rolls back. Dexie may report quota failure as `QuotaExceededError` or as an `AbortError` with `inner.name === 'QuotaExceededError'` ([Dexie.QuotaExceededError](https://dexie.org/docs/DexieErrors/Dexie.QuotaExceededError)).

### 8.2 Sizing sanity check

- One payslip snapshot is dominated by the embedded rate table (~16 NIS class rows + PAYE bands) plus lines and trace: budget roughly **8–15 KB** of JSON/IndexedDB data. Schedule overhead and indexes add more, but the order of magnitude is small.
- 100 employees × 12 months = 1,200 payslips/year → roughly **10–18 MB/year**; a decade is roughly **100–180 MB**, well within typical quotas.
- The compressed logo asset is stored once per logo version (~20–160 KB). Without the separate immutable asset table, duplicating a 100 KB logo into every payslip would add ~120 MB/year for 100 employees — the main storage pitfall this design avoids.
- Keep `auditLog.detail` short (it is capped by convention/slicing in code); do not log full base64 logos or payslip JSON into the audit log.

### 8.3 Tauri v2: where IndexedDB actually lives

Tauri v2 does **not** provide a database file path for IndexedDB; the system WebView owns it. Tauri uses:

- **Windows:** WebView2 (Chromium/Edge) — [Tauri Webview Versions](https://v2.tauri.app/reference/webview-versions/);
- **macOS:** WKWebView (WebKit);
- **Linux:** WebKitGTK.

Typical locations below are for understanding and support only. **They are engine-managed implementation details, not a stable Tauri API.** Never read, copy, or sync these folders between machines; use the JSON backup for migration.

| Platform | Engine | Typical IndexedDB location (observed/engine-managed) |
|---|---|---|
| Windows | WebView2 | `%LOCALAPPDATA%\<identifier>\EBWebView\Default\IndexedDB\http_tauri.localhost_0.indexeddb.leveldb\` (the internal folder name is engine/webview-origin specific; exact naming is not a contract) |
| macOS | WKWebView | typically `~/Library/WebKit/<identifier>/WebsiteData/` (WKWebView's default persistent data store; `dataDirectory` is not supported on macOS) |
| Linux | WebKitGTK | typically under `~/.local/share/<identifier>/` (`$XDG_DATA_HOME`), where WebKitGTK keeps its storage |

Sources/anchors: Tauri's [`appLocalDataDir()` path docs](https://v2.tauri.app/reference/javascript/api/namespacepath/) (`${localDataDir()}/${bundleIdentifier}`; `localDataDir` is `%LOCALAPPDATA%` on Windows, `~/Library/Application Support` on macOS, `$XDG_DATA_HOME`/`~/.local/share` on Linux); Tauri [configuration reference](https://v2.tauri.app/reference/config/) for `identifier`, `dataDirectory` and `useHttpsScheme`; [WebView2 user data folder docs](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/user-data-folder); [WKWebsiteDataStore](https://developer.apple.com/documentation/webkit/wkwebsitedatastore); the WebView2 path example reported in [this Tauri Q&A](https://stackoverflow.com/questions/78670491/indexed-db-localstorage-and-sessionstorage-data-stores-at-which-path-in-tauri) is illustrative only.

**Things that change or destroy the storage location (treat as frozen after release):**

1. **`identifier`** in `tauri.conf.json` — reverse-DNS app ID used for bundle identity and the webview data path. Changing it after release points the app at a different data directory, which looks like total data loss. Keep the dev identifier separate from production if you want isolated test data, but never change the production identifier.
2. **URL scheme / `useHttpsScheme`** — Tauri v2 on Windows defaults to `http://tauri.localhost`; enabling `useHttpsScheme` switches to `https://tauri.localhost` and changes the IndexedDB, cookie and localStorage location. The Tauri v1→v2 migration guide warns that the origin change resets IndexedDB/LocalStorage unless handled. Choose once, ship it, and do not flip it in a later update. `androidTauriProtocolHostname` has the same warning on Android.
3. **`dataDirectory` / `profileIdentifier`** — custom webview data directories/profiles change where storage lives; `dataDirectory` and `profileIdentifier` warnings explicitly say changing them makes old IndexedDB inaccessible. For a single-window desktop app, leave them at defaults unless there is a compelling need.
4. **`clearAllBrowsingData()`** — the Tauri webview API clears cookies, localStorage, IndexedDB, caches, etc. Do not expose it as a "reset" button without a full backup/confirm flow; the permission is not enabled by default, so simply never request it.
5. **Uninstall / OS cleanup** — uninstalling the app or using system cleanup tools may remove the app's data folder; clearing site data in the webview has the same effect. There is no native "uninstall leaves IndexedDB" guarantee. Backups are the only durable copy.
6. **`tauri dev` vs the installed app** — in development Tauri loads the Vite `devUrl` (for example `http://localhost:1420`), while a packaged build serves the frontend from `tauri://localhost` (macOS/Linux) or `http://tauri.localhost` (Windows). Different origins mean different IndexedDB stores: data entered in `tauri dev` is generally not visible in the built app, and vice versa. Do real-data verification in a built app (or move data via JSON backup), and do not assume "it worked in dev" implies the production origin has the same data.

Tauri's `@tauri-apps/plugin-store` is a small key-value JSON file store, not a relational/queryable database; it is not a replacement for Dexie for employees/payslips/YTD. It could at most hold app-level settings or a pointer, but this design keeps settings in IndexedDB for one source of truth. The Tauri [`plugin-store` docs](https://v2.tauri.app/plugin/store) confirm it is key-value only.

### 8.4 Browser deployment caveats

- Browser IndexedDB is per **origin**. `https://payslips.example.com`, `http://localhost:5173` and the Tauri app are three separate databases. Web and desktop data move only through JSON export/import. A domain change on the web deployment is a new empty database; use a permanent domain.
- Clearing site data / "Cookies and other site data" wipes IndexedDB. Safari's ITP deletes script-writable storage (including IndexedDB) after seven days of Safari use without site interaction for ordinary browser tabs; installed Home Screen web apps are treated differently ([WebKit: Full Third-Party Cookie Blocking and More](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more), [WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/)). Do not rely on browser localStorage/IndexedDB alone for a web-only deployment; show "Install as app / export backup" messaging.
- Keep `localStorage` for non-critical transient UI state only (e.g. sidebar collapsed). It has a small synchronous quota and is cleared together with IndexedDB; never store employees, payslips, or the logo there.

---

## 9. Versioned JSON backup format

### 9.1 Format and schemas

A backup is **domain data**, not a raw IndexedDB export. That makes it portable across app versions and safe to validate/merge. (If data volumes ever become huge, `dexie-export-import` offers streaming raw dumps, but it is not a substitute for this schema-validated, mergeable backup contract; see [dexie-export-import](https://dexie.org/docs/ExportImport/dexie-export-import).)

```ts
// src/db/backupFormat.ts
import { z } from 'zod';
import {
  AppSettingsSchema,
  BACKUP_FORMAT,
  BACKUP_SCHEMA_VERSION,
  BrandAssetSchema,
  CompanyProfileSchema,
  EmployeeSchema,
  PayslipSchema,
  RateTableSchema,
  type BrandAsset,
  type Employee,
  type Payslip,
  type RateTable,
} from './schema';

export const BackupDataV1Schema = z.strictObject({
  companyProfile: CompanyProfileSchema.nullable(),
  brandAssets: z.array(BrandAssetSchema).max(500),
  employees: z.array(EmployeeSchema), // no artificial low cap; 50 MB import ceiling guards size
  rateTables: z.array(RateTableSchema).min(1),
  payslips: z.array(PayslipSchema),
  settings: AppSettingsSchema,
});

export const BackupEnvelopeV1Schema = z.strictObject({
  format: z.literal(BACKUP_FORMAT), // 'tt-payslip-backup'
  schemaVersion: z.literal(1),
  appVersion: z.string().min(1).max(50),
  exportedAt: z.iso.datetime(),
  data: BackupDataV1Schema,
});

export type BackupDataV1 = z.infer<typeof BackupDataV1Schema>;
export type BackupEnvelope = z.infer<typeof BackupEnvelopeV1Schema>;
```

Abridged shape:

```jsonc
{
  "format": "tt-payslip-backup",
  "schemaVersion": 1,
  "appVersion": "0.1.0",
  "exportedAt": "2026-12-23T14:30:00.000Z",
  "data": {
    "companyProfile": { "id": "default", "legalName": "…", "...": "…" },
    "brandAssets": [{ "id": "…", "mime": "image/webp", "dataUrl": "data:image/webp;base64,…", "...": "…" }],
    "employees": [],
    "rateTables": [],
    "payslips": [],
    "settings": { "id": "default", "theme": "system", "...": "…" }
  }
}
```

What is intentionally **in** the backup: company profile, brand assets (logo bytes), employees, rate tables, payslips, settings. What is **out**: the device-local `auditLog` (it is operational metadata, not payroll data; replace-restore resets it and records a restore entry). `appVersion` is informational only; import compatibility is determined by `schemaVersion` and Zod validation.

### 9.2 Parse, validate, and migrate backup versions

```ts
// src/db/backupFormat.ts (continued)

export class BackupFormatError extends Error {}

const MAX_BACKUP_CHARS = 50_000_000; // ~50 MB text ceiling; also check File.size before reading

// Future backup migrations go here: version n -> n+1. Each must bump schemaVersion.
const backupUpgrades: Record<number, (old: Record<string, unknown>) => Record<string, unknown>> = {
  // 1: (v1) => migrateV1ToV2(v1),
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function migrateToLatest(raw: Record<string, unknown>): Record<string, unknown> {
  let current = raw;
  while ((current.schemaVersion as number) < BACKUP_SCHEMA_VERSION) {
    const version = current.schemaVersion as number;
    const upgrade = backupUpgrades[version];
    if (!upgrade) throw new BackupFormatError(`No migration is available from backup schemaVersion ${version}.`);
    const next = upgrade(current);
    if (next.schemaVersion !== version + 1) throw new BackupFormatError('Invalid backup migration result.');
    current = next;
  }
  return current;
}

function assertUnique<T>(rows: readonly T[], keyOf: (row: T) => string, label: string): void {
  const seen = new Set<string>();
  for (const row of rows) {
    const key = keyOf(row);
    if (seen.has(key)) throw new BackupFormatError(`Backup contains duplicate ${label}: ${key}`);
    seen.add(key);
  }
}

function assertBackupIntegrity(backup: BackupEnvelope): void {
  const { data } = backup;

  assertUnique(data.brandAssets, (a) => a.id, 'brand asset id');
  assertUnique(data.rateTables, (t) => t.id, 'rate table id');
  assertUnique(data.employees, (e) => e.id, 'employee id');
  assertUnique(data.employees, (e) => e.employeeNumber.trim().toUpperCase(), 'employee number');
  assertUnique(data.payslips, (p) => p.id, 'payslip id');

  const assetIds = new Set(data.brandAssets.map((a) => a.id));
  const rateIds = new Set(data.rateTables.map((r) => r.id));

  if (data.companyProfile?.logoAssetId && !assetIds.has(data.companyProfile.logoAssetId)) {
    throw new BackupFormatError('Company profile references a logo asset missing from the backup.');
  }
  for (const p of data.payslips) {
    if (p.employer.logoAssetId && !assetIds.has(p.employer.logoAssetId)) {
      throw new BackupFormatError(`Payslip ${p.id} references a missing logo asset.`);
    }
    if (!rateIds.has(p.rateTableId)) {
      throw new BackupFormatError(`Payslip ${p.id} references missing rate table ${p.rateTableId}.`);
    }
  }
}

/**
 * Parse + migrate + validate + cross-record checks. Never writes to IndexedDB.
 * Call this BEFORE starting any restore/merge transaction.
 */
export function parseBackupText(text: string): BackupEnvelope {
  if (text.length > MAX_BACKUP_CHARS) throw new BackupFormatError('Backup file exceeds the 50 MB import limit.');

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupFormatError('This file is not valid JSON.');
  }
  if (!isRecord(raw)) throw new BackupFormatError('This is not a TT Payslip backup file.');
  if (typeof raw.schemaVersion !== 'number' || !Number.isInteger(raw.schemaVersion) || raw.schemaVersion < 1) {
    throw new BackupFormatError('Backup is missing a valid schemaVersion.');
  }
  if (raw.schemaVersion > BACKUP_SCHEMA_VERSION) {
    throw new BackupFormatError('This backup was created by a newer version of TT Payslip. Update the app before importing.');
  }

  const migrated = migrateToLatest(raw);
  const result = BackupEnvelopeV1Schema.safeParse(migrated);
  if (!result.success) {
    const details = result.error.issues
      .slice(0, 5)
      .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('; ');
    throw new BackupFormatError(`Backup failed validation: ${details}`);
  }

  const backup = result.data;
  if (backup.format !== BACKUP_FORMAT) throw new BackupFormatError('This is not a TT Payslip backup file.');
  assertBackupIntegrity(backup);
  return backup;
}
```

- **Validate before writing.** JSON parse, version check, migration chain, Zod validation and cross-record checks all happen before any transaction opens.
- **Guard file size before reading.** In the file picker handler, check `file.size <= 50 MB` before `file.text()`; `parseBackupText` keeps a coarse character-length guard too.
- **Forward compatibility:** backups with `schemaVersion > 1` are rejected with an "update the app" message. Backups with older versions are migrated stepwise to the latest schema before validation. Never try to write an old backup shape directly into a newer Dexie DB; migrate the JSON contract first.
- **Zod checks are not a security sandbox.** They prevent corrupt/inconsistent payroll data and accidental writes; JSON backups are not signed/encrypted. A user with disk access can edit them. Do not claim tamper-proofing; backups may contain PII (names, NIS/BIR numbers, last-4 bank digits). Store them somewhere safe and mention this in the UI.
- **Cryptographic checksum** is optional and not required for v1: Zod + arithmetic invariants catch truncation and many corruptions. If added later, put it in the envelope under a new backup `schemaVersion`; do not break v1.

**Worked future migration example (v1 → v2):** suppose v2 adds `settings.backupReminderDays` with default `14` and adds `Employee.middleName?: string`. The steps are: (1) keep `BackupEnvelopeV1Schema` frozen and add `BackupEnvelopeV2Schema` with the new fields; (2) bump `BACKUP_SCHEMA_VERSION` to `2`; (3) add `backupUpgrades[1] = (v1) => ({ ...v1, schemaVersion: 2, data: { ...v1.data, settings: { ...v1.data.settings, backupReminderDays: 14 }, employees: v1.data.employees.map((e) => ({ ...e, middleName: '' })) } })` (in real code with runtime guards because the input is `unknown`); (4) `parseBackupText` migrates v1 to v2, then validates only with the v2 schema; (5) tests feed a v1 fixture and assert the migrated v2 object. The old v1 schema is never edited; only the upgrade function knows how to bridge the gap.

### 9.3 Export

```ts
// src/db/backupService.ts
import { db } from './db';
import {
  BackupEnvelopeV1Schema,
  parseBackupText,
  type BackupEnvelope,
} from './backupFormat';
import { BACKUP_FORMAT, BACKUP_SCHEMA_VERSION, type BrandAsset, type Employee, type Payslip, type RateTable } from './schema';

declare const APP_VERSION: string; // injected by Vite define, e.g. from package.json

export async function exportBackupJson(): Promise<string> {
  // One readonly transaction gives a consistent snapshot across all tables.
  const data = await db.transaction(
    'r',
    [db.companyProfile, db.brandAssets, db.employees, db.rateTables, db.payslips, db.settings],
    async () => {
      const [companyProfile, brandAssets, employees, rateTables, payslips, settings] = await Promise.all([
        db.companyProfile.get('default'),
        db.brandAssets.toArray(),
        db.employees.toArray(),
        db.rateTables.toArray(),
        db.payslips.toArray(),
        db.settings.get('default'),
      ]);
      if (!settings) throw new Error('App settings are missing; run bootstrap first.');
      return { companyProfile: companyProfile ?? null, brandAssets, employees, rateTables, payslips, settings };
    },
  );

  const envelope = BackupEnvelopeV1Schema.parse({
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    appVersion: APP_VERSION,
    exportedAt: new Date().toISOString(),
    data,
  });

  return JSON.stringify(envelope, null, 2);
}

/** Mark a successful save/export after the file write has actually succeeded. */
export async function markBackupCompleted(): Promise<void> {
  await db.transaction('rw', db.settings, async () => {
    const s = await db.settings.get('default');
    if (!s) return;
    await db.settings.put({ ...s, lastBackupAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
  });
}
```

File naming suggestion: `tt-payslip-backup-YYYY-MM-DD-HHmm.json`. Call `markBackupCompleted()` only after Track 12's save dialog/file write resolves successfully, not when the user merely opens the dialog. `JSON.stringify(..., null, 2)` keeps backups inspectable; compact stringify could be used to reduce size, but pretty-printing adds negligible bytes compared to the logo/payslip data.

### 9.4 Restore semantics: Replace vs Merge

| Aspect | **Replace** (`kind: 'replace'`) | **Merge** (`kind: 'merge'`) |
|---|---|---|
| Direction | Local DB becomes an exact copy of backup data | Add imported records into local DB; never delete local records |
| Primary use | Restore to new device, recover after data loss, "factory reset from backup" | Combine a second device's or older backup's records into current DB |
| Destructive? | Yes — clears all six data tables + audit log, then inserts backup | No — additive/UPSERT for employees; immutable data only added |
| Company profile | Replaced wholesale (or becomes `null` if backup has none) | Insert if local absent; identical → skip; differs → policy `keep-local` (default) or `prefer-imported` |
| Settings | Replaced from backup | Local settings always win if present (device-specific); imported only if local missing |
| Employees | Replaced (same IDs) | New IDs added; identical skipped; conflicting IDs follow `employeeConflict`; employee-number collisions with another ID are always kept local + reported |
| Payslips | Cleared and re-added from backup | Immutable: new IDs added; identical skipped; same ID with different content → **kept local + reported, never overwritten** |
| Rate tables / brand assets | Cleared and re-added from backup | Immutable: new IDs added; same ID differing content → kept local + reported |
| Atomicity | All clears + inserts in one `rw` transaction; failure rolls back to pre-restore state | All inserts/updates in one `rw` transaction; failure rolls back entire merge |
| Audit log | Cleared; one `backup_replace` entry added | Kept; one `backup_merge` entry added |
| Preconditions | Safety backup first, typed confirmation, validation | Validation + conflict preview; policy selection for employee/profile conflicts |
| Live UI | `useLiveQuery` re-renders from replaced tables | Same; counts returned to show summary |

**Replace safety flow (must be enforced in UI/application service, not only in a button handler):**

1. Read and validate the backup with `parseBackupText` (no writes).
2. Automatically build and save/offer a safety backup of current local data (`exportBackupJson`); if the user cancels/fails that save, do not proceed with Replace (or require an explicit "I understand, no safety backup" checkbox).
3. Require explicit typed confirmation ("REPLACE") explaining that local data will be overwritten.
4. Call `restoreBackup(backup, { kind: 'replace' })`. If the transaction fails (quota, unique constraint, upgrade bug), the DB is unchanged and the error is shown.

**Merge conflict policies**

- `employeeConflict: 'keep-local'` (default): existing employee with same `id` and different content is kept; imported version skipped and counted. `'prefer-imported'`: local employee updated from imported version, unless the imported `employeeNumber` is already used by a *different* local employee ID (then conflict kept local).
- `profileConflict: 'keep-local'` (default) or `'prefer-imported'`.
- Payslips, rate tables and brand assets ignore `prefer-imported`: they are immutable. Same ID + different content is always a reported conflict.
- Changes in `employeeNumber` under `'prefer-imported'` don't rewrite existing payslip snapshots (they keep the old number as issued).
- Two employees in the same backup with duplicate IDs or duplicate employee numbers are rejected during validation.
- For a merge preview (before confirm), reuse the same classification logic in a read-only transaction to show counts/conflict examples; the actual merge re-evaluates inside the write transaction, so the returned `ImportResult` is authoritative.

### 9.5 Import code: classification helpers, merge, replace

```ts
// src/db/backupService.ts (continued)
import { parseBackupText, type BackupEnvelope } from './backupFormat';
import type { Table } from 'dexie';
import type { Employee } from './schema';

export type EmployeeConflictPolicy = 'keep-local' | 'prefer-imported';
export type ProfileConflictPolicy = 'keep-local' | 'prefer-imported';

export type ImportMode =
  | { kind: 'replace' }
  | { kind: 'merge'; employeeConflict?: EmployeeConflictPolicy; profileConflict?: ProfileConflictPolicy };

type CountKey = 'brandAssets' | 'employees' | 'rateTables' | 'payslips' | 'companyProfile' | 'settings';
type Counts = Record<CountKey, number>;

export interface ImportResult {
  mode: 'replace' | 'merge';
  inserted: Counts;
  updated: { employees: number; companyProfile: number };
  keptLocal: Counts; // conflicts that were not applied
  identical: number; // rows already equal on both sides
  employeeNumberConflicts: number; // subset of keptLocal.employees due to number collision
}

const zeroCounts = (): Counts => ({
  brandAssets: 0,
  employees: 0,
  rateTables: 0,
  payslips: 0,
  companyProfile: 0,
  settings: 0,
});

/** Deterministic JSON for conflict equality (key order/undefined insensitive). */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return `[${value.map((v) => stableStringify(v === undefined ? null : v)).join(',')}]`;
  const obj = value as Record<string, unknown>;
  return `{${Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`)
    .join(',')}}`;
}

type InsertRow<T extends { id: string }> = Omit<T, 'id'> & { id?: string };

async function mergeImmutable<T extends { id: string }>(
  table: Table<T, string, InsertRow<T>>,
  incoming: readonly T[],
  result: ImportResult,
  key: 'brandAssets' | 'rateTables' | 'payslips',
): Promise<void> {
  const existing = await table.bulkGet(incoming.map((row) => row.id));
  const toAdd: T[] = [];

  incoming.forEach((row, index) => {
    const local = existing[index];
    if (!local) {
      toAdd.push(row);
    } else if (stableStringify(local) === stableStringify(row)) {
      result.identical++;
    } else {
      result.keptLocal[key]++; // immutable: never overwrite local with imported
    }
  });

  if (toAdd.length > 0) {
    await table.bulkAdd(toAdd); // no catch: failure aborts the whole transaction
    result.inserted[key] = toAdd.length;
  }
}

async function replaceAll(backup: BackupEnvelope): Promise<ImportResult> {
  const { data } = backup;
  const result: ImportResult = {
    mode: 'replace',
    inserted: zeroCounts(),
    updated: { employees: 0, companyProfile: 0 },
    keptLocal: zeroCounts(),
    identical: 0,
    employeeNumberConflicts: 0,
  };

  await db.transaction(
    'rw',
    [db.companyProfile, db.brandAssets, db.employees, db.rateTables, db.payslips, db.settings, db.auditLog],
    async () => {
      await db.companyProfile.clear();
      await db.brandAssets.clear();
      await db.employees.clear();
      await db.rateTables.clear();
      await db.payslips.clear();
      await db.settings.clear();
      await db.auditLog.clear();

      // No catch inside: any add failure rolls back the clears as well.
      if (data.companyProfile) {
        await db.companyProfile.add(data.companyProfile);
        result.inserted.companyProfile = 1;
      }
      if (data.brandAssets.length > 0) {
        await db.brandAssets.bulkAdd(data.brandAssets);
        result.inserted.brandAssets = data.brandAssets.length;
      }
      if (data.employees.length > 0) {
        await db.employees.bulkAdd(data.employees);
        result.inserted.employees = data.employees.length;
      }
      await db.rateTables.bulkAdd(data.rateTables); // schema requires at least one
      result.inserted.rateTables = data.rateTables.length;

      if (data.payslips.length > 0) {
        await db.payslips.bulkAdd(data.payslips);
        result.inserted.payslips = data.payslips.length;
      }
      await db.settings.add(data.settings);
      result.inserted.settings = 1;

      await db.auditLog.add({
        at: new Date().toISOString(),
        action: 'backup_replace',
        entity: 'backup',
        detail: `Replaced local data from backup exported ${backup.exportedAt}`,
      });
    },
  );

  return result;
}

async function mergeInto(backup: BackupEnvelope, mode: Extract<ImportMode, { kind: 'merge' }>): Promise<ImportResult> {
  const { data } = backup;
  const employeeConflict = mode.employeeConflict ?? 'keep-local';
  const profileConflict = mode.profileConflict ?? 'keep-local';

  const result: ImportResult = {
    mode: 'merge',
    inserted: zeroCounts(),
    updated: { employees: 0, companyProfile: 0 },
    keptLocal: zeroCounts(),
    identical: 0,
    employeeNumberConflicts: 0,
  };

  await db.transaction(
    'rw',
    [db.companyProfile, db.brandAssets, db.employees, db.rateTables, db.payslips, db.settings, db.auditLog],
    async () => {
      // 1. Immutable records: add missing, skip identical, never overwrite conflicts.
      await mergeImmutable(db.brandAssets, data.brandAssets, result, 'brandAssets');
      await mergeImmutable(db.rateTables, data.rateTables, result, 'rateTables');
      await mergeImmutable(db.payslips, data.payslips, result, 'payslips');

      // 2. Company profile singleton.
      const localProfile = await db.companyProfile.get('default');
      if (!data.companyProfile) {
        // nothing to merge
      } else if (!localProfile) {
        await db.companyProfile.add(data.companyProfile);
        result.inserted.companyProfile = 1;
      } else if (stableStringify(localProfile) === stableStringify(data.companyProfile)) {
        result.identical++;
      } else if (profileConflict === 'prefer-imported') {
        await db.companyProfile.put(data.companyProfile);
        result.updated.companyProfile = 1;
      } else {
        result.keptLocal.companyProfile = 1;
      }

      // 3. Settings: device-local. Keep existing local settings; report difference only.
      const localSettings = await db.settings.get('default');
      if (!localSettings) {
        await db.settings.add(data.settings);
        result.inserted.settings = 1;
      } else if (stableStringify(localSettings) === stableStringify(data.settings)) {
        result.identical++;
      } else {
        result.keptLocal.settings = 1;
      }

      // 4. Employees (mutable, but identity/number collisions must be explicit).
      const localEmployees = await db.employees.toArray();
      const byId = new Map(localEmployees.map((e) => [e.id, e]));
      const numberKey = (n: string) => n.trim().toUpperCase();
      const ownerByNumber = new Map(localEmployees.map((e) => [numberKey(e.employeeNumber), e.id]));
      const upserts: Employee[] = [];

      for (const incoming of data.employees) {
        const local = byId.get(incoming.id);
        const incomingNumber = numberKey(incoming.employeeNumber);
        const numberOwner = ownerByNumber.get(incomingNumber);

        if (local) {
          if (stableStringify(local) === stableStringify(incoming)) {
            result.identical++;
            continue;
          }
          if (employeeConflict !== 'prefer-imported') {
            result.keptLocal.employees++;
            continue;
          }
          // prefer-imported, unless this would steal another local employee's number.
          if (numberOwner && numberOwner !== incoming.id) {
            result.keptLocal.employees++;
            result.employeeNumberConflicts++;
            continue;
          }
          ownerByNumber.delete(numberKey(local.employeeNumber));
          ownerByNumber.set(incomingNumber, incoming.id);
          byId.set(incoming.id, incoming);
          upserts.push(incoming);
          result.updated.employees++;
        } else {
          if (numberOwner) {
            // Same employee number already belongs to a different local employee ID.
            result.keptLocal.employees++;
            result.employeeNumberConflicts++;
            continue;
          }
          ownerByNumber.set(incomingNumber, incoming.id);
          byId.set(incoming.id, incoming);
          upserts.push(incoming);
          result.inserted.employees++;
        }
      }

      if (upserts.length > 0) await db.employees.bulkPut(upserts);

      await db.auditLog.add({
        at: new Date().toISOString(),
        action: 'backup_merge',
        entity: 'backup',
        detail:
          `Merged backup exported ${backup.exportedAt}: inserted ${Object.values(result.inserted).reduce((a, b) => a + b, 0)}, ` +
          `updated ${result.updated.employees + result.updated.companyProfile}, kept local conflicts ${Object.values(result.keptLocal).reduce((a, b) => a + b, 0)}`,
      });
    },
  );

  return result;
}

/** Use after parseBackupText(); never call with unvalidated data. */
export async function restoreBackup(backup: BackupEnvelope, mode: ImportMode): Promise<ImportResult> {
  return mode.kind === 'replace' ? replaceAll(backup) : mergeInto(backup, mode);
}
```

**Edge cases handled**

- **Employee number collision across different IDs** does not blow up the whole merge with a unique-index `ConstraintError`; it is skipped and counted in `employeeNumberConflicts`, with the rest of the merge committed atomically.
- **Swapping two employee numbers** in a single `prefer-imported` merge will flag the second as a collision because the check is sequential; resolve manually or use Replace. This is an acceptable conservative edge case for v1.
- **Replace with any invalid record** is impossible because `parseBackupText` runs first; if a runtime write still fails (quota, unexpected constraint), Dexie rolls back clears and inserts, so the pre-restore database remains intact.
- **Conflict preview** can call `restoreBackup`? No — preview must be read-only. Extract the classification logic into pure functions over local+incoming arrays if a pre-import preview is desired, or show counts only after merge. At minimum, show the backup's counts (`employees.length`, `payslips.length`, `exportedAt`) before asking for confirmation.

---

## 10. Dexie/IndexedDB migrations

### 10.1 Rules

1. **Never edit a released version block.** Add `this.version(n + 1).stores({...})` below it. Keep old blocks and upgraders for as long as any installed client might jump from them.
2. `.stores()` in a new version only needs tables whose **schema** changes; untouched tables keep their previous definitions. Repeating the full schema for readability is also valid. Deleting a store is explicit: `tableName: null`.
3. Index changes are built by IndexedDB from existing records during the version upgrade. Use `.upgrade(tx => ...)` only for **data backfills/renames** needed to match the new indexes/shape.
4. Upgrade functions run inside the version-change transaction: use only `tx.table(...)`/IndexedDB operations and synchronous computation. Do not `fetch`, read files, call Tauri APIs, or wait on timers; no UI prompts inside a migration.
5. Exercise every migration with a checked-in fixture DB (using `fake-indexeddb`) in CI: open fixture with old version → open latest → assert data and indexes.
6. Backups cross Dexie versions through their own `schemaVersion` migration chain. Never attempt to import old JSON by bypassing Zod/Dexie upgrades.

### 10.2 Illustrative future version 2

Suppose a future release wants a top-level `employeeNumber` copy on payslips for an index/report, without changing the immutable snapshot meaning:

```ts
// src/db/db.ts — illustrative future version; v1 stays exactly as shipped.
this.version(2)
  .stores({
    // Only changed tables need listing; other tables keep their v1 schema.
    payslips:
      'id, employeeId, employeeNumber, [employeeId+taxYear], &[employeeId+taxYear+month], [taxYear+month], batchId, generatedAt',
  })
  .upgrade(async (tx) => {
    // Data backfill only; normal Dexie operations inside the upgrade transaction.
    await tx
      .table('payslips')
      .toCollection()
      .modify((payslip: { employee?: { employeeNumber?: string }; employeeNumber?: string }) => {
        payslip.employeeNumber = payslip.employee?.employeeNumber ?? '';
      });
  });
```

In practice, a new `Payslip` shape should bump `snapshotVersion`/`PayslipSchema` and likely the backup `schemaVersion` as well. The above is mainly to show the mechanics: old payslips keep their values, the new index is populated, and the change is atomic with opening the DB ([Version.upgrade](<https://dexie.org/docs/Version/Version.upgrade()>), [Understanding the basics](https://dexie.org/docs/Tutorial/Understanding-the-basics)).

### 10.3 Release checklist

- [ ] Bump Dexie `version(n)` for every schema/index change; keep old version blocks.
- [ ] Add/update `.upgrade()` for data transforms; test from each released fixture version.
- [ ] If backup shape changes, bump `BACKUP_SCHEMA_VERSION`, keep old schema + add `n → n+1` upgrade, test round-trip old backup → latest.
- [ ] If statutory table values change, ship a new `RateTable` revision/ID; never mutate stored rows.
- [ ] Confirm `identifier`, `DB_NAME`, `useHttpsScheme` and webview data-dir settings did not change.
- [ ] Run backup export→replace→export equivalence and merge empty/identical/conflict tests.

---

## 11. Test plan and acceptance checklist

Use Vitest + `fake-indexeddb/auto` for repository tests; stub the pure calculation engine or use the Track 9 fixtures. A minimal test setup:

```ts
// tests/setup.ts
import 'fake-indexeddb/auto';
```

| # | Test | Acceptance |
|---|---|---|
| 1 | Fresh DB open | All 7 stores/indexes exist; `db.version` is latest; `bootstrap` seeds 2026 + 2027 tables and default settings idempotently. |
| 2 | Deterministic payslip ID + unique index | Adding two payslips for same employee/month with different IDs fails the unique index; whole transaction rolls back. |
| 3 | Immutability hook | `db.payslips.put(existingModified)` and `update` reject; `delete` + `add` for correction succeeds. |
| 4 | Batch generation | N active full-month employees → N slips sharing `batchId`; each has 4 or 5 unique Mondays for the month with matching `contributionWeeks`; `bulkAdd` atomic. |
| 5 | Batch failure rollback | Force engine to throw (or invalid net pay) for the 2nd employee → zero payslips/audit rows added for the batch. |
| 6 | Duplicate month generation | Run again without `skipExisting` → error, zero new rows. With `skipExisting` → only missing employees generated, skipped list returned. |
| 7 | YTD January reset | Dec 2026 + Jan 2027 slips: `getYtdForTaxYear(2027)` = Jan 2027 only; 2026 YTD unchanged; `getTotalsByTaxYear` has two entries; lifetime = sum. |
| 8 | YTD-through-month | YTD through March excludes April+; `getYtdThroughMonth(emp, year, 0)` returns zeros. |
| 9 | Rate table selection | Jan 2026 picks 2026 table despite `effectiveFrom` Jan 5 > period start Jan 1; Jan 2027 picks 2027 table; missing 2028 table errors; split-month range errors. |
| 10 | Rate table immutability | Re-running seed with an extra future table adds only that table; existing table row object is unchanged; existing payslip's `rateTable` snapshot deep-equals original. |
| 11 | Undo batch | `undoGenerationBatch(batchId)` deletes exactly that batch; earlier manual slips and other batches remain; later payslips' `ytd` snapshots unchanged; live YTD drops accordingly. |
| 12 | CSV export | Uses immutable snapshots; sorted by employee number; escaping handles commas/quotes/newlines; UTF-8 BOM present; amounts are 2-decimal strings. |
| 13 | Logo compression | Oversized/unsupported input rejected; output ≤512 px, ≤160 KB binary, DataURL ≤250k chars; old profile logo asset remains and historical payslip lookup still resolves it after changing logo. |
| 14 | Backup round-trip | Export → parse → Replace into fresh DB → export data equals original data (audit log aside). |
| 15 | Backup rejection | Bad JSON, wrong format, unknown/newer `schemaVersion`, negative cents, non-Monday in `mondayDates`, mismatched totals, missing logo asset ref, duplicate IDs/employee numbers → `BackupFormatError`, zero DB writes. |
| 16 | Replace rollback | Induce a write failure mid-replace (e.g., quota simulation/duplicate) → pre-restore data still present. |
| 17 | Merge semantics | Identical backup → zero inserts/updates/conflicts (except maybe settings conflict if device-specific fields differ); changed payslip same ID → kept local; new payslip → added; employee conflict `keep-local` vs `prefer-imported`; employee-number collision different ID → skipped + counted, other records still merged; settings kept local. |
| 18 | Migration | Open a v1 fixture with latest DB class → v2 indexes/backfills applied; old fields preserved as specified. |
| 19 | Quota handling | `isQuotaError` recognizes direct `QuotaExceededError` and `AbortError.inner`; UI/action catches and reports; batch not half-written. |
| 20 | React live query | Generating/undoing/importing updates `useLiveQuery` YTD and lists without manual refetch. |
| 21 | Mid-month age transition | Employee turns 65 on Wed 17 Jun 2026 (5 Mondays): under Track 2's `weekOfBirthday` policy, `nis.weeks` has 2 standard weeks then 3 Class Z weeks (under `asOfMonday`, 3 then 2); each week matches its row's employee/employer vs `classZEmployerWeeklyCents`; `nis.employeeTotalCents` sums weekly employee cents (excludes Class Z); a 60th-birthday mid-month HS case stores only pre-birthday `chargeableMondays` and totals `weeklyRate × count`. |
| 22 | Below Class I floor | Monthly insurable earnings under TT$867: `mondayDates` still has the month's 4–5 Mondays; `nis.kind === 'none'`, `reason: 'below_class_i_floor'`, 0 weeks and $0 NIS totals; `Health Surcharge` may still charge (emoluments above HS threshold) against the month's Mondays; PAYE with zero NIS deduction validates. |

---

## 12. Open questions / hand-offs to the master spec

- **Exact statutory table values** (NIBTT 2026/2027 class rows, Health Surcharge thresholds, PAYE brackets/caps) come from Tracks 1–5 and must be dropped into `src/data/statutory/2026.ts`/`2027.ts`; this report defines only their typed shape and selection mechanics.
- **Class Z below the Class I floor** is unresolved in the NIBTT table (Tracks 1/2 flag it for confirmation). The schema represents a below-floor month as `nis.kind = 'none'` with `reason: 'below_class_i_floor'`; do not invent a Class Z amount for that case until the master spec/Tracks resolve it.
- **PAYE method** (`annualized_monthly` vs `cumulative_monthly`) is a Track 4 decision; `PayeResultSchema.method` can record either so historical payslips state which method was used. The persistence layer is method-agnostic.
- **Effective-date convention for future mid-year rate changes:** v1 deliberately rejects a month spanning two tables. If future legislation changes rates mid-month, a new `snapshotVersion`/engine version must support split-week calculations; do not silently pick one table.
- **Encryption at rest:** IndexedDB is not encrypted by this design; it relies on OS account/browser profile security. If the product requires encryption for PII or backups, that is a separate security track (WebCrypto + passphrase, encrypted backup envelope). Adding it would bump backup `schemaVersion`.
- **Mid-month hires/terminations, unpaid leave, bonuses, multiple pay frequencies:** the snapshot schema already supports month Mondays plus a filtered NIS week list, `nis.kind: 'none'` below the Class I floor, per-Monday NIS/HS detail and mid-month age transitions. However, the §6.2 generator assumes full-month active employees (all calendar Mondays counted as NIS weeks). If partial-month join/leave or unpaid-leave week filtering ships, the engine must return the filtered `contributionWeeks`/`nis.weeks` and HS `chargeableMondays`, and the UI must stop describing every active employee as full-month; that is an engine/UX change plus tests, not an IndexedDB rewrite. Bonuses and additional pay frequencies still need explicit engine and `payFrequency` schema extensions (widen the current `z.literal('monthly')`).

---

## 13. Sources

**Dexie / IndexedDB**
- [Dexie v4.4.7 release](https://github.com/dexie/Dexie.js/releases/tag/v4.4.7) and [Dexie package metadata](https://github.com/dexie/Dexie.js/blob/master/package.json) — versions, no runtime deps.
- [Understanding the basics](https://dexie.org/docs/Tutorial/Understanding-the-basics)
- [Version.stores()](<https://dexie.org/docs/Version/Version.stores()>)
- [Version.upgrade()](<https://dexie.org/docs/Version/Version.upgrade()>)
- [Compound Index](https://dexie.org/docs/Compound-Index)
- [WhereClause.between()](<https://dexie.org/docs/WhereClause/WhereClause.between()>)
- [TypeScript](https://dexie.org/docs/Typescript)
- [Dexie.transaction()](<https://dexie.org/docs/Dexie/Dexie.transaction()>)
- [Dexie.PrematureCommitError](https://dexie.org/docs/DexieErrors/Dexie.PrematureCommitError)
- [Table.bulkAdd()](<https://dexie.org/docs/Table/Table.bulkAdd()>) and [Table.bulkPut()](<https://dexie.org/docs/Table/Table.bulkPut()>)
- [Table.hook('updating')](<https://dexie.org/docs/Table/Table.hook('updating')>)
- [Indexable Type](https://dexie.org/docs/Indexable-Type)
- [Dexie.QuotaExceededError](https://dexie.org/docs/DexieErrors/Dexie.QuotaExceededError)
- [Keep storing large images, just don't index the binary data itself](https://dexie.org/blog/keep-storing-large-images-just-dont-index-the-binary-data-itself)
- [API Reference — storing binary data](https://dexie.org/docs/API-Reference)
- [dexie-react-hooks](https://dexie.org/docs/libs/dexie-react-hooks) and [Get started with Dexie in React](https://dexie.org/docs/Tutorial/React)
- [dexie-export-import](https://dexie.org/docs/ExportImport/dexie-export-import)
- [IndexedDB on Safari (Dexie notes)](https://dexie.org/docs/IndexedDB-on-Safari)
- [`idb` README](https://github.com/jakearchibald/idb) and [idb 8.0.4](https://www.npmjs.com/package/idb)
- Bundle size: [Bundlephobia dexie@4.4.7](https://bundlephobia.com/package/dexie@4.4.7), [Bundlephobia idb@8.0.4](https://bundlephobia.com/package/idb@8.0.4)
- [MDN — IndexedDB key characteristics](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Basic_Terminology)
- [MDN — HTMLCanvasElement.toBlob()](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob)

**Zod**
- [Zod 4 API — defining schemas](https://zod.dev/api) (`z.strictObject`, `z.iso.date()`, `z.iso.datetime()`, `z.url()`)
- [Zod 4 release notes](https://zod.dev/v4)

**T&T tax year**
- [PwC Worldwide Tax Summaries — Trinidad and Tobago, Individual: Tax administration](https://taxsummaries.pwc.com/trinidad-and-tobago/individual/tax-administration) ("tax year corresponds to the calendar year")
- [IRD — PAYE Annual Return](https://www.ird.gov.tt/paye/annualreturn) (return covers income/taxes paid in the preceding calendar year)
- [IRD — PAYE](https://www.ird.gov.tt/PAYE)

**Storage APIs**
- [MDN — StorageManager.estimate()](https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/estimate)
- [MDN — StorageManager.persist()](https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist)
- [MDN — StorageManager.persisted()](https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persisted)
- [MDN — Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- [MDN — Navigator.storage](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/storage)
- [WebKit — Full Third-Party Cookie Blocking and More](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more) (7-day script-writable storage cap)
- [WebKit — Updates to Storage Policy](https://webkit.org/blog/14403/updates-to-storage-policy)

**Tauri v2 / WebView storage**
- [Tauri v2 — Configuration reference](https://v2.tauri.app/reference/config/) (`identifier`, `dataDirectory`, `profileIdentifier`, `useHttpsScheme`, `androidTauriProtocolHostname`, `appDirectoriesOverride`)
- [Tauri v2 — Webview Versions](https://v2.tauri.app/reference/webview-versions/) (WebView2 / WKWebView / WebKitGTK)
- [Tauri v2 — JavaScript `webview` API](https://v2.tauri.app/reference/javascript/api/namespacewebview/) (`dataDirectory`, `profileIdentifier`, `clearAllBrowsingData`, `useHttpsScheme` warnings)
- [Tauri v2 — JavaScript `path` API](https://v2.tauri.app/reference/javascript/api/namespacepath/) (`appLocalDataDir()`, `localDataDir()`, platform paths)
- [Tauri v2 — Upgrade from Tauri 1.0](https://v2.tauri.app/start/migrate/from-tauri-1/) (origin change resets IndexedDB/LocalStorage/Cookies)
- [Tauri v2 — Store plugin](https://v2.tauri.app/plugin/store) (key-value store; not a Dexie replacement)
- [Microsoft Edge WebView2 — Manage user data folders](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/user-data-folder)
- [Apple — WKWebsiteDataStore](https://developer.apple.com/documentation/webkit/wkwebsitedatastore)
- [Stack Overflow — IndexedDB/localStorage/sessionStorage locations in Tauri](https://stackoverflow.com/questions/78670491/indexed-db-localstorage-and-sessionstorage-data-stores-at-which-path-in-tauri) (community-observed Windows path example; illustrative only)

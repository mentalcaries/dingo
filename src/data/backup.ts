import { z } from 'zod';
import type { AppDatabase } from './db';
import type { PayslipSnapshot, RateTable } from '@/domain/types';
import {
  BrandAssetSchema,
  CompanyProfileSchema,
  EmployeeSchema,
  PayslipSnapshotSchema,
  RateTableSchema,
  RemittanceRecordSchema,
  SettingsSchema,
  VoidedPayslipSchema,
} from '@/domain/schemas';
import {
  APP_VERSION,
  BACKUP_FORMAT,
  BACKUP_SCHEMA_VERSION,
  MAX_BACKUP_FILE_BYTES,
  MAX_LOGO_DATA_URL_CHARS,
  MAX_LOGO_OUTPUT_BYTES,
} from './constants';
import { BUNDLED_RATE_TABLES } from '@/domain/rates/schedules';
import { calculationToYtd } from '@/domain/payroll';
import { scheduleDesktopSync } from './desktopSync';

const BackupDataSchema = z.strictObject({
  companyProfile: CompanyProfileSchema.nullable(),
  brandAssets: z.array(BrandAssetSchema).max(100),
  employees: z.array(EmployeeSchema).max(50_000),
  rateTables: z.array(RateTableSchema).max(100),
  payslips: z.array(PayslipSnapshotSchema).max(200_000),
  settings: SettingsSchema,
  voidedPayslips: z.array(VoidedPayslipSchema).max(100_000),
  remittances: z.array(RemittanceRecordSchema).max(10_000),
});

export const BackupEnvelopeSchema = z.strictObject({
  format: z.literal(BACKUP_FORMAT),
  schemaVersion: z.literal(BACKUP_SCHEMA_VERSION),
  appVersion: z.string().min(1).max(50),
  exportedAt: z.iso.datetime(),
  data: BackupDataSchema,
});

export type BackupEnvelope = z.infer<typeof BackupEnvelopeSchema>;
export type BackupData = z.infer<typeof BackupDataSchema>;

function formatZodIssues(issues: readonly { path: PropertyKey[]; message: string }[]): string {
  return issues
    .slice(0, 8)
    .map((i) => `${i.path.length ? i.path.map(String).join('.') : 'root'}: ${i.message}`)
    .join('; ');
}

function decodedBase64Bytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(',');
  if (comma < 0) return -1;
  const b64 = dataUrl.slice(comma + 1);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(b64) && !/^[A-Za-z0-9\-_]+=*$/.test(b64)) return -1;
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((b64.length * 3) / 4) - padding);
}

function normalizeRateTable(rt: RateTable): string {
  const { createdAt: _createdAt, ...rest } = rt;
  return JSON.stringify(rest);
}

function checkInvariants(data: BackupData): string[] {
  const errors: string[] = [];
  const unique = <T>(items: readonly T[], key: (t: T) => string, label: string) => {
    const seen = new Set<string>();
    for (const item of items) {
      const k = key(item);
      if (seen.has(k)) errors.push(`${label}: duplicate key ${k}`);
      seen.add(k);
    }
    return seen;
  };

  const assetIds = unique(data.brandAssets, (a) => a.id, 'brandAssets');
  if (data.companyProfile?.logoAssetId && !assetIds.has(data.companyProfile.logoAssetId)) {
    errors.push('companyProfile.logoAssetId: referenced logo asset is missing');
  }
  const employeeIds = unique(data.employees, (e) => e.id, 'employees');
  unique(data.employees, (e) => e.employeeNumber, 'employees.employeeNumber');
  const rateIds = unique(data.rateTables, (r) => r.id, 'rateTables');
  unique(data.payslips, (p) => p.id, 'payslips');
  unique(data.payslips, (p) => `${p.employeeId}|${p.taxYear}|${p.month}`, 'payslips employee-month');
  unique(data.voidedPayslips, (v) => v.issueRef, 'voidedPayslips');
  unique(data.remittances, (r) => r.id, 'remittances');

  for (const asset of data.brandAssets) {
    if (asset.dataUrl.length > MAX_LOGO_DATA_URL_CHARS) errors.push(`brandAssets.${asset.id}: data URL too large`);
    const actual = decodedBase64Bytes(asset.dataUrl);
    if (actual < 0) errors.push(`brandAssets.${asset.id}: malformed base64 data URL`);
    else if (actual !== asset.byteSize) {
      errors.push(`brandAssets.${asset.id}: byteSize ${asset.byteSize} does not match bytes ${actual}`);
    }
    if (asset.byteSize > MAX_LOGO_OUTPUT_BYTES) errors.push(`brandAssets.${asset.id}: exceeds 160 KiB logo limit`);
  }

  for (const rt of data.rateTables) {
    const bundled = BUNDLED_RATE_TABLES.find((b) => b.id === rt.id);
    if (bundled && normalizeRateTable(rt) !== normalizeRateTable(bundled as RateTable)) {
      errors.push(`rateTables.${rt.id}: bundled schedule content was modified or untrusted`);
    }
  }

  for (const slip of data.payslips) {
    if (!employeeIds.has(slip.employeeId)) {
      errors.push(`payslips.${slip.id}: employee ${slip.employeeId} is missing from employees`);
    }
    if (slip.logoAssetId && !assetIds.has(slip.logoAssetId)) {
      errors.push(`payslips.${slip.id}: logo asset ${slip.logoAssetId} is missing`);
    }
    if (!rateIds.has(slip.rateSetId)) {
      errors.push(`payslips.${slip.id}: embedded rate set ${slip.rateSetId} is missing from rateTables`);
    }
    const expectedRate = data.rateTables.find((r) => r.id === slip.rateSetId);
    if (expectedRate && normalizeRateTable(expectedRate) !== normalizeRateTable(slip.input.rates as RateTable)) {
      errors.push(`payslips.${slip.id}: embedded rate table does not match stored rate table`);
    }
  }

  for (const v of data.voidedPayslips) {
    if (!employeeIds.has(v.snapshot.employeeId)) {
      errors.push(`voidedPayslips.${v.issueRef}: employee is missing from employees`);
    }
  }

  const groups = new Map<string, PayslipSnapshot[]>();
  for (const p of data.payslips) {
    const key = `${p.employeeId}|${p.taxYear}`;
    const arr = groups.get(key) ?? [];
    arr.push(p);
    groups.set(key, arr);
  }
  for (const [key, slips] of groups) {
    slips.sort((a, b) => a.month - b.month);
    const cumulative = {
      cashGrossCents: 0,
      taxableGrossCents: 0,
      employeeNisCents: 0,
      employerNisCents: 0,
      hsCents: 0,
      payeCents: 0,
      netCents: 0,
      preTaxDeductionsCents: 0,
      postTaxDeductionsCents: 0,
    };
    for (const slip of slips) {
      const cur = calculationToYtd(slip.result);
      cumulative.cashGrossCents += cur.cashGrossCents;
      cumulative.taxableGrossCents += cur.taxableGrossCents;
      cumulative.employeeNisCents += cur.employeeNisCents;
      cumulative.employerNisCents += cur.employerNisCents;
      cumulative.hsCents += cur.hsCents;
      cumulative.payeCents += cur.payeCents;
      cumulative.netCents += cur.netCents;
      cumulative.preTaxDeductionsCents += cur.preTaxDeductionsCents ?? 0;
      cumulative.postTaxDeductionsCents += cur.postTaxDeductionsCents ?? 0;
      const y = slip.ytd;
      if (
        y.cashGrossCents !== cumulative.cashGrossCents ||
        y.taxableGrossCents !== cumulative.taxableGrossCents ||
        y.employeeNisCents !== cumulative.employeeNisCents ||
        y.employerNisCents !== cumulative.employerNisCents ||
        y.hsCents !== cumulative.hsCents ||
        y.payeCents !== cumulative.payeCents ||
        y.netCents !== cumulative.netCents ||
        (y.preTaxDeductionsCents ?? 0) !== cumulative.preTaxDeductionsCents ||
        (y.postTaxDeductionsCents ?? 0) !== cumulative.postTaxDeductionsCents
      ) {
        errors.push(`payslips.${slip.id}: YTD snapshot is inconsistent with active payslips in ${key}`);
        break;
      }
    }
  }

  for (const r of data.remittances) {
    const expectedId = `${r.taxYear}-${String(r.month).padStart(2, '0')}`;
    if (r.id !== expectedId) errors.push(`remittances.${r.id}: id must be ${expectedId}`);
  }

  return errors;
}

export type ParseBackupResult =
  | { ok: true; envelope: BackupEnvelope; migratedFrom?: number }
  | { ok: false; errors: string[] };

export function parseBackupText(text: string): ParseBackupResult {
  const byteLength = new TextEncoder().encode(text).byteLength;
  if (byteLength > MAX_BACKUP_FILE_BYTES) {
    return { ok: false, errors: [`File exceeds the 50 MiB backup limit (${byteLength} bytes).`] };
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, errors: ['File is not valid JSON.'] };
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['Backup must be a JSON object.'] };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.format !== BACKUP_FORMAT) {
    return { ok: false, errors: ['Choose a valid Dingo backup file.'] };
  }
  if (typeof obj.schemaVersion !== 'number' || !Number.isInteger(obj.schemaVersion) || obj.schemaVersion < 1) {
    return { ok: false, errors: ['schemaVersion: missing or invalid'] };
  }
  if (obj.schemaVersion > BACKUP_SCHEMA_VERSION) {
    return {
      ok: false,
      errors: [`schemaVersion: backup schema ${obj.schemaVersion} is newer than supported (${BACKUP_SCHEMA_VERSION}). Update the app first.`],
    };
  }
  if (obj.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return { ok: false, errors: [`schemaVersion: no migration path from version ${obj.schemaVersion}`] };
  }
  const parsed = BackupEnvelopeSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, errors: [`Validation failed — ${formatZodIssues(parsed.error.issues)}`] };
  }
  const invariantErrors = checkInvariants(parsed.data.data);
  if (invariantErrors.length > 0) {
    return { ok: false, errors: invariantErrors.slice(0, 10) };
  }
  return { ok: true, envelope: parsed.data };
}

export async function readBackupData(database: AppDatabase): Promise<BackupData> {
  const [
    companyProfile,
    brandAssets,
    employees,
    rateTables,
    payslips,
    settings,
    voidedPayslips,
    remittances,
  ] = await Promise.all([
    database.companyProfile.get('default'),
    database.brandAssets.toArray(),
    database.employees.toArray(),
    database.rateTables.toArray(),
    database.payslips.toArray(),
    database.settings.get('default'),
    database.voidedPayslips.toArray(),
    database.remittances.toArray(),
  ]);
  if (!settings) throw new Error('Settings are unavailable.');
  return {
    companyProfile: companyProfile ?? null,
    brandAssets: brandAssets.sort((a, b) => a.id.localeCompare(b.id)),
    employees: employees.sort((a, b) => a.id.localeCompare(b.id)),
    rateTables: rateTables.sort((a, b) => a.id.localeCompare(b.id)),
    payslips: payslips.sort((a, b) => a.id.localeCompare(b.id)),
    settings,
    voidedPayslips: voidedPayslips.sort((a, b) => a.issueRef.localeCompare(b.issueRef)),
    remittances: remittances.sort((a, b) => a.id.localeCompare(b.id)),
  };
}

export async function buildBackupEnvelope(database: AppDatabase, now: Date = new Date()): Promise<BackupEnvelope> {
  const data = await readBackupData(database);
  return BackupEnvelopeSchema.parse({
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    appVersion: APP_VERSION,
    exportedAt: now.toISOString(),
    data,
  });
}

export function backupToText(envelope: BackupEnvelope): string {
  return JSON.stringify(envelope, null, 2);
}

export interface BackupSummary {
  exportedAt: string;
  appVersion: string;
  schemaVersion: number;
  companyName: string | null;
  counts: {
    employees: number;
    payslips: number;
    voided: number;
    brandAssets: number;
    remittances: number;
    rateTables: number;
  };
  dateRange: { from: string | null; to: string | null };
}

export function summarizeBackup(envelope: BackupEnvelope): BackupSummary {
  const periods = envelope.data.payslips
    .map((p) => `${p.taxYear}-${String(p.month).padStart(2, '0')}`)
    .sort();
  return {
    exportedAt: envelope.exportedAt,
    appVersion: envelope.appVersion,
    schemaVersion: envelope.schemaVersion,
    companyName: envelope.data.companyProfile?.legalName ?? null,
    counts: {
      employees: envelope.data.employees.length,
      payslips: envelope.data.payslips.length,
      voided: envelope.data.voidedPayslips.length,
      brandAssets: envelope.data.brandAssets.length,
      remittances: envelope.data.remittances.length,
      rateTables: envelope.data.rateTables.length,
    },
    dateRange: { from: periods[0] ?? null, to: periods[periods.length - 1] ?? null },
  };
}

export interface BackupPreview extends BackupSummary {
  conflicts: string[];
  newRecords: number;
  identicalRecords: number;
}

function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export async function previewBackup(database: AppDatabase, envelope: BackupEnvelope): Promise<BackupPreview> {
  const current = await readBackupData(database);
  const summary = summarizeBackup(envelope);
  const conflicts: string[] = [];
  let newRecords = 0;
  let identicalRecords = 0;

  if (envelope.data.companyProfile && current.companyProfile) {
    if (sameJson(envelope.data.companyProfile, current.companyProfile)) identicalRecords++;
    else conflicts.push('Company profile differs — Merge keeps the current profile.');
  } else if (envelope.data.companyProfile) newRecords++;
  if (!sameJson(envelope.data.settings, current.settings)) {
    conflicts.push('Settings differ — Merge keeps current preferences.');
  } else identicalRecords++;

  const compareStore = <T>(
    label: string,
    incoming: readonly T[],
    existing: readonly T[],
    key: (t: T) => string,
  ) => {
    const existingMap = new Map(existing.map((e) => [key(e), e]));
    for (const item of incoming) {
      const k = key(item);
      const found = existingMap.get(k);
      if (!found) newRecords++;
      else if (sameJson(found, item)) identicalRecords++;
      else conflicts.push(`${label} ${k} differs — skipped in Merge.`);
    }
  };

  compareStore('Brand asset', envelope.data.brandAssets, current.brandAssets, (a) => a.id);
  compareStore('Rate table', envelope.data.rateTables, current.rateTables, (r) => r.id);
  compareStore('Employee', envelope.data.employees, current.employees, (e) => e.id);
  compareStore('Voided payslip', envelope.data.voidedPayslips, current.voidedPayslips, (v) => v.issueRef);
  compareStore('Remittance', envelope.data.remittances, current.remittances, (r) => r.id);

  const currentSlipIds = new Set(current.payslips.map((p) => p.id));
  const currentSlipKeys = new Map(current.payslips.map((p) => [`${p.employeeId}|${p.taxYear}|${p.month}`, p]));
  for (const slip of envelope.data.payslips) {
    if (currentSlipIds.has(slip.id)) {
      const existing = current.payslips.find((p) => p.id === slip.id);
      if (existing && sameJson(existing, slip)) identicalRecords++;
      else conflicts.push(`Payslip ${slip.issueRef} differs — skipped in Merge.`);
      continue;
    }
    const key = `${slip.employeeId}|${slip.taxYear}|${slip.month}`;
    if (currentSlipKeys.has(key)) {
      conflicts.push(`Payslip ${slip.issueRef} collides with an existing employee-month — skipped in Merge.`);
    } else {
      newRecords++;
    }
  }
  const currentEmpNumbers = new Map(current.employees.map((e) => [e.employeeNumber, e.id]));
  for (const emp of envelope.data.employees) {
    if (!current.employees.some((e) => e.id === emp.id)) {
      const other = currentEmpNumbers.get(emp.employeeNumber);
      if (other && other !== emp.id) conflicts.push(`Employee ${emp.employeeNumber} collides with an existing employee number — skipped in Merge.`);
    }
  }

  return { ...summary, conflicts, newRecords, identicalRecords };
}

export interface ApplyBackupResult {
  mode: 'replace' | 'merge';
  added: Record<string, number>;
  skipped: Record<string, number>;
  conflicts: string[];
  recordCounts: Record<string, number>;
}

export async function applyBackup(
  database: AppDatabase,
  envelope: BackupEnvelope,
  mode: 'replace' | 'merge',
  now: Date = new Date(),
): Promise<ApplyBackupResult> {
  const data = envelope.data;
  const iso = now.toISOString();
  const result: ApplyBackupResult = {
    mode,
    added: {},
    skipped: {},
    conflicts: [],
    recordCounts: {},
  };
  const transactionTables = [
    database.companyProfile,
    database.brandAssets,
    database.employees,
    database.rateTables,
    database.payslips,
    database.settings,
    database.drafts,
    database.voidedPayslips,
    database.remittances,
    database.auditLog,
  ] as const;

  await database.transaction('rw', transactionTables, async () => {
    if (mode === 'replace') {
      await Promise.all([
        database.companyProfile.clear(),
        database.brandAssets.clear(),
        database.employees.clear(),
        database.rateTables.clear(),
        database.payslips.clear(),
        database.settings.clear(),
        database.drafts.clear(),
        database.voidedPayslips.clear(),
        database.remittances.clear(),
      ]);
      if (data.companyProfile) await database.companyProfile.add(data.companyProfile);
      if (data.brandAssets.length) await database.brandAssets.bulkAdd(data.brandAssets);
      if (data.employees.length) await database.employees.bulkAdd(data.employees);
      const rateTables = [...data.rateTables];
      for (const bundled of BUNDLED_RATE_TABLES) {
        if (!rateTables.some((r) => r.id === bundled.id)) {
          rateTables.push({ ...bundled, createdAt: iso });
        }
      }
      if (rateTables.length) await database.rateTables.bulkAdd(rateTables);
      if (data.payslips.length) await database.payslips.bulkAdd(data.payslips);
      await database.settings.add(data.settings);
      if (data.voidedPayslips.length) await database.voidedPayslips.bulkAdd(data.voidedPayslips);
      if (data.remittances.length) await database.remittances.bulkAdd(data.remittances);
      result.added = {
        companyProfile: data.companyProfile ? 1 : 0,
        brandAssets: data.brandAssets.length,
        employees: data.employees.length,
        rateTables: data.rateTables.length,
        payslips: data.payslips.length,
        settings: 1,
        voidedPayslips: data.voidedPayslips.length,
        remittances: data.remittances.length,
      };
      result.recordCounts = { ...result.added };
      await database.auditLog.add({
        at: iso,
        action: 'backup.restored',
        entity: 'backup',
        detail: 'mode:replace',
      });
      return;
    }

    const added: Record<string, number> = {
      companyProfile: 0,
      brandAssets: 0,
      employees: 0,
      rateTables: 0,
      payslips: 0,
      settings: 0,
      voidedPayslips: 0,
      remittances: 0,
    };
    const skipped: Record<string, number> = { ...added };

    const currentCompany = await database.companyProfile.get('default');
    if (data.companyProfile) {
      if (!currentCompany) {
        await database.companyProfile.add(data.companyProfile);
        added.companyProfile = 1;
      } else if (sameJson(currentCompany, data.companyProfile)) skipped.companyProfile = 1;
      else result.conflicts.push('Company profile kept (current profile preserved).');
    }
    const currentSettings = await database.settings.get('default');
    if (currentSettings) {
      if (sameJson(currentSettings, data.settings)) skipped.settings = 1;
      else result.conflicts.push('Settings kept (current preferences preserved).');
    } else {
      await database.settings.add(data.settings);
      added.settings = 1;
    }

    for (const asset of data.brandAssets) {
      const existing = await database.brandAssets.get(asset.id);
      if (!existing) {
        await database.brandAssets.add(asset);
        added.brandAssets++;
      } else if (sameJson(existing, asset)) skipped.brandAssets++;
      else {
        result.conflicts.push(`Brand asset ${asset.id} differs — skipped.`);
        skipped.brandAssets++;
      }
    }

    for (const rt of data.rateTables) {
      const existing = await database.rateTables.get(rt.id);
      if (!existing) {
        await database.rateTables.add(rt);
        added.rateTables++;
      } else if (sameJson(existing, rt)) skipped.rateTables++;
      else {
        result.conflicts.push(`Rate table ${rt.id} differs — skipped.`);
        skipped.rateTables++;
      }
    }
    for (const bundled of BUNDLED_RATE_TABLES) {
      if (!(await database.rateTables.get(bundled.id))) {
        await database.rateTables.add({ ...bundled, createdAt: iso });
        added.rateTables++;
      }
    }

    for (const emp of data.employees) {
      const existing = await database.employees.get(emp.id);
      if (existing) {
        if (sameJson(existing, emp)) skipped.employees++;
        else {
          result.conflicts.push(`Employee ${emp.employeeNumber} differs — skipped.`);
          skipped.employees++;
        }
        continue;
      }
      const byNumber = await database.employees.where('employeeNumber').equals(emp.employeeNumber).first();
      if (byNumber) {
        result.conflicts.push(`Employee ${emp.employeeNumber} collides with existing employee number — skipped.`);
        skipped.employees++;
        continue;
      }
      await database.employees.add(emp);
      added.employees++;
    }

    for (const slip of data.payslips) {
      const existing = await database.payslips.get(slip.id);
      if (existing) {
        if (sameJson(existing, slip)) skipped.payslips++;
        else {
          result.conflicts.push(`Payslip ${slip.issueRef} differs — skipped.`);
          skipped.payslips++;
        }
        continue;
      }
      const collision = await database.payslips
        .where('[employeeId+taxYear+month]')
        .equals([slip.employeeId, slip.taxYear, slip.month])
        .first();
      if (collision) {
        result.conflicts.push(`Payslip ${slip.issueRef} collides on employee-month — skipped.`);
        skipped.payslips++;
        continue;
      }
      await database.payslips.add(slip);
      added.payslips++;
    }

    for (const v of data.voidedPayslips) {
      const existing = await database.voidedPayslips.get(v.issueRef);
      if (!existing) {
        await database.voidedPayslips.add(v);
        added.voidedPayslips++;
      } else if (sameJson(existing, v)) skipped.voidedPayslips++;
      else {
        result.conflicts.push(`Voided payslip ${v.issueRef} differs — skipped.`);
        skipped.voidedPayslips++;
      }
    }

    for (const r of data.remittances) {
      const existing = await database.remittances.get(r.id);
      if (!existing) {
        await database.remittances.add(r);
        added.remittances++;
      } else if (sameJson(existing, r)) skipped.remittances++;
      else {
        result.conflicts.push(`Remittance ${r.id} differs — skipped.`);
        skipped.remittances++;
      }
    }

    const errors = checkInvariants(await readBackupData(database));
    if (errors.length) throw new Error(`Merge cancelled. ${errors.slice(0, 3).join('; ')}`);
    result.added = added;
    result.skipped = skipped;
    result.recordCounts = {
      companyProfile: (await database.companyProfile.count()),
      brandAssets: (await database.brandAssets.count()),
      employees: (await database.employees.count()),
      rateTables: (await database.rateTables.count()),
      payslips: (await database.payslips.count()),
      settings: (await database.settings.count()),
      voidedPayslips: (await database.voidedPayslips.count()),
      remittances: (await database.remittances.count()),
    };
    await database.auditLog.add({
      at: iso,
      action: 'backup.merged',
      entity: 'backup',
      detail: `added:${Object.values(added).reduce((a, b) => a + b, 0)} conflicts:${result.conflicts.length}`,
    });
  });

  await scheduleDesktopSync(database);
  return result;
}

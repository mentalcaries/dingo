import { invoke } from '@tauri-apps/api/core';
import type { AppDatabase } from './db';
import type { CompanyProfile, Draft, Employee, PayslipSnapshot, RateTable } from '@/domain/types';
import type {
  AppSettings,
  AuditEntry,
  BrandAsset,
  RemittanceRecord,
  VoidedPayslip,
} from '@/domain/schemas';
import { isDesktop } from '@/platform/runtime';

export interface DesktopDatabasePayload {
  meta: Record<string, string>;
  companyProfile: CompanyProfile | null;
  brandAssets: BrandAsset[];
  employees: Employee[];
  rateTables: RateTable[];
  payslips: PayslipSnapshot[];
  voidedPayslips: VoidedPayslip[];
  drafts: Draft[];
  remittances: RemittanceRecord[];
  settings: AppSettings | null;
  auditLog: AuditEntry[];
}

export interface DesktopDbInfo {
  path: string;
  sizeBytes: number;
  exists: boolean;
}

export interface DesktopSyncSnapshot {
  pending: boolean;
  error: string | null;
}

type SyncListener = (snapshot: DesktopSyncSnapshot) => void;

let migratedFlag = false;
let queue: Promise<void> = Promise.resolve();
let pendingCount = 0;
let lastError: string | null = null;
const listeners = new Set<SyncListener>();

function snapshot(): DesktopSyncSnapshot {
  return { pending: pendingCount > 0, error: lastError };
}

function emit(): void {
  const current = snapshot();
  for (const listener of listeners) listener(current);
}

async function buildPayload(
  database: AppDatabase,
  opts?: { meta?: Record<string, string> },
): Promise<DesktopDatabasePayload> {
  const [
    companyProfile,
    brandAssets,
    employees,
    rateTables,
    payslips,
    voidedPayslips,
    drafts,
    remittances,
    settings,
    auditLog,
  ] = await Promise.all([
    database.companyProfile.get('default'),
    database.brandAssets.toArray(),
    database.employees.toArray(),
    database.rateTables.toArray(),
    database.payslips.toArray(),
    database.voidedPayslips.toArray(),
    database.drafts.toArray(),
    database.remittances.toArray(),
    database.settings.get('default'),
    database.auditLog.toArray(),
  ]);

  const meta: Record<string, string> = {
    schema_version: '1',
    indexeddb_migrated: migratedFlag ? 'true' : 'false',
    ...(opts?.meta ?? {}),
  };
  return {
    meta,
    companyProfile: companyProfile ?? null,
    brandAssets,
    employees,
    rateTables,
    payslips,
    voidedPayslips,
    drafts,
    remittances,
    settings: settings ?? null,
    auditLog,
  };
}

function sameKeySet<T>(label: string, expected: readonly T[], actual: readonly T[], key: (item: T) => string): void {
  if (expected.length !== actual.length) {
    throw new Error(`Database migration verification failed: ${label} count mismatch.`);
  }
  const expectedKeys = expected.map(key).sort();
  const actualKeys = actual.map(key).sort();
  for (let i = 0; i < expectedKeys.length; i++) {
    if (expectedKeys[i] !== actualKeys[i]) {
      throw new Error(`Database migration verification failed: ${label} records do not match.`);
    }
  }
}

function verifyMigratedData(expected: DesktopDatabasePayload, actual: DesktopDatabasePayload | null): void {
  if (!actual) {
    throw new Error('Database migration verification failed: saved database could not be read back.');
  }
  if ((expected.companyProfile?.legalName ?? null) !== (actual.companyProfile?.legalName ?? null)) {
    throw new Error('Database migration verification failed: company profile mismatch.');
  }
  if (!!expected.companyProfile !== !!actual.companyProfile) {
    throw new Error('Database migration verification failed: company profile mismatch.');
  }
  if (!!expected.settings !== !!actual.settings) {
    throw new Error('Database migration verification failed: settings mismatch.');
  }
  const arrays: Array<[string, Array<{ key: string }>, Array<{ key: string }>]> = [
    ['brandAssets', expected.brandAssets.map((a) => ({ key: a.id })), (actual.brandAssets ?? []).map((a) => ({ key: a.id }))],
    ['employees', expected.employees.map((e) => ({ key: e.id })), (actual.employees ?? []).map((e) => ({ key: e.id }))],
    ['rateTables', expected.rateTables.map((r) => ({ key: r.id })), (actual.rateTables ?? []).map((r) => ({ key: r.id }))],
    ['payslips', expected.payslips.map((p) => ({ key: `${p.id}|${p.issueRef}` })), (actual.payslips ?? []).map((p) => ({ key: `${p.id}|${p.issueRef}` }))],
    ['voidedPayslips', expected.voidedPayslips.map((v) => ({ key: v.issueRef })), (actual.voidedPayslips ?? []).map((v) => ({ key: v.issueRef }))],
    ['drafts', expected.drafts.map((d) => ({ key: d.id })), (actual.drafts ?? []).map((d) => ({ key: d.id }))],
    ['remittances', expected.remittances.map((r) => ({ key: r.id })), (actual.remittances ?? []).map((r) => ({ key: r.id }))],
  ];
  for (const [label, left, right] of arrays) {
    sameKeySet(label, left, right, (item) => item.key);
  }
  const auditKey = (a: AuditEntry) => `${a.at}|${a.action}|${a.entity}|${a.entityId ?? ''}`;
  sameKeySet('auditLog', expected.auditLog, actual.auditLog ?? [], auditKey);
}

export async function hydrateDesktopDatabase(database: AppDatabase): Promise<{ migrated: boolean }> {
  if (!isDesktop()) return { migrated: false };

  const data = await invoke<DesktopDatabasePayload | null>('db_load_all');
  if (data !== null) {
    migratedFlag = data.meta?.indexeddb_migrated === 'true';
    const tables = [
      database.companyProfile,
      database.brandAssets,
      database.employees,
      database.rateTables,
      database.payslips,
      database.voidedPayslips,
      database.drafts,
      database.remittances,
      database.settings,
      database.auditLog,
    ] as const;
    await database.transaction('rw', tables, async () => {
      await Promise.all(tables.map((table) => table.clear()));
      if (data.companyProfile) await database.companyProfile.add(data.companyProfile);
      if (data.brandAssets?.length) await database.brandAssets.bulkAdd(data.brandAssets);
      if (data.employees?.length) await database.employees.bulkAdd(data.employees);
      if (data.rateTables?.length) await database.rateTables.bulkAdd(data.rateTables);
      if (data.payslips?.length) await database.payslips.bulkAdd(data.payslips);
      if (data.voidedPayslips?.length) await database.voidedPayslips.bulkAdd(data.voidedPayslips);
      if (data.drafts?.length) await database.drafts.bulkAdd(data.drafts);
      if (data.remittances?.length) await database.remittances.bulkAdd(data.remittances);
      if (data.settings) await database.settings.add(data.settings);
      if (data.auditLog?.length) await database.auditLog.bulkAdd(data.auditLog);
    });
    return { migrated: false };
  }

  const existingCounts = await Promise.all([
    database.companyProfile.count(),
    database.brandAssets.count(),
    database.employees.count(),
    database.payslips.count(),
    database.voidedPayslips.count(),
    database.drafts.count(),
    database.remittances.count(),
  ]);
  if (existingCounts.every((count) => count === 0)) {
    return { migrated: false };
  }

  const payload = await buildPayload(database, {
    meta: { schema_version: '1', indexeddb_migrated: 'true' },
  });
  await invoke<void>('db_save_all', { payload });
  const stored = await invoke<DesktopDatabasePayload | null>('db_load_all');
  verifyMigratedData(payload, stored);
  migratedFlag = true;
  return { migrated: true };
}

export function scheduleDesktopSync(
  database: AppDatabase,
  opts?: { meta?: Record<string, string> },
): Promise<void> {
  if (!isDesktop()) return Promise.resolve();

  pendingCount += 1;
  emit();

  const run = async (): Promise<void> => {
    try {
      const payload = await buildPayload(database, opts);
      await invoke<void>('db_save_all', { payload });
      if (payload.meta.indexeddb_migrated === 'true') migratedFlag = true;
      lastError = null;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      throw err;
    } finally {
      pendingCount -= 1;
      emit();
    }
  };

  const next = queue.then(run, run);
  queue = next.catch(() => undefined);
  return next;
}

export function retryDesktopSync(database: AppDatabase): Promise<void> {
  return scheduleDesktopSync(database);
}

export function subscribeDesktopSync(listener: SyncListener): () => void {
  listeners.add(listener);
  listener(snapshot());
  return () => {
    listeners.delete(listener);
  };
}

export function getDesktopSyncSnapshot(): DesktopSyncSnapshot {
  return snapshot();
}

export async function flushDesktopSync(): Promise<void> {
  await queue;
}

export async function getDesktopDbInfo(): Promise<DesktopDbInfo | null> {
  if (!isDesktop()) return null;
  return invoke<DesktopDbInfo>('db_info');
}

export async function revealDesktopDbFolder(): Promise<void> {
  if (!isDesktop()) return;
  await invoke<void>('db_reveal_folder');
}

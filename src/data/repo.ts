import type { AppDatabase } from './db';
import type { CompanyProfile, Draft, Employee } from '@/domain/types';
import type { AppSettings, BrandAsset, RemittanceRecord } from '@/domain/schemas';
import { scheduleDesktopSync } from './desktopSync';
import {
  CompanyProfileSchema,
  DraftSchema,
  EmployeeSchema,
  SettingsSchema,
  RemittanceRecordSchema,
  BrandAssetSchema,
} from '@/domain/schemas';

export async function saveCompanyProfile(
  database: AppDatabase,
  profile: Omit<CompanyProfile, 'updatedAt'> & { updatedAt?: string },
): Promise<CompanyProfile> {
  const parsed = CompanyProfileSchema.parse({
    ...profile,
    id: 'default',
    updatedAt: new Date().toISOString(),
  });
  await database.transaction('rw', database.companyProfile, database.auditLog, async () => {
    await database.companyProfile.put(parsed);
    await database.auditLog.add({
      at: parsed.updatedAt,
      action: 'company.saved',
      entity: 'company',
      entityId: 'default',
    });
  });
  await scheduleDesktopSync(database);
  return parsed;
}

export async function saveEmployee(
  database: AppDatabase,
  employee: Employee,
  draftUpdates: readonly {
    draft: Draft;
    pay: Pick<Draft, 'baseSalaryCents' | 'additions' | 'deductions'>;
  }[] = [],
): Promise<Employee> {
  const parsed = EmployeeSchema.parse({
    ...employee,
    id: employee.id || crypto.randomUUID?.() || `emp_${Date.now()}`,
    updatedAt: new Date().toISOString(),
  });
  const tables = [database.employees, database.auditLog, database.drafts, database.payslips];
  await database.transaction('rw', tables, async () => {
    const existing = await database.employees.get(parsed.id);
    const byNumber = await database.employees.where('employeeNumber').equals(parsed.employeeNumber).first();
    if (byNumber && byNumber.id !== parsed.id) {
      throw new Error(`Employee number ${parsed.employeeNumber} is already used by ${byNumber.fullName}.`);
    }
    const record: Employee = existing
      ? { ...parsed, createdAt: existing.createdAt, historyOnly: false }
      : parsed;
    await database.employees.put(record);
    for (const { draft, pay } of draftUpdates) {
      const stored = await database.drafts.get(draft.id);
      if (!stored || stored.employeeId !== record.id || stored.revision !== draft.revision ||
          stored.updatedAt !== draft.updatedAt) {
        throw new Error('A pending payslip changed. Reload before updating employee defaults.');
      }
      const saved = await database.payslips.where('[employeeId+taxYear+month]')
        .equals([record.id, stored.taxYear, stored.month]).first();
      if (saved) throw new Error('A payslip was saved. Reload before updating employee defaults.');
      await database.drafts.put(DraftSchema.parse({
        ...stored,
        identity: record,
        baseSalaryCents: pay.baseSalaryCents,
        additions: pay.additions,
        deductions: pay.deductions,
        revision: stored.revision + 1,
        updatedAt: record.updatedAt,
      }));
    }
    await database.auditLog.add({
      at: record.updatedAt,
      action: existing ? 'employee.updated' : 'employee.created',
      entity: 'employee',
      entityId: record.id,
    });
  });
  await scheduleDesktopSync(database);
  return parsed;
}

export async function setEmployeeStatus(
  database: AppDatabase,
  employeeId: string,
  status: 'active' | 'archived',
  extra?: Partial<Pick<Employee, 'historyOnly'>>,
): Promise<void> {
  await database.transaction('rw', database.employees, database.auditLog, async () => {
    const existing = await database.employees.get(employeeId);
    if (!existing) throw new Error('Employee not found.');
    const now = new Date().toISOString();
    const updated: Employee = { ...existing, status, ...(extra ?? {}), updatedAt: now };
    if (status === 'active') delete updated.historyOnly;
    await database.employees.put(updated);
    await database.auditLog.add({
      at: now,
      action: status === 'archived' ? 'employee.archived' : 'employee.restored',
      entity: 'employee',
      entityId: employeeId,
    });
  });
  await scheduleDesktopSync(database);
}

export async function saveDraftRecord(database: AppDatabase, draft: Draft): Promise<void> {
  const parsed = DraftSchema.parse(draft);
  await database.transaction('rw', database.drafts, database.payslips, async () => {
    const issued = await database.payslips.where('[employeeId+taxYear+month]')
      .equals([draft.employeeId, draft.taxYear, draft.month]).first();
    if (issued) throw new Error('This payslip was issued in another window. Copy any edits you need before discarding this draft.');
    const stored = await database.drafts.get(parsed.id);
    if (stored && (stored.revision > parsed.revision ||
        (stored.revision === parsed.revision && stored.updatedAt !== parsed.updatedAt))) {
      throw new Error('Another window changed this draft. Reload before continuing.');
    }
    await database.drafts.put(parsed);
  });
  await scheduleDesktopSync(database);
}

export async function deleteDraftRecord(database: AppDatabase, draftId: string): Promise<void> {
  await database.transaction('rw', database.drafts, async () => {
    await database.drafts.delete(draftId);
  });
  await scheduleDesktopSync(database);
}

export async function saveSettings(database: AppDatabase, settings: AppSettings): Promise<void> {
  const parsed = SettingsSchema.parse({ ...settings, id: 'default', updatedAt: new Date().toISOString() });
  await database.settings.put(parsed);
  await scheduleDesktopSync(database);
}

export async function patchSettings(database: AppDatabase, patch: Partial<AppSettings>): Promise<void> {
  await database.transaction('rw', database.settings, async () => {
    const current = await database.settings.get('default');
    if (!current) throw new Error('Settings missing.');
    const parsed = SettingsSchema.parse({ ...current, ...patch, id: 'default', updatedAt: new Date().toISOString() });
    await database.settings.put(parsed);
  });
  await scheduleDesktopSync(database);
}

export async function clearAllData(database: AppDatabase): Promise<void> {
  const now = new Date().toISOString();
  const tables = [
    database.companyProfile,
    database.brandAssets,
    database.employees,
    database.payslips,
    database.drafts,
    database.voidedPayslips,
    database.remittances,
    database.auditLog,
    database.settings,
  ] as const;
  await database.transaction('rw', tables, async () => {
    await Promise.all([
      database.companyProfile.clear(),
      database.brandAssets.clear(),
      database.employees.clear(),
      database.payslips.clear(),
      database.drafts.clear(),
      database.voidedPayslips.clear(),
      database.remittances.clear(),
      database.auditLog.clear(),
    ]);
    const current = await database.settings.get('default');
    if (!current) throw new Error('Settings missing.');
    const parsed = SettingsSchema.parse({
      ...current,
      setupDismissed: false,
      lastBackupAt: null,
      view: 'studio',
      selectedEmployeeId: null,
      updatedAt: now,
    });
    await database.settings.put(parsed);
  });
  await scheduleDesktopSync(database, { meta: { schema_version: '1', indexeddb_migrated: 'true' } });
}

export async function markBackupExported(database: AppDatabase, iso: string): Promise<void> {
  await database.transaction('rw', database.settings, database.auditLog, async () => {
    const current = await database.settings.get('default');
    if (current) await database.settings.put({ ...current, lastBackupAt: iso, updatedAt: iso });
    await database.auditLog.add({ at: iso, action: 'backup.exported', entity: 'backup' });
  });
  await scheduleDesktopSync(database);
}

export async function saveBrandAsset(database: AppDatabase, asset: BrandAsset): Promise<BrandAsset> {
  const parsed = BrandAssetSchema.parse(asset);
  await database.brandAssets.put(parsed);
  await scheduleDesktopSync(database);
  return parsed;
}

export async function saveRemittance(database: AppDatabase, record: RemittanceRecord): Promise<RemittanceRecord> {
  const parsed = RemittanceRecordSchema.parse(record);
  await database.transaction('rw', database.remittances, database.auditLog, async () => {
    await database.remittances.put(parsed);
    await database.auditLog.add({
      at: parsed.updatedAt,
      action: 'remittance.updated',
      entity: 'remittance',
      entityId: parsed.id,
    });
  });
  await scheduleDesktopSync(database);
  return parsed;
}

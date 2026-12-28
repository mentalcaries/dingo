import Dexie, { type EntityTable } from 'dexie';
import type { CompanyProfile, Draft, Employee, PayslipSnapshot, RateTable } from '@/domain/types';
import type { AppSettings, AuditEntry, BrandAsset, RemittanceRecord, VoidedPayslip } from '@/domain/schemas';
import { DB_NAME } from './constants';

export class AppDatabase extends Dexie {
  companyProfile!: EntityTable<CompanyProfile, 'id'>;
  brandAssets!: EntityTable<BrandAsset, 'id'>;
  employees!: EntityTable<Employee, 'id'>;
  rateTables!: EntityTable<RateTable, 'id'>;
  payslips!: EntityTable<PayslipSnapshot, 'id'>;
  settings!: EntityTable<AppSettings, 'id'>;
  auditLog!: EntityTable<AuditEntry, 'id'>;
  drafts!: EntityTable<Draft, 'id'>;
  voidedPayslips!: EntityTable<VoidedPayslip, 'issueRef'>;
  remittances!: EntityTable<RemittanceRecord, 'id'>;

  constructor(name: string = DB_NAME) {
    super(name);

    this.version(1).stores({
      companyProfile: 'id',
      brandAssets: 'id',
      employees: 'id, &employeeNumber, status, fullName',
      rateTables: 'id, [taxYear+effectiveFrom+revision]',
      payslips:
        'id, employeeId, [employeeId+taxYear], &[employeeId+taxYear+month], [taxYear+month], generatedAt',
      settings: 'id',
      auditLog: '++id, at, [entity+entityId]',
      drafts: 'id, draftKey, employeeId, [taxYear+month]',
      voidedPayslips: 'issueRef, employeeId, [employeeId+taxYear]',
      remittances: 'id, [taxYear+month]',
    });

    this.payslips.hook('updating', () => {
      throw new Error('Payslips are immutable. Delete and re-issue instead of editing.');
    });
  }
}

export const db = new AppDatabase();

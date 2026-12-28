import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppDatabase } from '@/data/db';
import { seedDatabase } from '@/data/seed';
import {
  clearAllData,
  deleteDraftRecord,
  patchSettings,
  saveBrandAsset,
  saveCompanyProfile,
  saveDraftRecord,
  saveEmployee,
  saveRemittance,
} from '@/data/repo';
import { createPresetDeduction, createPresetEarning } from '@/domain/earnings';
import {
  getLaterSavedMonths,
  issueDraft,
  makePayslipId,
  replacePayslip,
  voidPayslip,
  IssueError,
} from '@/data/issue';
import {
  applyBackup,
  backupToText,
  buildBackupEnvelope,
  parseBackupText,
  previewBackup,
} from '@/data/backup';
import { calculatePayroll } from '@/domain/payroll';
import { planPages } from '@/paper/layout';
import { projectionFromSnapshot } from '@/paper/projection';
import { getRateTableForPeriod } from '@/domain/rates/schedules';
import { validateIssue } from '@/domain/validate';
import { PayslipSnapshotSchema, type BrandAsset } from '@/domain/schemas';
import {
  EMPTY_YTD,
  type CompanyProfile,
  type Draft,
  type Employee,
  type PayslipSnapshot,
  type Policy,
  type RateTable,
  type Ytd,
} from '@/domain/types';
import {
  createDraftForPeriod,
  schedulePay,
  draftDiffersFromDefaults,
  employeePeriodStatus,
  isEmployeeEligibleForPeriod,
  isSelectablePayPeriod,
} from '@/v2/engine';
import {
  flushDesktopSync,
  getDesktopDbInfo,
  getDesktopSyncSnapshot,
  hydrateDesktopDatabase,
  revealDesktopDbFolder,
  scheduleDesktopSync,
  subscribeDesktopSync,
} from '@/data/desktopSync';

let db: AppDatabase;
let counter = 0;

beforeEach(async () => {
  counter += 1;
  db = new AppDatabase(`tt-payslip-test-${counter}`);
  await db.open();
});

afterEach(async () => {
  vi.useRealTimers();
  await db.delete();
});

const company: CompanyProfile = {
  id: 'default',
  legalName: 'Cocoyea Trading Ltd',
  tradeName: 'Cocoyea',
  address: '12 King Street, Port of Spain',
  phone: '+1 868 555 0100',
  email: 'payroll@cocoyea.example',
  birFileNumber: '1234567',
  payeAccountNumber: 'PYE-12345678',
  nisEmployerRegistrationNumber: 'NIS-EMP-001',
  logoAssetId: null,
  printBusinessAddress: true,
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const employee: Employee = {
  id: 'emp-001',
  employeeNumber: 'E-0001',
  fullName: 'Anika Mohammed',
  jobTitle: 'Operations Manager',
  department: 'Operations',
  nisNumber: '010123456',
  birNumber: '0001234567',
  dateOfBirth: '1994-06-15',
  startDate: '2026-01-01',
  payFrequency: 'monthly',
  baseSalaryCents: 1_000_000,
  defaultAllowances: [],
  defaultDeductions: [],
  td1Reliefs: {
    tertiaryEducationAnnualCents: 0,
    firstTimeHomeAnnualCents: 0,
    alimonyAnnualCents: 0,
    outsidePoolAnnualCents: 0,
  },
  inReceiptOfRetirementBenefit: false,
  status: 'active',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const policy: Policy = { payeMethod: 'annualized', belowFloorHS: 'ird', conventionVersion: 'test' };

function makeDraft(overrides: Partial<Draft> = {}): Draft {
  return {
    id: 'draft_emp-001_2026-01',
    draftKey: 'draft_emp-001_2026-01',
    employeeId: employee.id,
    taxYear: 2026,
    month: 1,
    identity: employee,
    isOneOff: false,
    payDate: '2026-01-31',
    baseSalaryCents: 1_000_000,
    unpaidDays: 0,
    additions: [],
    deductions: [],
    td1Reliefs: employee.td1Reliefs,
    revision: 1,
    updatedAt: '2026-01-15T00:00:00.000Z',
    ...overrides,
  };
}

async function issueFirstPayslip(database: AppDatabase = db, d = makeDraft(), prior = EMPTY_YTD) {
  const rates = getRateTableForPeriod(d.taxYear, d.month)!;
  const result = calculatePayroll({
    employee: { dateOfBirth: d.identity.dateOfBirth, startDate: d.identity.startDate },
    year: d.taxYear,
    month: d.month,
    payDate: d.payDate,
    baseSalaryCents: d.baseSalaryCents,
    unpaidDays: d.unpaidDays,
    additions: d.additions,
    deductions: d.deductions,
    td1: d.td1Reliefs,
    policy,
    rates,
    priorMonths: 0,
    priorPoolPaidCents: 0,
  });
  const issues = validateIssue({ draft: d, company, result, period: { year: d.taxYear, month: d.month } });
  const warnings = issues.filter((i) => i.severity === 'warn').map((i) => i.message);
  const snapshot = await issueDraft(database, {
    draft: d,
    company,
    result,
    priorYtd: prior,
    priorMonths: d.month - 1,
    priorPoolPaidCents: 0,
    acknowledgedWarnings: warnings,
    paper: 'A4',
    rates,
    policy,
    generatedAt: new Date('2026-01-31T12:00:00.000Z'),
  });
  return snapshot;
}

describe('Database seeding and repositories', () => {
  it.each([
    { employeeNumber: 'e-0001' }, { nisNumber: '010-123-456' }, { birNumber: '1234567' },
  ])('refuses a separate one-off history for %o', async match => {
    await seedDatabase(db);
    await saveEmployee(db, employee);
    await issueFirstPayslip();
    const identity = { ...employee, id: 'new', employeeNumber: 'E-9999', nisNumber: '', birNumber: '', ...match };
    const draft = makeDraft({ employeeId: identity.id, identity, isOneOff: true });
    await expect(issueFirstPayslip(db, draft)).rejects.toThrow(/link existing employee/i);
    expect(await db.employees.count()).toBe(1);
    expect(await db.payslips.count()).toBe(1);
  });

  it('seeds bundled rate tables and default settings idempotently', async () => {
    await seedDatabase(db, new Date('2026-01-05T10:00:00.000Z'));
    await seedDatabase(db, new Date('2026-01-06T10:00:00.000Z'));
    const tables = await db.rateTables.toArray();
    expect(tables.map((t) => t.id).sort()).toEqual(['nis-hs-paye-2026-r1', 'nis-hs-paye-2027-r1']);
    const settings = await db.settings.get('default');
    expect(settings?.space).toBe('linen');
    expect(settings?.payeMethod).toBe('cumulative');
    expect(settings?.period).toEqual({ year: 2026, month: 1 });

    const first = tables.find((t) => t.id === 'nis-hs-paye-2026-r1');
    expect(first?.createdAt).toBe('2026-01-05T10:00:00.000Z');
  });

  it('saves company and employee profiles and enforces unique employee numbers', async () => {
    const saved = await saveCompanyProfile(db, company);
    expect(saved.legalName).toBe('Cocoyea Trading Ltd');
    await saveEmployee(db, employee);
    await expect(
      saveEmployee(db, { ...employee, id: 'emp-002' }),
    ).rejects.toThrow(/already used/);
  });

  it('stores and removes drafts', async () => {
    const d = makeDraft();
    await saveDraftRecord(db, d);
    expect((await db.drafts.get(d.id))?.revision).toBe(1);
    await db.drafts.delete(d.id);
    expect(await db.drafts.get(d.id)).toBeUndefined();
  });
});

it('retains concurrent period and employee selections', async () => {
  await seedDatabase(db);
  const period = { year: 2026, month: 3 };
  await Promise.all([
    patchSettings(db, { period }),
    patchSettings(db, { selectedEmployeeId: employee.id }),
  ]);
  expect(await db.settings.get('default')).toMatchObject({ period, selectedEmployeeId: employee.id });
});

it('retains partial draft edits without issuing unlabeled earnings', async () => {
  const draft = makeDraft({
    additions: [{ ...createPresetEarning('bonus', 5000), label: '' }],
    baseSalaryCents: 987654,
  });
  await saveDraftRecord(db, draft);
  expect(await db.drafts.get(draft.id)).toMatchObject({ baseSalaryCents: 987654, additions: [{ label: '' }] });
  await expect(issueFirstPayslip(db, draft)).rejects.toThrow(/label is required/i);
});

describe('Immutable payslip issue, void and duplicate protection', () => {
  it('keeps contribution dates and class details out of the payslip body', async () => {
    const snapshot = await issueFirstPayslip();
    const projection = projectionFromSnapshot(snapshot);
    expect(snapshot.mondayDates.length).toBeGreaterThan(0);
    expect(projection.pay).not.toHaveProperty('mondayDates');
    expect(JSON.stringify(planPages(projection))).not.toMatch(/Monday|Class [IVX]+|TD1/i);
    expect(projection.totals.netPayCents).toBe(snapshot.result.netPayCents);
  });

  it('issues a frozen snapshot, deletes the draft and blocks in-place updates', async () => {
    await seedDatabase(db);
    await saveCompanyProfile(db, company);
    await saveEmployee(db, employee);
    const draft = makeDraft();
    await saveDraftRecord(db, draft);
    const snapshot = await issueFirstPayslip();
    expect(snapshot.id).toBe(makePayslipId(employee.id, 2026, 1));
    expect(snapshot.result.netPayCents).toBe(1_000_000 - 48_800 - 3_300 - 53_248);
    expect(snapshot.ytd.cashGrossCents).toBe(1_000_000);
    await expect(saveDraftRecord(db, { ...draft, revision: 2, baseSalaryCents: 1_200_000 }))
      .rejects.toThrow(/issued in another window/i);
    expect(await db.drafts.get(draft.id)).toBeUndefined();
    expect(PayslipSnapshotSchema.safeParse(snapshot).success).toBe(true);

    await expect(
      db.payslips.put({ ...snapshot, issueRef: 'TAMPERED' }),
    ).rejects.toThrow(/immutable/i);

    const rates = getRateTableForPeriod(2026, 1)!;
    const result = calculatePayroll({
      employee: { dateOfBirth: employee.dateOfBirth, startDate: employee.startDate },
      year: 2026,
      month: 1,
      baseSalaryCents: 1_000_000,
      unpaidDays: 0,
      additions: [],
      deductions: [],
      td1: draft.td1Reliefs,
      policy,
      rates,
    });
    await expect(
      issueDraft(db, {
        draft,
        company,
        result,
        priorYtd: snapshot.ytd,
        priorMonths: 0,
        priorPoolPaidCents: 0,
        acknowledgedWarnings: [],
        paper: 'A4',
        rates,
        policy,
      }),
    ).rejects.toBeInstanceOf(IssueError);
  });

  it('voids the latest month into the retained archive and allows reissue', async () => {
    await seedDatabase(db);
    const snapshot = await issueFirstPayslip();
    await voidPayslip(db, snapshot.id, 'Wrong bonus amount', new Date('2026-02-02T09:00:00.000Z'));
    expect(await db.payslips.get(snapshot.id)).toBeUndefined();
    const voided = await db.voidedPayslips.get(snapshot.issueRef);
    expect(voided?.reason).toBe('Wrong bonus amount');
    expect(voided?.snapshot.id).toBe(snapshot.id);
    await expect(voidPayslip(db, snapshot.id, 'again')).rejects.toThrow(/not found/i);

    const reissued = await issueFirstPayslip();
    expect(reissued.id).toBe(snapshot.id);
    expect(reissued.issueRef).not.toBe(snapshot.issueRef);
  });

  it('blocks earlier insertions behind a later saved month and requires newest-first voids', async () => {
    await seedDatabase(db);

    const febDraft = makeDraft({
      id: 'draft_feb',
      draftKey: 'draft_feb',
      month: 2,
      payDate: '2026-02-28',
      identity: { ...employee, startDate: '2026-01-01' },
    });
    const ratesFeb = getRateTableForPeriod(2026, 2)!;
    const febResult = calculatePayroll({
      employee: { dateOfBirth: employee.dateOfBirth, startDate: employee.startDate },
      year: 2026,
      month: 2,
      payDate: febDraft.payDate,
      baseSalaryCents: 1_000_000,
      unpaidDays: 0,
      additions: [],
      deductions: [],
      td1: febDraft.td1Reliefs,
      policy,
      rates: ratesFeb,
      priorMonths: 1,
    });
    const febWarnings = validateIssue({
      draft: febDraft,
      company,
      result: febResult,
      period: { year: 2026, month: 2 },
    })
      .filter((i) => i.severity === 'warn')
      .map((i) => i.message);
    const feb = await issueDraft(db, {
      draft: febDraft,
      company,
      result: febResult,
      priorYtd: {
        cashGrossCents: 0,
        taxableGrossCents: 0,
        employeeNisCents: 0,
        employerNisCents: 0,
        hsCents: 0,
        payeCents: 0,
        netCents: 0,
        preTaxDeductionsCents: 0,
        postTaxDeductionsCents: 0,
      },
      priorMonths: 0,
      priorPoolPaidCents: 0,
      acknowledgedWarnings: febWarnings,
      paper: 'A4',
      rates: ratesFeb,
      policy,
    });

    const janDraft = makeDraft();
    const ratesJan = getRateTableForPeriod(2026, 1)!;
    const janResult = calculatePayroll({
      employee: { dateOfBirth: employee.dateOfBirth, startDate: employee.startDate },
      year: 2026,
      month: 1,
      baseSalaryCents: 1_000_000,
      unpaidDays: 0,
      additions: [],
      deductions: [],
      td1: janDraft.td1Reliefs,
      policy,
      rates: ratesJan,
    });
    await expect(
      issueDraft(db, {
        draft: janDraft,
        company,
        result: janResult,
        priorYtd: {
          cashGrossCents: 0,
          taxableGrossCents: 0,
          employeeNisCents: 0,
          employerNisCents: 0,
          hsCents: 0,
          payeCents: 0,
          netCents: 0,
          preTaxDeductionsCents: 0,
          postTaxDeductionsCents: 0,
        },
        priorMonths: 0,
        priorPoolPaidCents: 0,
        acknowledgedWarnings: validateIssue({ draft: janDraft, company, result: janResult, period: { year: 2026, month: 1 } }).filter((i) => i.severity === 'warn').map((i) => i.message),
        paper: 'A4',
        rates: ratesJan,
        policy,
      }),
    ).rejects.toThrow(/later saved month/i);

    expect(feb.startDate).toBe('2026-02-01');
    expect(feb.input.employee.startDate).toBe('2026-01-01');
    expect(PayslipSnapshotSchema.safeParse({ ...feb, startDate: '2026-01-01' }).success).toBe(true);
    await voidPayslip(db, feb.id, 'Test void');
    const reissuedJan = await issueFirstPayslip();
    expect(reissuedJan.month).toBe(1);
  });
});

describe('Backup export, validation and restore', () => {
  it.each(['number', 'YTD'])('rolls back a merge that breaks %s consistency', async conflict => {
    await seedDatabase(db);
    await saveEmployee(db, employee);
    const jan = await issueFirstPayslip();
    const feb = await issueFirstPayslip(db, makeDraft({ month: 2, payDate: '2026-02-28', id: 'feb', draftKey: 'feb' }), jan.ytd);
    expect(feb.ytd.cashGrossCents).toBe(2_000_000);
    const backup = await buildBackupEnvelope(db);
    expect(parseBackupText(backupToText(backup)).ok).toBe(true);
    const target = new AppDatabase(`merge-${conflict}`);
    try {
      await target.open();
      await seedDatabase(target);
      if (conflict === 'number') {
        await saveEmployee(target, { ...employee, id: 'other' });
      } else {
        await saveEmployee(target, employee);
        await issueFirstPayslip(target, makeDraft({ baseSalaryCents: 900_000 }));
      }
      await expect(applyBackup(target, backup, 'merge')).rejects.toThrow(/Merge cancelled/);
      expect(await target.payslips.get(feb.id)).toBeUndefined();
      expect(parseBackupText(backupToText(await buildBackupEnvelope(target))).ok).toBe(true);
    } finally {
      await target.delete();
    }
  });

  it('round-trips a backup through merge and replace in fresh databases', async () => {
    await seedDatabase(db);
    await saveCompanyProfile(db, company);
    await saveEmployee(db, employee);
    const snapshot = await issueFirstPayslip();
    await saveRemittance(db, {
      id: '2026-01',
      taxYear: 2026,
      month: 1,
      paidNibtt: true,
      paidNibttAt: '2026-02-10T10:00:00.000Z',
      paidIrd: false,
      paidIrdAt: null,
      nibttConfirmedTotalCents: snapshot.result.nisEmployeeCents + snapshot.result.nisEmployerCents,
      irdConfirmedTotalCents: null,
      updatedAt: '2026-02-10T10:00:00.000Z',
    });
    const envelope = await buildBackupEnvelope(db, new Date('2026-02-15T12:00:00.000Z'));
    expect(envelope.format).toBe('tt-payslip-backup');
    expect(envelope.schemaVersion).toBe(1);
    expect(envelope.data.payslips).toHaveLength(1);
    expect(envelope.data.settings).toBeDefined();

    expect('drafts' in envelope.data).toBe(false);
    expect('auditLog' in envelope.data).toBe(false);

    const text = backupToText(envelope);
    const parsed = parseBackupText(text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const target = new AppDatabase(`tt-payslip-restore-${Date.now()}`);
    await target.open();
    await seedDatabase(target);
    const preview = await previewBackup(target, parsed.envelope);
    expect(preview.counts.payslips).toBe(1);
    expect(preview.companyName).toBe('Cocoyea Trading Ltd');
    const merged = await applyBackup(target, parsed.envelope, 'merge');
    expect(merged.added.companyProfile).toBe(1);
    expect(merged.added.employees).toBe(1);
    expect(merged.added.payslips).toBe(1);
    expect(merged.added.remittances).toBe(1);
    expect((await target.payslips.count())).toBe(1);

    const again = await applyBackup(target, parsed.envelope, 'merge');
    expect(again.added.payslips).toBe(0);
    expect(again.skipped.payslips).toBe(1);

    await target.drafts.add(makeDraft({ id: 'will-be-cleared', draftKey: 'will-be-cleared', month: 3 }));
    const replaced = await applyBackup(target, parsed.envelope, 'replace');
    expect(replaced.added.payslips).toBe(1);
    expect(await target.drafts.count()).toBe(0);
    expect((await target.payslips.get(snapshot.id))?.issueRef).toBe(snapshot.issueRef);
    await target.delete();
  });

  it('rejects malformed, newer, tampered and inconsistent backups with field errors', async () => {
    await seedDatabase(db);
    await saveCompanyProfile(db, company);
    await saveEmployee(db, employee);
    const snapshot = await issueFirstPayslip();
    const envelope = await buildBackupEnvelope(db);
    const good = JSON.parse(backupToText(envelope));

    const badFormat = parseBackupText('{not json');
    expect(badFormat.ok).toBe(false);

    const wrongFormat = { ...good, format: 'other' };
    expect(parseBackupText(JSON.stringify(wrongFormat)).ok).toBe(false);

    const newer = { ...good, schemaVersion: 99 };
    const newerResult = parseBackupText(JSON.stringify(newer));
    expect(newerResult.ok).toBe(false);
    if (!newerResult.ok) expect(newerResult.errors.join(' ')).toMatch(/newer/i);

    const tamperedRates = JSON.parse(JSON.stringify(good));
    tamperedRates.data.rateTables[0].classes[0].employeeWeeklyCents = 1461;
    const tamperedResult = parseBackupText(JSON.stringify(tamperedRates));
    expect(tamperedResult.ok).toBe(false);
    if (!tamperedResult.ok) expect(tamperedResult.errors.join(' ')).toMatch(/bundled schedule/i);

    const badYtd = JSON.parse(JSON.stringify(good));
    badYtd.data.payslips[0].ytd.cashGrossCents += 100;
    const ytdResult = parseBackupText(JSON.stringify(badYtd));
    expect(ytdResult.ok).toBe(false);

    const missingAsset = JSON.parse(JSON.stringify(good));
    const fakeAsset: BrandAsset = {
      id: 'logo_missing',
      mime: 'image/png',
      dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
      width: 10,
      height: 10,
      byteSize: 8,
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    missingAsset.data.brandAssets.push(fakeAsset);
    missingAsset.data.companyProfile.logoAssetId = 'does-not-exist';
    const assetResult = parseBackupText(JSON.stringify(missingAsset));
    expect(assetResult.ok).toBe(false);
    if (!assetResult.ok) expect(assetResult.errors.join(' ')).toMatch(/logo asset/i);

    const ok = parseBackupText(JSON.stringify(good));
    expect(ok.ok).toBe(true);
    expect(snapshot.id).toBe('ps_emp-001_2026_01');
  });
});

const goldAsset: BrandAsset = {
  id: 'logo_gold',
  mime: 'image/png',
  dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
  width: 10,
  height: 10,
  byteSize: 8,
  createdAt: '2026-01-01T00:00:00.000Z',
};

async function issueDraftWith(
  database: AppDatabase,
  draft: Draft,
  priorYtd: Ytd = EMPTY_YTD,
  priorMonths = draft.month - 1,
): Promise<PayslipSnapshot> {
  const rates = getRateTableForPeriod(draft.taxYear, draft.month);
  if (!rates) throw new Error('Missing test rate table.');
  const result = calculatePayroll({
    employee: { dateOfBirth: draft.identity.dateOfBirth, startDate: draft.identity.startDate },
    year: draft.taxYear,
    month: draft.month,
    payDate: draft.payDate,
    baseSalaryCents: draft.baseSalaryCents,
    unpaidDays: draft.unpaidDays,
    additions: draft.additions,
    deductions: draft.deductions,
    td1: draft.td1Reliefs,
    policy,
    rates,
    prior: priorYtd,
    priorPoolPaidCents: 0,
    priorMonths,
  });
  const issues = validateIssue({
    draft,
    company,
    result,
    period: { year: draft.taxYear, month: draft.month },
  });
  const warnings = issues.filter((i) => i.severity === 'warn').map((i) => i.message);
  return issueDraft(database, {
    draft,
    company,
    result,
    priorYtd,
    priorMonths,
    priorPoolPaidCents: 0,
    acknowledgedWarnings: warnings,
    paper: 'A4',
    rates,
    policy,
    generatedAt: new Date('2026-02-01T12:00:00.000Z'),
  });
}

async function replaceDraft(
  database: AppDatabase,
  original: PayslipSnapshot,
  draft: Draft,
  reason: string,
  priorYtd: Ytd = EMPTY_YTD,
  priorMonths = 0,
  ratesOverride?: RateTable,
): Promise<PayslipSnapshot> {
  const actualRates = getRateTableForPeriod(draft.taxYear, draft.month);
  if (!actualRates) throw new Error('Missing test rate table.');
  const result = calculatePayroll({
    employee: { dateOfBirth: draft.identity.dateOfBirth, startDate: draft.identity.startDate },
    year: draft.taxYear,
    month: draft.month,
    payDate: draft.payDate,
    baseSalaryCents: draft.baseSalaryCents,
    unpaidDays: draft.unpaidDays,
    additions: draft.additions,
    deductions: draft.deductions,
    td1: draft.td1Reliefs,
    policy,
    rates: actualRates,
    prior: priorYtd,
    priorPoolPaidCents: 0,
    priorMonths,
  });
  const issues = validateIssue({
    draft,
    company,
    result,
    period: { year: draft.taxYear, month: draft.month },
  });
  const warnings = issues.filter((i) => i.severity === 'warn').map((i) => i.message);
  return replacePayslip(database, {
    draft,
    company,
    result,
    priorYtd,
    priorMonths,
    priorPoolPaidCents: 0,
    acknowledgedWarnings: warnings,
    paper: 'A4',
    rates: ratesOverride ?? actualRates,
    policy,
    original,
    reason,
    generatedAt: new Date('2026-03-02T09:00:00.000Z'),
  });
}

async function seedCompanyAndEmployee(): Promise<void> {
  await seedDatabase(db, new Date('2026-01-05T10:00:00.000Z'));
  await saveCompanyProfile(db, company);
  await saveEmployee(db, employee);
}

describe('v2.1 data lifecycle', () => {
  it('clears all user data while keeping bundled rate tables and resetting settings', async () => {
    await seedCompanyAndEmployee();
    await saveBrandAsset(db, goldAsset);
    const jan = await issueFirstPayslip();
    await saveRemittance(db, {
      id: '2026-01',
      taxYear: 2026,
      month: 1,
      paidNibtt: true,
      paidNibttAt: '2026-02-10T10:00:00.000Z',
      paidIrd: false,
      paidIrdAt: null,
      nibttConfirmedTotalCents: jan.result.nisEmployeeCents + jan.result.nisEmployerCents,
      irdConfirmedTotalCents: null,
      updatedAt: '2026-02-10T10:00:00.000Z',
    });
    await saveDraftRecord(
      db,
      makeDraft({ id: 'draft_feb', draftKey: 'draft_feb', month: 2, payDate: '2026-02-28' }),
    );
    await patchSettings(db, { setupDismissed: true, selectedEmployeeId: employee.id });
    expect(await db.drafts.count()).toBe(1);
    expect((await db.settings.get('default'))?.setupDismissed).toBe(true);

    await clearAllData(db);

    expect(await db.companyProfile.count()).toBe(0);
    expect(await db.brandAssets.count()).toBe(0);
    expect(await db.employees.count()).toBe(0);
    expect(await db.payslips.count()).toBe(0);
    expect(await db.drafts.count()).toBe(0);
    expect(await db.voidedPayslips.count()).toBe(0);
    expect(await db.remittances.count()).toBe(0);
    expect(await db.auditLog.count()).toBe(0);
    expect(await db.rateTables.count()).toBe(2);
    expect((await db.rateTables.toArray()).map((t) => t.id).sort()).toEqual([
      'nis-hs-paye-2026-r1',
      'nis-hs-paye-2027-r1',
    ]);
    expect(await db.settings.count()).toBe(1);
    expect(await db.settings.get('default')).toMatchObject({
      setupDismissed: false,
      selectedEmployeeId: null,
      space: 'linen',
      paper: 'A4',
      period: { year: 2026, month: 1 },
    });
  });

  it('deletes a draft record through the repository', async () => {
    const draft = makeDraft({ id: 'draft_delete', draftKey: 'draft_delete' });
    await saveDraftRecord(db, draft);
    expect(await db.drafts.get(draft.id)).toBeDefined();
    await deleteDraftRecord(db, draft.id);
    expect(await db.drafts.get(draft.id)).toBeUndefined();
  });
});

describe('replacePayslip atomic correction', () => {
  it('voids the original with its snapshot and reason, and issues a linked replacement', async () => {
    await seedCompanyAndEmployee();
    const original = await issueFirstPayslip();
    const draft = makeDraft({
      baseSalaryCents: 1_200_000,
      revision: 2,
      updatedAt: '2026-02-20T00:00:00.000Z',
    });

    const replacement = await replaceDraft(db, original, draft, '  Corrected salary  ');

    expect(replacement.id).toBe(original.id);
    expect(replacement.issueRef).not.toBe(original.issueRef);
    expect(replacement.replacesRef).toBe(original.issueRef);
    expect(replacement.result.netPayCents).toBeGreaterThan(original.result.netPayCents);
    expect(replacement.generatedAt).toBe('2026-03-02T09:00:00.000Z');
    expect(PayslipSnapshotSchema.safeParse(replacement).success).toBe(true);

    expect(await db.payslips.count()).toBe(1);
    expect((await db.payslips.get(original.id))?.issueRef).toBe(replacement.issueRef);
    const voided = await db.voidedPayslips.get(original.issueRef);
    expect(voided).toMatchObject({
      issueRef: original.issueRef,
      reason: 'Corrected salary',
      voidedAt: '2026-03-02T09:00:00.000Z',
    });
    expect(voided?.snapshot).toEqual(original);

    const logs = await db.auditLog.toArray();
    const replacedLog = logs.find((entry) => entry.action === 'payslip.replaced');
    expect(replacedLog?.entityId).toBe(replacement.id);
    expect(replacedLog?.detail).toContain(replacement.issueRef);
    expect(replacedLog?.detail).toContain(original.issueRef);
  });

  it('rejects a replacement of an earlier month while a later saved month exists', async () => {
    await seedCompanyAndEmployee();
    const jan = await issueFirstPayslip();
    const feb = await issueDraftWith(
      db,
      makeDraft({ id: 'draft_feb', draftKey: 'draft_feb', month: 2, payDate: '2026-02-28' }),
      jan.ytd,
      1,
    );

    await expect(
      replaceDraft(db, jan, makeDraft({ baseSalaryCents: 1_100_000 }), 'Fix January'),
    ).rejects.toThrow(/later saved month/i);

    expect(await db.payslips.count()).toBe(2);
    expect((await db.payslips.get(jan.id))?.issueRef).toBe(jan.issueRef);
    expect((await db.payslips.get(feb.id))?.issueRef).toBe(feb.issueRef);
    expect(await db.voidedPayslips.count()).toBe(0);
  });

  it('rejects an empty reason without touching the original', async () => {
    await seedCompanyAndEmployee();
    const original = await issueFirstPayslip();
    await expect(
      replaceDraft(db, original, makeDraft({ baseSalaryCents: 1_100_000 }), '   '),
    ).rejects.toThrow(/reason is required/i);
    expect((await db.payslips.get(original.id))?.issueRef).toBe(original.issueRef);
    expect(await db.voidedPayslips.count()).toBe(0);
  });

  it('rejects invalid figures and rate mismatches, leaving the original active', async () => {
    await seedCompanyAndEmployee();
    const original = await issueFirstPayslip();

    const overDeducted = makeDraft({
      baseSalaryCents: 1_000_000,
      deductions: [
        {
          id: 'ded_over',
          label: 'Excess deduction',
          amountCents: 2_000_000,
          recurring: false,
          authorized: true,
          kind: 'post-tax',
        },
      ],
    });
    await expect(replaceDraft(db, original, overDeducted, 'Wrong deductions')).rejects.toThrow(
      /Deductions exceed cash pay/i,
    );

    const mismatchedRates = getRateTableForPeriod(2027, 1)!;
    await expect(
      replaceDraft(
        db,
        original,
        makeDraft({ baseSalaryCents: 1_100_000 }),
        'Wrong rates',
        EMPTY_YTD,
        0,
        mismatchedRates,
      ),
    ).rejects.toBeInstanceOf(IssueError);

    expect(await db.payslips.count()).toBe(1);
    expect((await db.payslips.get(original.id))?.issueRef).toBe(original.issueRef);
    expect(await db.voidedPayslips.count()).toBe(0);
    expect(PayslipSnapshotSchema.safeParse(await db.payslips.get(original.id)).success).toBe(true);
  });

  it('rolls back every mutation when the transaction fails after swapping rows', async () => {
    await seedCompanyAndEmployee();
    const original = await issueFirstPayslip();
    const spy = vi.spyOn(db.auditLog, 'add').mockRejectedValueOnce(new Error('disk full'));
    try {
      await expect(
        replaceDraft(db, original, makeDraft({ baseSalaryCents: 1_150_000 }), 'Correct salary'),
      ).rejects.toThrow(/disk full/i);
    } finally {
      spy.mockRestore();
    }

    expect(await db.payslips.count()).toBe(1);
    expect((await db.payslips.get(original.id))?.issueRef).toBe(original.issueRef);
    expect((await db.payslips.get(original.id))?.result.netPayCents).toBe(original.result.netPayCents);
    expect(await db.voidedPayslips.count()).toBe(0);
    expect((await db.auditLog.toArray()).some((entry) => entry.action === 'payslip.replaced')).toBe(false);
  });
});

describe('v2.1 engine helpers', () => {
  it('returns sorted later saved months for one employee and tax year only', () => {
    const slips = [
      { employeeId: 'emp-001', taxYear: 2026, month: 5 },
      { employeeId: 'emp-001', taxYear: 2026, month: 2 },
      { employeeId: 'emp-001', taxYear: 2026, month: 3 },
      { employeeId: 'emp-002', taxYear: 2026, month: 4 },
      { employeeId: 'emp-001', taxYear: 2025, month: 6 },
      { employeeId: 'emp-001', taxYear: 2026, month: 1 },
    ] as unknown as PayslipSnapshot[];
    expect(getLaterSavedMonths(slips, 'emp-001', 2026, 2)).toEqual([3, 5]);
    expect(getLaterSavedMonths(slips, 'emp-001', 2026, 1)).toEqual([2, 3, 5]);
    expect(getLaterSavedMonths(slips, 'emp-001', 2026, 5)).toEqual([]);
    expect(getLaterSavedMonths(slips, 'emp-002', 2026, 1)).toEqual([4]);
  });

  it('reports pending and saved employee period status', async () => {
    await seedCompanyAndEmployee();
    const snapshot = await issueFirstPayslip();
    expect(employeePeriodStatus(employee.id, 2026, 1, [snapshot])).toBe('saved');
    expect(employeePeriodStatus(employee.id, 2026, 2, [snapshot])).toBe('pending');
    expect(employeePeriodStatus('emp-other', 2026, 1, [snapshot])).toBe('pending');
    expect(employeePeriodStatus(employee.id, 2026, 1, [])).toBe('pending');
  });

  it('commits default pay and pending drafts together, preserving non-pay fields', async () => {
    const original = await saveEmployee(db, employee);
    const january: Draft = {
      ...createDraftForPeriod(original, 2026, 1), payDate: '2026-01-28', paperOverride: 'Letter',
    };
    const february = createDraftForPeriod(original, 2026, 2);
    await saveDraftRecord(db, january);
    await saveDraftRecord(db, february);
    const updated = { ...original, baseSalaryCents: original.baseSalaryCents + 10000 };
    const updates = [january, february].map((draft) => ({
      draft, pay: createDraftForPeriod(updated, draft.taxYear, draft.month),
    }));
    const concurrent = { ...february, revision: february.revision + 1 };
    await saveDraftRecord(db, concurrent);
    await expect(saveEmployee(db, updated, updates)).rejects.toThrow('pending payslip changed');
    expect(await db.employees.get(original.id)).toEqual(original);
    expect(await db.drafts.get(january.id)).toEqual(january);
    expect(await db.drafts.get(february.id)).toEqual(concurrent);
    updates[1].draft = concurrent;
    await saveEmployee(db, updated, updates);
    expect(await db.drafts.get(january.id)).toMatchObject({
      payDate: january.payDate, paperOverride: 'Letter', baseSalaryCents: updated.baseSalaryCents,
    });
    expect((await db.drafts.get(february.id))?.baseSalaryCents).toBe(updated.baseSalaryCents);
  });

  it('uses effective pay for unopened months, resets and restored employee profiles', async () => {
    const april = schedulePay(employee, {
      ...employee, baseSalaryCents: 1200000, defaultAllowances: [createPresetEarning('meal', 20000)],
    }, { year: 2026, month: 4 });
    const july = schedulePay(april, { ...april, baseSalaryCents: 1400000 }, { year: 2026, month: 7 });
    const updated = schedulePay(july, { ...july, baseSalaryCents: 1300000 }, { year: 2026, month: 6 });
    await saveEmployee(db, updated);
    const stored = await db.employees.get(employee.id);
    expect(stored).toBeDefined();
    const march = createDraftForPeriod(stored!, 2026, 3);
    expect(march.baseSalaryCents).toBe(employee.baseSalaryCents);
    expect(march.additions).toHaveLength(employee.defaultAllowances.length);
    expect(draftDiffersFromDefaults(march, stored!)).toBe(false);
    expect(createDraftForPeriod(stored!, 2026, 4).additions[0].amountCents).toBe(20000);
    expect(createDraftForPeriod(stored!, 2026, 6).baseSalaryCents).toBe(1300000);
    expect(createDraftForPeriod(stored!, 2026, 7).baseSalaryCents).toBe(1400000);
  });

  it('detects edits away from employee defaults on a new draft', () => {
    const withDefaults: Employee = {
      ...employee,
      defaultAllowances: [{ ...createPresetEarning('bonus', 5_000), recurring: true }],
      defaultDeductions: [{ ...createPresetDeduction('credit-union', 2_000), authorized: true, recurring: true }],
    };
    const draft = createDraftForPeriod(withDefaults, 2026, 1);
    expect(draftDiffersFromDefaults(draft, withDefaults)).toBe(false);
    expect(
      draftDiffersFromDefaults({ ...draft, baseSalaryCents: draft.baseSalaryCents + 100 }, withDefaults),
    ).toBe(true);
    expect(
      draftDiffersFromDefaults(
        { ...draft, additions: draft.additions.map((a) => ({ ...a, amountCents: a.amountCents + 100 })) },
        withDefaults,
      ),
    ).toBe(true);
    expect(
      draftDiffersFromDefaults(
        { ...draft, deductions: draft.deductions.map((d) => ({ ...d, amountCents: d.amountCents + 100 })) },
        withDefaults,
      ),
    ).toBe(true);
    expect(
      draftDiffersFromDefaults({ ...draft, additions: [] }, withDefaults),
    ).toBe(true);
    expect(draftDiffersFromDefaults({ ...draft, unpaidDays: 1 }, withDefaults)).toBe(true);
  });

  it('caps selectable pay periods at the current America/Port_of_Spain month', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-15T12:00:00.000Z'));
      expect(isSelectablePayPeriod({ year: 2026, month: 12 })).toBe(true);
      expect(isSelectablePayPeriod({ year: 2027, month: 1 })).toBe(false);
      expect(isSelectablePayPeriod({ year: 2026, month: 1 })).toBe(true);
      expect(isSelectablePayPeriod({ year: 2025, month: 12 })).toBe(false);
    } finally {
      vi.useRealTimers();
    }

    vi.useFakeTimers();
    try {
      // 02:00 UTC on 1 January is still 22:00 on 31 December in Port of Spain.
      vi.setSystemTime(new Date('2027-01-01T02:00:00.000Z'));
      expect(isSelectablePayPeriod({ year: 2026, month: 12 })).toBe(true);
      expect(isSelectablePayPeriod({ year: 2027, month: 1 })).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('counts employees for periods overlapping their employment dates, including partial months and archived staff', () => {
    const midStart: Employee = { ...employee, startDate: '2026-03-15' };
    expect(isEmployeeEligibleForPeriod(midStart, { year: 2026, month: 3 })).toBe(true);
    expect(isEmployeeEligibleForPeriod(midStart, { year: 2026, month: 2 })).toBe(false);
    expect(isEmployeeEligibleForPeriod(midStart, { year: 2026, month: 4 })).toBe(true);

    const midEnd: Employee = { ...employee, startDate: '2026-01-01', endDate: '2026-03-10' };
    expect(isEmployeeEligibleForPeriod(midEnd, { year: 2026, month: 3 })).toBe(true);
    expect(isEmployeeEligibleForPeriod(midEnd, { year: 2026, month: 4 })).toBe(false);
    expect(isEmployeeEligibleForPeriod(midEnd, { year: 2025, month: 12 })).toBe(false);

    const archived: Employee = { ...employee, status: 'archived' };
    expect(isEmployeeEligibleForPeriod(archived, { year: 2026, month: 1 })).toBe(true);
    expect(isEmployeeEligibleForPeriod(archived, { year: 2026, month: 2 })).toBe(true);

    const beforeStart: Employee = { ...employee, startDate: '2026-04-01' };
    expect(isEmployeeEligibleForPeriod(beforeStart, { year: 2026, month: 3 })).toBe(false);
    expect(isEmployeeEligibleForPeriod(beforeStart, { year: 2026, month: 4 })).toBe(true);
  });
});

describe('desktop sync outside Tauri', () => {
  it('is a no-op in web and test environments', async () => {
    expect(getDesktopSyncSnapshot()).toEqual({ pending: false, error: null });
    expect(await getDesktopDbInfo()).toBeNull();
    await expect(hydrateDesktopDatabase(db)).resolves.toEqual({ migrated: false });
    await expect(scheduleDesktopSync(db)).resolves.toBeUndefined();
    await flushDesktopSync();
    await expect(revealDesktopDbFolder()).resolves.toBeUndefined();
    const seen: Array<{ pending: boolean; error: string | null }> = [];
    const unsubscribe = subscribeDesktopSync((snapshot) => seen.push(snapshot));
    expect(seen).toEqual([{ pending: false, error: null }]);
    unsubscribe();
    expect(getDesktopSyncSnapshot()).toEqual({ pending: false, error: null });
  });
});

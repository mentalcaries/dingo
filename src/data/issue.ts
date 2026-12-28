import type { AppDatabase } from './db';
import type { Calculation, CompanyProfile, Draft, PayslipSnapshot, Policy, RateTable, Ytd } from '@/domain/types';
import { periodEndDate, periodStartDate } from '@/domain/calendar';
import { PayslipSnapshotSchema, CompanyProfileSchema, VoidedPayslipSchema } from '@/domain/schemas';
import { computeYtdAtIssue, derivePriorYtd } from '@/domain/ytd';
import { validateIssue, applyMissingYtdWarning, warningIssues, blockingIssues, sameEmployeeIdentifier } from '@/domain/validate';
import { makeId } from '@/domain/earnings';
import {
  APP_VERSION,
  LAYOUT_VERSION,
} from './constants';
import { scheduleDesktopSync } from './desktopSync';

export function makePayslipId(employeeId: string, taxYear: number, month: number): string {
  return `ps_${employeeId}_${taxYear}_${String(month).padStart(2, '0')}`;
}

export function generateIssueRef(year: number, month: number): string {
  const mm = String(month).padStart(2, '0');
  const random = makeId('').replace(/^_/, '').slice(-6).toUpperCase();
  return `PS-${year}${mm}-${random}`;
}

export interface IssueDraftParams {
  draft: Draft;
  company: CompanyProfile;
  result: Calculation;
  priorYtd: Ytd;
  priorMonths: number;
  priorPoolPaidCents: number;
  missingMonths?: number[];
  acknowledgedWarnings: string[];
  paper: 'A4' | 'Letter';
  rates: RateTable;
  policy: Policy;
  generatedAt?: Date;
  replacesRef?: string;
}

export class IssueError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'IssueError';
  }
}

function buildSnapshot(params: IssueDraftParams): PayslipSnapshot {
  const {
    draft,
    company,
    result,
    priorYtd,
    priorMonths,
    priorPoolPaidCents,
    acknowledgedWarnings,
    paper,
    rates,
    policy,
  } = params;

  const parsedCompany = CompanyProfileSchema.parse(company);
  const baseIssues = validateIssue({ draft, company: parsedCompany, result, period: { year: draft.taxYear, month: draft.month } });
  const issues = applyMissingYtdWarning(baseIssues, {
    year: draft.taxYear,
    missingMonths: params.missingMonths ?? [],
    payeMethod: policy.payeMethod,
  });
  const blocks = blockingIssues(issues);
  if (blocks.length > 0) {
    throw new IssueError(blocks[0]?.message ?? 'Cannot issue this payslip.');
  }
  const warnings = warningIssues(issues);
  const acked = new Set(acknowledgedWarnings);
  const unacked = warnings.filter((w) => !acked.has(w.message));
  if (unacked.length > 0) {
    throw new IssueError('Review and acknowledge the warnings before saving to History.');
  }
  if (rates.id !== result.rateSetId) {
    throw new IssueError('Rate table changed after calculation. Recalculate before issuing.');
  }
  if (draft.month < 1 || draft.month > 12) throw new IssueError('Invalid period month.');
  const now = params.generatedAt ?? new Date();
  const generatedAt = now.toISOString();
  const startDate = periodStartDate(draft.taxYear, draft.month);
  const endDate = periodEndDate(draft.taxYear, draft.month);
  const { ytd } = computeYtdAtIssue({ prior: priorYtd, current: result, expectedMissingMonths: [] });
  const snapshotId = makePayslipId(draft.employeeId, draft.taxYear, draft.month);
  const issueRef = generateIssueRef(draft.taxYear, draft.month);

  const baseInput = {
    employee: {
      dateOfBirth: draft.identity.dateOfBirth,
      startDate: draft.identity.startDate,
      endDate: draft.identity.endDate,
      inReceiptOfRetirementBenefit: draft.identity.inReceiptOfRetirementBenefit,
      hsExemptPensionOnly: draft.identity.hsExemptPensionOnly,
      hsExemptNibttBenefit: draft.identity.hsExemptNibttBenefit,
    },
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
    priorPoolPaidCents,
    priorMonths,
  };

  const candidate: PayslipSnapshot = {
    schemaVersion: 1,
    id: snapshotId,
    issueRef,
    ...(params.replacesRef ? { replacesRef: params.replacesRef } : {}),
    employeeId: draft.employeeId,
    taxYear: draft.taxYear,
    month: draft.month,
    generatedAt,
    company: parsedCompany,
    input: baseInput,
    result,
    ytd,
    startDate,
    endDate,
    payDate: draft.payDate,
    mondayDates: result.mondayDates,
    contributionWeeks: result.contributionWeeks,
    paper,
    logoAssetId: parsedCompany.logoAssetId ?? null,
    rateSetId: rates.id,
    effectiveFrom: rates.effectiveFrom,
    verifiedAt: rates.verifiedAt,
    acknowledgedWarnings,
    layoutVersion: LAYOUT_VERSION,
    identity: draft.identity,
    isOneOff: draft.isOneOff,
  };
  return PayslipSnapshotSchema.parse(candidate);
}

export async function issueDraft(database: AppDatabase, params: IssueDraftParams): Promise<PayslipSnapshot> {
  const { draft, priorYtd, priorMonths, priorPoolPaidCents } = params;
  const parsed = buildSnapshot(params);

  let snapshot: PayslipSnapshot | null = null;

  await database.transaction(
    'rw',
    database.payslips,
    database.employees,
    database.drafts,
    database.auditLog,
    async () => {
      if (draft.isOneOff) {
        const match = await database.employees.filter(e => sameEmployeeIdentifier(draft.identity, e)).first();
        if (match) throw new IssueError(`Link existing employee ${match.employeeNumber} before saving to keep payroll history together.`);
      }
      const existing = await database.payslips.get(parsed.id);
      if (existing) {
        throw new IssueError(
          `A saved payslip already exists for ${draft.identity.fullName} in ${draft.taxYear}-${String(draft.month).padStart(2, '0')}. Open it or void it before reissuing.`,
        );
      }
      const sameYear = await database.payslips.where('[employeeId+taxYear]').equals([draft.employeeId, draft.taxYear]).toArray();
      const later = sameYear.filter((p) => p.month > draft.month).sort((a, b) => a.month - b.month);
      if (later.length > 0) {
        throw new IssueError(
          `Cannot save an earlier month while a later saved month exists (${later[0].month}/${draft.taxYear}). Void or correct newer slips first.`,
        );
      }
      if (sameYear.some(slip => slip.month === draft.month)) {
        throw new IssueError('A payslip already exists for this employee and month.');
      }
      const current = derivePriorYtd(sameYear, draft.employeeId, draft.taxYear, draft.month);
      const keys = Object.keys(current.prior) as (keyof Ytd)[];
      if (priorMonths !== current.priorMonths || current.priorPoolPaidCents !== priorPoolPaidCents ||
          keys.some(key => current.prior[key] !== (priorYtd[key] ?? 0))) {
        throw new IssueError('Payroll history changed. Review the updated year-to-date figures before saving.');
      }
      const stored = await database.drafts.get(draft.id);
      if (stored && (stored.revision > draft.revision ||
          (stored.revision === draft.revision && stored.updatedAt !== draft.updatedAt))) {
        throw new IssueError('This draft changed in another window. Reload it before saving.');
      }

      if (draft.isOneOff) {
        const existingEmployee = await database.employees.get(draft.employeeId);
        if (!existingEmployee) {
          await database.employees.put({
            ...draft.identity,
            status: 'archived',
            historyOnly: true,
            updatedAt: parsed.generatedAt,
          });
        }
      }

      await database.payslips.add(parsed);
      await database.drafts.where('draftKey').equals(draft.draftKey).delete();
      await database.drafts.delete(draft.id);
      await database.auditLog.add({
        at: parsed.generatedAt,
        action: 'payslip.issued',
        entity: 'payslip',
        entityId: parsed.id,
        detail: `ref:${parsed.issueRef} app:${APP_VERSION}`,
      });
      snapshot = parsed;
    },
  );

  if (!snapshot) throw new IssueError('Issuing failed — nothing was saved.');
  await scheduleDesktopSync(database);
  return snapshot;
}

export async function voidPayslip(
  database: AppDatabase,
  payslipId: string,
  reason: string,
  now: Date = new Date(),
): Promise<void> {
  const trimmed = reason.trim();
  if (!trimmed) throw new IssueError('A reason is required to void a payslip.');
  const voidedAt = now.toISOString();
  await database.transaction(
    'rw',
    database.payslips,
    database.voidedPayslips,
    database.auditLog,
    async () => {
      const payslip = await database.payslips.get(payslipId);
      if (!payslip) throw new IssueError('Payslip not found.');
      const sameYear = await database.payslips
        .where('[employeeId+taxYear]')
        .equals([payslip.employeeId, payslip.taxYear])
        .toArray();
      if (sameYear.some((p) => p.month > payslip.month)) {
        throw new IssueError('Void newer months for this employee and year first; dependent YTD must be corrected newest first.');
      }
      await database.voidedPayslips.put({
        issueRef: payslip.issueRef,
        snapshot: payslip,
        reason: trimmed,
        voidedAt,
      });
      await database.payslips.delete(payslipId);
      await database.auditLog.add({
        at: voidedAt,
        action: 'payslip.voided',
        entity: 'payslip',
        entityId: payslip.id,
        detail: `ref:${payslip.issueRef}`,
      });
    },
  );
  await scheduleDesktopSync(database);
}

export function getLaterSavedMonths(
  payslips: readonly PayslipSnapshot[],
  employeeId: string,
  taxYear: number,
  month: number,
): number[] {
  const months = new Set<number>();
  for (const slip of payslips) {
    if (slip.employeeId === employeeId && slip.taxYear === taxYear && slip.month > month) {
      months.add(slip.month);
    }
  }
  return [...months].sort((a, b) => a - b);
}

export interface ReplacePayslipParams extends IssueDraftParams {
  original: PayslipSnapshot;
  reason: string;
}

export async function replacePayslip(
  database: AppDatabase,
  params: ReplacePayslipParams,
): Promise<PayslipSnapshot> {
  const reason = params.reason.trim();
  if (!reason) throw new IssueError('A reason is required to replace a payslip.');
  const { draft, original } = params;
  if (draft.employeeId !== original.employeeId || draft.taxYear !== original.taxYear || draft.month !== original.month) {
    throw new IssueError('A replacement must keep the same employee and pay period as the original payslip.');
  }
  let snapshot: PayslipSnapshot | null = null;
  await database.transaction(
    'rw',
    database.payslips,
    database.voidedPayslips,
    database.employees,
    database.drafts,
    database.auditLog,
    async () => {
      const current = await database.payslips.get(original.id);
      if (!current) throw new IssueError('Original payslip is no longer active. Reload and try again.');
      if (current.issueRef !== original.issueRef) {
        throw new IssueError('Original payslip changed since it was opened. Reload and try again.');
      }
      if (draft.isOneOff) {
        const match = await database.employees.filter(e => sameEmployeeIdentifier(draft.identity, e)).first();
        if (match && match.id !== draft.employeeId) {
          throw new IssueError(`Link existing employee ${match.employeeNumber} before saving to keep payroll history together.`);
        }
      }
      const sameYear = await database.payslips.where('[employeeId+taxYear]').equals([draft.employeeId, draft.taxYear]).toArray();
      const later = sameYear.filter((p) => p.month > draft.month).sort((a, b) => a.month - b.month);
      if (later.length > 0) {
        throw new IssueError(
          `Cannot replace an earlier month while a later saved month exists (${later[0].month}/${draft.taxYear}). Void or correct newer slips first.`,
        );
      }
      if (sameYear.some((slip) => slip.month === draft.month && slip.id !== original.id)) {
        throw new IssueError('A payslip already exists for this employee and month.');
      }
      const history = derivePriorYtd(sameYear, draft.employeeId, draft.taxYear, draft.month);
      const keys = Object.keys(history.prior) as (keyof Ytd)[];
      if (
        params.priorMonths !== history.priorMonths ||
        history.priorPoolPaidCents !== params.priorPoolPaidCents ||
        keys.some((key) => history.prior[key] !== (params.priorYtd[key] ?? 0))
      ) {
        throw new IssueError('Payroll history changed. Review the updated year-to-date figures before saving.');
      }
      const stored = await database.drafts.get(draft.id);
      if (stored && (stored.revision > draft.revision ||
          (stored.revision === draft.revision && stored.updatedAt !== draft.updatedAt))) {
        throw new IssueError('This draft changed in another window. Reload it before saving.');
      }

      const parsed = buildSnapshot({ ...params, replacesRef: original.issueRef });
      const voided = VoidedPayslipSchema.parse({
        issueRef: original.issueRef,
        snapshot: original,
        reason,
        voidedAt: parsed.generatedAt,
      });
      await database.voidedPayslips.put(voided);
      await database.payslips.delete(original.id);
      await database.payslips.add(parsed);
      await database.drafts.where('draftKey').equals(draft.draftKey).delete();
      await database.drafts.delete(draft.id);
      await database.auditLog.add({
        at: parsed.generatedAt,
        action: 'payslip.replaced',
        entity: 'payslip',
        entityId: parsed.id,
        detail: `ref:${parsed.issueRef} replaces:${original.issueRef}`,
      });
      snapshot = parsed;
    },
  );

  if (!snapshot) throw new IssueError('Replacing failed — nothing was saved.');
  await scheduleDesktopSync(database);
  return snapshot;
}

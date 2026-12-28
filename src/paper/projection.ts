import type { Calculation, CompanyProfile, Employee, PayslipSnapshot, Ytd } from '@/domain/types';
import { DISCLAIMER_COPY } from '@/domain/rates/schedules';
import { formatTTD, monthHeading, formatDateDMY, monthShort } from '@/domain/money';
import { periodEndDate, periodStartDate, nextPeriod, todayInPortOfSpain } from '@/domain/calendar';

export interface ProjectionEarningLine {
  id: string;
  label: string;
  amountCents: number;
  detail?: string;
  valueOnly?: boolean;
}

export interface PayslipProjection {
  generatedDate: string;
  paper: 'A4' | 'Letter';
  issueRef: string;
  generatedAt: string;
  preview: boolean;
  year: number;
  month: number;
  periodLabel: string;
  periodChip: string;
  rateSetId: string;
  methodLabel: string;
  company: {
    legalName: string;
    tradeName?: string;
    address?: string;
    phone?: string;
    email?: string;
    birFileNumber: string;
    payeAccountNumber: string;
    nisEmployerRegistrationNumber: string;
    logoDataUrl?: string;
    printBusinessAddress: boolean;
  };
  employee: {
    fullName: string;
    employeeNumber: string;
    jobTitle?: string;
    department?: string;
    nisNumber: string;
    birNumber: string;
    bankName?: string;
    accountLast4?: string;
    isOneOff: boolean;
  };
  pay: {
    startDate: string;
    endDate: string;
    payDate: string;
    verifiedAt: string;
  };
  base: { label: string; paidDays: number; daysInMonth: number; amountCents: number };
  earnings: {
    lines: ProjectionEarningLine[];
    cashGrossCents: number;
    nonCashValueCents: number;
    taxableGrossCents: number;
    grossEmolumentsCents: number;
  };
  statutory: {
    nis: { label: string; amountCents: number };
    health: { label: string; amountCents: number };
    paye: { label: string; detail: string; amountCents: number };
    subtotalCents: number;
  };
  otherDeductions: {
    preTax: ProjectionEarningLine[];
    postTax: ProjectionEarningLine[];
    totalCents: number;
  };
  totals: { totalDeductionsCents: number; netPayCents: number };
  employer: {
    regularCents: number;
    classZCents: number;
    totalCents: number;
    note: string;
  };
  ytd: {
    cashGrossCents: number;
    taxableGrossCents: number;
    employeeNisCents: number;
    employerNisCents: number;
    hsCents: number;
    payeCents: number;
    netCents: number;
    coverageLabel: string;
  };
  remittanceCopy: string;
  disclaimer: string;
}

export interface ProjectionSource {
  company: CompanyProfile;
  identity: Employee;
  result: Calculation;
  ytd: Ytd;
  payDate: string;
  paper: 'A4' | 'Letter';
  logoDataUrl?: string;
  issueRef?: string;
  generatedAt?: string;
  preview?: boolean;
  isOneOff?: boolean;
}

function payeDetail(result: Calculation): string {
  const p = result.paye;
  if (p.chargeableIncomeCents === 0 || p.payeAnnualCents === 0) return 'Tax-free';
  if (p.payeForPeriodCents === 0) return 'No balance due';
  return p.method === 'cumulative' ? 'Cumulative YTD' : 'Annualized';
}

export function remittanceCopyFor(year: number, month: number): string {
  const next = nextPeriod({ year, month }, 1);
  const nextLabel = monthHeading(next.year, next.month);
  return `NIBTT: due month-end, grace to 15 ${nextLabel}. IRD: PAYE and Health Surcharge due by 15 ${nextLabel}.`;
}

export function projectPayslip(source: ProjectionSource): PayslipProjection {
  const { company, identity, result, ytd, paper } = source;
  const baseLabel =
    result.paidDays < result.daysInMonth
      ? `Basic salary (${result.paidDays}/${result.daysInMonth} days)`
      : 'Basic salary';

  const lines: ProjectionEarningLine[] = [];
  for (const line of result.earningsLines) {
    if (line.treatment === 'TRAVEL_DISP' && line.exemptCents > 0 && line.taxableCents > 0) {
      lines.push({
        id: `${line.id}_exempt`,
        label: `${line.label} — dispensed portion`,
        amountCents: line.exemptCents,
        detail: 'Approved dispensation',
      });
      lines.push({
        id: `${line.id}_taxable`,
        label: `${line.label} — taxable excess`,
        amountCents: line.taxableCents,
        detail: 'Taxable remainder',
      });
    } else {
      lines.push({
        id: line.id,
        label: line.label,
        amountCents: line.amountCents,
        detail: !line.isCash ? 'Non-cash · value only' : undefined,
        valueOnly: !line.isCash,
      });
    }
  }

  const preTax = result.deductionsLines
    .filter((d) => d.kind !== 'post-tax')
    .map((d) => ({
      id: d.id,
      label: d.label,
      amountCents: d.amountCents,
      detail:
        d.kind === 'pension'
          ? 'Approved pension — inside TT$60,000 pool'
          : d.kind === 'annuity'
            ? 'Approved deferred annuity — inside pool'
            : d.kind === 'provident'
              ? 'Approved provident fund — inside pool'
              : "Widows' & Orphans' Fund — inside pool",
    }));
  const postTax = result.deductionsLines
    .filter((d) => d.kind === 'post-tax')
    .map((d) => ({ id: d.id, label: d.label, amountCents: d.amountCents }));

  const periodStart = periodStartDate(result.year, result.month);
  const periodEnd = periodEndDate(result.year, result.month);
  const effectiveStart =
    identity.startDate && identity.startDate > periodStart && identity.startDate <= periodEnd
      ? identity.startDate
      : periodStart;
  const effectiveEnd =
    identity.endDate && identity.endDate >= periodStart && identity.endDate < periodEnd
      ? identity.endDate
      : periodEnd;
  const generatedAt = source.generatedAt ?? new Date().toISOString();

  return {
    paper,
    issueRef: source.issueRef ?? 'DRAFT',
    generatedAt,
    generatedDate: todayInPortOfSpain(new Date(generatedAt)),
    preview: source.preview ?? false,
    year: result.year,
    month: result.month,
    periodLabel: monthHeading(result.year, result.month),
    periodChip: monthShort(result.year, result.month),
    rateSetId: result.rateSetId,
    methodLabel: result.paye.method === 'cumulative' ? 'Cumulative YTD' : 'Annualized check',
    company: {
      legalName: company.legalName,
      tradeName: company.tradeName,
      address: company.printBusinessAddress === false ? undefined : company.address || undefined,
      phone: company.phone || undefined,
      email: company.email || undefined,
      birFileNumber: (company.birFileNumber ?? '').trim(),
      payeAccountNumber: (company.payeAccountNumber ?? '').trim(),
      nisEmployerRegistrationNumber: (company.nisEmployerRegistrationNumber ?? '').trim(),
      logoDataUrl: source.logoDataUrl,
      printBusinessAddress: company.printBusinessAddress !== false,
    },
    employee: {
      fullName: identity.fullName,
      employeeNumber: identity.employeeNumber,
      jobTitle: identity.jobTitle,
      department: identity.department,
      nisNumber: (identity.nisNumber ?? '').trim(),
      birNumber: (identity.birNumber ?? '').trim(),
      bankName: identity.bankName,
      accountLast4: identity.accountNumberLast4?.slice(-4),
      isOneOff: source.isOneOff ?? false,
    },
    pay: {
      startDate: effectiveStart,
      endDate: effectiveEnd,
      payDate: source.payDate,
      verifiedAt: result.rateSetVerifiedAt,
    },
    base: {
      label: baseLabel,
      paidDays: result.paidDays,
      daysInMonth: result.daysInMonth,
      amountCents: result.proratedBaseCents,
    },
    earnings: {
      lines,
      cashGrossCents: result.grossCashCents,
      nonCashValueCents: result.nonCashValueCents,
      taxableGrossCents: result.taxableGrossCents,
      grossEmolumentsCents: result.grossEmolumentsCents,
    },
    statutory: {
      nis: { label: 'NIS (Employee)', amountCents: result.nisEmployeeCents },
      health: { label: 'Health Surcharge', amountCents: result.healthSurchargeCents },
      paye: { label: 'PAYE Income Tax', detail: payeDetail(result), amountCents: result.payeCents },
      subtotalCents: result.statutoryDeductionsCents,
    },
    otherDeductions: {
      preTax,
      postTax,
      totalCents: result.preTaxDeductionsCents + result.postTaxDeductionsCents,
    },
    totals: {
      totalDeductionsCents: result.totalDeductionsCents,
      netPayCents: result.netPayCents,
    },
    employer: {
      regularCents: Math.max(0, result.nisEmployerCents - result.classZEmployerCents),
      classZCents: result.classZEmployerCents,
      totalCents: result.nisEmployerCents,
      note: 'Paid by employer, not deducted from employee pay.',
    },
    ytd: {
      cashGrossCents: ytd.cashGrossCents,
      taxableGrossCents: ytd.taxableGrossCents,
      employeeNisCents: ytd.employeeNisCents,
      employerNisCents: ytd.employerNisCents,
      hsCents: ytd.hsCents,
      payeCents: ytd.payeCents,
      netCents: ytd.netCents,
      coverageLabel: `Through ${monthHeading(result.year, result.month)}`,
    },
    remittanceCopy: remittanceCopyFor(result.year, result.month),
    disclaimer: DISCLAIMER_COPY,
  };
}

export function projectionFromSnapshot(
  snapshot: PayslipSnapshot,
  logoDataUrl?: string,
): PayslipProjection {
  return projectPayslip({
    company: snapshot.company,
    identity: snapshot.identity,
    result: snapshot.result,
    ytd: snapshot.ytd,
    payDate: snapshot.payDate,
    paper: snapshot.paper,
    logoDataUrl,
    issueRef: snapshot.issueRef,
    generatedAt: snapshot.generatedAt,
    preview: false,
    isOneOff: snapshot.isOneOff,
  });
}

export function projectionFromDraft(params: {
  company: CompanyProfile;
  identity: Employee;
  result: Calculation;
  ytd: Ytd;
  payDate: string;
  paper: 'A4' | 'Letter';
  logoDataUrl?: string;
  isOneOff?: boolean;
  generatedAt?: string;
}): PayslipProjection {
  return projectPayslip({
    ...params,
    issueRef: 'DRAFT',
    preview: true,
    generatedAt: params.generatedAt ?? new Date().toISOString(),
  });
}

export function projectionA11ySummary(p: PayslipProjection): string {
  return [
    `Payslip for ${p.employee.fullName}, ${p.periodLabel}.`,
    `Gross emoluments ${formatTTD(p.earnings.grossEmolumentsCents)}.`,
    `NIS employee ${formatTTD(p.statutory.nis.amountCents)}; Health Surcharge ${formatTTD(p.statutory.health.amountCents)}; PAYE ${formatTTD(p.statutory.paye.amountCents)}.`,
    `Total deductions ${formatTTD(p.totals.totalDeductionsCents)}.`,
    `Net pay ${formatTTD(p.totals.netPayCents)}.`,
    `Employer statutory contributions ${formatTTD(p.employer.totalCents)}, paid by the employer.`,
    `Pay date ${formatDateDMY(p.pay.payDate)}. ${p.remittanceCopy}`,
  ].join(' ');
}

import type { PayslipProjection } from './projection';

export const PAPER_POINTS = {
  A4: { width: 595, height: 842 },
  Letter: { width: 612, height: 792 },
};

export interface LedgerLine {
  label: string;
  amountCents: number;
  detail?: string;
  valueOnly?: boolean;
  subtotal?: boolean;
}

function lineHeight(line: LedgerLine): number {
  const lines = (value: string) => value.split('\n').reduce((n, part) => n + Math.max(1, Math.ceil(part.length / 22)), 0);
  return (line.subtotal ? 10 : 4) + lines(line.label) * 12 + (line.detail ? lines(line.detail) * 11 : 0);
}

function split(lines: LedgerLine[], capacity: number): LedgerLine[][] {
  const pages: LedgerLine[][] = [[]];
  let remaining = capacity;
  for (const [i, line] of lines.entries()) {
    const height = lineHeight(line);
    const next = lines[i + 1];
    const required = height + (next?.subtotal ? lineHeight(next) : 0);
    if (required > remaining && remaining < capacity) {
      pages.push([]);
      remaining = capacity;
    }
    pages[pages.length - 1].push(line);
    remaining -= height;
  }
  return pages;
}

export function planPages(p: PayslipProjection) {
  const earnings: LedgerLine[] = [p.base, ...p.earnings.lines,
    { label: 'Cash gross', amountCents: p.earnings.cashGrossCents, subtotal: true }];
  if (!p.employee.isOneOff || p.earnings.grossEmolumentsCents !== p.earnings.cashGrossCents) {
    earnings.push({ label: 'Gross emoluments', amountCents: p.earnings.grossEmolumentsCents });
  }
  if (!p.employee.isOneOff || p.earnings.taxableGrossCents !== p.earnings.cashGrossCents) {
    earnings.push({ label: 'Taxable gross', amountCents: p.earnings.taxableGrossCents, valueOnly: true });
  }
  const statutoryLines = [p.statutory.nis, p.statutory.health, p.statutory.paye].filter(
    (line) => line.amountCents > 0,
  );
  const deductions: LedgerLine[] = [...statutoryLines];
  if (statutoryLines.length > 0 && p.otherDeductions.totalCents > 0) {
    deductions.push({
      label: 'Statutory subtotal',
      amountCents: p.statutory.subtotalCents,
      subtotal: true,
    });
  }
  deductions.push(
    ...p.otherDeductions.preTax,
    ...p.otherDeductions.postTax.map(line => ({ ...line, detail: 'Post-tax' })),
  );
  if (p.otherDeductions.totalCents) deductions.push({
    label: 'Other deductions', amountCents: p.otherDeductions.totalCents, subtotal: true,
  });
  deductions.push({ label: 'Total deductions', amountCents: p.totals.totalDeductionsCents, subtotal: true });
  const headerText = [p.company.legalName, p.company.tradeName, p.company.address, p.company.email,
    p.employee.fullName, p.employee.jobTitle, p.employee.department].join(' ');
  const extra = Math.floor(headerText.length / 35) * 14 + (headerText.match(/\n/g)?.length ?? 0) * 12;
  const capacity = Math.max(160, PAPER_POINTS[p.paper].height - 560 - extra);
  const left = split(earnings, capacity);
  const right = split(deductions, capacity);
  const count = Math.max(left.length, right.length);
  return Array.from({ length: count }, (_, index) => ({
    columns: [left[index] ?? [], right[index] ?? []],
    number: index + 1, count, last: index === count - 1,
  }));
}

export type PaperPage = ReturnType<typeof planPages>[number];

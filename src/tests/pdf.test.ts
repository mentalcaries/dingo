import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { createPresetDeduction, createPresetEarning } from '@/domain/earnings';
import { calculatePayroll, calculationToYtd } from '@/domain/payroll';
import { getRateTableForPeriod } from '@/domain/rates/schedules';
import { CompanyProfileSchema } from '@/domain/schemas';
import {
  EMPTY_TD1,
  type DeductionKind,
  type Draft,
  type Employee,
} from '@/domain/types';
import { PAPER_POINTS, planPages } from '@/paper/layout';
import { projectionFromDraft, type PayslipProjection } from '@/paper/projection';
import { buildPayslipPdfBytes } from '@/pdf/render';
import { parseCurrencyCents, sanitizeCurrencyText } from '@/v2/currency';

const PNG_1X1 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

const employee: Employee = {
  id: 'emp-test',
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
  td1Reliefs: { ...EMPTY_TD1 },
  inReceiptOfRetirementBenefit: false,
  residentDeclaration: true,
  status: 'active',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const company = CompanyProfileSchema.parse({
  id: 'default',
  legalName: 'Cocoyea Trading Ltd',
  tradeName: 'Cocoyea',
  address: '12 King Street, Port of Spain',
  birFileNumber: '1234567',
  payeAccountNumber: 'PYE-12345678',
  nisEmployerRegistrationNumber: 'NIS-EMP-001',
  logoAssetId: null,
  printBusinessAddress: true,
  updatedAt: '2026-01-01T00:00:00.000Z',
});

const draft: Draft = {
  id: 'draft_emp-test_2026_01',
  draftKey: 'emp-test_2026_01',
  employeeId: employee.id,
  taxYear: 2026,
  month: 1,
  identity: employee,
  isOneOff: false,
  payDate: '2026-01-31',
  baseSalaryCents: 1_000_000,
  unpaidDays: 0,
  additions: [createPresetEarning('travelling', 50_000)],
  deductions: [createPresetDeduction('credit-union', 40_000)],
  td1Reliefs: { ...EMPTY_TD1 },
  revision: 1,
  updatedAt: '2026-01-15T00:00:00.000Z',
};

const policy = {
  payeMethod: 'annualized' as const,
  belowFloorHS: 'ird' as const,
  conventionVersion: 'test',
};

function makeProjection(options: {
  paper?: 'A4' | 'Letter';
  month?: number;
  additions?: Draft['additions'];
  deductions?: Draft['deductions'];
  logoDataUrl?: string;
} = {}): PayslipProjection {
  const month = options.month ?? 1;
  const year = 2026;
  const rates = getRateTableForPeriod(year, month)!;
  const result = calculatePayroll({
    employee: { dateOfBirth: employee.dateOfBirth, startDate: employee.startDate },
    year,
    month,
    baseSalaryCents: draft.baseSalaryCents,
    unpaidDays: 0,
    additions: options.additions ?? draft.additions,
    deductions: options.deductions ?? draft.deductions,
    td1: draft.td1Reliefs,
    policy,
    rates,
  });
  return projectionFromDraft({
    company,
    identity: employee,
    result,
    ytd: calculationToYtd(result),
    payDate: month === 2 ? '2026-02-28' : '2026-01-31',
    paper: options.paper ?? 'A4',
    logoDataUrl: options.logoDataUrl,
    generatedAt: '2026-03-01T01:00:00Z',
  });
}

function expectPdfHeader(bytes: Uint8Array): void {
  expect(bytes).toBeInstanceOf(Uint8Array);
  expect(bytes.length).toBeGreaterThan(100);
  expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
}

describe('currency input sanitizer', () => {
  it.each([
    ['words', ''],
    ['abc123def', '123'],
    ['TT$ 12,500.75', '12,500.75'],
    ['.5', '.5'],
    ['123.456', '123.45'],
    ['12.3.4', '12.34'],
    ['', ''],
    ['   ', ''],
    ['tt$1,234.5', '1,234.5'],
    ['12abc34', '1234'],
    ['-12.34', '12.34'],
    ['+12.34', '12.34'],
    ['TT$ -12.345', '12.34'],
    ['1,2,3', '1,2,3'],
    ['12.', '12.'],
    ['...', '.'],
    ['−12.50', '12.50'],
    ['TT$ words', ''],
  ])('sanitizeCurrencyText(%j) -> %j', (raw, expected) => {
    expect(sanitizeCurrencyText(raw)).toBe(expected);
  });

  it('preserves typed comma groups instead of regrouping', () => {
    expect(sanitizeCurrencyText('TT$ 1,234,567.8')).toBe('1,234,567.8');
    expect(sanitizeCurrencyText('1.2.3.4')).toBe('1.23');
    expect(sanitizeCurrencyText('TT$ 12,500.7,5')).toBe('12,500.75');
    expect(parseCurrencyCents('TT$ 12,500.7,5')).toBe(1250075);
  });

  it.each([
    ['', 0],
    ['.', 0],
    [',', 0],
    ['words', 0],
    ['TT$ 12,500.75', 1_250_075],
    ['12,500.7', 1_250_070],
    ['.5', 50],
    ['0.05', 5],
    ['123.456', 12_345],
    ['12.3.4', 1_234],
    ['abc123def', 12_300],
    ['12abc34', 123_400],
    ['-12.34', 1_234],
    ['+12.34', 1_234],
    ['1,234,567.89', 123_456_789],
    ['TT$', 0],
    ['...', 0],
    ['.00', 0],
    ['0', 0],
    ['9'.repeat(30), 0],
  ])('parseCurrencyCents(%j) -> %d', (raw, expected) => {
    const cents = parseCurrencyCents(raw);
    expect(cents).toBe(expected);
    expect(Number.isSafeInteger(cents)).toBe(true);
  });
});

describe('pdf-lib payslip renderer', () => {
  it.each(['A4', 'Letter'] as const)('builds a valid %s PDF without a logo', async (paper) => {
    const projection = makeProjection({ paper });
    const bytes = await buildPayslipPdfBytes(projection);
    expectPdfHeader(bytes);
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getCreator()).toBe('Dingo');
    expect(pdf.getPageCount()).toBe(1);
    const { width, height } = pdf.getPage(0).getSize();
    expect(width).toBe(PAPER_POINTS[paper].width);
    expect(height).toBe(PAPER_POINTS[paper].height);
  });

  it('embeds a valid PNG logo data URL', async () => {
    const projection = makeProjection({ logoDataUrl: PNG_1X1 });
    const bytes = await buildPayslipPdfBytes(projection);
    expectPdfHeader(bytes);
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(1);
  });

  it('skips malformed or unsupported logo data URLs without failing', async () => {
    const badLogos = [
      'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4=',
      'data:image/png;base64,not-a-png',
      'data:image/png;base64,AAAA',
      'data:image/webp;base64,UklGRh4AAABXRUJQVlA4WAoAAAAQAAAAAAAAAAAAQUxQSAIAAAAAAFZQOCAYAAAAEACQAAAA',
      'data:image/png;base64,',
      'not-a-data-url',
    ];
    for (const logoDataUrl of badLogos) {
      const bytes = await buildPayslipPdfBytes(makeProjection({ logoDataUrl }));
      expectPdfHeader(bytes);
      const pdf = await PDFDocument.load(bytes);
      expect(pdf.getPageCount()).toBe(1);
    }
  });

  it.each(['A4', 'Letter'] as const)('paginates many line items on %s', async (paper) => {
    const additions = [
      {
        ...createPresetEarning('travelling', 200_000),
        approval: { date: '2026-01-01', ref: 'Private approval', eligibleCents: 100_000 },
      },
      ...Array.from({ length: 90 }, (_, i) => ({
        ...createPresetEarning('meal', 500),
        label: `Line ${i}`,
      })),
    ];
    const projection = makeProjection({ paper, month: 2, additions });
    const planned = planPages(projection);
    expect(planned.length).toBeGreaterThan(1);
    expect(planned.filter((page) => page.last)).toHaveLength(1);
    const bytes = await buildPayslipPdfBytes(projection);
    expectPdfHeader(bytes);
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(planned.length);
    expect(pdf.getPageCount()).toBeGreaterThanOrEqual(2);
    const { width, height } = pdf.getPage(0).getSize();
    expect(width).toBe(PAPER_POINTS[paper].width);
    expect(height).toBe(PAPER_POINTS[paper].height);
  });

  it('renders currency and unicode punctuation safely with long labels', async () => {
    const deductions: Draft['deductions'] = [
      {
        ...createPresetDeduction('credit-union', 40_000),
        label: `Union — dues – it’s “quoted”… ${'W'.repeat(40)}`,
      },
      {
        id: 'custom-deduction',
        label: 'Custom deduction · label with − minus and very long text '.repeat(4),
        amountCents: 12_345,
        recurring: true,
        authorized: true,
        kind: 'post-tax' as DeductionKind,
      },
    ];
    const additions: Draft['additions'] = [
      {
        ...createPresetEarning('travelling', 50_000),
        label: `Travelling − allowance — with – dashes · middle ’ apostrophe “quotes”… ${'Long '.repeat(30)}`,
      },
    ];
    const base = makeProjection({
      additions,
      deductions,
    });
    const projection: PayslipProjection = {
      ...base,
      company: {
        ...base.company,
        legalName: 'Café — Société − Test · Ltd',
        tradeName: 'L’Atelier “Dingo”…',
        address: '1–3 Independence Square · Port of Spain — Trinidad',
        phone: '+1 (868) 555-0100',
        email: 'payroll@example.tt',
      },
      employee: {
        ...base.employee,
        fullName: 'José O’Brien — Muñoz',
        jobTitle: 'Manager — Operations · Lead',
        department: 'R&D…',
        nisNumber: '010123456',
        birNumber: '0001234567',
        bankName: 'Republic Bank',
        accountLast4: '4321',
      },
    };

    for (const paper of ['A4', 'Letter'] as const) {
      const withPaper: PayslipProjection = { ...projection, paper };
      const bytes = await buildPayslipPdfBytes(withPaper);
      expectPdfHeader(bytes);
      const pdf = await PDFDocument.load(bytes);
      expect(pdf.getPageCount()).toBe(planPages(withPaper).length);
    }
  });

  it('omits zero-value statutory deductions and redundant labels for one-time payslips', async () => {
    const base = makeProjection({ additions: [], deductions: [] });
    const oneTime: PayslipProjection = {
      ...base,
      preview: false,
      issueRef: '',
      employee: {
        ...base.employee,
        employeeNumber: '',
        isOneOff: true,
      },
      statutory: {
        ...base.statutory,
        paye: { ...base.statutory.paye, amountCents: 0 },
      },
      totals: {
        totalDeductionsCents: base.statutory.nis.amountCents + base.statutory.health.amountCents,
        netPayCents:
          base.earnings.cashGrossCents -
          (base.statutory.nis.amountCents + base.statutory.health.amountCents),
      },
    };
    const pages = planPages(oneTime);
    const dedLabels = pages.flatMap((page) => page.columns[1].map((line) => line.label));
    expect(dedLabels).not.toContain('PAYE Income Tax');
    expect(dedLabels).not.toContain('Statutory subtotal');

    const earnLabels = pages.flatMap((page) => page.columns[0].map((line) => line.label));
    expect(earnLabels).not.toContain('Gross emoluments');
    expect(earnLabels).not.toContain('Taxable gross');

    const bytes = await buildPayslipPdfBytes(oneTime);
    expectPdfHeader(bytes);
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(1);

    const noPayDate: PayslipProjection = {
      ...oneTime,
      pay: { ...oneTime.pay, payDate: '' },
    };
    const noPayDateBytes = await buildPayslipPdfBytes(noPayDate);
    expectPdfHeader(noPayDateBytes);
    expect((await PDFDocument.load(noPayDateBytes)).getPageCount()).toBe(1);
  });
});

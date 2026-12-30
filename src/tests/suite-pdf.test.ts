import { describe, expect, it } from 'vitest';
import {
  PDFArray,
  PDFDocument,
  PDFRawStream,
  decodePDFRawStream,
} from 'pdf-lib';
import { estimateAnnualIncomeTax } from '@/domain/incomeTax';
import { calculateQuarterlyLevies, quarterLabel } from '@/domain/levies';
import { formatTTD } from '@/domain/money';
import { nibttCsvFilename } from '@/domain/nibttCsv';
import {
  birReportFilename,
  buildBirReportPdfBytes,
  buildIncomeTaxReportPdfBytes,
  buildLeviesReportPdfBytes,
  buildNisReportPdfBytes,
  incomeTaxReportFilename,
  leviesReportFilename,
  nisReportFilename,
  reportPageLabel,
  type BirReportData,
  type IncomeTaxReportData,
  type LeviesReportData,
  type NisReportData,
  type NisReportEmployee,
  type SuiteReportCompany,
} from '@/pdf/suiteReports';

const PNG_1X1 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

const CREATED_AT = new Date('2026-12-28T12:00:00Z');

const COMPANY: SuiteReportCompany = {
  legalName: 'Cocoyea Trading Ltd',
  tradeName: 'Cocoyea',
  address: '12 King Street, Port of Spain',
  phone: '+1 (868) 555-0100',
  email: 'payroll@example.tt',
  birFileNumber: '1234567',
  payeAccountNumber: 'PYE-12345678',
  nisEmployerRegistrationNumber: 'NIS-EMP-001',
};

const NIS_DATA: NisReportData = {
  company: COMPANY,
  year: 2026,
  month: 12,
  employees: [
    {
      fullName: 'Anika Mohammed',
      grossSalaryCents: 1_000_000,
      nisEmployeeCents: 81_000,
      nisEmployerCents: 81_000,
      totalCents: 162_000,
    },
    {
      fullName: 'José O’Brien',
      grossSalaryCents: 850_000,
      nisEmployeeCents: 68_850,
      nisEmployerCents: 68_850,
      totalCents: 137_700,
    },
  ],
  totals: { employeeCents: 149_850, employerCents: 149_850, totalCents: 299_700 },
  createdAt: CREATED_AT,
};

const BIR_DATA: BirReportData = {
  company: COMPANY,
  year: 2026,
  month: 12,
  employees: [
    {
      fullName: 'Anika Mohammed',
      grossSalaryCents: 1_000_000,
      healthSurchargeCents: 8_333,
      payeCents: 62_000,
      totalCents: 70_333,
    },
    {
      fullName: 'José O’Brien',
      grossSalaryCents: 850_000,
      healthSurchargeCents: 7_083,
      payeCents: 44_000,
      totalCents: 51_083,
    },
  ],
  totals: { healthSurchargeCents: 15_416, payeCents: 106_000, totalCents: 121_416 },
  createdAt: CREATED_AT,
};

const LEVY_ESTIMATE = calculateQuarterlyLevies({
  year: 2026,
  quarter: 4,
  grossReceiptsCents: 50_000_000,
  registeredWithinThreeYears: false,
});

const LEVIES_DATA: LeviesReportData = {
  company: COMPANY,
  year: 2026,
  quarter: 4,
  grossReceiptsCents: 50_000_000,
  registeredWithinThreeYears: false,
  ...LEVY_ESTIMATE,
  createdAt: CREATED_AT,
};

const TAX_ESTIMATE = estimateAnnualIncomeTax({
  taxYear: 2026,
  annualGrossCents: 200_000_000,
  annualEmployeeNisCents: 7_200_000,
});

const INCOME_TAX_DATA: IncomeTaxReportData = {
  company: COMPANY,
  taxYear: 2026,
  annualGrossCents: 200_000_000,
  annualEmployeeNisCents: 7_200_000,
  ...TAX_ESTIMATE,
  createdAt: CREATED_AT,
};

function expectPdfHeader(bytes: Uint8Array): void {
  expect(bytes).toBeInstanceOf(Uint8Array);
  expect(bytes.length).toBeGreaterThan(100);
  expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
}

function expectBytesEqual(first: Uint8Array, second: Uint8Array): void {
  expect(second.length).toBe(first.length);
  let differing = 0;
  for (let index = 0; index < first.length; index++) {
    if (first[index] !== second[index]) differing += 1;
  }
  expect(differing).toBe(0);
}

function decodeHexText(hex: string): string {
  const bytes = new Uint8Array(hex.length / 2);
  for (let index = 0; index < bytes.length; index++) {
    bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }
  return new TextDecoder('windows-1252').decode(bytes);
}

async function inspectPdf(bytes: Uint8Array): Promise<{
  pdf: PDFDocument;
  pageTexts: string[];
  flatText: string;
}> {
  const pdf = await PDFDocument.load(bytes, { updateMetadata: false });
  const pageTexts: string[] = [];
  for (const page of pdf.getPages()) {
    const contents = page.node.Contents();
    const streams: PDFRawStream[] = [];
    if (contents instanceof PDFRawStream) streams.push(contents);
    else if (contents instanceof PDFArray) {
      for (let index = 0; index < contents.size(); index++) {
        const entry = contents.lookup(index);
        if (entry instanceof PDFRawStream) streams.push(entry);
      }
    }
    let pageText = '';
    for (const stream of streams) {
      const decoded = decodePDFRawStream(stream).decode();
      const source = new TextDecoder('windows-1252').decode(decoded);
      const matcher = /<([0-9A-Fa-f]+)>\s*Tj/g;
      let match: RegExpExecArray | null;
      while ((match = matcher.exec(source)) !== null) {
        pageText += `${decodeHexText(match[1])}\n`;
      }
    }
    pageTexts.push(pageText);
  }
  const flatText = pageTexts.map((text) => text.replace(/\s+/g, ' ')).join(' ');
  return { pdf, pageTexts, flatText };
}

function expectNoZeroAmount(text: string): void {
  expect(text).not.toMatch(/\b0\.00\b/);
}

describe('suite report PDFs', () => {
  it('builds valid, single-page, clean PDFs for all four reports', async () => {
    const cases: Array<{
      name: string;
      build: () => Promise<Uint8Array>;
      expected: string[];
    }> = [
      {
        name: 'NIS',
        build: () => buildNisReportPdfBytes(NIS_DATA),
        expected: [
          'NIS Payments',
          'December 2026',
          'Anika Mohammed',
          'NIS employer contribution',
          'Total NIBTT Remittance',
          formatTTD(NIS_DATA.totals.totalCents),
        ],
      },
      {
        name: 'BIR',
        build: () => buildBirReportPdfBytes(BIR_DATA),
        expected: [
          'Health Surcharge & PAYE',
          'December 2026',
          'Health Surcharge',
          'Total BIR Remittance',
          formatTTD(BIR_DATA.totals.totalCents),
        ],
      },
      {
        name: 'Levies',
        build: () => buildLeviesReportPdfBytes(LEVIES_DATA),
        expected: [
          'Quarterly Taxes',
          quarterLabel(2026, 4).replace('\u00b7', '\u2022').replace('\u2013', '-'),
          'Quarterly revenue',
          'Green Fund Levy (0.3%)',
          'Business Levy (0.6%)',
          'Total Quarterly Taxes',
          formatTTD(LEVIES_DATA.totalCents),
        ],
      },
      {
        name: 'Income Tax',
        build: () => buildIncomeTaxReportPdfBytes(INCOME_TAX_DATA),
        expected: [
          'Income Tax',
          'Tax year 2026',
          'Annual gross income',
          'Personal allowance',
          'NIS relief (70%)',
          'Chargeable income',
          '25%',
          '30%',
          'Annual Tax',
          'Monthly equivalent',
          formatTTD(INCOME_TAX_DATA.annualTaxCents),
          formatTTD(INCOME_TAX_DATA.monthlyEquivalentCents),
        ],
      },
    ];

    for (const item of cases) {
      const bytes = await item.build();
      expectPdfHeader(bytes);
      const { pdf, pageTexts, flatText } = await inspectPdf(bytes);
      expect(pdf.getPageCount(), item.name).toBe(1);
      expect(pdf.getCreator(), item.name).toBe('Dingo');
      expect(pdf.getProducer(), item.name).toBe('Dingo');
      expect(pdf.getTitle(), item.name).toBeTruthy();
      expect(pdf.getSubject(), item.name).toBeTruthy();
      expect(reportPageLabel(1, 1), item.name).toBeNull();
      expect(pageTexts, item.name).toHaveLength(1);
      expect(flatText, item.name).not.toContain('Page 1 of 1');
      expect(flatText, item.name).not.toMatch(/Page \d+ of \d+/);
      expect(flatText, item.name).toContain('Generated 28/12/2026.');
      expect(flatText, item.name).not.toMatch(/\b(PREVIEW|ESTIMATE|ONE-TIME)\b/);
      for (const expectedText of item.expected) {
        expect(flatText, `${item.name}: ${expectedText}`).toContain(expectedText);
      }
    }
  });

  it('produces identical bytes across repeated builds for Print/Download parity', async () => {
    const builders: Array<[string, () => Promise<Uint8Array>]> = [
      ['NIS', () => buildNisReportPdfBytes(NIS_DATA)],
      ['BIR', () => buildBirReportPdfBytes(BIR_DATA)],
      ['Levies', () => buildLeviesReportPdfBytes(LEVIES_DATA)],
      ['Income Tax', () => buildIncomeTaxReportPdfBytes(INCOME_TAX_DATA)],
    ];

    for (const [name, build] of builders) {
      const first = await build();
      const second = await build();
      expectPdfHeader(first);
      expectBytesEqual(first, second);
      expect(name).toBeTruthy();
    }
  });

  it('omits all-zero NIS rows and zero summary lines', async () => {
    const data: NisReportData = {
      company: COMPANY,
      year: 2026,
      month: 12,
      employees: [
        {
          fullName: 'Class Z Employee',
          grossSalaryCents: 500_000,
          nisEmployeeCents: 0,
          nisEmployerCents: 20_000,
          totalCents: 20_000,
        },
        {
          fullName: 'Ghost Employee',
          grossSalaryCents: 0,
          nisEmployeeCents: 0,
          nisEmployerCents: 0,
          totalCents: 0,
        },
      ],
      totals: { employeeCents: 0, employerCents: 20_000, totalCents: 20_000 },
    };

    const bytes = await buildNisReportPdfBytes(data);
    expectPdfHeader(bytes);
    const { pdf, flatText } = await inspectPdf(bytes);
    expect(pdf.getPageCount()).toBe(1);
    expect(flatText).toContain('Class Z Employee');
    expect(flatText).not.toContain('Ghost Employee');
    expect(flatText).toContain('Total NIBTT Remittance');
    expect(flatText).toContain('NIS employer contribution');
    expect(flatText).toContain(formatTTD(20_000));
    expect(flatText).not.toContain('Employee NIS TT$ 0.00');
    expectNoZeroAmount(flatText);
  });

  it('omits zero PAYE rows/values and all-zero BIR rows', async () => {
    const data: BirReportData = {
      company: COMPANY,
      year: 2026,
      month: 12,
      employees: [
        {
          fullName: 'Below Threshold',
          grossSalaryCents: 500_000,
          healthSurchargeCents: 4_167,
          payeCents: 0,
          totalCents: 4_167,
        },
        {
          fullName: 'Zero Row',
          grossSalaryCents: 0,
          healthSurchargeCents: 0,
          payeCents: 0,
          totalCents: 0,
        },
      ],
      totals: { healthSurchargeCents: 4_167, payeCents: 0, totalCents: 4_167 },
    };

    const bytes = await buildBirReportPdfBytes(data);
    expectPdfHeader(bytes);
    const { pdf, flatText } = await inspectPdf(bytes);
    expect(pdf.getPageCount()).toBe(1);
    expect(flatText).toContain('Below Threshold');
    expect(flatText).not.toContain('Zero Row');
    expect(flatText).toContain('Total BIR Remittance');
    expect(flatText).toContain('Health Surcharge');
    expect(flatText).toContain(formatTTD(4_167));
    expectNoZeroAmount(flatText);
  });

  it('omits the exempt Business Levy line while keeping Green Fund Levy', async () => {
    const estimate = calculateQuarterlyLevies({
      year: 2026,
      quarter: 4,
      grossReceiptsCents: 10_000_000,
      registeredWithinThreeYears: true,
    });
    expect(estimate.businessLevyCents).toBe(0);
    expect(estimate.greenFundLevyCents).toBeGreaterThan(0);

    const data: LeviesReportData = {
      company: COMPANY,
      year: 2026,
      quarter: 4,
      grossReceiptsCents: 10_000_000,
      registeredWithinThreeYears: true,
      ...estimate,
    };
    const bytes = await buildLeviesReportPdfBytes(data);
    expectPdfHeader(bytes);
    const { pdf, flatText } = await inspectPdf(bytes);
    expect(pdf.getPageCount()).toBe(1);
    expect(flatText).toContain('Quarterly revenue');
    expect(flatText).toContain('Green Fund Levy (0.3%)');
    expect(flatText).not.toContain('Business Levy (0.6%)');
    expect(flatText).toContain('Total Quarterly Taxes');
    expect(flatText).toContain(formatTTD(estimate.totalCents));
    expectNoZeroAmount(flatText);
  });

  it('includes Corporation Tax and Business Levy balance while omitting zero rows in Quarterly Taxes PDF', async () => {
    const calc = calculateQuarterlyLevies({
      year: 2026,
      quarter: 4,
      grossReceiptsCents: 20_000_000,
      netProfitCents: 200_000,
      formationMonth: '2020-01',
    });
    const bytes = await buildLeviesReportPdfBytes({
      company: COMPANY,
      year: 2026,
      quarter: 4,
      grossReceiptsCents: 20_000_000,
      netProfitCents: 200_000,
      registeredWithinThreeYears: false,
      corporationTaxCents: calc.corporationTaxCents,
      businessLevyCents: calc.businessLevyCents,
      greenFundLevyCents: calc.greenFundLevyCents,
      totalCents: calc.totalCents,
      lines: calc.lines,
      createdAt: CREATED_AT,
    });
    const { flatText } = await inspectPdf(bytes);
    expect(flatText).toContain('Quarterly Taxes');
    expect(flatText).toContain('Quarterly revenue');
    expect(flatText).toContain('Quarterly net profit');
    expect(flatText).toContain('Green Fund Levy (0.3%)');
    expect(flatText).toContain('Corporation Tax (30%)');
    expect(flatText).toContain('Business Levy balance');
    expect(flatText).toContain('Total Quarterly Taxes');
    expectNoZeroAmount(flatText);
  });

  it('omits zero brackets, tax, and monthly equivalent below the income tax threshold', async () => {
    const estimate = estimateAnnualIncomeTax({
      taxYear: 2026,
      annualGrossCents: 5_000_000,
    });
    expect(estimate.annualTaxCents).toBe(0);
    expect(estimate.brackets).toEqual([]);

    const data: IncomeTaxReportData = {
      company: COMPANY,
      taxYear: 2026,
      annualGrossCents: 5_000_000,
      annualEmployeeNisCents: 0,
      ...estimate,
    };
    const bytes = await buildIncomeTaxReportPdfBytes(data);
    expectPdfHeader(bytes);
    const { pdf, flatText } = await inspectPdf(bytes);
    expect(pdf.getPageCount()).toBe(1);
    expect(flatText).toContain('Annual gross income');
    expect(flatText).toContain('Personal allowance');
    expect(flatText).not.toContain('NIS deduction');
    expect(flatText).not.toContain('NIS relief (70%)');
    expect(flatText).not.toContain('Chargeable income');
    expect(flatText).not.toContain('25%');
    expect(flatText).not.toContain('30%');
    expect(flatText).not.toContain('Annual Tax');
    expect(flatText).not.toContain('Monthly equivalent');
    expectNoZeroAmount(flatText);
    expect(flatText).not.toContain('Page 1 of 1');
  });

  it('omits Personal allowance when annual gross income is zero', async () => {
    const data: IncomeTaxReportData = {
      company: COMPANY,
      taxYear: 2026,
      annualGrossCents: 0,
      annualEmployeeNisCents: 0,
      personalAllowanceCents: 9_000_000,
      deductibleNisCents: 0,
      chargeableIncomeCents: 0,
      annualTaxCents: 0,
      monthlyEquivalentCents: 0,
      brackets: [],
      createdAt: CREATED_AT,
    };
    const bytes = await buildIncomeTaxReportPdfBytes(data);
    expectPdfHeader(bytes);
    const { pdf, flatText } = await inspectPdf(bytes);
    expect(pdf.getPageCount()).toBe(1);
    expect(flatText).not.toContain('Personal allowance');
    expect(flatText).not.toContain('Annual gross income');
    expect(flatText).not.toContain('Annual Tax');
    expectNoZeroAmount(flatText);
  });

  it('defaults createdAt to the runtime date and honors an explicit createdAt', async () => {
    const withoutDate: NisReportData = { ...NIS_DATA, createdAt: undefined };
    const runtime = await inspectPdf(await buildNisReportPdfBytes(withoutDate));
    const created = runtime.pdf.getCreationDate();
    expect(created).toBeInstanceOf(Date);
    expect(created!.getUTCFullYear()).toBeGreaterThan(2000);
    expect(runtime.flatText).toMatch(/Generated \d{2}\/\d{2}\/\d{4}\./);
    expect(runtime.flatText).not.toContain('Generated 01/01/2000.');
    expect(runtime.flatText).not.toContain('Page 1 of 1');

    const fixed = await inspectPdf(await buildNisReportPdfBytes(NIS_DATA));
    expect(fixed.flatText).toContain('Generated 28/12/2026.');

    const beforeMidnightPos: NisReportData = {
      ...NIS_DATA,
      createdAt: new Date('2026-12-29T01:00:00Z'),
    };
    const posDate = await inspectPdf(await buildNisReportPdfBytes(beforeMidnightPos));
    expect(posDate.flatText).toContain('Generated 28/12/2026.');
    expect(posDate.flatText).not.toContain('Generated 29/12/2026.');

    const afterMidnightPos: NisReportData = {
      ...NIS_DATA,
      createdAt: new Date('2026-12-29T04:30:00Z'),
    };
    const nextPosDate = await inspectPdf(await buildNisReportPdfBytes(afterMidnightPos));
    expect(nextPosDate.flatText).toContain('Generated 29/12/2026.');
  });

  it('keeps long report titles on a single line', async () => {
    const birLines = await inspectPdf(await buildBirReportPdfBytes(BIR_DATA));
    expect(birLines.pageTexts[0].split('\n').map((line) => line.trim())).toContain(
      'Health Surcharge & PAYE',
    );

    const levyLines = await inspectPdf(await buildLeviesReportPdfBytes(LEVIES_DATA));
    expect(levyLines.pageTexts[0].split('\n').map((line) => line.trim())).toContain(
      'Quarterly Taxes',
    );
  });

  it('handles a completely blank company header', async () => {
    const company: SuiteReportCompany = {
      legalName: '',
      tradeName: '',
      address: '',
      phone: '',
      email: '',
      birFileNumber: '',
      payeAccountNumber: '',
      nisEmployerRegistrationNumber: '',
    };
    const bytes = await buildLeviesReportPdfBytes({ ...LEVIES_DATA, company });
    expectPdfHeader(bytes);
    const { pdf, flatText } = await inspectPdf(bytes);
    expect(pdf.getPageCount()).toBe(1);
    expect(flatText).toContain('Quarterly Taxes');
    expect(flatText).toContain('Total Quarterly Taxes');
    expect(flatText).toContain('Generated 28/12/2026.');
  });

  it('formats clean, alphanumeric-safe report filenames with Dingo fallback', () => {
    expect(nisReportFilename('Café & Co. Ltd', 2026, 1)).toBe('CafeCoLtd_NIS_2026-01.pdf');
    expect(birReportFilename('Cocoyea Trading Ltd', 2026, 12)).toBe(
      'CocoyeaTradingLtd_BIR_2026-12.pdf',
    );
    expect(leviesReportFilename('A & B', 2026, 4)).toBe('AB_QuarterlyTaxes_2026-Q4.pdf');
    expect(leviesReportFilename('!!!', 2026, 1)).toBe('Dingo_QuarterlyTaxes_2026-Q1.pdf');
    expect(incomeTaxReportFilename('Dingo TT', 2027)).toBe('DingoTT_IncomeTax_2027.pdf');
    expect(incomeTaxReportFilename('', 2026)).toBe('Dingo_IncomeTax_2026.pdf');
    expect(nisReportFilename('Café & Co. Ltd', 2026, 1).replace('_NIS_', '_NI184_').replace('.pdf', '.csv')).toBe(
      nibttCsvFilename('Café & Co. Ltd', 2026, 1),
    );
  });

  it('builds reportPageLabel only for multi-page documents', () => {
    expect(reportPageLabel(1, 1)).toBeNull();
    expect(reportPageLabel(2, 1)).toBeNull();
    expect(reportPageLabel(1, 3)).toBe('Page 1 of 3');
    expect(reportPageLabel(3, 3)).toBe('Page 3 of 3');
  });

  it('handles valid, missing, and invalid company logo data URLs safely', async () => {
    const builders: Array<[string, (company: SuiteReportCompany) => Promise<Uint8Array>]> = [
      ['NIS', (company) => buildNisReportPdfBytes({ ...NIS_DATA, company })],
      ['BIR', (company) => buildBirReportPdfBytes({ ...BIR_DATA, company })],
      ['Levies', (company) => buildLeviesReportPdfBytes({ ...LEVIES_DATA, company })],
      ['Income Tax', (company) => buildIncomeTaxReportPdfBytes({ ...INCOME_TAX_DATA, company })],
    ];
    const logoVariants: Array<string | undefined> = [
      PNG_1X1,
      undefined,
      'not-a-data-url',
      'data:image/png;base64,AAAA',
      'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4=',
    ];

    for (const [, build] of builders) {
      for (const logoDataUrl of logoVariants) {
        const bytes = await build({ ...COMPANY, logoDataUrl });
        expectPdfHeader(bytes);
        const pdf = await PDFDocument.load(bytes);
        expect(pdf.getPageCount()).toBe(1);
      }
    }
  });

  it('paginates large NIS ledgers and shows page labels only when needed', async () => {
    const employees: NisReportEmployee[] = Array.from({ length: 90 }, (_, index) => ({
      fullName: `Employee ${index + 1}`,
      grossSalaryCents: 500_000,
      nisEmployeeCents: 40_500,
      nisEmployerCents: 40_500,
      totalCents: 81_000,
    }));
    const employeeTotal = 40_500 * employees.length;
    const employerTotal = 40_500 * employees.length;
    const data: NisReportData = {
      company: COMPANY,
      year: 2026,
      month: 12,
      employees,
      totals: {
        employeeCents: employeeTotal,
        employerCents: employerTotal,
        totalCents: employeeTotal + employerTotal,
      },
    };

    const bytes = await buildNisReportPdfBytes(data);
    expectPdfHeader(bytes);
    const { pdf, pageTexts } = await inspectPdf(bytes);
    const pageCount = pdf.getPageCount();
    expect(pageCount).toBeGreaterThan(1);
    pageTexts.forEach((text, index) => {
      expect(text).toContain(`Page ${index + 1} of ${pageCount}`);
      expect(text).toContain('Generated ');
    });
    const flattened = pageTexts.map((text) => text.replace(/\s+/g, ' ')).join(' ');
    expect(flattened).not.toContain('Page 1 of 1');
    expect(flattened).toContain('Employee 1');
    expect(flattened).toContain('Employee 90');
    expect(flattened).toContain('Total NIBTT Remittance');
    expectNoZeroAmount(flattened);
  });
});

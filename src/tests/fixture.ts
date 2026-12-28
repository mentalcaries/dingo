export type NisBasis = 'NONE' | 'STANDARD' | 'CLASS_Z' | 'MIXED';

export type EarningsClass =
  | 'NONE' | 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI' | 'VII' | 'VIII'
  | 'IX' | 'X' | 'XI' | 'XII' | 'XIII' | 'XIV' | 'XV' | 'XVI';

export interface PayrollCaseInput {
  year: 2026 | 2027;
  month: number;
  dateOfBirth: string; // Age is tested on each Monday.
  monthlySalary: number;
  taxableAllowances?: number;
  nonTaxableAllowances?: number; // Included in HS cash emoluments for these cases.
  bonus?: number;
  commission?: number;
  unpaidDays?: number;
  startDate?: string;
  preTaxDeductionsMonthly?: number; // Approved pension contributions share the $60,000 cap.
  postTaxDeductionsMonthly?: number;
  otherTd1DeductionsAnnual?: number;
  inReceiptOfRetirementBenefit?: boolean;
}

export interface PayrollCaseExpected {
  mondays: string[];
  countedMondays: string[];
  paidDays: number;
  gross: number;
  taxableGross: number;
  nisInsurableEarnings: number;
  healthEmoluments: number;
  earningsClass: EarningsClass;
  nisBasis: NisBasis;
  standardWeeks: number;
  classZWeeks: number;
  nisEmployeeWeekly: number;
  nisEmployerWeekly: number;
  classZWeekly: number;
  nisEmployee: number;
  nisEmployer: number;
  healthSurchargeWeeklyRate: number;
  healthSurchargeWeeks: number;
  healthSurcharge: number;
  annualizedTaxable: number;
  annualEmployeeNisBase: number;
  deduction70PctNis: number;
  approvedPensionAnnual: number;
  combinedDeductionBeforeCap: number;
  combinedDeductionAllowed: number;
  otherTd1Deductions: number;
  personalAllowance: number;
  chargeableIncome: number;
  payeAnnual: number;
  payeMonthly: number;
  preTaxDeductions: number;
  postTaxDeductions: number;
  netPay: number;
  employerNis: number;
  employerTotalCost: number;
}

export interface PayrollCase {
  id: string;
  title: string;
  input: PayrollCaseInput;
  expected: PayrollCaseExpected;
}

export const PAYROLL_CASES: PayrollCase[] = [
  {
    id: 'T01', title: "Below NIS Class I (just below floor)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 866.99 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 866.99, taxableGross: 866.99, nisInsurableEarnings: 866.99, healthEmoluments: 866.99,
      earningsClass: 'NONE', nisBasis: 'NONE',
      standardWeeks: 0, classZWeeks: 0, nisEmployeeWeekly: 0.00, nisEmployerWeekly: 0.00, classZWeekly: 0.00,
      nisEmployee: 0.00, nisEmployer: 0.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 10403.88, annualEmployeeNisBase: 0.00, deduction70PctNis: 0.00,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 0.00, combinedDeductionAllowed: 0.00,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 833.99, employerNis: 0.00, employerTotalCost: 866.99,
    },
  },
  {
    id: 'T02', title: "NIS Class I lower boundary ($867.00)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 867.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 867.00, taxableGross: 867.00, nisInsurableEarnings: 867.00, healthEmoluments: 867.00,
      earningsClass: 'I', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 14.60, nisEmployerWeekly: 29.20, classZWeekly: 2.20,
      nisEmployee: 58.40, nisEmployer: 116.80,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 10404.00, annualEmployeeNisBase: 759.20, deduction70PctNis: 531.44,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 531.44, combinedDeductionAllowed: 531.44,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 775.60, employerNis: 116.80, employerTotalCost: 983.80,
    },
  },
  {
    id: 'T03', title: "NIS Class I upper boundary ($1,472.99)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 1472.99 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 1472.99, taxableGross: 1472.99, nisInsurableEarnings: 1472.99, healthEmoluments: 1472.99,
      earningsClass: 'I', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 14.60, nisEmployerWeekly: 29.20, classZWeekly: 2.20,
      nisEmployee: 58.40, nisEmployer: 116.80,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 17675.88, annualEmployeeNisBase: 759.20, deduction70PctNis: 531.44,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 531.44, combinedDeductionAllowed: 531.44,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 1381.59, employerNis: 116.80, employerTotalCost: 1589.79,
    },
  },
  {
    id: 'T04', title: "NIS Class II lower boundary ($1,473.00) — exclusive edge",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 1473.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 1473.00, taxableGross: 1473.00, nisInsurableEarnings: 1473.00, healthEmoluments: 1473.00,
      earningsClass: 'II', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 21.30, nisEmployerWeekly: 42.60, classZWeekly: 3.20,
      nisEmployee: 85.20, nisEmployer: 170.40,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 17676.00, annualEmployeeNisBase: 1107.60, deduction70PctNis: 775.32,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 775.32, combinedDeductionAllowed: 775.32,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 1354.80, employerNis: 170.40, employerTotalCost: 1643.40,
    },
  },
  {
    id: 'T05', title: "NIS Class VI lower boundary ($4,030.00)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 4030.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 4030.00, taxableGross: 4030.00, nisInsurableEarnings: 4030.00, healthEmoluments: 4030.00,
      earningsClass: 'VI', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 55.40, nisEmployerWeekly: 110.80, classZWeekly: 8.32,
      nisEmployee: 221.60, nisEmployer: 443.20,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 48360.00, annualEmployeeNisBase: 2880.80, deduction70PctNis: 2016.56,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 2016.56, combinedDeductionAllowed: 2016.56,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 3775.40, employerNis: 443.20, employerTotalCost: 4473.20,
    },
  },
  {
    id: 'T06', title: "NIS Class VI upper boundary ($4,852.99) in a 5-Monday month",
    input: { year: 2026, month: 3, dateOfBirth: '1994-06-15', monthlySalary: 4852.99 },
    expected: {
      mondays: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30'], countedMondays: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30'], paidDays: 31,
      gross: 4852.99, taxableGross: 4852.99, nisInsurableEarnings: 4852.99, healthEmoluments: 4852.99,
      earningsClass: 'VI', nisBasis: 'STANDARD',
      standardWeeks: 5, classZWeeks: 0, nisEmployeeWeekly: 55.40, nisEmployerWeekly: 110.80, classZWeekly: 8.32,
      nisEmployee: 277.00, nisEmployer: 554.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 5, healthSurcharge: 41.25,
      annualizedTaxable: 58235.88, annualEmployeeNisBase: 2880.80, deduction70PctNis: 2016.56,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 2016.56, combinedDeductionAllowed: 2016.56,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 4534.74, employerNis: 554.00, employerTotalCost: 5406.99,
    },
  },
  {
    id: 'T07', title: "NIS Class VIII lower boundary ($5,633.00) in a 5-Monday month",
    input: { year: 2026, month: 3, dateOfBirth: '1994-06-15', monthlySalary: 5633.00 },
    expected: {
      mondays: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30'], countedMondays: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30'], paidDays: 31,
      gross: 5633.00, taxableGross: 5633.00, nisInsurableEarnings: 5633.00, healthEmoluments: 5633.00,
      earningsClass: 'VIII', nisBasis: 'STANDARD',
      standardWeeks: 5, classZWeeks: 0, nisEmployeeWeekly: 75.30, nisEmployerWeekly: 150.60, classZWeekly: 11.30,
      nisEmployee: 376.50, nisEmployer: 753.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 5, healthSurcharge: 41.25,
      annualizedTaxable: 67596.00, annualEmployeeNisBase: 3915.60, deduction70PctNis: 2740.92,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 2740.92, combinedDeductionAllowed: 2740.92,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 5215.25, employerNis: 753.00, employerTotalCost: 6386.00,
    },
  },
  {
    id: 'T08', title: "NIS Class VIII upper boundary ($6,456.99)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 6456.99 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 6456.99, taxableGross: 6456.99, nisInsurableEarnings: 6456.99, healthEmoluments: 6456.99,
      earningsClass: 'VIII', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 75.30, nisEmployerWeekly: 150.60, classZWeekly: 11.30,
      nisEmployee: 301.20, nisEmployer: 602.40,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 77483.88, annualEmployeeNisBase: 3915.60, deduction70PctNis: 2740.92,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 2740.92, combinedDeductionAllowed: 2740.92,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 6122.79, employerNis: 602.40, employerTotalCost: 7059.39,
    },
  },
  {
    id: 'T09', title: "NIS Class XII lower boundary ($9,273.00) in a 5-Monday month",
    input: { year: 2026, month: 3, dateOfBirth: '1994-06-15', monthlySalary: 9273.00 },
    expected: {
      mondays: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30'], countedMondays: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30'], paidDays: 31,
      gross: 9273.00, taxableGross: 9273.00, nisInsurableEarnings: 9273.00, healthEmoluments: 9273.00,
      earningsClass: 'XII', nisBasis: 'STANDARD',
      standardWeeks: 5, classZWeeks: 0, nisEmployeeWeekly: 122.00, nisEmployerWeekly: 244.00, classZWeekly: 18.30,
      nisEmployee: 610.00, nisEmployer: 1220.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 5, healthSurcharge: 41.25,
      annualizedTaxable: 111276.00, annualEmployeeNisBase: 6344.00, deduction70PctNis: 4440.80,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 4440.80, combinedDeductionAllowed: 4440.80,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 16835.20,
      payeAnnual: 4208.80, payeMonthly: 350.73, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 8271.02, employerNis: 1220.00, employerTotalCost: 10493.00,
    },
  },
  {
    id: 'T10', title: "NIS Class XV upper boundary ($13,599.99)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 13599.99 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 13599.99, taxableGross: 13599.99, nisInsurableEarnings: 13599.99, healthEmoluments: 13599.99,
      earningsClass: 'XV', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 163.60, nisEmployerWeekly: 327.20, classZWeekly: 24.55,
      nisEmployee: 654.40, nisEmployer: 1308.80,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 163199.88, annualEmployeeNisBase: 8507.20, deduction70PctNis: 5955.04,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 5955.04, combinedDeductionAllowed: 5955.04,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 67244.84,
      payeAnnual: 16811.21, payeMonthly: 1400.93, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 11511.66, employerNis: 1308.80, employerTotalCost: 14908.79,
    },
  },
  {
    id: 'T11', title: "NIS Class XVI lower boundary ($13,600.00) in a 5-Monday month",
    input: { year: 2026, month: 3, dateOfBirth: '1994-06-15', monthlySalary: 13600.00 },
    expected: {
      mondays: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30'], countedMondays: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30'], paidDays: 31,
      gross: 13600.00, taxableGross: 13600.00, nisInsurableEarnings: 13600.00, healthEmoluments: 13600.00,
      earningsClass: 'XVI', nisBasis: 'STANDARD',
      standardWeeks: 5, classZWeeks: 0, nisEmployeeWeekly: 169.50, nisEmployerWeekly: 339.00, classZWeekly: 25.43,
      nisEmployee: 847.50, nisEmployer: 1695.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 5, healthSurcharge: 41.25,
      annualizedTaxable: 163200.00, annualEmployeeNisBase: 8814.00, deduction70PctNis: 6169.80,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 6169.80, combinedDeductionAllowed: 6169.80,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 67030.20,
      payeAnnual: 16757.55, payeMonthly: 1396.46, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 11314.79, employerNis: 1695.00, employerTotalCost: 15295.00,
    },
  },
  {
    id: 'T12', title: "Class XVI ceiling — earnings above cap ($25,000.00)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 25000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 25000.00, taxableGross: 25000.00, nisInsurableEarnings: 25000.00, healthEmoluments: 25000.00,
      earningsClass: 'XVI', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 169.50, nisEmployerWeekly: 339.00, classZWeekly: 25.43,
      nisEmployee: 678.00, nisEmployer: 1356.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 300000.00, annualEmployeeNisBase: 8814.00, deduction70PctNis: 6169.80,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 6169.80, combinedDeductionAllowed: 6169.80,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 203830.20,
      payeAnnual: 50957.55, payeMonthly: 4246.46, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 20042.54, employerNis: 1356.00, employerTotalCost: 26356.00,
    },
  },
  {
    id: 'T13', title: "4-Monday month — February 2026 ($10,000.00)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 10000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 10000.00, taxableGross: 10000.00, nisInsurableEarnings: 10000.00, healthEmoluments: 10000.00,
      earningsClass: 'XII', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 122.00, nisEmployerWeekly: 244.00, classZWeekly: 18.30,
      nisEmployee: 488.00, nisEmployer: 976.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 120000.00, annualEmployeeNisBase: 6344.00, deduction70PctNis: 4440.80,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 4440.80, combinedDeductionAllowed: 4440.80,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 25559.20,
      payeAnnual: 6389.80, payeMonthly: 532.48, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 8946.52, employerNis: 976.00, employerTotalCost: 10976.00,
    },
  },
  {
    id: 'T14', title: "5-Monday month — March 2026 ($10,000.00)",
    input: { year: 2026, month: 3, dateOfBirth: '1994-06-15', monthlySalary: 10000.00 },
    expected: {
      mondays: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30'], countedMondays: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30'], paidDays: 31,
      gross: 10000.00, taxableGross: 10000.00, nisInsurableEarnings: 10000.00, healthEmoluments: 10000.00,
      earningsClass: 'XII', nisBasis: 'STANDARD',
      standardWeeks: 5, classZWeeks: 0, nisEmployeeWeekly: 122.00, nisEmployerWeekly: 244.00, classZWeekly: 18.30,
      nisEmployee: 610.00, nisEmployer: 1220.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 5, healthSurcharge: 41.25,
      annualizedTaxable: 120000.00, annualEmployeeNisBase: 6344.00, deduction70PctNis: 4440.80,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 4440.80, combinedDeductionAllowed: 4440.80,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 25559.20,
      payeAnnual: 6389.80, payeMonthly: 532.48, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 8816.27, employerNis: 1220.00, employerTotalCost: 11220.00,
    },
  },
  {
    id: 'T15', title: "Health Surcharge lower tier ($400.00/mo)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 400.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 400.00, taxableGross: 400.00, nisInsurableEarnings: 400.00, healthEmoluments: 400.00,
      earningsClass: 'NONE', nisBasis: 'NONE',
      standardWeeks: 0, classZWeeks: 0, nisEmployeeWeekly: 0.00, nisEmployerWeekly: 0.00, classZWeekly: 0.00,
      nisEmployee: 0.00, nisEmployer: 0.00,
      healthSurchargeWeeklyRate: 4.80, healthSurchargeWeeks: 4, healthSurcharge: 19.20,
      annualizedTaxable: 4800.00, annualEmployeeNisBase: 0.00, deduction70PctNis: 0.00,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 0.00, combinedDeductionAllowed: 0.00,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 380.80, employerNis: 0.00, employerTotalCost: 400.00,
    },
  },
  {
    id: 'T16', title: "Health Surcharge boundary $469.99 (does not exceed → lower tier)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 469.99 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 469.99, taxableGross: 469.99, nisInsurableEarnings: 469.99, healthEmoluments: 469.99,
      earningsClass: 'NONE', nisBasis: 'NONE',
      standardWeeks: 0, classZWeeks: 0, nisEmployeeWeekly: 0.00, nisEmployerWeekly: 0.00, classZWeekly: 0.00,
      nisEmployee: 0.00, nisEmployer: 0.00,
      healthSurchargeWeeklyRate: 4.80, healthSurchargeWeeks: 4, healthSurcharge: 19.20,
      annualizedTaxable: 5639.88, annualEmployeeNisBase: 0.00, deduction70PctNis: 0.00,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 0.00, combinedDeductionAllowed: 0.00,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 450.79, employerNis: 0.00, employerTotalCost: 469.99,
    },
  },
  {
    id: 'T17', title: "Health Surcharge boundary $470.00 (exceeds → higher tier)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 470.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 470.00, taxableGross: 470.00, nisInsurableEarnings: 470.00, healthEmoluments: 470.00,
      earningsClass: 'NONE', nisBasis: 'NONE',
      standardWeeks: 0, classZWeeks: 0, nisEmployeeWeekly: 0.00, nisEmployerWeekly: 0.00, classZWeekly: 0.00,
      nisEmployee: 0.00, nisEmployer: 0.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 5640.00, annualEmployeeNisBase: 0.00, deduction70PctNis: 0.00,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 0.00, combinedDeductionAllowed: 0.00,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 437.00, employerNis: 0.00, employerTotalCost: 470.00,
    },
  },
  {
    id: 'T18', title: "Age 15 — Health Surcharge exempt; NIS Class Z",
    input: { year: 2026, month: 2, dateOfBirth: '2010-08-10', monthlySalary: 5000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 5000.00, taxableGross: 5000.00, nisInsurableEarnings: 5000.00, healthEmoluments: 5000.00,
      earningsClass: 'VII', nisBasis: 'CLASS_Z',
      standardWeeks: 0, classZWeeks: 4, nisEmployeeWeekly: 65.30, nisEmployerWeekly: 130.60, classZWeekly: 9.80,
      nisEmployee: 0.00, nisEmployer: 39.20,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 0, healthSurcharge: 0.00,
      annualizedTaxable: 60000.00, annualEmployeeNisBase: 0.00, deduction70PctNis: 0.00,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 0.00, combinedDeductionAllowed: 0.00,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 5000.00, employerNis: 39.20, employerTotalCost: 5039.20,
    },
  },
  {
    id: 'T19', title: "Turns 16 mid-month (15 Feb 2026) — HS/NIS split by Monday",
    input: { year: 2026, month: 2, dateOfBirth: '2010-02-15', monthlySalary: 5000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 5000.00, taxableGross: 5000.00, nisInsurableEarnings: 5000.00, healthEmoluments: 5000.00,
      earningsClass: 'VII', nisBasis: 'MIXED',
      standardWeeks: 2, classZWeeks: 2, nisEmployeeWeekly: 65.30, nisEmployerWeekly: 130.60, classZWeekly: 9.80,
      nisEmployee: 130.60, nisEmployer: 280.80,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 2, healthSurcharge: 16.50,
      annualizedTaxable: 60000.00, annualEmployeeNisBase: 1567.20, deduction70PctNis: 1097.04,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 1097.04, combinedDeductionAllowed: 1097.04,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 4852.90, employerNis: 280.80, employerTotalCost: 5280.80,
    },
  },
  {
    id: 'T20', title: "Age 62 — Health Surcharge exempt; regular NIS",
    input: { year: 2026, month: 2, dateOfBirth: '1963-07-20', monthlySalary: 8000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 8000.00, taxableGross: 8000.00, nisInsurableEarnings: 8000.00, healthEmoluments: 8000.00,
      earningsClass: 'X', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 97.70, nisEmployerWeekly: 195.40, classZWeekly: 14.66,
      nisEmployee: 390.80, nisEmployer: 781.60,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 0, healthSurcharge: 0.00,
      annualizedTaxable: 96000.00, annualEmployeeNisBase: 5080.40, deduction70PctNis: 3556.28,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 3556.28, combinedDeductionAllowed: 3556.28,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 2443.72,
      payeAnnual: 610.93, payeMonthly: 50.91, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 7558.29, employerNis: 781.60, employerTotalCost: 8781.60,
    },
  },
  {
    id: 'T21', title: "Turns 60 mid-month (10 Feb 2026) — HS charged only for earlier Mondays",
    input: { year: 2026, month: 2, dateOfBirth: '1966-02-10', monthlySalary: 8000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 8000.00, taxableGross: 8000.00, nisInsurableEarnings: 8000.00, healthEmoluments: 8000.00,
      earningsClass: 'X', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 97.70, nisEmployerWeekly: 195.40, classZWeekly: 14.66,
      nisEmployee: 390.80, nisEmployer: 781.60,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 2, healthSurcharge: 16.50,
      annualizedTaxable: 96000.00, annualEmployeeNisBase: 5080.40, deduction70PctNis: 3556.28,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 3556.28, combinedDeductionAllowed: 3556.28,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 2443.72,
      payeAnnual: 610.93, payeMonthly: 50.91, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 7541.79, employerNis: 781.60, employerTotalCost: 8781.60,
    },
  },
  {
    id: 'T22', title: "Class Z age 66 — employer pays Class Z only, employee $0",
    input: { year: 2026, month: 2, dateOfBirth: '1959-11-05', monthlySalary: 9500.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 9500.00, taxableGross: 9500.00, nisInsurableEarnings: 9500.00, healthEmoluments: 9500.00,
      earningsClass: 'XII', nisBasis: 'CLASS_Z',
      standardWeeks: 0, classZWeeks: 4, nisEmployeeWeekly: 122.00, nisEmployerWeekly: 244.00, classZWeekly: 18.30,
      nisEmployee: 0.00, nisEmployer: 73.20,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 0, healthSurcharge: 0.00,
      annualizedTaxable: 114000.00, annualEmployeeNisBase: 0.00, deduction70PctNis: 0.00,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 0.00, combinedDeductionAllowed: 0.00,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 24000.00,
      payeAnnual: 6000.00, payeMonthly: 500.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 9000.00, employerNis: 73.20, employerTotalCost: 9573.20,
    },
  },
  {
    id: 'T23', title: "PAYE below threshold ($7,000.00/mo)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 7000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 7000.00, taxableGross: 7000.00, nisInsurableEarnings: 7000.00, healthEmoluments: 7000.00,
      earningsClass: 'IX', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 86.40, nisEmployerWeekly: 172.80, classZWeekly: 12.96,
      nisEmployee: 345.60, nisEmployer: 691.20,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 84000.00, annualEmployeeNisBase: 4492.80, deduction70PctNis: 3144.96,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 3144.96, combinedDeductionAllowed: 3144.96,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 6621.40, employerNis: 691.20, employerTotalCost: 7691.20,
    },
  },
  {
    id: 'T24', title: "PAYE just above threshold ($8,500.00/mo) — 70% NIS effect",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 8500.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 8500.00, taxableGross: 8500.00, nisInsurableEarnings: 8500.00, healthEmoluments: 8500.00,
      earningsClass: 'XI', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 109.40, nisEmployerWeekly: 218.80, classZWeekly: 16.42,
      nisEmployee: 437.60, nisEmployer: 875.20,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 102000.00, annualEmployeeNisBase: 5688.80, deduction70PctNis: 3982.16,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 3982.16, combinedDeductionAllowed: 3982.16,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 8017.84,
      payeAnnual: 2004.46, payeMonthly: 167.04, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 7862.36, employerNis: 875.20, employerTotalCost: 9375.20,
    },
  },
  {
    id: 'T25', title: "PAYE mid earner — taxable + non-taxable allowances",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 12000.00, taxableAllowances: 1500.00, nonTaxableAllowances: 1500.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 15000.00, taxableGross: 13500.00, nisInsurableEarnings: 13500.00, healthEmoluments: 15000.00,
      earningsClass: 'XV', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 163.60, nisEmployerWeekly: 327.20, classZWeekly: 24.55,
      nisEmployee: 654.40, nisEmployer: 1308.80,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 162000.00, annualEmployeeNisBase: 8507.20, deduction70PctNis: 5955.04,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 5955.04, combinedDeductionAllowed: 5955.04,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 66044.96,
      payeAnnual: 16511.24, payeMonthly: 1375.94, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 12936.66, employerNis: 1308.80, employerTotalCost: 16308.80,
    },
  },
  {
    id: 'T26', title: "PAYE high earner ($110,000.00/mo) — 30% top bracket",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 110000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 110000.00, taxableGross: 110000.00, nisInsurableEarnings: 110000.00, healthEmoluments: 110000.00,
      earningsClass: 'XVI', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 169.50, nisEmployerWeekly: 339.00, classZWeekly: 25.43,
      nisEmployee: 678.00, nisEmployer: 1356.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 1320000.00, annualEmployeeNisBase: 8814.00, deduction70PctNis: 6169.80,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 6169.80, combinedDeductionAllowed: 6169.80,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 1223830.20,
      payeAnnual: 317149.06, payeMonthly: 26429.09, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 82859.91, employerNis: 1356.00, employerTotalCost: 111356.00,
    },
  },
  {
    id: 'T27', title: "Combined NIS 70% + pension hits $60,000 cap",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 20000.00, preTaxDeductionsMonthly: 5000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 20000.00, taxableGross: 20000.00, nisInsurableEarnings: 20000.00, healthEmoluments: 20000.00,
      earningsClass: 'XVI', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 169.50, nisEmployerWeekly: 339.00, classZWeekly: 25.43,
      nisEmployee: 678.00, nisEmployer: 1356.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 240000.00, annualEmployeeNisBase: 8814.00, deduction70PctNis: 6169.80,
      approvedPensionAnnual: 60000.00, combinedDeductionBeforeCap: 66169.80, combinedDeductionAllowed: 60000.00,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 90000.00,
      payeAnnual: 22500.00, payeMonthly: 1875.00, preTaxDeductions: 5000.00, postTaxDeductions: 0.00,
      netPay: 12414.00, employerNis: 1356.00, employerTotalCost: 21356.00,
    },
  },
  {
    id: 'T28', title: "2026 NIS schedule (16.2%) — $11,000.00 in Feb 2026",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 11000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 11000.00, taxableGross: 11000.00, nisInsurableEarnings: 11000.00, healthEmoluments: 11000.00,
      earningsClass: 'XIII', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 135.30, nisEmployerWeekly: 270.60, classZWeekly: 20.30,
      nisEmployee: 541.20, nisEmployer: 1082.40,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 132000.00, annualEmployeeNisBase: 7035.60, deduction70PctNis: 4924.92,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 4924.92, combinedDeductionAllowed: 4924.92,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 37075.08,
      payeAnnual: 9268.77, payeMonthly: 772.40, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 9653.40, employerNis: 1082.40, employerTotalCost: 12082.40,
    },
  },
  {
    id: 'T29', title: "2027 NIS schedule (19.2%) — same $11,000.00 in Feb 2027",
    input: { year: 2027, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 11000.00 },
    expected: {
      mondays: ['2027-02-01', '2027-02-08', '2027-02-15', '2027-02-22'], countedMondays: ['2027-02-01', '2027-02-08', '2027-02-15', '2027-02-22'], paidDays: 28,
      gross: 11000.00, taxableGross: 11000.00, nisInsurableEarnings: 11000.00, healthEmoluments: 11000.00,
      earningsClass: 'XIII', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 160.30, nisEmployerWeekly: 320.60, classZWeekly: 24.05,
      nisEmployee: 641.20, nisEmployer: 1282.40,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 132000.00, annualEmployeeNisBase: 8335.60, deduction70PctNis: 5834.92,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 5834.92, combinedDeductionAllowed: 5834.92,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 36165.08,
      payeAnnual: 9041.27, payeMonthly: 753.44, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 9572.36, employerNis: 1282.40, employerTotalCost: 12282.40,
    },
  },
  {
    id: 'T30', title: "Custom pre-tax vs post-tax deductions",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 12000.00, preTaxDeductionsMonthly: 1500.00, postTaxDeductionsMonthly: 800.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 12000.00, taxableGross: 12000.00, nisInsurableEarnings: 12000.00, healthEmoluments: 12000.00,
      earningsClass: 'XIV', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 149.90, nisEmployerWeekly: 299.80, classZWeekly: 22.49,
      nisEmployee: 599.60, nisEmployer: 1199.20,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 144000.00, annualEmployeeNisBase: 7794.80, deduction70PctNis: 5456.36,
      approvedPensionAnnual: 18000.00, combinedDeductionBeforeCap: 23456.36, combinedDeductionAllowed: 23456.36,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 30543.64,
      payeAnnual: 7635.91, payeMonthly: 636.33, preTaxDeductions: 1500.00, postTaxDeductions: 800.00,
      netPay: 8431.07, employerNis: 1199.20, employerTotalCost: 13199.20,
    },
  },
  {
    id: 'T31', title: "Mid-month joiner — starts Monday 16 Feb 2026",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 30000.00, startDate: '2026-02-16' },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-16', '2026-02-23'], paidDays: 13,
      gross: 13928.57, taxableGross: 13928.57, nisInsurableEarnings: 13928.57, healthEmoluments: 13928.57,
      earningsClass: 'XVI', nisBasis: 'STANDARD',
      standardWeeks: 2, classZWeeks: 0, nisEmployeeWeekly: 169.50, nisEmployerWeekly: 339.00, classZWeekly: 25.43,
      nisEmployee: 339.00, nisEmployer: 678.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 2, healthSurcharge: 16.50,
      annualizedTaxable: 167142.84, annualEmployeeNisBase: 8814.00, deduction70PctNis: 6169.80,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 6169.80, combinedDeductionAllowed: 6169.80,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 70973.04,
      payeAnnual: 17743.26, payeMonthly: 1478.61, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 12094.46, employerNis: 678.00, employerTotalCost: 14606.57,
    },
  },
  {
    id: 'T32', title: "Bonus month — $9,000.00 salary + $9,000.00 bonus",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 9000.00, bonus: 9000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 18000.00, taxableGross: 18000.00, nisInsurableEarnings: 18000.00, healthEmoluments: 18000.00,
      earningsClass: 'XVI', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 169.50, nisEmployerWeekly: 339.00, classZWeekly: 25.43,
      nisEmployee: 678.00, nisEmployer: 1356.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 216000.00, annualEmployeeNisBase: 8814.00, deduction70PctNis: 6169.80,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 6169.80, combinedDeductionAllowed: 6169.80,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 119830.20,
      payeAnnual: 29957.55, payeMonthly: 2496.46, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 14792.54, employerNis: 1356.00, employerTotalCost: 19356.00,
    },
  },
  {
    id: 'T33', title: "Commission month — $8,000.00 salary + $3,500.00 commission",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 8000.00, commission: 3500.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 11500.00, taxableGross: 11500.00, nisInsurableEarnings: 11500.00, healthEmoluments: 11500.00,
      earningsClass: 'XIV', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 149.90, nisEmployerWeekly: 299.80, classZWeekly: 22.49,
      nisEmployee: 599.60, nisEmployer: 1199.20,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 138000.00, annualEmployeeNisBase: 7794.80, deduction70PctNis: 5456.36,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 5456.36, combinedDeductionAllowed: 5456.36,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 42543.64,
      payeAnnual: 10635.91, payeMonthly: 886.33, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 9981.07, employerNis: 1199.20, employerTotalCost: 12699.20,
    },
  },
  {
    id: 'T34', title: "Zero salary / full month unpaid leave",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 0.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: [], paidDays: 28,
      gross: 0.00, taxableGross: 0.00, nisInsurableEarnings: 0.00, healthEmoluments: 0.00,
      earningsClass: 'NONE', nisBasis: 'NONE',
      standardWeeks: 0, classZWeeks: 0, nisEmployeeWeekly: 0.00, nisEmployerWeekly: 0.00, classZWeekly: 0.00,
      nisEmployee: 0.00, nisEmployer: 0.00,
      healthSurchargeWeeklyRate: 4.80, healthSurchargeWeeks: 0, healthSurcharge: 0.00,
      annualizedTaxable: 0.00, annualEmployeeNisBase: 0.00, deduction70PctNis: 0.00,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 0.00, combinedDeductionAllowed: 0.00,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 0.00, employerNis: 0.00, employerTotalCost: 0.00,
    },
  },
  {
    id: 'T35', title: "Partial unpaid leave — 10 unpaid days out of 28",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 6000.00, unpaidDays: 10 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 18,
      gross: 3857.14, taxableGross: 3857.14, nisInsurableEarnings: 3857.14, healthEmoluments: 3857.14,
      earningsClass: 'V', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 45.60, nisEmployerWeekly: 91.20, classZWeekly: 6.84,
      nisEmployee: 182.40, nisEmployer: 364.80,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 46285.68, annualEmployeeNisBase: 2371.20, deduction70PctNis: 1659.84,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 1659.84, combinedDeductionAllowed: 1659.84,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 3641.74, employerNis: 364.80, employerTotalCost: 4221.94,
    },
  },
];

export type Cents = number;
export type DateOnly = string;
export type IsoDateTime = string;

export type NisClassId =
  | 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI' | 'VII' | 'VIII'
  | 'IX' | 'X' | 'XI' | 'XII' | 'XIII' | 'XIV' | 'XV' | 'XVI';

export interface NisClassRow {
  readonly classId: NisClassId;
  readonly weeklyEarningsMinCents: Cents;
  readonly weeklyEarningsMaxCents: Cents | null;
  readonly monthlyEarningsMinCents: Cents;
  readonly monthlyEarningsMaxCents: Cents | null;
  readonly assumedAverageWeeklyEarningsCents: Cents;
  readonly employeeWeeklyCents: Cents;
  readonly employerWeeklyCents: Cents;
  readonly totalWeeklyCents: Cents;
  readonly classZWeeklyCents: Cents;
}

export interface RateTableSource {
  title: string;
  url: string;
  retrievedAt: DateOnly;
}

export interface HealthSurchargeParams {
  lowerWeeklyCents: Cents;
  higherWeeklyCents: Cents;

  monthlyThresholdCents: Cents;
  weeklyThresholdCents: Cents;
  exemptUnderAgeYears: number;
  exemptFromAgeYears: number;
}

export interface PayeBracket {
  upToAnnualCents: Cents | null;
  rateBps: number;
}

export interface PayeParams {
  personalAllowanceAnnualCents: Cents;
  brackets: PayeBracket[];
  nisDeductibleBps: number;
  combinedPoolCapAnnualCents: Cents;
  healthSurchargeDeductible: boolean;
  tertiaryEducationCapAnnualCents: Cents;
  firstTimeHomeCapAnnualCents: Cents;
}

export interface RateTable {
  id: string;
  taxYear: number;
  revision: number;
  label: string;
  effectiveFrom: DateOnly;
  effectiveTo?: DateOnly;
  totalRatePct: number;
  totalRateBps: number;
  classes: NisClassRow[];
  healthSurcharge: HealthSurchargeParams;
  paye: PayeParams;
  statutorySource: string;
  nibttSource: string;
  sources: RateTableSource[];
  verifiedAt: DateOnly;
  bundled: boolean;
  createdAt?: IsoDateTime;
}

export type Space = 'linen' | 'teal' | 'indigo' | 'terracotta';
export type View = 'studio' | 'employees' | 'history' | 'company';
export type PayeMethod = 'cumulative' | 'annualized';
export type BelowFloorHsPolicy = 'ird' | 'require-nis';
export type PaperSize = 'A4' | 'Letter';

export interface CompanyProfile {
  id: 'default';
  legalName: string;
  tradeName?: string;
  address: string;
  phone?: string;
  email?: string;
  birFileNumber: string;
  payeAccountNumber?: string;
  nisEmployerRegistrationNumber: string;
  logoAssetId?: string | null;
  printBusinessAddress?: boolean;
  updatedAt: string;
}

export interface Policy {
  payeMethod: PayeMethod;
  belowFloorHS: BelowFloorHsPolicy;
  conventionVersion: string;
  authorityNote?: string;
}
export interface Period {
  year: number;
  month: number;
}

export interface Td1Reliefs {
  tertiaryEducationAnnualCents: Cents;
  firstTimeHomeAnnualCents: Cents;
  alimonyAnnualCents: Cents;
  outsidePoolAnnualCents: Cents;
}

export const EMPTY_TD1: Td1Reliefs = {
  tertiaryEducationAnnualCents: 0,
  firstTimeHomeAnnualCents: 0,
  alimonyAnnualCents: 0,
  outsidePoolAnnualCents: 0,
};

export type EarningTreatment = 'TI' | 'TN' | 'NN' | 'TRAVEL_DISP' | 'CUSTOM';

export interface EarningApproval {
  date: DateOnly;
  ref: string;
  eligibleCents: Cents;
}

export interface Earning {
  id: string;
  label: string;
  amountCents: Cents;
  recurring: boolean;
  isCash: boolean;
  treatment: EarningTreatment;
  payeTaxable: boolean;
  nisInsurable: boolean;
  hscEmolument: boolean;
  reason?: string;
  approval?: EarningApproval;
}

export type DeductionKind = 'pension' | 'annuity' | 'provident' | 'wando' | 'post-tax';

export interface Deduction {
  id: string;
  label: string;
  amountCents: Cents;
  recurring: boolean;
  authorized: boolean;
  kind: DeductionKind;
  note?: string;
}

export interface ResolvedEarningLine {
  id: string;
  label: string;
  amountCents: Cents;
  exemptCents: Cents;
  taxableCents: Cents;
  isCash: boolean;
  recurring: boolean;
  treatment: EarningTreatment;
  payeTaxable: boolean;
  nisInsurable: boolean;
  hscEmolument: boolean;
  reason?: string;
  approval?: EarningApproval;
  warning?: string;
}

export type NisWeekKind = 'regular' | 'Z' | 'none';

export interface Week {
  monday: DateOnly;
  overlapsEmployment: boolean;
  counted: boolean;
  band: NisClassId | null;
  nis: NisWeekKind;
  employeeCents: Cents;
  employerCents: Cents;
  hsCents: Cents;
  hsRateCents: Cents;
  age: number;
  classZ: boolean;
  reasons: string[];
}

export interface ExplanationStep {
  label: string;
  substitution: string;
  result?: Cents;
}

export interface Explanation {
  topic: 'nis' | 'employer' | 'hs' | 'paye' | 'calendar';
  title: string;
  steps: ExplanationStep[];
  assumptions: string[];
  sourceIds: string[];
}

export type Ytd = {
  cashGrossCents: Cents;
  taxableGrossCents: Cents;
  employeeNisCents: Cents;
  employerNisCents: Cents;
  hsCents: Cents;
  payeCents: Cents;
  netCents: Cents;
  preTaxDeductionsCents: Cents;
  postTaxDeductionsCents: Cents;
};

export const EMPTY_YTD: Ytd = {
  cashGrossCents: 0,
  taxableGrossCents: 0,
  employeeNisCents: 0,
  employerNisCents: 0,
  hsCents: 0,
  payeCents: 0,
  netCents: 0,
  preTaxDeductionsCents: 0,
  postTaxDeductionsCents: 0,
};

export interface PayeBandResult {
  bandLabel: string;
  rateBps: number;
  taxableInBandCents: Cents;
  taxCents: Cents;
}

export interface PayeDetails {
  method: PayeMethod;
  annualizedTaxableCents: Cents;
  annualEmployeeNisBaseCents: Cents;
  deduction70PctNisCents: Cents;
  approvedPensionAnnualCents: Cents;
  combinedBeforeCapCents: Cents;
  combinedAllowedCents: Cents;
  capApplied: boolean;
  otherTd1DeductionsCents: Cents;
  personalAllowanceCents: Cents;
  chargeableIncomeCents: Cents;
  payeAnnualCents: Cents;
  payeMonthlyCents: Cents;
  payeForPeriodCents: Cents;
  payeAnnualizedCheckMonthlyCents: Cents;
  bands: PayeBandResult[];
  priorPayeCents?: Cents;
  priorTaxableCents?: Cents;
  priorEmployeeNisCents?: Cents;
  regularWithholdingCents?: Cents;
  baseAnnualTaxCents?: Cents;
  oneOffWithholdingCents?: Cents;
  remainingPeriods?: number;
  overWithheld?: boolean;
}

export interface PayrollInput {
  employee: {
    dateOfBirth?: DateOnly;
    startDate?: DateOnly;
    endDate?: DateOnly;
    inReceiptOfRetirementBenefit?: boolean;
    hsExemptPensionOnly?: boolean;
    hsExemptNibttBenefit?: boolean;
  };
  year: number;
  month: number;
  payDate?: DateOnly;
  baseSalaryCents: Cents;
  unpaidDays: number;
  additions: Earning[];
  deductions: Deduction[];
  td1: Td1Reliefs;
  policy: Policy;
  rates: RateTable;
  prior?: Ytd;
  priorPoolPaidCents?: Cents;
  priorMonths?: number;
}

export interface Calculation {
  year: number;
  month: number;
  rateSetId: string;
  rateSetLabel: string;
  rateSetEffectiveFrom: DateOnly;
  rateSetVerifiedAt: DateOnly;
  daysInMonth: number;
  paidDays: number;
  unpaidDays: number;
  baseSalaryCents: Cents;
  proratedBaseCents: Cents;
  grossCashCents: Cents;
  grossEmolumentsCents: Cents;
  taxableGrossCents: Cents;
  nisInsurableEarningsCents: Cents;
  healthEmolumentsCents: Cents;
  nonCashValueCents: Cents;
  earningsLines: ResolvedEarningLine[];
  deductionsLines: Deduction[];
  mondayDates: DateOnly[];
  countedMondays: DateOnly[];
  weeks: Week[];
  contributionWeeks: number;
  earningsClass: NisClassId | null;
  nisBasis: 'NONE' | 'STANDARD' | 'CLASS_Z' | 'MIXED';
  standardWeeks: number;
  classZWeeks: number;
  nisEmployeeWeeklyCents: Cents;
  nisEmployerWeeklyCents: Cents;
  classZWeeklyCents: Cents;
  nisEmployeeCents: Cents;
  nisEmployerCents: Cents;
  nisEmployeeRegularCents: Cents;
  classZEmployerCents: Cents;
  healthSurchargeWeeklyRateCents: Cents;
  healthSurchargeTier: 'lower' | 'higher' | 'exempt';
  healthSurchargeWeeks: number;
  healthSurchargeCents: Cents;
  healthSurchargeExemptReason?: string;
  paye: PayeDetails;
  payeCents: Cents;
  preTaxDeductionsCents: Cents;
  postTaxDeductionsCents: Cents;
  statutoryDeductionsCents: Cents;
  totalDeductionsCents: Cents;
  netPayCents: Cents;
  employerNisCents: Cents;
  employerCostCents: Cents;
  rawPoolCents: Cents;
  allowedPoolCents: Cents;
  disallowedPoolCents: Cents;
  annualizedCheckMonthlyCents: Cents;
  annualizedChargeableCents: Cents;
  explanations: Explanation[];
  warnings: string[];
  assumptions: string[];
}

export interface PayslipSnapshot {
  schemaVersion: 1;
  id: string;
  issueRef: string;
  replacesRef?: string;
  employeeId: string;
  taxYear: number;
  month: number;
  generatedAt: string;
  company: CompanyProfile;
  input: PayrollInput;
  result: Calculation;
  ytd: Ytd;
  startDate: DateOnly;
  endDate: DateOnly;
  payDate: DateOnly;
  mondayDates: DateOnly[];
  contributionWeeks: number;
  paper: PaperSize;
  logoAssetId?: string | null;
  rateSetId: string;
  effectiveFrom: DateOnly;
  verifiedAt: DateOnly;
  acknowledgedWarnings: string[];
  layoutVersion: number;
  identity: Employee;
  isOneOff?: boolean;
}

export interface Employee {
  id: string;
  employeeNumber: string;
  fullName: string;
  jobTitle?: string;
  department?: string;
  email?: string;
  nisNumber: string;
  birNumber: string;
  dateOfBirth?: DateOnly;
  startDate: DateOnly;
  endDate?: DateOnly;
  payFrequency: 'monthly';
  baseSalaryCents: Cents;
  defaultAllowances: Earning[];
  defaultDeductions: Deduction[];
  paySchedule?: Array<Period & Pick<Employee, 'baseSalaryCents' | 'defaultAllowances' | 'defaultDeductions'>>;
  td1Reliefs: Td1Reliefs;
  inReceiptOfRetirementBenefit: boolean;
  residentDeclaration?: boolean;
  hsExemptPensionOnly?: boolean;
  hsExemptNibttBenefit?: boolean;
  bankName?: string;
  accountNumberLast4?: string;
  status: 'active' | 'archived';
  historyOnly?: boolean;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface Draft {
  id: string;
  draftKey: string;
  employeeId: string;
  taxYear: number;
  month: number;
  identity: Employee;
  isOneOff: boolean;
  payDate: DateOnly;
  baseSalaryCents: Cents;
  unpaidDays: number;
  additions: Earning[];
  deductions: Deduction[];
  td1Reliefs: Td1Reliefs;
  paperOverride?: PaperSize;
  revision: number;
  updatedAt: IsoDateTime;
}

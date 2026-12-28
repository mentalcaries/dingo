import { z } from 'zod';
import { periodEndDate, periodStartDate } from './calendar';
import type { Employee, CompanyProfile, RateTable, Draft, PayslipSnapshot, Earning, Deduction, Td1Reliefs } from './types';
import { MAX_LOGO_DATA_URL_CHARS, MAX_LOGO_OUTPUT_BYTES } from '@/data/constants';

const MAX_SAFE = Number.MAX_SAFE_INTEGER;
const Id = z.string().min(1).max(200);
const Cents = z.number().int().min(0).max(MAX_SAFE);
const SignedCents = z.number().int().min(-MAX_SAFE).max(MAX_SAFE);
const IsoDate = z.iso.date();
const IsoDateTime = z.iso.datetime();
const Month = z.number().int().min(1).max(12);
const TaxYear = z.number().int().min(2000).max(2100);
const Bps = z.number().int().min(0).max(10000);

export const NisClassIdSchema = z.enum([
  'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII',
  'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI',
]);

export const SpaceSchema = z.enum(['linen', 'teal', 'indigo', 'terracotta']);
export const ViewSchema = z.enum(['studio', 'employees', 'history', 'company']);
export const PaperSizeSchema = z.enum(['A4', 'Letter']);
export const PayeMethodSchema = z.enum(['cumulative', 'annualized']);
export const BelowFloorHsSchema = z.enum(['ird', 'require-nis']);

export const BrandAssetSchema = z.strictObject({
  id: Id,
  mime: z.enum(['image/webp', 'image/png', 'image/jpeg']),
  dataUrl: z
    .string()
    .max(MAX_LOGO_DATA_URL_CHARS)
    .regex(/^data:image\/(webp|png|jpeg);base64,/),
  width: z.number().int().min(1).max(1024),
  height: z.number().int().min(1).max(1024),
  byteSize: z.number().int().min(1).max(MAX_LOGO_OUTPUT_BYTES),
  createdAt: IsoDateTime,
});

export const CompanyProfileSchema = z.strictObject({
  id: z.literal('default'),
  legalName: z.string().trim().min(1).max(200),
  tradeName: z.string().trim().max(200).optional(),
  address: z.string().trim().max(500),
  phone: z.string().trim().max(50).optional(),
  email: z.string().trim().max(254).optional(),
  birFileNumber: z.string().trim().max(50),
  payeAccountNumber: z.string().trim().max(50).optional(),
  nisEmployerRegistrationNumber: z.string().trim().max(50),
  logoAssetId: Id.nullable().optional(),
  printBusinessAddress: z.boolean().optional(),
  updatedAt: IsoDateTime,
});

export const EarningApprovalSchema = z.strictObject({
  date: IsoDate,
  ref: z.string().trim().min(1).max(100),
  eligibleCents: Cents,
});

export const EarningSchema = z.strictObject({
  id: Id,
  label: z.string().trim().min(1).max(100),
  amountCents: Cents,
  recurring: z.boolean(),
  isCash: z.boolean(),
  treatment: z.enum(['TI', 'TN', 'NN', 'TRAVEL_DISP', 'CUSTOM']),
  payeTaxable: z.boolean(),
  nisInsurable: z.boolean(),
  hscEmolument: z.boolean(),
  reason: z.string().max(500).optional(),
  approval: EarningApprovalSchema.optional(),
});

export const DeductionSchema = z.strictObject({
  id: Id,
  label: z.string().trim().min(1).max(100),
  amountCents: Cents,
  recurring: z.boolean(),
  authorized: z.boolean(),
  kind: z.enum(['pension', 'annuity', 'provident', 'wando', 'post-tax']),
  note: z.string().max(500).optional(),
});

export const Td1ReliefsSchema = z.strictObject({
  tertiaryEducationAnnualCents: Cents,
  firstTimeHomeAnnualCents: Cents,
  alimonyAnnualCents: Cents,
  outsidePoolAnnualCents: Cents,
});

export const EmployeeSchema = z
  .strictObject({
    id: Id,
    employeeNumber: z.string().trim().min(1).max(50),
    fullName: z.string().trim().min(1).max(200),
    jobTitle: z.string().trim().max(100).optional(),
    department: z.string().trim().max(100).optional(),
    email: z.string().trim().max(254).optional(),
    nisNumber: z.string().trim().max(50),
    birNumber: z.string().trim().max(50),
    dateOfBirth: IsoDate.optional(),
    startDate: IsoDate,
    endDate: IsoDate.optional(),
    payFrequency: z.literal('monthly'),
    baseSalaryCents: Cents,
    defaultAllowances: z.array(EarningSchema).max(50),
    defaultDeductions: z.array(DeductionSchema).max(50),
    paySchedule: z.array(z.strictObject({
      year: TaxYear,
      month: Month,
      baseSalaryCents: Cents,
      defaultAllowances: z.array(EarningSchema).max(50),
      defaultDeductions: z.array(DeductionSchema).max(50),
    })).max(1200).optional(),
    td1Reliefs: Td1ReliefsSchema,
    inReceiptOfRetirementBenefit: z.boolean(),
    residentDeclaration: z.boolean().optional(),
    hsExemptPensionOnly: z.boolean().optional(),
    hsExemptNibttBenefit: z.boolean().optional(),
    bankName: z.string().trim().max(100).optional(),
    accountNumberLast4: z.string().regex(/^\d{4}$/).optional(),
    status: z.enum(['active', 'archived']),
    historyOnly: z.boolean().optional(),
    createdAt: IsoDateTime,
    updatedAt: IsoDateTime,
  })
  .superRefine((e, ctx) => {
    if (e.endDate && e.endDate < e.startDate) {
      ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'End date cannot precede start date' });
    }
    if (e.dateOfBirth && e.dateOfBirth >= e.startDate) {
      ctx.addIssue({ code: 'custom', path: ['dateOfBirth'], message: 'Date of birth must precede start date' });
    }
  });

export const NisClassRowSchema = z.strictObject({
  classId: NisClassIdSchema,
  weeklyEarningsMinCents: Cents,
  weeklyEarningsMaxCents: Cents.nullable(),
  monthlyEarningsMinCents: Cents,
  monthlyEarningsMaxCents: Cents.nullable(),
  assumedAverageWeeklyEarningsCents: Cents,
  employeeWeeklyCents: Cents,
  employerWeeklyCents: Cents,
  totalWeeklyCents: Cents,
  classZWeeklyCents: Cents,
});

export const HealthSurchargeParamsSchema = z.strictObject({
  lowerWeeklyCents: Cents,
  higherWeeklyCents: Cents,
  monthlyThresholdCents: Cents,
  weeklyThresholdCents: Cents,
  exemptUnderAgeYears: z.number().int().min(0).max(100),
  exemptFromAgeYears: z.number().int().min(0).max(100),
});

export const PayeBracketSchema = z.strictObject({
  upToAnnualCents: Cents.nullable(),
  rateBps: Bps,
});

export const PayeParamsSchema = z.strictObject({
  personalAllowanceAnnualCents: Cents,
  brackets: z.array(PayeBracketSchema).min(1).max(10),
  nisDeductibleBps: Bps,
  combinedPoolCapAnnualCents: Cents,
  healthSurchargeDeductible: z.boolean(),
  tertiaryEducationCapAnnualCents: Cents,
  firstTimeHomeCapAnnualCents: Cents,
});

export const RateTableSourceSchema = z.strictObject({
  title: z.string().min(1).max(300),
  url: z.url(),
  retrievedAt: IsoDate,
});

export const RateTableSchema = z
  .strictObject({
    id: Id,
    taxYear: TaxYear,
    revision: z.number().int().min(1),
    label: z.string().min(1).max(200),
    effectiveFrom: IsoDate,
    effectiveTo: IsoDate.optional(),
    totalRatePct: z.number().min(0).max(100),
    totalRateBps: Bps,
    classes: z.array(NisClassRowSchema).min(1).max(20),
    healthSurcharge: HealthSurchargeParamsSchema,
    paye: PayeParamsSchema,
    statutorySource: z.string().min(1).max(500),
    nibttSource: z.string().min(1).max(500),
    sources: z.array(RateTableSourceSchema).min(1),
    verifiedAt: IsoDate,
    bundled: z.boolean(),
    createdAt: IsoDateTime.optional(),
  })
  .superRefine((t, ctx) => {
    if (t.effectiveTo && t.effectiveTo < t.effectiveFrom) {
      ctx.addIssue({ code: 'custom', path: ['effectiveTo'], message: 'effectiveTo cannot precede effectiveFrom' });
    }
    if (t.classes.length !== 16) {
      ctx.addIssue({ code: 'custom', path: ['classes'], message: 'A T&T NIS schedule must have 16 earnings classes' });
    }
  });

export const PolicySchema = z.strictObject({
  payeMethod: PayeMethodSchema,
  belowFloorHS: BelowFloorHsSchema,
  conventionVersion: z.string().min(1).max(50),
  authorityNote: z.string().max(500).optional(),
});

export const YtdSchema = z.strictObject({
  cashGrossCents: SignedCents,
  taxableGrossCents: SignedCents,
  employeeNisCents: SignedCents,
  employerNisCents: SignedCents,
  hsCents: SignedCents,
  payeCents: SignedCents,
  netCents: SignedCents,
  preTaxDeductionsCents: SignedCents,
  postTaxDeductionsCents: SignedCents,
});

export const ResolvedEarningLineSchema = z.strictObject({
  id: Id,
  label: z.string().min(1).max(200),
  amountCents: Cents,
  exemptCents: Cents,
  taxableCents: Cents,
  isCash: z.boolean(),
  recurring: z.boolean(),
  treatment: z.enum(['TI', 'TN', 'NN', 'TRAVEL_DISP', 'CUSTOM']),
  payeTaxable: z.boolean(),
  nisInsurable: z.boolean(),
  hscEmolument: z.boolean(),
  reason: z.string().max(500).optional(),
  approval: EarningApprovalSchema.optional(),
  warning: z.string().max(500).optional(),
});

export const WeekSchema = z.strictObject({
  monday: IsoDate,
  overlapsEmployment: z.boolean(),
  counted: z.boolean(),
  band: NisClassIdSchema.nullable(),
  nis: z.enum(['regular', 'Z', 'none']),
  employeeCents: Cents,
  employerCents: Cents,
  hsCents: Cents,
  hsRateCents: Cents,
  age: z.number().int().min(0).max(150),
  classZ: z.boolean(),
  reasons: z.array(z.string().max(300)).max(10),
});

export const PayeBandResultSchema = z.strictObject({
  bandLabel: z.string().min(1).max(100),
  rateBps: Bps,
  taxableInBandCents: Cents,
  taxCents: Cents,
});

export const PayeDetailsSchema = z.strictObject({
  method: PayeMethodSchema,
  annualizedTaxableCents: Cents,
  annualEmployeeNisBaseCents: Cents,
  deduction70PctNisCents: Cents,
  approvedPensionAnnualCents: Cents,
  combinedBeforeCapCents: Cents,
  combinedAllowedCents: Cents,
  capApplied: z.boolean(),
  otherTd1DeductionsCents: Cents,
  personalAllowanceCents: Cents,
  chargeableIncomeCents: Cents,
  payeAnnualCents: Cents,
  payeMonthlyCents: Cents,
  payeForPeriodCents: Cents,
  payeAnnualizedCheckMonthlyCents: Cents,
  bands: z.array(PayeBandResultSchema).max(10),
  priorPayeCents: Cents.optional(),
  priorTaxableCents: Cents.optional(),
  priorEmployeeNisCents: Cents.optional(),
  regularWithholdingCents: Cents.optional(),
  baseAnnualTaxCents: Cents.optional(),
  oneOffWithholdingCents: Cents.optional(),
  remainingPeriods: z.number().int().min(1).max(12).optional(),
  overWithheld: z.boolean().optional(),
});

export const ExplanationStepSchema = z.strictObject({
  label: z.string().min(1).max(200),
  substitution: z.string().max(4000),
  result: SignedCents.optional(),
});

export const ExplanationSchema = z.strictObject({
  topic: z.enum(['nis', 'employer', 'hs', 'paye', 'calendar']),
  title: z.string().min(1).max(200),
  steps: z.array(ExplanationStepSchema).max(50),
  assumptions: z.array(z.string().max(1000)).max(20),
  sourceIds: z.array(z.string().max(300)).max(20),
});

export const CalculationSchema = z
  .strictObject({
    year: TaxYear,
    month: Month,
    rateSetId: Id,
    rateSetLabel: z.string().min(1).max(200),
    rateSetEffectiveFrom: IsoDate,
    rateSetVerifiedAt: IsoDate,
    daysInMonth: z.number().int().min(28).max(31),
    paidDays: z.number().int().min(0).max(31),
    unpaidDays: z.number().int().min(0).max(31),
    baseSalaryCents: Cents,
    proratedBaseCents: Cents,
    grossCashCents: Cents,
    grossEmolumentsCents: Cents,
    taxableGrossCents: Cents,
    nisInsurableEarningsCents: Cents,
    healthEmolumentsCents: Cents,
    nonCashValueCents: Cents,
    earningsLines: z.array(ResolvedEarningLineSchema).max(100),
    deductionsLines: z.array(DeductionSchema).max(100),
    mondayDates: z.array(IsoDate).max(5),
    countedMondays: z.array(IsoDate).max(5),
    weeks: z.array(WeekSchema).max(5),
    contributionWeeks: z.number().int().min(0).max(5),
    earningsClass: NisClassIdSchema.nullable(),
    nisBasis: z.enum(['NONE', 'STANDARD', 'CLASS_Z', 'MIXED']),
    standardWeeks: z.number().int().min(0).max(5),
    classZWeeks: z.number().int().min(0).max(5),
    nisEmployeeWeeklyCents: Cents,
    nisEmployerWeeklyCents: Cents,
    classZWeeklyCents: Cents,
    nisEmployeeCents: Cents,
    nisEmployerCents: Cents,
    nisEmployeeRegularCents: Cents,
    classZEmployerCents: Cents,
    healthSurchargeWeeklyRateCents: Cents,
    healthSurchargeTier: z.enum(['lower', 'higher', 'exempt']),
    healthSurchargeWeeks: z.number().int().min(0).max(5),
    healthSurchargeCents: Cents,
    healthSurchargeExemptReason: z.string().max(300).optional(),
    paye: PayeDetailsSchema,
    payeCents: Cents,
    preTaxDeductionsCents: Cents,
    postTaxDeductionsCents: Cents,
    statutoryDeductionsCents: Cents,
    totalDeductionsCents: Cents,
    netPayCents: Cents,
    employerNisCents: Cents,
    employerCostCents: Cents,
    rawPoolCents: Cents,
    allowedPoolCents: Cents,
    disallowedPoolCents: Cents,
    annualizedCheckMonthlyCents: Cents,
    annualizedChargeableCents: Cents,
    explanations: z.array(ExplanationSchema).max(10),
    warnings: z.array(z.string().max(1000)).max(50),
    assumptions: z.array(z.string().max(1000)).max(20),
  })
  .superRefine((c, ctx) => {
    const add = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
    if (c.payeCents !== c.paye.payeForPeriodCents) add('payeCents', 'PAYE total must equal period withholding');
    if (c.statutoryDeductionsCents !== c.nisEmployeeCents + c.healthSurchargeCents + c.payeCents) {
      add('statutoryDeductionsCents', 'Statutory deductions must sum NIS, HS and PAYE');
    }
    if (c.totalDeductionsCents !== c.statutoryDeductionsCents + c.preTaxDeductionsCents + c.postTaxDeductionsCents) {
      add('totalDeductionsCents', 'Total deductions must sum statutory, pre-tax and post-tax');
    }
    if (c.netPayCents !== c.grossCashCents - c.totalDeductionsCents) {
      add('netPayCents', 'Net pay must equal cash gross less total deductions');
    }
    if (c.employerCostCents !== c.grossCashCents + c.employerNisCents) {
      add('employerCostCents', 'Employer cost must equal cash gross plus employer NIS');
    }
    if (c.netPayCents < 0) add('netPayCents', 'Net pay cannot be negative');
    const sumWeeks = (field: 'employeeCents' | 'employerCents') =>
      c.weeks.reduce((sum, w) => sum + w[field], 0);
    if (sumWeeks('employeeCents') !== c.nisEmployeeCents) add('nisEmployeeCents', 'NIS employee total must equal week sum');
    if (sumWeeks('employerCents') !== c.nisEmployerCents) add('nisEmployerCents', 'NIS employer total must equal week sum');
  });

export const PayrollInputSchema = z
  .strictObject({
    employee: z.strictObject({
      dateOfBirth: IsoDate.optional(),
      startDate: IsoDate.optional(),
      endDate: IsoDate.optional(),
      inReceiptOfRetirementBenefit: z.boolean().optional(),
      hsExemptPensionOnly: z.boolean().optional(),
      hsExemptNibttBenefit: z.boolean().optional(),
    }),
    year: TaxYear,
    month: Month,
    payDate: IsoDate.optional(),
    baseSalaryCents: Cents,
    unpaidDays: z.number().int().min(0).max(31),
    additions: z.array(EarningSchema).max(100),
    deductions: z.array(DeductionSchema).max(100),
    td1: Td1ReliefsSchema,
    policy: PolicySchema,
    rates: RateTableSchema,
    prior: YtdSchema.optional(),
    priorPoolPaidCents: Cents.optional(),
    priorMonths: z.number().int().min(0).max(12).optional(),
  })
  .superRefine((input, ctx) => {
    const { dateOfBirth, startDate } = input.employee;
    if (dateOfBirth && startDate && dateOfBirth >= startDate) {
      ctx.addIssue({
        code: 'custom',
        path: ['employee', 'dateOfBirth'],
        message: 'Date of birth must precede start date',
      });
    }
  });

export const PayslipSnapshotSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    id: Id,
    issueRef: z.string().min(1).max(100),
    replacesRef: z.string().min(1).max(100).optional(),
    employeeId: Id,
    taxYear: TaxYear,
    month: Month,
    generatedAt: IsoDateTime,
    company: CompanyProfileSchema,
    input: PayrollInputSchema,
    result: CalculationSchema,
    ytd: YtdSchema,
    startDate: IsoDate,
    endDate: IsoDate,
    payDate: IsoDate,
    mondayDates: z.array(IsoDate).min(4).max(5),
    contributionWeeks: z.number().int().min(0).max(5),
    paper: PaperSizeSchema,
    logoAssetId: Id.nullable().optional(),
    rateSetId: Id,
    effectiveFrom: IsoDate,
    verifiedAt: IsoDate,
    acknowledgedWarnings: z.array(z.string().max(1000)).max(50),
    layoutVersion: z.number().int().min(1),
    identity: EmployeeSchema,
    isOneOff: z.boolean().optional(),
  })
  .superRefine((s, ctx) => {
    const add = (path: string[], message: string) => ctx.addIssue({ code: 'custom', path, message });
    const expectedId = `ps_${s.employeeId}_${s.taxYear}_${String(s.month).padStart(2, '0')}`;
    if (s.id !== expectedId) add(['id'], 'Deterministic payslip ID does not match employee and period');
    if (s.input.year !== s.taxYear || s.input.month !== s.month) add(['input'], 'Input period must match snapshot period');
    if (s.result.year !== s.taxYear || s.result.month !== s.month) add(['result'], 'Result period must match snapshot period');
    if (s.rateSetId !== s.input.rates.id || s.rateSetId !== s.result.rateSetId) {
      add(['rateSetId'], 'Rate set ID must match the embedded rate table');
    }
    if (s.effectiveFrom !== s.input.rates.effectiveFrom) add(['effectiveFrom'], 'Effective date must match rate table');
    if (s.verifiedAt !== s.input.rates.verifiedAt) add(['verifiedAt'], 'Verified date must match rate table');
    if (s.contributionWeeks !== s.result.contributionWeeks) add(['contributionWeeks'], 'Contribution weeks differ from result');
    if (s.mondayDates.join(',') !== s.result.mondayDates.join(',')) add(['mondayDates'], 'Monday dates differ from result');
    if (s.startDate >= s.endDate) add(['startDate'], 'Start date must precede end date');
    const first = periodStartDate(s.taxYear, s.month);
    const last = periodEndDate(s.taxYear, s.month);
    const legacyDates = s.startDate === (s.input.employee.startDate ?? first) &&
      s.endDate === (s.input.employee.endDate ?? last);
    if (!legacyDates && (s.startDate !== first || s.endDate !== last)) {
      add(['startDate'], 'Dates do not match the pay period');
    }
    if (s.result.netPayCents < 0) add(['result', 'netPayCents'], 'Negative net pay cannot be issued');
    if (s.identity.id !== s.employeeId) add(['identity', 'id'], 'Employee identity ID must match employeeId');
    if (
      s.ytd.cashGrossCents < s.result.grossCashCents ||
      s.ytd.taxableGrossCents < s.result.taxableGrossCents ||
      s.ytd.employeeNisCents < s.result.nisEmployeeCents ||
      s.ytd.employerNisCents < s.result.employerNisCents ||
      s.ytd.hsCents < s.result.healthSurchargeCents ||
      s.ytd.payeCents < s.result.payeCents ||
      s.ytd.netCents < s.result.netPayCents
    ) {
      add(['ytd'], 'YTD snapshot cannot be less than the current period amounts');
    }
    for (const date of s.mondayDates) {
      const d = new Date(`${date}T00:00:00.000Z`);
      if (Number.isNaN(d.getTime()) || d.getUTCDay() !== 1) add(['mondayDates'], 'Every listed Monday date must be a real Monday');
    }
  });

export const SettingsSchema = z.strictObject({
  id: z.literal('default'),
  space: SpaceSchema,
  sidebarOpen: z.boolean(),
  view: ViewSchema,
  period: z.strictObject({ year: TaxYear, month: Month }),
  selectedEmployeeId: Id.nullable(),
  paper: PaperSizeSchema,
  payeMethod: PayeMethodSchema,
  belowFloorHS: BelowFloorHsSchema,
  lastBackupAt: IsoDateTime.nullable(),
  setupDismissed: z.boolean(),
  updatedAt: IsoDateTime,
});

export const DraftSchema = z.strictObject({
  id: Id,
  draftKey: z.string().min(1).max(300),
  employeeId: Id,
  taxYear: TaxYear,
  month: Month,
  identity: EmployeeSchema,
  isOneOff: z.boolean(),
  payDate: IsoDate,
  baseSalaryCents: Cents,
  unpaidDays: z.number().int().min(0).max(31),
  // Drafts can be saved mid-edit. Issued lines still require a non-empty label.
  additions: z.array(EarningSchema.extend({ label: z.string().trim().max(100) })).max(100),
  deductions: z.array(DeductionSchema.extend({ label: z.string().trim().max(100) })).max(100),
  td1Reliefs: Td1ReliefsSchema,
  paperOverride: PaperSizeSchema.optional(),
  revision: z.number().int().min(0),
  updatedAt: IsoDateTime,
});

export const VoidedPayslipSchema = z.strictObject({
  issueRef: z.string().min(1).max(100),
  snapshot: PayslipSnapshotSchema,
  reason: z.string().trim().min(1).max(500),
  voidedAt: IsoDateTime,
});

export const RemittanceRecordSchema = z.strictObject({
  id: z.string().min(1).max(20),
  taxYear: TaxYear,
  month: Month,
  paidNibtt: z.boolean(),
  paidNibttAt: IsoDateTime.nullable(),
  paidIrd: z.boolean(),
  paidIrdAt: IsoDateTime.nullable(),
  nibttConfirmedTotalCents: Cents.nullable(),
  irdConfirmedTotalCents: Cents.nullable(),
  updatedAt: IsoDateTime,
});

export const AuditEntrySchema = z.strictObject({
  id: z.number().int().min(1).optional(),
  at: IsoDateTime,
  action: z.string().min(1).max(100),
  entity: z.enum(['company', 'employee', 'payslip', 'draft', 'backup', 'settings', 'rates', 'remittance']),
  entityId: z.string().max(200).optional(),
  detail: z.string().max(200).optional(),
});

export type AppSettings = z.infer<typeof SettingsSchema>;
export type BrandAsset = z.infer<typeof BrandAssetSchema>;
export type VoidedPayslip = z.infer<typeof VoidedPayslipSchema>;
export type RemittanceRecord = z.infer<typeof RemittanceRecordSchema>;
export type AuditEntry = z.infer<typeof AuditEntrySchema>;

type Assert<T extends true> = T;
type Equals<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
export type _SchemaParity =
  | Assert<Equals<z.infer<typeof CompanyProfileSchema>, CompanyProfile>>
  | Assert<Equals<z.infer<typeof EmployeeSchema>, Employee>>
  | Assert<Equals<z.infer<typeof RateTableSchema>, RateTable>>
  | Assert<Equals<z.infer<typeof DraftSchema>, Draft>>
  | Assert<Equals<z.infer<typeof PayslipSnapshotSchema>, PayslipSnapshot>>
  | Assert<Equals<z.infer<typeof EarningSchema>, Earning>>
  | Assert<Equals<z.infer<typeof DeductionSchema>, Deduction>>
  | Assert<Equals<z.infer<typeof Td1ReliefsSchema>, Td1Reliefs>>;

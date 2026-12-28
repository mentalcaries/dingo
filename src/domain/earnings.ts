import type {
  Cents,
  Deduction,
  DeductionKind,
  Earning,
  EarningTreatment,
  ResolvedEarningLine,
} from './types';

export interface EarningPreset {
  key: string;
  label: string;
  description: string;
  treatment: EarningTreatment;
  recurring: boolean;
  isCash: boolean;
  payeTaxable: boolean;
  nisInsurable: boolean;
  hscEmolument: boolean;
  quickPick?: boolean;
  requiresReason?: boolean;
}

export const EARNING_PRESETS: readonly EarningPreset[] = [
  {
    key: 'travelling',
    label: 'Travelling allowance',
    description: 'Cash allowance; up to TT$1,500/month may be dispensed with BIR approval.',
    treatment: 'TRAVEL_DISP',
    recurring: true,
    isCash: true,
    payeTaxable: true,
    nisInsurable: true,
    hscEmolument: true,
    quickPick: true,
  },
  {
    key: 'meal',
    label: 'Meal allowance',
    description: 'Taxable cash meal allowance (staff canteen meals are treated separately).',
    treatment: 'TI',
    recurring: true,
    isCash: true,
    payeTaxable: true,
    nisInsurable: true,
    hscEmolument: true,
    quickPick: true,
  },
  {
    key: 'housing',
    label: 'Housing allowance',
    description: 'Taxable and NIS-insurable cash housing allowance.',
    treatment: 'TI',
    recurring: true,
    isCash: true,
    payeTaxable: true,
    nisInsurable: true,
    hscEmolument: true,
    quickPick: true,
  },
  {
    key: 'overtime',
    label: 'Overtime',
    description: 'One-off overtime payment in this period.',
    treatment: 'TI',
    recurring: false,
    isCash: true,
    payeTaxable: true,
    nisInsurable: true,
    hscEmolument: true,
    quickPick: true,
  },
  {
    key: 'bonus',
    label: 'Bonus',
    description: 'Productivity or performance bonus paid this period.',
    treatment: 'TI',
    recurring: false,
    isCash: true,
    payeTaxable: true,
    nisInsurable: true,
    hscEmolument: true,
    quickPick: true,
  },
  {
    key: 'utilities',
    label: 'Utilities allowance',
    description: 'Taxable cash utilities or telephone allowance.',
    treatment: 'TI',
    recurring: true,
    isCash: true,
    payeTaxable: true,
    nisInsurable: true,
    hscEmolument: true,
    quickPick: true,
  },
  {
    key: 'commission',
    label: 'Commission',
    description: 'One-off commission paid this period.',
    treatment: 'TI',
    recurring: false,
    isCash: true,
    payeTaxable: true,
    nisInsurable: true,
    hscEmolument: true,
  },
  {
    key: 'acting',
    label: 'Acting allowance',
    description: 'Taxable, NIS-insurable acting allowance.',
    treatment: 'TI',
    recurring: true,
    isCash: true,
    payeTaxable: true,
    nisInsurable: true,
    hscEmolument: true,
  },
  {
    key: 'shift',
    label: 'Shift allowance',
    description: 'Taxable shift allowance.',
    treatment: 'TI',
    recurring: true,
    isCash: true,
    payeTaxable: true,
    nisInsurable: true,
    hscEmolument: true,
  },
  {
    key: 'vehicle',
    label: 'Vehicle allowance',
    description: 'Motor allowance; up to TT$1,500/month may be dispensed with BIR approval.',
    treatment: 'TRAVEL_DISP',
    recurring: true,
    isCash: true,
    payeTaxable: true,
    nisInsurable: true,
    hscEmolument: true,
  },
  {
    key: 'reimbursement',
    label: 'Reimbursement',
    description: 'Documented expense reimbursement: not PAYE-taxable or NIS-insurable.',
    treatment: 'NN',
    recurring: false,
    isCash: true,
    payeTaxable: false,
    nisInsurable: false,
    hscEmolument: false,
    requiresReason: true,
  },
  {
    key: 'bik',
    label: 'Benefit in kind',
    description: 'Non-cash benefit value: taxable and HSC, not paid in cash.',
    treatment: 'TN',
    recurring: true,
    isCash: false,
    payeTaxable: true,
    nisInsurable: false,
    hscEmolument: true,
  },
  {
    key: 'uniform',
    label: 'Uniform allowance',
    description: 'Cash uniform or protective clothing allowance.',
    treatment: 'TI',
    recurring: true,
    isCash: true,
    payeTaxable: true,
    nisInsurable: true,
    hscEmolument: true,
  },
  {
    key: 'entertainment',
    label: 'Entertainment allowance',
    description: 'Cash entertainment allowance.',
    treatment: 'TI',
    recurring: true,
    isCash: true,
    payeTaxable: true,
    nisInsurable: true,
    hscEmolument: true,
  },
  {
    key: 'laundry',
    label: 'Laundry allowance',
    description: 'Cash laundry allowance (no T&T statutory exemption).',
    treatment: 'TI',
    recurring: true,
    isCash: true,
    payeTaxable: true,
    nisInsurable: true,
    hscEmolument: true,
  },
  {
    key: 'christmas',
    label: 'Christmas bonus',
    description: 'One-off Christmas bonus; may change this month’s NIS class.',
    treatment: 'TI',
    recurring: false,
    isCash: true,
    payeTaxable: true,
    nisInsurable: true,
    hscEmolument: true,
  },
  {
    key: 'custom',
    label: 'Custom earning',
    description: 'Custom line with explicit PAYE/HS and NIS flags.',
    treatment: 'CUSTOM',
    recurring: false,
    isCash: true,
    payeTaxable: true,
    nisInsurable: true,
    hscEmolument: true,
  },
];

export interface DeductionPreset {
  key: string;
  label: string;
  description: string;
  kind: DeductionKind;
  recurring: boolean;
}

export const DEDUCTION_PRESETS: readonly DeductionPreset[] = [
  {
    key: 'approved-pension',
    label: 'Approved pension',
    description: 'Approved pension fund plan — inside the TT$60,000 s.28(15) pool.',
    kind: 'pension',
    recurring: true,
  },
  {
    key: 'approved-annuity',
    label: 'Approved deferred annuity',
    description: 'Approved deferred annuity plan — inside the TT$60,000 pool.',
    kind: 'annuity',
    recurring: true,
  },
  {
    key: 'provident-fund',
    label: 'Provident / superannuation fund',
    description: 'Approved provident or superannuation fund — inside the TT$60,000 pool.',
    kind: 'provident',
    recurring: true,
  },
  {
    key: 'wando-fund',
    label: "Widows' & Orphans' Fund",
    description: "Government Widows' & Orphans' Fund — inside the TT$60,000 pool.",
    kind: 'wando',
    recurring: true,
  },
  {
    key: 'credit-union',
    label: 'Credit Union',
    description: 'Post-tax savings or share contribution.',
    kind: 'post-tax',
    recurring: true,
  },
  {
    key: 'medical-copay',
    label: 'Medical co-pay',
    description: 'Post-tax medical or health insurance co-pay.',
    kind: 'post-tax',
    recurring: true,
  },
  {
    key: 'loan',
    label: 'Loan repayment',
    description: 'Post-tax staff loan or credit union loan repayment.',
    kind: 'post-tax',
    recurring: true,
  },
  {
    key: 'union-dues',
    label: 'Union dues',
    description: 'Post-tax union dues (not a TD1 deduction).',
    kind: 'post-tax',
    recurring: true,
  },
  {
    key: 'advance',
    label: 'Salary advance',
    description: 'Post-tax salary advance recovery.',
    kind: 'post-tax',
    recurring: false,
  },
  {
    key: 'court-order',
    label: 'Court order',
    description: 'Post-tax garnishee or court-ordered deduction.',
    kind: 'post-tax',
    recurring: true,
  },
  {
    key: 'custom-deduction',
    label: 'Custom deduction',
    description: 'Post-tax voluntary deduction with employee agreement.',
    kind: 'post-tax',
    recurring: false,
  },
];

export const TRAVEL_DISPENSATION_CAP_CENTS = 150_000;

let idCounter = 0;
export function makeId(prefix = 'id'): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}_${crypto.randomUUID()}`;
    }
  } catch {}
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}`;
}

export function makeEarningFromPreset(preset: EarningPreset, amountCents = 0): Earning {
  return {
    id: makeId('earn'),
    label: preset.label,
    amountCents,
    recurring: preset.recurring,
    isCash: preset.isCash,
    treatment: preset.treatment,
    payeTaxable: preset.payeTaxable,
    nisInsurable: preset.nisInsurable,
    hscEmolument: preset.hscEmolument,
    reason: preset.requiresReason ? '' : undefined,
  };
}

export function makeDeductionFromPreset(preset: DeductionPreset, amountCents = 0): Deduction {
  return {
    id: makeId('ded'),
    label: preset.label,
    amountCents,
    recurring: preset.recurring,
    authorized: false,
    kind: preset.kind,
  };
}

export function createPresetEarning(key: string, amountCents = 0): Earning {
  const preset = EARNING_PRESETS.find((p) => p.key === key) ?? EARNING_PRESETS[EARNING_PRESETS.length - 1];
  return makeEarningFromPreset(preset, amountCents);
}

export function createPresetDeduction(key: string, amountCents = 0): Deduction {
  const preset = DEDUCTION_PRESETS.find((p) => p.key === key) ?? DEDUCTION_PRESETS[DEDUCTION_PRESETS.length - 1];
  return makeDeductionFromPreset(preset, amountCents);
}

export interface ResolvedEarningsTotals {
  lines: ResolvedEarningLine[];
  additionsCashCents: Cents;
  additionsTaxableCents: Cents;
  additionsInsurableCents: Cents;
  additionsHscCents: Cents;
  nonCashValueCents: Cents;
  warnings: string[];
}

/**
 * Resolve earning lines into exact cents by treatment. Travelling/vehicle
 * dispensations split up to TT$1,500/month across TRAVEL_DISP rows in entry
 * order when approval is documented; the remainder stays taxable.
 */
export function resolveEarnings(additions: Earning[], periodEndDate?: string): ResolvedEarningsTotals {
  let remainingDispensation = TRAVEL_DISPENSATION_CAP_CENTS;
  const lines: ResolvedEarningLine[] = [];
  const warnings: string[] = [];
  let additionsCashCents = 0;
  let additionsTaxableCents = 0;
  let additionsInsurableCents = 0;
  let additionsHscCents = 0;
  let nonCashValueCents = 0;

  for (const add of additions) {
    const amount = Math.max(0, Math.round(add.amountCents));
    if (add.treatment === 'TRAVEL_DISP') {
      let exempt = 0;
      let warning: string | undefined;
      const approval = add.approval;
      const validApproval =
        approval &&
        approval.ref.trim().length > 0 &&
        approval.date &&
        (!periodEndDate || approval.date <= periodEndDate);
      if (!validApproval) {
        warning = 'Dispensation needs an approval date, reference and eligible amount; treated as fully taxable.';
        warnings.push(`${add.label}: ${warning}`);
      } else {
        exempt = Math.min(amount, approval.eligibleCents, remainingDispensation);
        remainingDispensation -= exempt;
      }
      const taxable = amount - exempt;
      const insurable = amount;
      const hsc = taxable;
      if (add.isCash) additionsCashCents += amount;
      else nonCashValueCents += amount;
      additionsTaxableCents += taxable;
      additionsInsurableCents += insurable;
      additionsHscCents += hsc;
      lines.push({
        id: add.id,
        label: add.label,
        amountCents: amount,
        exemptCents: exempt,
        taxableCents: taxable,
        isCash: add.isCash,
        recurring: add.recurring,
        treatment: add.treatment,
        payeTaxable: add.payeTaxable && taxable > 0,
        nisInsurable: add.nisInsurable,
        hscEmolument: add.hscEmolument && hsc > 0,
        reason: add.reason,
        approval,
        warning,
      });
      continue;
    }

    const taxable = add.payeTaxable ? amount : 0;
    const insurable = add.nisInsurable ? amount : 0;
    const hsc = add.hscEmolument ? amount : 0;
    if (add.isCash) additionsCashCents += amount;
    else nonCashValueCents += amount;
    additionsTaxableCents += taxable;
    additionsInsurableCents += insurable;
    additionsHscCents += hsc;
    if (add.treatment === 'NN' && !add.reason?.trim()) {
      warnings.push(`${add.label}: add a reason for non-taxable treatment.`);
    }
    let warning: string | undefined;
    if (add.payeTaxable !== add.hscEmolument) {
      warning = 'PAYE and Health Surcharge treatment differ; document the reason.';
      warnings.push(`${add.label}: ${warning}`);
    }
    lines.push({
      id: add.id,
      label: add.label,
      amountCents: amount,
      exemptCents: amount - taxable,
      taxableCents: taxable,
      isCash: add.isCash,
      recurring: add.recurring,
      treatment: add.treatment,
      payeTaxable: add.payeTaxable,
      nisInsurable: add.nisInsurable,
      hscEmolument: add.hscEmolument,
      reason: add.reason,
      approval: add.approval,
      warning,
    });
  }

  return {
    lines,
    additionsCashCents,
    additionsTaxableCents,
    additionsInsurableCents,
    additionsHscCents,
    nonCashValueCents,
    warnings,
  };
}

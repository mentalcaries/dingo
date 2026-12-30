import type { Cents, DateOnly, Deduction, Earning } from '@/domain/types';

export type SuiteToolId = 'overview' | 'payslips' | 'nis' | 'bir' | 'levies' | 'income-tax';

export interface SuiteCompanyForm {
  legalName: string;
  tradeName: string;
  address: string;
  phone: string;
  email: string;
  formationMonth: string;
  birFileNumber: string;
  payeAccountNumber: string;
  nisEmployerRegistrationNumber: string;
}

export const EMPTY_SUITE_COMPANY: SuiteCompanyForm = {
  legalName: '',
  tradeName: '',
  address: '',
  phone: '',
  email: '',
  formationMonth: '',
  birFileNumber: '',
  payeAccountNumber: '',
  nisEmployerRegistrationNumber: '',
};

export interface SuiteStaffRow {
  id: string;
  fullName: string;
  nisNumber?: string;
  dateOfBirth?: DateOnly;
  dateEmployed?: DateOnly;
  payDate?: DateOnly;
  startDate?: DateOnly;
  endDate?: DateOnly;
  grossSalaryCents: Cents;
  additions: Earning[];
  deductions: Deduction[];
  includePaye: boolean;
  /** True once the user explicitly created/edited this row or toggled PAYE, so BIR won't flip an explicit Payslips choice. */
  payeTouched?: boolean;
}

export interface SuiteNavItem {
  id: SuiteToolId;
  label: string;
  icon: SuiteToolId;
}

export const SUITE_NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: 'overview' },
  { id: 'payslips', label: 'Payslips', icon: 'payslips' },
  { id: 'nis', label: 'NIS Payments', icon: 'nis' },
  { id: 'bir', label: 'Health Surcharge & PAYE', icon: 'bir' },
  { id: 'levies', label: 'Quarterly Taxes', icon: 'levies' },
  { id: 'income-tax', label: 'Income Tax', icon: 'income-tax' },
] as const satisfies readonly SuiteNavItem[];

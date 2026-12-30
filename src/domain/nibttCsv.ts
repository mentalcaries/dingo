import { isValidDateOnly } from './calendar';
import type { NisMonthResult } from './nis';

export const NIBTT_CSV_HEADER =
  'NationalInsuranceNumber,Surname,FirstName,DateOfBirth,DateEmployed,SalaryForPeriod,Week1,Week2,Week3,Week4,Week5' as const;

export interface NibttCsvPersonInput {
  nisNumber?: string;
  fullName: string;
  surname?: string;
  firstName?: string;
  dateOfBirth?: string;
  dateEmployed?: string;
  salaryForPeriodCents: number;
  nis: Pick<NisMonthResult, 'weeks'>;
}

export interface NibttCsvRow {
  NationalInsuranceNumber: string;
  Surname: string;
  FirstName: string;
  DateOfBirth: string;
  DateEmployed: string;
  SalaryForPeriod: string;
  Week1: string;
  Week2: string;
  Week3: string;
  Week4: string;
  Week5: string;
}

export interface NibttCsvValidationIssue {
  rowIndex: number;
  rowNumber: number;
  field: 'NationalInsuranceNumber' | 'FullName' | 'SalaryForPeriod' | 'Rows';
  message: string;
}

const EMPTY_ROWS_MESSAGE = 'Add at least one employee with a salary before exporting CSV.';
const ZERO_SALARY_MESSAGE = 'Gross salary must be greater than zero';

function isBlankNibttInput(input: NibttCsvPersonInput): boolean {
  return (
    input.fullName.trim() === '' &&
    (input.nisNumber ?? '').trim() === '' &&
    (input.dateOfBirth ?? '').trim() === '' &&
    (input.dateEmployed ?? '').trim() === '' &&
    !(input.salaryForPeriodCents > 0)
  );
}

function sanitizeNisOutput(raw: string | undefined): string {
  const digits = (raw ?? '').replace(/\D/g, '');
  return digits.length > 0 ? digits : '0';
}

function sanitizeName(raw: string): string {
  const normalized = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9\s]/g, '');
  const collapsed = normalized.replace(/\s+/g, ' ').trim().toUpperCase();
  return collapsed.length > 0 ? collapsed : '0';
}

function formatDateForCsv(raw: string | undefined): string {
  const trimmed = raw?.trim() ?? '';
  if (trimmed === '') return '0';
  if (isValidDateOnly(trimmed)) return trimmed.replace(/-/g, '');
  if (/^\d{8}$/.test(trimmed)) {
    const iso = `${trimmed.slice(0, 4)}-${trimmed.slice(4, 6)}-${trimmed.slice(6, 8)}`;
    if (isValidDateOnly(iso)) return trimmed;
  }
  return '0';
}

function nonNegativeIntString(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  const n = Math.trunc(value);
  return n > 0 ? String(n) : '0';
}

function splitNames(input: NibttCsvPersonInput): { surname: string; firstName: string } {
  const tokens = input.fullName.trim().split(/\s+/).filter((t) => t.length > 0);
  const derivedSurname = tokens.length > 0 ? tokens[tokens.length - 1] : '';
  const derivedFirstName = tokens.length > 1 ? tokens.slice(0, -1).join(' ') : '';

  const surname = sanitizeName(input.surname !== undefined ? input.surname : derivedSurname);
  const firstName = sanitizeName(input.firstName !== undefined ? input.firstName : derivedFirstName);
  return { surname, firstName };
}

export function buildNibttCsvRow(input: NibttCsvPersonInput): NibttCsvRow {
  const { surname, firstName } = splitNames(input);
  const week = (index: number): string => {
    const w = input.nis.weeks[index];
    if (!w) return '0';
    return nonNegativeIntString(w.employeeCents + w.employerCents);
  };

  return {
    NationalInsuranceNumber: sanitizeNisOutput(input.nisNumber),
    Surname: surname,
    FirstName: firstName,
    DateOfBirth: formatDateForCsv(input.dateOfBirth),
    DateEmployed: formatDateForCsv(input.dateEmployed),
    SalaryForPeriod: nonNegativeIntString(input.salaryForPeriodCents),
    Week1: week(0),
    Week2: week(1),
    Week3: week(2),
    Week4: week(3),
    Week5: week(4),
  };
}

function rowToCsvLine(row: NibttCsvRow): string {
  return [
    row.NationalInsuranceNumber,
    row.Surname,
    row.FirstName,
    row.DateOfBirth,
    row.DateEmployed,
    row.SalaryForPeriod,
    row.Week1,
    row.Week2,
    row.Week3,
    row.Week4,
    row.Week5,
  ].join(',');
}

export function serializeNibttCsv(rows: readonly NibttCsvRow[]): string {
  return [NIBTT_CSV_HEADER, ...rows.map(rowToCsvLine)].join('\n');
}

export function buildNibttCsv(inputs: readonly NibttCsvPersonInput[]): string {
  return serializeNibttCsv(
    inputs.filter((input) => !isBlankNibttInput(input)).map(buildNibttCsvRow),
  );
}

export function validateNibttCsvRows(inputs: readonly NibttCsvPersonInput[]): NibttCsvValidationIssue[] {
  const issues: NibttCsvValidationIssue[] = [];
  let nonBlankRows = 0;

  inputs.forEach((input, rowIndex) => {
    if (isBlankNibttInput(input)) return;
    nonBlankRows += 1;
    const rowNumber = rowIndex + 1;
    const rawNis = (input.nisNumber ?? '').trim();
    if (rawNis === '') {
      issues.push({
        rowIndex,
        rowNumber,
        field: 'NationalInsuranceNumber',
        message: 'NIS number is required',
      });
    } else {
      const stripped = rawNis.replace(/[\s-]/g, '');
      if (!/^\d{9}$/.test(stripped)) {
        issues.push({
          rowIndex,
          rowNumber,
          field: 'NationalInsuranceNumber',
          message: 'NIS number must be a valid 9-digit number',
        });
      }
    }

    const hasName = input.fullName.trim() !== '';
    if (!hasName) {
      issues.push({
        rowIndex,
        rowNumber,
        field: 'FullName',
        message: 'Employee name is required',
      });
    } else if (!(input.salaryForPeriodCents > 0)) {
      issues.push({
        rowIndex,
        rowNumber,
        field: 'SalaryForPeriod',
        message: ZERO_SALARY_MESSAGE,
      });
    }
  });

  if (nonBlankRows === 0) {
    issues.push({
      rowIndex: -1,
      rowNumber: 0,
      field: 'Rows',
      message: EMPTY_ROWS_MESSAGE,
    });
  }

  return issues;
}

export function nibttCsvFilename(employerName: string, year: number, month: number): string {
  const alnum = employerName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]/g, '');
  const employer = alnum.length > 0 ? alnum : 'Dingo';
  const yyyy = String(Math.trunc(year)).padStart(4, '0');
  const mm = String(Math.trunc(month)).padStart(2, '0');
  return `${employer}_NI184_${yyyy}-${mm}.csv`;
}

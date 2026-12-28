import type {
  Cents,
  DateOnly,
  NisClassId,
  NisClassRow,
  RateTable,
  Week,
} from './types';
import {
  ageOnDate,
  isClassZAge,
  isValidDateOnly,
  mondaysInMonth,
  weekOverlapsEmployment,
} from './calendar';
import { findNisClassRowByMonthly } from './rates/schedules';

export interface NisMonthResult {
  mondayDates: DateOnly[];
  countedMondays: DateOnly[];
  weeks: Week[];
  contributionWeeks: number;
  classRow: NisClassRow | null;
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
  annualEmployeeNisBaseCents: Cents;
}

export function computeNisMonth(params: {
  year: number;
  month: number;
  rates: RateTable;
  insurableCents: Cents;
  cashGrossCents: Cents;
  dateOfBirth?: DateOnly;
  startDate?: DateOnly;
  endDate?: DateOnly;
  inReceiptOfRetirementBenefit?: boolean;
}): NisMonthResult {
  const {
    year,
    month,
    rates,
    insurableCents,
    cashGrossCents,
    dateOfBirth,
    startDate,
    endDate,
    inReceiptOfRetirementBenefit = false,
  } = params;

  const mondayDates = mondaysInMonth(year, month);
  const trimmedDob = dateOfBirth?.trim();
  const validDob = trimmedDob && isValidDateOnly(trimmedDob) ? trimmedDob : undefined;
  const classRow = cashGrossCents > 0 ? findNisClassRowByMonthly(rates.classes, insurableCents) : null;
  const countedMondays: DateOnly[] = [];
  const weeks: Week[] = [];
  let nisEmployeeCents = 0;
  let nisEmployerCents = 0;
  let nisEmployeeRegularCents = 0;
  let classZEmployerCents = 0;
  let standardWeeks = 0;
  let classZWeeks = 0;

  for (const monday of mondayDates) {
    const overlaps = weekOverlapsEmployment(monday, startDate, endDate);
    const counted = overlaps && cashGrossCents > 0;
    // Blank DOB assumes standard working age (16–59), so Class Z never applies.
    const age = validDob ? ageOnDate(validDob, monday) : 30;
    const classZ = classRow ? isClassZAge(age, inReceiptOfRetirementBenefit) : false;
    const reasons: string[] = [];
    if (!overlaps) {
      reasons.push('Outside employment dates');
    } else if (cashGrossCents <= 0) {
      reasons.push('No emoluments');
    } else if (!classRow) {
      reasons.push('Below Class I monthly floor (TT$867.00)');
    } else if (classZ) {
      reasons.push('Class Z (employer-only employment injury)');
    }

    let employeeCents = 0;
    let employerCents = 0;
    let nis: Week['nis'] = 'none';

    if (counted) countedMondays.push(monday);

    if (counted && classRow) {
      if (classZ) {
        nis = 'Z';
        employeeCents = 0;
        employerCents = classRow.classZWeeklyCents;
        classZWeeks += 1;
        classZEmployerCents += employerCents;
      } else {
        nis = 'regular';
        employeeCents = classRow.employeeWeeklyCents;
        employerCents = classRow.employerWeeklyCents;
        standardWeeks += 1;
        nisEmployeeRegularCents += employeeCents;
      }
      nisEmployeeCents += employeeCents;
      nisEmployerCents += employerCents;
    }

    weeks.push({
      monday,
      overlapsEmployment: overlaps,
      counted,
      band: classRow?.classId ?? null,
      nis,
      employeeCents,
      employerCents,
      hsCents: 0,
      hsRateCents: 0,
      age,
      classZ,
      reasons,
    });
  }

  let nisBasis: NisMonthResult['nisBasis'] = 'NONE';
  if (classRow && countedMondays.length > 0 && standardWeeks + classZWeeks > 0) {
    if (standardWeeks === 0) nisBasis = 'CLASS_Z';
    else if (classZWeeks === 0) nisBasis = 'STANDARD';
    else nisBasis = 'MIXED';
  }

  let annualEmployeeNisBaseCents = 0;
  if (classRow && standardWeeks > 0) {
    if (classZWeeks > 0) {
      // Birthday split month: fixture convention uses actual month employee NIS × 12.
      annualEmployeeNisBaseCents = nisEmployeeCents * 12;
    } else {
      // Steady or partial month in a standard class: annual employee share = weekly × 52.
      annualEmployeeNisBaseCents = classRow.employeeWeeklyCents * 52;
    }
  }

  return {
    mondayDates,
    countedMondays,
    weeks,
    contributionWeeks: countedMondays.length,
    classRow,
    earningsClass: classRow?.classId ?? null,
    nisBasis,
    standardWeeks,
    classZWeeks,
    nisEmployeeWeeklyCents: classRow?.employeeWeeklyCents ?? 0,
    nisEmployerWeeklyCents: classRow?.employerWeeklyCents ?? 0,
    classZWeeklyCents: classRow?.classZWeeklyCents ?? 0,
    nisEmployeeCents,
    nisEmployerCents,
    nisEmployeeRegularCents,
    classZEmployerCents,
    annualEmployeeNisBaseCents,
  };
}

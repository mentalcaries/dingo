import type { Cents, DateOnly, HealthSurchargeParams, Week } from './types';
import { ageOnDate, isHealthSurchargeAgeExempt, isValidDateOnly } from './calendar';

export interface HealthSurchargeMonthResult {
  tier: 'lower' | 'higher' | 'exempt';
  weeklyRateCents: Cents;
  weeksCharged: number;
  chargeableMondays: DateOnly[];
  totalCents: Cents;
  exemptionReason?: string;
  weekRateByIdx: Map<number, Cents>;
}

export function computeHealthSurchargeMonth(params: {
  schedule: HealthSurchargeParams;
  healthEmolumentsCents: Cents;
  weeks: readonly Week[];
  countedMondays: readonly DateOnly[];
  dateOfBirth?: DateOnly;
  hsExemptPensionOnly?: boolean;
  hsExemptNibttBenefit?: boolean;
  belowFloorHsPolicy: 'ird' | 'require-nis';
  nisHasClass: boolean;
}): HealthSurchargeMonthResult {
  const {
    schedule,
    healthEmolumentsCents,
    weeks,
    countedMondays,
    dateOfBirth,
    hsExemptPensionOnly = false,
    hsExemptNibttBenefit = false,
    belowFloorHsPolicy,
    nisHasClass,
  } = params;

  // Chap. 75:05 s.3(4)(a): exactly TT$469.99 still attracts the lower tier.
  const higher = healthEmolumentsCents > schedule.monthlyThresholdCents;
  const weeklyRateCents = higher ? schedule.higherWeeklyCents : schedule.lowerWeeklyCents;
  const baseTier = higher ? 'higher' : 'lower';

  const weekRateByIdx = new Map<number, Cents>();
  const chargeableMondays: DateOnly[] = [];

  if (healthEmolumentsCents <= 0) {
    return {
      tier: 'exempt',
      weeklyRateCents,
      weeksCharged: 0,
      chargeableMondays,
      totalCents: 0,
      exemptionReason: 'No emoluments in this period',
      weekRateByIdx,
    };
  }

  if (belowFloorHsPolicy === 'require-nis' && !nisHasClass) {
    return {
      tier: 'exempt',
      weeklyRateCents,
      weeksCharged: 0,
      chargeableMondays,
      totalCents: 0,
      exemptionReason: 'Company policy requires NIS liability below the floor',
      weekRateByIdx,
    };
  }

  if (hsExemptPensionOnly) {
    return {
      tier: 'exempt',
      weeklyRateCents,
      weeksCharged: 0,
      chargeableMondays,
      totalCents: 0,
      exemptionReason: 'Pension-only income exemption confirmed',
      weekRateByIdx,
    };
  }

  if (hsExemptNibttBenefit) {
    return {
      tier: 'exempt',
      weeklyRateCents,
      weeksCharged: 0,
      chargeableMondays,
      totalCents: 0,
      exemptionReason: 'NIBTT benefit recipient exemption confirmed',
      weekRateByIdx,
    };
  }

  const trimmedDob = dateOfBirth?.trim();
  const validDob = trimmedDob && isValidDateOnly(trimmedDob) ? trimmedDob : undefined;
  const countedSet = new Set(countedMondays);
  for (let i = 0; i < weeks.length; i++) {
    const week = weeks[i];
    if (!countedSet.has(week.monday)) continue;
    // Blank DOB assumes standard working age (16–59) and is not age-exempt.
    if (validDob && isHealthSurchargeAgeExempt(ageOnDate(validDob, week.monday))) continue;
    chargeableMondays.push(week.monday);
    weekRateByIdx.set(i, weeklyRateCents);
  }

  return {
    tier: chargeableMondays.length === 0 ? 'exempt' : baseTier,
    weeklyRateCents,
    weeksCharged: chargeableMondays.length,
    chargeableMondays,
    totalCents: weeklyRateCents * chargeableMondays.length,
    exemptionReason: chargeableMondays.length === 0 ? 'Age exempt (under 16 or 60+)' : undefined,
    weekRateByIdx,
  };
}

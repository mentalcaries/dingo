import { daysInMonth, makeDateOnly, parseDateOnly, todayInPortOfSpain } from './calendar';
import type { DateOnly } from './types';

export type DeadlineTool = 'levies' | 'bir' | 'nis';

export type DeadlinePeriod =
  | { kind: 'month'; year: number; month: number }
  | { kind: 'quarter'; year: number; quarter: 1 | 2 | 3 | 4 };

export interface Deadline {
  id: string;
  label: string;
  date: DateOnly;
  formattedDate: string;
  targetTool: DeadlineTool;
  period: DeadlinePeriod;
}

const TOOL_ORDER: Record<DeadlineTool, number> = { levies: 0, bir: 1, nis: 2 };
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDeadlineDate(date: DateOnly): string {
  const parsed = parseDateOnly(date);
  if (!parsed) return date;
  return `${parsed.day} ${MONTH_SHORT[parsed.month - 1]}`;
}

function levyDueDate(year: number, month: number, referenceDate: DateOnly): DateOnly {
  const quarterEndMonth = Math.ceil(month / 3) * 3;
  const currentQuarterEnd = makeDateOnly(
    year,
    quarterEndMonth,
    daysInMonth(year, quarterEndMonth),
  );
  if (referenceDate <= currentQuarterEnd) return currentQuarterEnd;

  const nextMonth = quarterEndMonth + 3;
  const nextYear = nextMonth > 12 ? year + 1 : year;
  const normalizedMonth = nextMonth > 12 ? nextMonth - 12 : nextMonth;
  return makeDateOnly(
    nextYear,
    normalizedMonth,
    daysInMonth(nextYear, normalizedMonth),
  );
}

function fifteenthDueDate(year: number, month: number, day: number): DateOnly {
  if (day <= 15) return makeDateOnly(year, month, 15);
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  return makeDateOnly(nextYear, nextMonth, 15);
}

function monthPeriodBefore(date: DateOnly): { kind: 'month'; year: number; month: number } {
  const parsed = parseDateOnly(date);
  if (!parsed) return { kind: 'month', year: 0, month: 1 };
  if (parsed.month === 1) return { kind: 'month', year: parsed.year - 1, month: 12 };
  return { kind: 'month', year: parsed.year, month: parsed.month - 1 };
}

function quarterPeriodOf(date: DateOnly): { kind: 'quarter'; year: number; quarter: 1 | 2 | 3 | 4 } {
  const parsed = parseDateOnly(date);
  if (!parsed) return { kind: 'quarter', year: 0, quarter: 1 };
  return {
    kind: 'quarter',
    year: parsed.year,
    quarter: Math.ceil(parsed.month / 3) as 1 | 2 | 3 | 4,
  };
}

export function getUpcomingDeadlines(referenceDate: DateOnly = todayInPortOfSpain()): Deadline[] {
  const parsed = parseDateOnly(referenceDate) ?? parseDateOnly(todayInPortOfSpain());
  if (!parsed) return [];
  const { year, month, day } = parsed;
  const normalizedReference = makeDateOnly(year, month, day);

  const levyDate = levyDueDate(year, month, normalizedReference);
  const fifteenthDate = fifteenthDueDate(year, month, day);
  const levyPeriod = quarterPeriodOf(levyDate);
  const fifteenthPeriod = monthPeriodBefore(fifteenthDate);

  const deadlines: Deadline[] = [
    {
      id: 'levies',
      label: 'Quarterly Taxes',
      date: levyDate,
      formattedDate: formatDeadlineDate(levyDate),
      targetTool: 'levies',
      period: levyPeriod,
    },
    {
      id: 'bir',
      label: 'Health Surcharge & PAYE',
      date: fifteenthDate,
      formattedDate: formatDeadlineDate(fifteenthDate),
      targetTool: 'bir',
      period: fifteenthPeriod,
    },
    {
      id: 'nis',
      label: 'NIS Payments',
      date: fifteenthDate,
      formattedDate: formatDeadlineDate(fifteenthDate),
      targetTool: 'nis',
      period: fifteenthPeriod,
    },
  ];

  return deadlines.sort((a, b) => {
    if (a.date < b.date) return -1;
    if (a.date > b.date) return 1;
    return TOOL_ORDER[a.targetTool] - TOOL_ORDER[b.targetTool];
  });
}

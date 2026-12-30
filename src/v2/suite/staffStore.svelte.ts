import { todayInPortOfSpain } from '@/domain/calendar';
import type { Period } from '@/domain/types';
import {
  STAFF_STORAGE_KEY,
  clampPeriod,
  createBlankStaffRow,
  initialPeriod,
  isRowPopulated,
  makeStaffId,
  parsePeriodKey,
  parseStaffStorage,
  periodIndex,
  periodKey,
  serializeStaffStorage,
} from './staffStorage';
import type { SuiteStaffRow } from './types';

export {
  STAFF_STORAGE_KEY,
  createBlankStaffRow,
  isRowPopulated,
  parseStaffStorage,
  serializeStaffStorage,
};

class StaffStore {
  private readonly initial = initialPeriod();
  period = $state.raw<Period>(this.initial);
  rowsByPeriod = $state.raw<Record<string, SuiteStaffRow[]>>({
    [periodKey(this.initial)]: [createBlankStaffRow()],
  });
  activeRowIdByPeriod = $state.raw<Record<string, string>>({});
  invalidDates = $state<Record<string, { birth?: string; employed?: string }>>({});

  periodKey = $derived(periodKey(this.period));
  rows = $derived(this.rowsByPeriod[this.periodKey] ?? [createBlankStaffRow()]);
  activeRowId = $derived.by(() => {
    const saved = this.activeRowIdByPeriod[this.periodKey];
    if (saved && this.rows.some((row) => row.id === saved)) return saved;
    return this.rows[0].id;
  });
  activeRow = $derived(this.rows.find((row) => row.id === this.activeRowId) ?? this.rows[0]);
  hasSalary = $derived(
    this.rows.some(
      (row) => row.grossSalaryCents > 0 || row.additions.some((line) => line.amountCents > 0),
    ),
  );
  isCurrentPeriodBlank = $derived(
    this.rows.length === 1 && !this.canRemove(this.rows[0]),
  );
  copySourcePeriod = $derived.by<Period | null>(() => {
    if (!this.isCurrentPeriodBlank) return null;
    const targetIdx = periodIndex(this.period);
    let bestEarlier: { period: Period; idx: number } | null = null;
    let bestLater: { period: Period; idx: number } | null = null;

    for (const [key, list] of Object.entries(this.rowsByPeriod)) {
      if (key === this.periodKey) continue;
      if (!list.some(isRowPopulated)) continue;
      const p = parsePeriodKey(key);
      if (!p) continue;
      const idx = periodIndex(p);
      if (idx < targetIdx) {
        if (!bestEarlier || idx > bestEarlier.idx) bestEarlier = { period: p, idx };
      } else if (idx > targetIdx) {
        if (!bestLater || idx < bestLater.idx) bestLater = { period: p, idx };
      }
    }
    return bestEarlier?.period ?? bestLater?.period ?? null;
  });

  private persist(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        STAFF_STORAGE_KEY,
        serializeStaffStorage({
          period: this.period,
          rowsByPeriod: this.rowsByPeriod,
          activeRowIdByPeriod: this.activeRowIdByPeriod,
        }),
      );
    } catch {
      // Ignore storage quota or private-mode access errors.
    }
  }

  private setCurrentRows(nextRows: SuiteStaffRow[], nextActiveId?: string): void {
    const key = this.periodKey;
    this.rowsByPeriod = { ...this.rowsByPeriod, [key]: nextRows };
    if (nextActiveId !== undefined) {
      this.activeRowIdByPeriod = { ...this.activeRowIdByPeriod, [key]: nextActiveId };
    } else if (!nextRows.some((row) => row.id === this.activeRowIdByPeriod[key])) {
      this.activeRowIdByPeriod = { ...this.activeRowIdByPeriod, [key]: nextRows[0].id };
    }
    this.persist();
  }

  load = (): void => {
    if (typeof window === 'undefined') return;
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(STAFF_STORAGE_KEY);
    } catch {
      return;
    }
    const restored = parseStaffStorage(raw);
    if (!restored) return;
    this.period = restored.period;
    this.rowsByPeriod = restored.rowsByPeriod;
    this.activeRowIdByPeriod = restored.activeRowIdByPeriod;
    this.invalidDates = {};
  };

  setDateError(id: string, field: 'birth' | 'employed', text: string) {
    this.invalidDates[id] = { ...this.invalidDates[id], [field]: text };
  }

  canRemove(row: SuiteStaffRow) {
    const invalid = this.invalidDates[row.id];
    return (
      this.rows.length > 1 ||
      isRowPopulated(row) ||
      Boolean(invalid?.birth || invalid?.employed)
    );
  }

  selectRow = (id: string): void => {
    if (!this.rows.some((row) => row.id === id)) return;
    this.activeRowIdByPeriod = { ...this.activeRowIdByPeriod, [this.periodKey]: id };
    this.persist();
  };

  addRow = (opts?: { includePaye?: boolean; select?: boolean }): string => {
    const row = createBlankStaffRow({ includePaye: opts?.includePaye });
    const nextRows = [...this.rows, row];
    this.setCurrentRows(nextRows, opts?.select === false ? undefined : row.id);
    return row.id;
  };

  updateRow = (id: string, patch: Partial<SuiteStaffRow>): void => {
    const exists = this.rows.some((row) => row.id === id);
    if (!exists) return;
    const nextRows = this.rows.map((row) =>
      row.id === id ? { ...row, ...patch, id: row.id } : row,
    );
    this.setCurrentRows(nextRows);
  };

  resetRow = (id: string): void => {
    delete this.invalidDates[id];
    const nextRows = this.rows.map((row) =>
      row.id === id ? createBlankStaffRow({ id: row.id }) : row,
    );
    this.setCurrentRows(nextRows);
  };

  removeRow = (id: string): void => {
    delete this.invalidDates[id];
    const filtered = this.rows.filter((row) => row.id !== id);
    const nextRows = filtered.length > 0 ? filtered : [createBlankStaffRow()];
    const nextActiveId =
      this.activeRowIdByPeriod[this.periodKey] === id ? nextRows[0].id : undefined;
    this.setCurrentRows(nextRows, nextActiveId);
  };

  setPeriod = (next: Period): void => {
    const clamped = clampPeriod(next);
    if (!clamped) return;
    if (clamped.year === this.period.year && clamped.month === this.period.month) return;

    const nextKey = periodKey(clamped);
    if (!this.rowsByPeriod[nextKey]?.length) {
      this.rowsByPeriod = { ...this.rowsByPeriod, [nextKey]: [createBlankStaffRow()] };
    }
    this.period = clamped;
    this.persist();
  };

  copyFromPeriod = (source: Period): void => {
    const sourceRows = this.rowsByPeriod[periodKey(source)]?.filter(isRowPopulated) ?? [];
    if (sourceRows.length === 0) return;

    const today = todayInPortOfSpain();
    const copied: SuiteStaffRow[] = sourceRows.map((row) => ({
      id: row.id,
      fullName: row.fullName,
      nisNumber: row.nisNumber ?? '',
      dateOfBirth: row.dateOfBirth ?? '',
      dateEmployed: row.dateEmployed ?? '',
      payDate: today,
      startDate: '',
      endDate: '',
      grossSalaryCents: row.grossSalaryCents,
      additions: row.additions
        .filter((line) => line.recurring)
        .map((line) => ({ ...line, id: makeStaffId('earn') })),
      deductions: row.deductions
        .filter((line) => line.recurring)
        .map((line) => ({ ...line, id: makeStaffId('ded') })),
      includePaye: row.includePaye,
      ...(row.payeTouched ? { payeTouched: true } : {}),
    }));

    this.invalidDates = {};
    this.setCurrentRows(copied, copied[0].id);
  };
}

export const staffStore = new StaffStore();

import { liveQuery } from 'dexie';
import { tick } from 'svelte';
import { db } from '@/data/db';
import {
  hydrateDesktopDatabase,
  retryDesktopSync,
  subscribeDesktopSync,
} from '@/data/desktopSync';
import { patchSettings } from '@/data/repo';
import { seedDatabase } from '@/data/seed';
import { isSupportedPeriod } from '@/domain/calendar';
import type { AppSettings, BrandAsset } from '@/domain/schemas';
import type { CompanyProfile, Draft, Employee, PayslipSnapshot, Period } from '@/domain/types';
import type { PayslipProjection } from '@/paper/projection';
import { requestPrint } from '@/platform/print';
import { isDesktop } from '@/platform/runtime';
import {
  comparePeriods,
  currentMaxPeriod,
  eligibleEmployeesForPeriod,
  isSelectablePayPeriod,
} from './engine';

export type V2View = 'payslips' | 'employees' | 'summary' | 'company';
export type ToastKind = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: number;
  text: string;
  kind: ToastKind;
}

export interface EmployeeModalState {
  employee?: Employee;
  oneOff?: boolean;
}

interface SubscriptionLike {
  unsubscribe(): void;
}

function initialPeriod(): Period {
  const current = currentMaxPeriod();
  if (isSupportedPeriod(current)) return current;
  return { year: 2026, month: 1 };
}

function viewFromSettings(settings: AppSettings): V2View {
  if (settings.view === 'studio') return 'payslips';
  if (settings.view === 'history') return 'summary';
  if (settings.view === 'employees') return 'employees';
  return 'company';
}

function settingsView(view: V2View): AppSettings['view'] {
  if (view === 'payslips') return 'studio';
  if (view === 'summary') return 'history';
  return view;
}

export class V2Store {
  company = $state.raw<CompanyProfile | null>(null);
  employees = $state.raw<Employee[]>([]);
  payslips = $state.raw<PayslipSnapshot[]>([]);
  drafts = $state.raw<Draft[]>([]);
  brandAssets = $state.raw<BrandAsset[]>([]);
  settings = $state.raw<AppSettings | null>(null);
  view = $state<V2View>('payslips');
  period = $state.raw<Period>(initialPeriod());
  selectedEmployeeId = $state<string | null>(null);
  employeeDetailId = $state<string | null>(null);
  payslipReturnEmployeeId = $state<string | null>(null);
  toast = $state.raw<ToastMessage | null>(null);
  employeeModal = $state.raw<EmployeeModalState | null>(null);
  printProjection = $state.raw<PayslipProjection | null>(null);
  desktopError = $state<string | null>(null);
  syncError = $state<string | null>(null);

  private desktopStatus = $state<'loading' | 'ready' | 'error'>('loading');
  private seeded = $state(false);
  private dataResolved = $state(false);
  private hydrated = $state(false);

  private mounted = false;
  private hydrationGeneration = 0;
  private unsubs: SubscriptionLike[] = [];
  private syncUnsub: (() => void) | null = null;
  private toastTimer: number | null = null;
  private loadedCompany = false;
  private loadedEmployees = false;
  private loadedPayslips = false;
  private loadedDrafts = false;
  private loadedAssets = false;
  private loadedSettings = false;

  get ready(): boolean {
    return this.desktopStatus === 'ready' && this.seeded && this.dataResolved;
  }

  mount = (): void => {
    if (typeof window === 'undefined' || this.mounted) return;
    this.mounted = true;
    this.subscribeData();
    this.subscribeSync();
    this.startHydration();
  };

  destroy = (): void => {
    this.mounted = false;
    this.hydrationGeneration += 1;
    for (const sub of this.unsubs) sub.unsubscribe();
    this.unsubs = [];
    this.syncUnsub?.();
    this.syncUnsub = null;
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    this.loadedCompany = false;
    this.loadedEmployees = false;
    this.loadedPayslips = false;
    this.loadedDrafts = false;
    this.loadedAssets = false;
    this.loadedSettings = false;
    this.dataResolved = false;
    this.seeded = false;
    this.hydrated = false;
    this.desktopStatus = 'loading';
    this.toast = null;
    this.employeeModal = null;
    this.employeeDetailId = null;
    this.payslipReturnEmployeeId = null;
    this.printProjection = null;
    this.syncError = null;
  };

  setView = (next: V2View): void => {
    this.dismissToast();
    this.view = next;
    if (next !== 'employees') this.employeeDetailId = null;
    if (next !== 'payslips') this.payslipReturnEmployeeId = null;
    this.persist({ view: settingsView(next) });
    this.autoSelectEligible();
  };

  setPeriod = (next: Period): void => {
    const target = { year: next.year, month: next.month };
    if (!isSelectablePayPeriod(target)) return;
    this.period = target;
    this.persist({ period: target });
    this.autoSelectEligible();
  };

  shiftPeriod = (delta: 1 | -1): void => {
    const next = { year: this.period.year, month: this.period.month + delta };
    if (next.month > 12) {
      next.month = 1;
      next.year += 1;
    } else if (next.month < 1) {
      next.month = 12;
      next.year -= 1;
    }
    if (!isSelectablePayPeriod(next)) return;
    this.period = next;
    this.persist({ period: next });
    this.autoSelectEligible();
  };

  setSelectedEmployeeId = (id: string | null): void => {
    this.selectedEmployeeId = id;
    this.persist({ selectedEmployeeId: id });
    this.autoSelectEligible();
  };

  setEmployeeDetailId = (id: string | null): void => {
    this.employeeDetailId = id;
  };

  navigateToEmployeePayslip = (employeeId: string, nextPeriod: Period): void => {
    this.dismissToast();
    const target = { year: nextPeriod.year, month: nextPeriod.month };
    if (isSelectablePayPeriod(target)) {
      this.period = target;
      this.persist({ period: target });
    }
    this.selectedEmployeeId = employeeId;
    this.persist({ selectedEmployeeId: employeeId });
    this.payslipReturnEmployeeId = employeeId;
    this.view = 'payslips';
    this.persist({ view: 'studio' });
    this.autoSelectEligible();
  };

  returnToEmployeeDetail = (): void => {
    this.payslipReturnEmployeeId = null;
    this.view = 'employees';
    this.persist({ view: 'employees' });
  };

  showToast = (text: string, kind: ToastKind = 'success'): void => {
    this.dismissToast();
    this.toast = { id: Date.now() + Math.random(), text, kind };
    this.toastTimer = window.setTimeout(() => {
      this.toast = null;
      this.toastTimer = null;
    }, 4200);
  };

  dismissToast = (): void => {
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    this.toast = null;
  };

  openEmployeeModal = (opts: EmployeeModalState = {}): void => {
    this.employeeModal = { ...opts };
  };

  closeEmployeeModal = (): void => {
    this.employeeModal = null;
  };

  printProjectionNow = (projection: PayslipProjection): void => {
    void (async () => {
      try {
        const { printPayslipPdf } = await import('@/pdf/render');
        const outcome = await printPayslipPdf(projection);
        if (outcome.ok) return;
      } catch {}
      this.printProjection = projection;
      await tick();
      if (!this.mounted || this.printProjection !== projection) return;
      const result = requestPrint();
      if (!result.ok) this.showToast(result.error, 'error');
    })();
  };

  retryHydration = (): void => {
    this.startHydration();
  };

  retrySync = (): void => {
    retryDesktopSync(db).catch(() => undefined);
  };

  private subscribeData(): void {
    this.unsubs.push(
      liveQuery(async () => (await db.companyProfile.get('default')) ?? null).subscribe({
        next: (value) => {
          this.company = value ?? null;
          this.loadedCompany = true;
          this.notifyDataChanged();
        },
      }),
    );
    this.unsubs.push(
      liveQuery(() => db.employees.toArray()).subscribe({
        next: (value) => {
          this.employees = value;
          this.loadedEmployees = true;
          this.notifyDataChanged();
        },
      }),
    );
    this.unsubs.push(
      liveQuery(() => db.payslips.toArray()).subscribe({
        next: (value) => {
          this.payslips = value;
          this.loadedPayslips = true;
          this.notifyDataChanged();
        },
      }),
    );
    this.unsubs.push(
      liveQuery(() => db.drafts.toArray()).subscribe({
        next: (value) => {
          this.drafts = value;
          this.loadedDrafts = true;
          this.notifyDataChanged();
        },
      }),
    );
    this.unsubs.push(
      liveQuery(() => db.brandAssets.toArray()).subscribe({
        next: (value) => {
          this.brandAssets = value;
          this.loadedAssets = true;
          this.notifyDataChanged();
        },
      }),
    );
    this.unsubs.push(
      liveQuery(async () => (await db.settings.get('default')) ?? null).subscribe({
        next: (value) => {
          this.settings = value ?? null;
          this.loadedSettings = true;
          this.notifyDataChanged();
        },
      }),
    );
  }

  private subscribeSync(): void {
    if (!isDesktop()) return;
    this.syncUnsub = subscribeDesktopSync((snapshot) => {
      this.syncError = snapshot.error;
    });
  }

  private startHydration(): void {
    const generation = ++this.hydrationGeneration;
    this.seeded = false;
    this.desktopStatus = 'loading';
    this.desktopError = null;
    void (async () => {
      try {
        if (isDesktop()) await hydrateDesktopDatabase(db);
        if (generation !== this.hydrationGeneration) return;
        await seedDatabase(db);
        if (generation !== this.hydrationGeneration) return;
        this.seeded = true;
        this.desktopStatus = 'ready';
        this.maybeHydrateFromSettings();
        this.autoSelectEligible();
      } catch (err) {
        if (generation !== this.hydrationGeneration) return;
        this.desktopStatus = 'error';
        this.desktopError =
          err instanceof Error ? err.message : 'Could not open the local database.';
      }
    })();
  }

  private notifyDataChanged(): void {
    this.dataResolved =
      this.loadedCompany &&
      this.loadedEmployees &&
      this.loadedPayslips &&
      this.loadedDrafts &&
      this.loadedAssets &&
      this.loadedSettings;
    this.maybeHydrateFromSettings();
    this.autoSelectEligible();
  }

  private maybeHydrateFromSettings(): void {
    if (this.hydrated || !this.ready || !this.settings) return;
    const settings = this.settings;
    this.view = viewFromSettings(settings);
    const storedPeriod = isSupportedPeriod(settings.period) ? settings.period : initialPeriod();
    const capped =
      comparePeriods(storedPeriod, currentMaxPeriod()) > 0
        ? currentMaxPeriod()
        : storedPeriod;
    this.period = isSelectablePayPeriod(capped)
      ? { year: capped.year, month: capped.month }
      : initialPeriod();
    this.selectedEmployeeId = settings.selectedEmployeeId ?? null;
    this.hydrated = true;
    this.autoSelectEligible();
  }

  private autoSelectEligible(): void {
    if (!this.hydrated || this.view !== 'payslips') return;
    const eligible = eligibleEmployeesForPeriod(
      this.employees,
      this.payslips,
      this.drafts,
      this.period,
    );
    if (eligible.length === 0) {
      if (this.selectedEmployeeId !== null) this.setSelectedEmployeeId(null);
      return;
    }
    if (!this.selectedEmployeeId || !eligible.some((e) => e.id === this.selectedEmployeeId)) {
      const first = eligible.find((e) => e.status === 'active') ?? eligible[0];
      if (first) this.setSelectedEmployeeId(first.id);
    }
  }

  private persist(patch: Partial<AppSettings>): void {
    patchSettings(db, patch).catch(() => undefined);
  }
}

export const store = new V2Store();

<script module lang="ts">
  import {
    DEDUCTION_PRESETS,
    EARNING_PRESETS,
    makeDeductionFromPreset,
    makeEarningFromPreset,
  } from '@/domain/earnings';
  import { formatTTD, monthHeading } from '@/domain/money';
  import type { CompanyProfile, Draft, Earning, Employee } from '@/domain/types';
  import { payForPeriod, sameDeduction, sameEarning } from './engine';

  const QUICK_BENEFITS = EARNING_PRESETS.filter((p) => p.quickPick);
  const FIRST_BENEFIT_KEY = QUICK_BENEFITS[0]?.key ?? 'custom';
  const FIRST_DEDUCTION_KEY = DEDUCTION_PRESETS[0]?.key ?? 'custom-deduction';

  const MONTH_NAMES = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];

  let companyIdsPromptDismissed = false;

  function monthName(month: number): string {
    return MONTH_NAMES[month - 1] ?? String(month);
  }

  function placeholderCompany(): CompanyProfile {
    return {
      id: 'default',
      legalName: 'Your Company',
      address: '',
      birFileNumber: '',
      nisEmployerRegistrationNumber: '',
      logoAssetId: null,
      printBusinessAddress: true,
      updatedAt: new Date().toISOString(),
    };
  }

  function missingCompanyIds(company: CompanyProfile): string[] {
    const missing: string[] = [];
    if (!company.birFileNumber.trim()) missing.push('BIR File Number');
    if (!(company.payeAccountNumber ?? '').trim()) missing.push('PAYE Account Number');
    if (!company.nisEmployerRegistrationNumber.trim()) {
      missing.push('NIS Employer Registration Number');
    }
    return missing;
  }

  function describeResetItems(draft: Draft, employee: Employee): string[] {
    const items: string[] = [];
    const pay = payForPeriod(employee, { year: draft.taxYear, month: draft.month });
    if (draft.baseSalaryCents !== pay.baseSalaryCents) {
      items.push(`Gross salary resets to ${formatTTD(pay.baseSalaryCents)}.`);
    }
    if (
      draft.additions.length !== pay.defaultAllowances.length ||
      draft.additions.some((line, i) => !sameEarning(line, pay.defaultAllowances[i]))
    ) {
      items.push("Benefits and allowances return to the employee's default lines.");
    }
    if (
      draft.deductions.length !== pay.defaultDeductions.length ||
      draft.deductions.some((line, i) => !sameDeduction(line, pay.defaultDeductions[i]))
    ) {
      items.push("Other deductions return to the employee's default lines.");
    }
    if (items.length === 0) items.push("All lines return to the employee's defaults.");
    return items;
  }
</script>

<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import Circle from '@lucide/svelte/icons/circle';
  import Download from '@lucide/svelte/icons/download';
  import Eye from '@lucide/svelte/icons/eye';
  import Plus from '@lucide/svelte/icons/plus';
  import Printer from '@lucide/svelte/icons/printer';
  import Save from '@lucide/svelte/icons/save';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import X from '@lucide/svelte/icons/x';
  import { untrack } from 'svelte';
  import { db } from '@/data/db';
  import { IssueError, getLaterSavedMonths, issueDraft, replacePayslip } from '@/data/issue';
  import { deleteDraftRecord, saveDraftRecord } from '@/data/repo';
  import { ageOnDate, periodEndDate, periodStartDate } from '@/domain/calendar';
  import {
    applyMissingYtdWarning,
    blockingIssues,
    validateIssue,
    warningIssues,
  } from '@/domain/validate';
  import { computeYtdAtIssue } from '@/domain/ytd';
  import {
    projectionFromDraft,
    projectionFromSnapshot,
    type PayslipProjection,
  } from '@/paper/projection';
  import CalculationDetails from './CalculationDetails.svelte';
  import CurrencyInput from './CurrencyInput.svelte';
  import EmailPopover from './EmailPopover.svelte';
  import Modal from './Modal.svelte';
  import PreviewModal from './PreviewModal.svelte';
  import ToggleSwitch from './ToggleSwitch.svelte';
  import VoidDialog from './VoidDialog.svelte';
  import {
    calculateDraftPayroll,
    createDraftForPeriod,
    currentMaxPeriod,
    draftDiffersFromDefaults,
    draftKeyFor,
    eligibleEmployeesForPeriod,
    employeePeriodStatus,
    logoDataUrlFor,
    type DraftCalculation,
  } from './engine';
  import { store } from './store.svelte';

  let {
    onOpenStaff,
    mobileStaffOpen = false,
  }: { onOpenStaff: () => void; mobileStaffOpen?: boolean } = $props();

  let draft = $state.raw<Draft | null>(null);
  let draftEdited = $state(false);
  let draftLoading = $state(false);
  let draftSaveError = $state<string | null>(null);
  let actionError = $state.raw<{ message?: string; retry?: () => void } | null>(null);

  let correction = $state.raw<Draft | null>(null);
  const canCorrectPension = $derived.by(() => {
    if (!correction?.identity.dateOfBirth) return false;
    const { taxYear, month, identity: { dateOfBirth } } = correction;
    return ageOnDate(dateOfBirth, periodStartDate(taxYear, month)) < 65 &&
      ageOnDate(dateOfBirth, periodEndDate(taxYear, month)) >= 60;
  });
  let correctionBlocks = $state<string[]>([]);
  let correctionConfirm = $state.raw<{
    oldNetCents: number;
    newNetCents: number;
    warnings: string[];
  } | null>(null);
  let replacementReason = $state('');
  let replacementError = $state<string | null>(null);
  let replacing = $state(false);
  let blockedCorrection = $state.raw<{ latest: number; later: number[] } | null>(null);

  let benefitOpen = $state(false);
  let benefitKey = $state(FIRST_BENEFIT_KEY);
  let benefitCustomLabel = $state('');
  let benefitAmount = $state(0);
  let benefitTaxable = $state(true);

  let deductionOpen = $state(false);
  let deductionKey = $state(FIRST_DEDUCTION_KEY);
  let deductionCustomLabel = $state('');
  let deductionAmount = $state(0);

  let previewProjection = $state.raw<PayslipProjection | null>(null);
  let saving = $state(false);
  let review = $state.raw<{ warnings: string[]; exportAfter: boolean } | null>(null);
  let exporting = $state(false);
  let idsPrompt = $state.raw<{ projection: PayslipProjection; missing: string[] } | null>(null);
  let moreOpen = $state(false);
  let voidOpen = $state(false);
  let resetOpen = $state(false);
  let resetBusy = $state(false);

  let moreWrapRef = $state<HTMLDivElement | null>(null);

  let saveQueueRef: Promise<void> = Promise.resolve();
  let pendingDraftRef: Draft | null = null;

  const focusNow = (node: HTMLElement) => {
    node.focus();
  };

  const employee = $derived(
    store.employees.find((e) => e.id === store.selectedEmployeeId) ?? null,
  );

  const eligible = $derived(
    eligibleEmployeesForPeriod(store.employees, store.payslips, store.drafts, store.period),
  );
  const isSelectedEligible = $derived(
    Boolean(employee && eligible.some((e) => e.id === employee.id)),
  );
  const eligibleCount = $derived(eligible.length);
  const savedCount = $derived(
    eligible.filter(
      (e) =>
        employeePeriodStatus(e.id, store.period.year, store.period.month, store.payslips) ===
        'saved',
    ).length,
  );

  const saved = $derived(
    employee
      ? (store.payslips.find(
          (p) =>
            p.employeeId === employee.id &&
            p.taxYear === store.period.year &&
            p.month === store.period.month,
        ) ?? null)
      : null,
  );

  const returnEmployee = $derived(
    store.payslipReturnEmployeeId
      ? (store.employees.find((e) => e.id === store.payslipReturnEmployeeId) ?? null)
      : null,
  );
  const returnName = $derived(returnEmployee?.fullName ?? 'employee');

  const usingSaved = $derived(Boolean(saved && !correction));
  const activeDraft = $derived(saved ? correction : draft);
  const readOnly = $derived(usingSaved);

  const calculation = $derived.by(() => {
    if (!activeDraft || !store.settings) return null;
    try {
      return calculateDraftPayroll(activeDraft, store.payslips, store.settings);
    } catch {
      return null;
    }
  });

  const docCompany = $derived(saved ? saved.company : (store.company ?? placeholderCompany()));

  const result = $derived(usingSaved && saved ? saved.result : (calculation?.result ?? null));
  const baseSalaryCents = $derived(
    usingSaved && saved
      ? saved.input.baseSalaryCents
      : (activeDraft?.baseSalaryCents ?? 0),
  );
  const additions = $derived(
    usingSaved && saved ? saved.input.additions : (activeDraft?.additions ?? []),
  );
  const deductions = $derived(
    usingSaved && saved ? saved.input.deductions : (activeDraft?.deductions ?? []),
  );
  const identity = $derived(
    usingSaved && saved ? saved.identity : (activeDraft?.identity ?? employee),
  );
  const isOneOff = $derived(
    usingSaved && saved ? Boolean(saved.isOneOff) : (activeDraft?.isOneOff ?? false),
  );
  const paper = $derived(
    usingSaved && saved
      ? saved.paper
      : (activeDraft?.paperOverride ?? store.settings?.paper ?? 'A4'),
  );

  const canReset = $derived(
    Boolean(!saved && !correction && draft && employee && draftDiffersFromDefaults(draft, employee)),
  );

  const nextPending = $derived.by(() => {
    if (!saved || correction || !employee) return null;
    return (
      eligible
        .filter(
          (candidate) =>
            candidate.id !== employee.id &&
            employeePeriodStatus(
              candidate.id,
              store.period.year,
              store.period.month,
              store.payslips,
            ) === 'pending',
        )
        .sort((a, b) => a.fullName.localeCompare(b.fullName))[0] ?? null
    );
  });

  const status = $derived<'pending' | 'saved'>(saved && !correction ? 'saved' : 'pending');
  const employerNis = $derived(result?.nisEmployerCents ?? 0);
  const otherDeductions = $derived(
    result ? result.preTaxDeductionsCents + result.postTaxDeductionsCents : 0,
  );
  const subtitleKind = $derived(isOneOff ? 'One-off payslip' : 'Monthly payslip');
  const savedFirstName = $derived(
    saved
      ? saved.identity.fullName.trim().split(/\s+/)[0] || 'this employee'
      : 'this employee',
  );
  const blockedLatestName = $derived(blockedCorrection ? monthName(blockedCorrection.latest) : '');
  const correctionOrder = $derived.by(() => {
    if (!blockedCorrection || !saved) return [];
    return [
      ...[...blockedCorrection.later].sort((a, b) => b - a).map((m) => `Void ${monthName(m)}`),
      `Correct ${monthName(saved.month)}`,
      ...[...blockedCorrection.later].sort((a, b) => a - b).map((m) => `Reissue ${monthName(m)}`),
    ];
  });
  const resetItems = $derived(
    draft && employee && !saved ? describeResetItems(draft, employee) : [],
  );

  const loadKey = $derived(
    [
      employee?.id ?? '',
      employee?.updatedAt ?? '',
      isSelectedEligible ? '1' : '0',
      store.period.year,
      store.period.month,
      saved?.id ?? '',
    ].join('|'),
  );

  $effect(() => {
    const key = loadKey;
    const emp = untrack(() => employee);
    const savedNow = untrack(() => saved);
    const eligibleNow = untrack(() => isSelectedEligible);
    const year = untrack(() => store.period.year);
    const month = untrack(() => store.period.month);

    benefitOpen = false;
    deductionOpen = false;
    previewProjection = null;
    review = null;
    resetOpen = false;
    moreOpen = false;
    voidOpen = false;
    draftSaveError = null;
    actionError = null;
    correctionBlocks = [];
    correctionConfirm = null;
    replacementReason = '';
    replacementError = null;
    pendingDraftRef = null;

    if (!key || !emp || !eligibleNow || savedNow) {
      draft = null;
      draftEdited = false;
      draftLoading = false;
      correction = null;
      return;
    }

    draftLoading = true;
    let cancelled = false;
    const load = async () => {
      try {
        const key = draftKeyFor(emp.id, year, month);
        const stored = await db.drafts.where('draftKey').equals(key).first();
        if (cancelled) return;
        const next = stored
          ? { ...stored, identity: emp }
          : createDraftForPeriod(emp, year, month);
        draft = next;
        draftEdited = false;
        draftLoading = false;
      } catch {
        if (cancelled) return;
        draft = createDraftForPeriod(emp, year, month);
        draftEdited = false;
        draftLoading = false;
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  });

  $effect(() => {
    if (!draft || !draftEdited || saved || correction) return;
    queueDraftSave(draft);
  });

  $effect(() => {
    if (!moreOpen) return;
    const wrap = moreWrapRef;
    const onPointer = (event: MouseEvent) => {
      if (wrap && !wrap.contains(event.target as Node)) {
        moreOpen = false;
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') moreOpen = false;
    };
    document.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  });

  function queueDraftSave(next: Draft) {
    pendingDraftRef = next;
    saveQueueRef = saveQueueRef.then(async () => {
      const target = pendingDraftRef;
      if (!target) return;
      pendingDraftRef = null;
      try {
        await saveDraftRecord(db, $state.snapshot(target) as Draft);
        if (!pendingDraftRef) draftSaveError = null;
      } catch (err) {
        draftSaveError = err instanceof Error ? err.message : 'Could not store changes.';
      }
    });
  }

  function retryDraftSave() {
    const current = draft;
    if (current) queueDraftSave(current);
  }

  function updateDraft(updater: (current: Draft) => Draft) {
    if (saving || replacing) return;
    if (saved) {
      correctionBlocks = [];
      const current = correction;
      if (!current) return;
      const next = updater(current);
      correction = { ...next, updatedAt: new Date().toISOString() };
      return;
    }
    const current = draft;
    if (!current) return;
    const next = updater(current);
    draft = {
      ...next,
      revision: current.revision + 1,
      updatedAt: new Date().toISOString(),
    };
    draftEdited = true;
  }

  function updateBenefit(id: string, patch: Partial<Earning>) {
    updateDraft((d) => ({
      ...d,
      additions: d.additions.map((line) => (line.id === id ? { ...line, ...patch } : line)),
    }));
  }

  function updateDeduction(id: string, patch: Partial<Draft['deductions'][number]>) {
    updateDraft((d) => ({
      ...d,
      deductions: d.deductions.map((line) => (line.id === id ? { ...line, ...patch } : line)),
    }));
  }

  function toggleBenefitComposer() {
    if (!benefitOpen) {
      benefitKey = FIRST_BENEFIT_KEY;
      benefitCustomLabel = '';
      benefitAmount = 0;
      benefitTaxable = true;
    }
    benefitOpen = !benefitOpen;
  }

  function addBenefit() {
    const preset =
      EARNING_PRESETS.find((p) => p.key === benefitKey) ??
      EARNING_PRESETS[EARNING_PRESETS.length - 1];
    if (benefitKey === 'custom' && !benefitCustomLabel.trim()) {
      store.showToast('Enter a benefit label.', 'error');
      return;
    }
    if (!preset) return;
    const base = makeEarningFromPreset(preset, benefitAmount);
    const label = benefitKey === 'custom' ? benefitCustomLabel.trim() : preset.label;
    const line: Earning = benefitTaxable
      ? {
          ...base,
          label,
          treatment: base.treatment === 'TRAVEL_DISP' ? 'TI' : base.treatment,
        }
      : {
          ...base,
          label,
          treatment: 'CUSTOM',
          payeTaxable: false,
          hscEmolument: false,
        };
    updateDraft((d) => ({ ...d, additions: [...d.additions, line] }));
    benefitOpen = false;
    benefitCustomLabel = '';
    benefitAmount = 0;
  }

  function toggleDeductionComposer() {
    if (!deductionOpen) {
      deductionKey = FIRST_DEDUCTION_KEY;
      deductionCustomLabel = '';
      deductionAmount = 0;
    }
    deductionOpen = !deductionOpen;
  }

  function addDeduction() {
    const preset =
      DEDUCTION_PRESETS.find((p) => p.key === deductionKey) ??
      DEDUCTION_PRESETS[DEDUCTION_PRESETS.length - 1];
    if (deductionKey === 'custom-deduction' && !deductionCustomLabel.trim()) {
      store.showToast('Enter a deduction label.', 'error');
      return;
    }
    if (!preset) return;
    const base = makeDeductionFromPreset(preset, deductionAmount);
    const label =
      deductionKey === 'custom-deduction' ? deductionCustomLabel.trim() : preset.label;
    const line = { ...base, label, authorized: true };
    updateDraft((d) => ({ ...d, deductions: [...d.deductions, line] }));
    deductionOpen = false;
    deductionCustomLabel = '';
    deductionAmount = 0;
  }

  function getIssues(draftToCheck: Draft, calc: DraftCalculation, companyToUse: CompanyProfile) {
    const rawIssues = validateIssue({
      draft: draftToCheck,
      company: companyToUse,
      result: calc.result,
      period: { year: draftToCheck.taxYear, month: draftToCheck.month },
    });
    const issues = applyMissingYtdWarning(rawIssues, {
      year: draftToCheck.taxYear,
      missingMonths: calc.prior.missingMonths,
      payeMethod: calc.policy.payeMethod,
    });
    return {
      blocks: blockingIssues(issues),
      warnings: warningIssues(issues).map((issue) => issue.message),
    };
  }

  function buildProjection(): PayslipProjection | null {
    if (usingSaved && saved) {
      const logo = logoDataUrlFor(store.brandAssets, saved.logoAssetId ?? saved.company.logoAssetId);
      return projectionFromSnapshot(saved, logo);
    }
    if (!activeDraft || !calculation) return null;
    if ([...activeDraft.additions, ...activeDraft.deductions].some((line) => !line.label.trim())) {
      return null;
    }
    const { ytd } = computeYtdAtIssue({
      prior: calculation.prior.prior,
      current: calculation.result,
      expectedMissingMonths: [],
    });
    const logo = logoDataUrlFor(
      store.brandAssets,
      saved ? (saved.logoAssetId ?? saved.company.logoAssetId) : store.company?.logoAssetId,
    );
    return projectionFromDraft({
      company: docCompany,
      identity: activeDraft.identity,
      result: calculation.result,
      ytd,
      payDate: activeDraft.payDate,
      paper,
      logoDataUrl: logo,
      isOneOff: activeDraft.isOneOff,
    });
  }

  function requestSave(exportAfter: boolean) {
    actionError = null;
    if (!draft || !employee || !calculation || !store.settings || !result) return;
    if (!store.company) {
      store.setView('company');
      store.showToast('Set up company details before saving.', 'error');
      return;
    }
    if (result.netPayCents < 0) {
      store.showToast('Net pay is negative — reduce deductions before saving.', 'error');
      return;
    }
    const { blocks, warnings } = getIssues(draft, calculation, store.company);
    if (blocks.length > 0) {
      store.showToast(blocks[0]?.message ?? 'Cannot save this payslip.', 'error');
      return;
    }
    if (warnings.length > 0) {
      review = { warnings, exportAfter };
      return;
    }
    void performSave([], exportAfter);
  }

  async function performSave(acknowledged: string[], exportAfter: boolean) {
    if (!draft || !employee || !calculation || !store.settings || !result || !store.company) return;
    if (saving) return;
    const draftNow = draft;
    const calculationNow = calculation;
    const companyNow = store.company;
    const settingsNow = store.settings;
    saving = true;
    actionError = null;
    try {
      await saveQueueRef;
      const { blocks, warnings } = getIssues(draftNow, calculationNow, companyNow);
      if (blocks.length > 0) {
        review = null;
        store.showToast(blocks[0]?.message ?? 'Cannot save this payslip.', 'error');
        return;
      }
      if (warnings.some((message) => !acknowledged.includes(message))) {
        review = { warnings, exportAfter };
        return;
      }
      const snapshot = await issueDraft(db, {
        draft: $state.snapshot(draftNow) as Draft,
        company: $state.snapshot(companyNow) as CompanyProfile,
        result: calculationNow.result,
        priorYtd: calculationNow.prior.prior,
        priorMonths: calculationNow.prior.priorMonths,
        priorPoolPaidCents: calculationNow.prior.priorPoolPaidCents,
        missingMonths: calculationNow.prior.missingMonths,
        acknowledgedWarnings: warnings,
        paper: draftNow.paperOverride ?? settingsNow.paper,
        rates: calculationNow.rates,
        policy: calculationNow.policy,
      });
      pendingDraftRef = null;
      draftEdited = false;
      draftSaveError = null;
      review = null;
      store.showToast('Payslip saved');
      if (exportAfter) {
        const projection = projectionFromSnapshot(
          snapshot,
          logoDataUrlFor(store.brandAssets, snapshot.logoAssetId ?? snapshot.company.logoAssetId),
        );
        startExport(projection, snapshot.company);
      }
    } catch (err) {
      review = null;
      if (err instanceof IssueError) {
        store.showToast(err.message, 'error');
      } else {
        const detail = err instanceof Error ? err.message : '';
        actionError = {
          message: detail || undefined,
          retry: () => requestSave(exportAfter),
        };
      }
    } finally {
      saving = false;
    }
  }

  async function runExport(projection: PayslipProjection) {
    exporting = true;
    actionError = null;
    try {
      const { exportPayslipPdf } = await import('@/pdf/render');
      const savedFile = await exportPayslipPdf(projection);
      if (savedFile.status === 'saved') {
        store.showToast(`Saved ${savedFile.fileName}`);
      } else if (savedFile.status === 'error') {
        store.showToast(savedFile.message, 'error');
      }
    } catch (err) {
      store.showToast(err instanceof Error ? err.message : 'Could not export PDF.', 'error');
    } finally {
      exporting = false;
    }
  }

  function startExport(projection: PayslipProjection, sourceCompany: CompanyProfile) {
    const missing = missingCompanyIds(sourceCompany);
    if (missing.length > 0 && !companyIdsPromptDismissed) {
      idsPrompt = { projection, missing };
      return;
    }
    void runExport(projection);
  }

  function handleExport() {
    const projection = buildProjection();
    if (!projection) {
      store.showToast('Could not prepare this payslip for export.', 'error');
      return;
    }
    startExport(projection, saved?.company ?? docCompany);
  }

  function handlePreview() {
    const projection = buildProjection();
    if (!projection) {
      store.showToast('Payslip preview is unavailable.', 'error');
      return;
    }
    previewProjection = projection;
  }

  function handlePrint() {
    if (!result || result.netPayCents < 0) {
      store.showToast('Net pay is negative — reduce deductions before printing.', 'error');
      return;
    }
    const projection = buildProjection();
    if (!projection) {
      store.showToast('Payslip is not ready to print.', 'error');
      return;
    }
    store.printProjectionNow(projection);
  }

  function confirmReviewedSave() {
    if (!review) return;
    void performSave(review.warnings, review.exportAfter);
  }

  async function confirmReset() {
    if (!draft || !employee || resetBusy) return;
    const draftNow = draft;
    const employeeNow = employee;
    const year = store.period.year;
    const month = store.period.month;
    resetBusy = true;
    try {
      pendingDraftRef = null;
      await saveQueueRef;
      try {
        await deleteDraftRecord(db, draftNow.id);
      } catch (err) {
        if (!(err instanceof Error && /not.?found/i.test(err.message))) throw err;
      }
      draft = createDraftForPeriod($state.snapshot(employeeNow) as Employee, year, month);
      draftEdited = false;
      draftSaveError = null;
      actionError = null;
      resetOpen = false;
    } catch (err) {
      const detail = err instanceof Error ? err.message : '';
      actionError = {
        message: detail || undefined,
        retry: () => void confirmReset(),
      };
      resetOpen = false;
    } finally {
      resetBusy = false;
    }
  }

  function startCorrection() {
    if (!saved || !employee) return;
    const later = getLaterSavedMonths(store.payslips, employee.id, saved.taxYear, saved.month);
    if (later.length > 0) {
      const sorted = [...later].sort((a, b) => a - b);
      blockedCorrection = { latest: sorted[sorted.length - 1], later: sorted };
      return;
    }
    const key = draftKeyFor(employee.id, saved.taxYear, saved.month);
    correction = {
      id: `draft_${key}`,
      draftKey: key,
      employeeId: saved.employeeId,
      taxYear: saved.taxYear,
      month: saved.month,
      identity: {
        ...saved.identity,
        dateOfBirth: employee.dateOfBirth,
        startDate: employee.startDate,
        endDate: employee.endDate,
      },
      isOneOff: saved.isOneOff ?? false,
      payDate: saved.payDate,
      baseSalaryCents: saved.input.baseSalaryCents,
      unpaidDays: saved.input.unpaidDays,
      additions: saved.input.additions.map((a) => ({ ...a })),
      deductions: saved.input.deductions.map((d) => ({ ...d })),
      td1Reliefs: { ...saved.input.td1 },
      revision: 1,
      updatedAt: new Date().toISOString(),
    };
    actionError = null;
    correctionBlocks = [];
    correctionConfirm = null;
    replacementReason = '';
    replacementError = null;
    previewProjection = null;
    review = null;
    moreOpen = false;
    benefitOpen = false;
    deductionOpen = false;
  }

  function cancelCorrection() {
    if (replacing) return;
    correction = null;
    correctionConfirm = null;
    replacementReason = '';
    replacementError = null;
    correctionBlocks = [];
    actionError = null;
    benefitOpen = false;
    deductionOpen = false;
  }

  function requestReplacement() {
    actionError = null;
    correctionBlocks = [];
    if (!saved || !correction || !calculation || !store.settings || !result) return;
    const { blocks, warnings } = getIssues(correction, calculation, docCompany);
    if (blocks.length > 0) {
      correctionBlocks = blocks.map((issue) => issue.message);
      return;
    }
    correctionConfirm = {
      oldNetCents: saved.result.netPayCents,
      newNetCents: calculation.result.netPayCents,
      warnings,
    };
    replacementReason = '';
    replacementError = null;
  }

  function closeReplacementConfirm() {
    if (replacing) return;
    correctionConfirm = null;
    replacementReason = '';
    replacementError = null;
  }

  async function submitReplacement() {
    if (
      !saved ||
      !correction ||
      !calculation ||
      !store.settings ||
      !correctionConfirm ||
      replacing
    ) {
      return;
    }
    const reason = replacementReason.trim();
    if (!reason) {
      replacementError = 'Enter a reason for this correction.';
      return;
    }
    const original = saved;
    const draftNow = $state.snapshot(correction) as Draft;
    const calculationNow = calculation;
    const companyNow = docCompany;
    const settingsNow = store.settings;
    const confirmNow = correctionConfirm;
    const paperNow = correction.paperOverride ?? original.paper ?? settingsNow.paper;
    replacing = true;
    replacementError = null;
    try {
      await replacePayslip(db, {
        draft: draftNow,
        company: $state.snapshot(companyNow) as CompanyProfile,
        result: calculationNow.result,
        priorYtd: calculationNow.prior.prior,
        priorMonths: calculationNow.prior.priorMonths,
        priorPoolPaidCents: calculationNow.prior.priorPoolPaidCents,
        missingMonths: calculationNow.prior.missingMonths,
        acknowledgedWarnings: confirmNow.warnings,
        paper: paperNow,
        rates: calculationNow.rates,
        policy: calculationNow.policy,
        original: $state.snapshot(original) as typeof original,
        reason,
      });
      correction = null;
      correctionConfirm = null;
      replacementReason = '';
      replacementError = null;
      correctionBlocks = [];
      actionError = null;
      draftSaveError = null;
      store.showToast('Payslip corrected');
    } catch (err) {
      if (err instanceof IssueError) {
        replacementError = err.message;
      } else {
        const detail = err instanceof Error ? err.message : '';
        replacementError = `Changes couldn’t be stored${detail ? ` — ${detail}` : ''}`;
      }
    } finally {
      replacing = false;
    }
  }

  function completeCompanyDetailsFromPrompt() {
    companyIdsPromptDismissed = true;
    idsPrompt = null;
    store.setView('company');
  }

  function continueWithoutIds() {
    const target = idsPrompt;
    if (!target) return;
    companyIdsPromptDismissed = true;
    idsPrompt = null;
    void runExport(target.projection);
  }

  function reviewLatestBlocked() {
    if (!blockedCorrection || !saved) return;
    store.setPeriod({ year: saved.taxYear, month: blockedCorrection.latest });
    blockedCorrection = null;
  }

  function goToNextPending() {
    if (nextPending) store.setSelectedEmployeeId(nextPending.id);
  }
</script>

{#snippet mobileToggle()}
  <button
    type="button"
    class="mobile-staff-toggle"
    aria-expanded={mobileStaffOpen}
    onclick={onOpenStaff}
  >
    <span class="mobile-staff-toggle-label">
      {monthHeading(store.period.year, store.period.month)} · {savedCount} of {eligibleCount} saved
    </span>
  </button>
{/snippet}

{#snippet returnLink()}
  {#if store.payslipReturnEmployeeId}
    <div class="ledger-return-pad">
      <button
        type="button"
        class="ledger-return-link"
        onclick={() => store.returnToEmployeeDetail()}
      >
        ← Back to {returnName}
      </button>
    </div>
  {/if}
{/snippet}

{#if store.employees.length === 0}
  <main class="ledger-pane">
    {@render returnLink()}
    <div class="empty-wrap">
      <section class="empty-card">
        <h2>Add your first employee</h2>
        <p>Add an employee to prepare and save your first payslip.</p>
        <div class="empty-actions">
          <button type="button" class="btn-primary" onclick={() => store.openEmployeeModal()}>
            Add employee
          </button>
        </div>
      </section>
    </div>
  </main>
{:else if !employee || !isSelectedEligible}
  <main class="ledger-pane">
    {@render mobileToggle()}
    {@render returnLink()}
    <div class="empty-wrap">
      <section class="empty-card">
        <h2>No employees for this month</h2>
        <p>
          Add an employee or choose another pay period for
          {monthHeading(store.period.year, store.period.month)}.
        </p>
        <div class="empty-actions">
          <button
            type="button"
            class="btn-secondary"
            onclick={() => store.setPeriod(currentMaxPeriod())}
          >
            This month
          </button>
          <button type="button" class="btn-primary" onclick={() => store.openEmployeeModal()}>
            Add employee
          </button>
        </div>
      </section>
    </div>
  </main>
{:else if !usingSaved && !correction && draftLoading && !draft}
  <main class="ledger-pane">
    {@render mobileToggle()}
    {@render returnLink()}
    <div class="empty-wrap">
      <p class="ledger-muted">Loading payslip…</p>
    </div>
  </main>
{:else if !result || !identity}
  <main class="ledger-pane">
    {@render mobileToggle()}
    {@render returnLink()}
    <div class="empty-wrap">
      <p class="ledger-muted">
        {draft || correction ? 'Payslip unavailable.' : 'Preparing payslip…'}
      </p>
      {#if correction}
        <button type="button" class="btn-secondary" onclick={cancelCorrection}>
          Cancel correction
        </button>
      {/if}
    </div>
  </main>
{:else}
  <main class="ledger-pane">
    {@render mobileToggle()}
    {@render returnLink()}
    <div class="ledger-inner">
      <div class="ledger-pad">
        {#if correction}
          <div class="correction-banner" role="status">
            Correcting saved payslip — the original stays valid until you save its replacement.
          </div>
        {/if}

        <header class="ledger-head">
          <div class="ledger-head-left">
            <h2 class="employee-title">{identity.fullName}</h2>
            <div class="ledger-subtitle">
              <span>
                {subtitleKind} <span class="subtitle-slash">/</span> {monthHeading(store.period.year, store.period.month)}
              </span>
              <span class={`ledger-status-pill is-${status}`}>
                {#if status === 'saved'}
                  <Check size={13} strokeWidth={2} aria-hidden="true" />
                {:else}
                  <Circle size={13} strokeWidth={1.8} aria-hidden="true" />
                {/if}
                <span>{status === 'saved' ? 'Saved' : 'Pending'}</span>
              </span>
            </div>
            {#if canReset}
              <button
                type="button"
                class="ledger-quiet-link"
                onclick={() => (resetOpen = true)}
              >
                Reset to defaults
              </button>
            {/if}
          </div>
          <div class="ledger-net">
            <span class="net-label">NET PAY</span>
            <span class="net-value num">{formatTTD(result.netPayCents)}</span>
          </div>
        </header>

        <div class="top-rule"></div>

        {#if correction && canCorrectPension}
          <label class="form-check">
            <input
              type="checkbox"
              checked={correction.identity.inReceiptOfRetirementBenefit}
              onchange={(event) => {
                const inReceiptOfRetirementBenefit = event.currentTarget.checked;
                updateDraft((d) => ({
                  ...d,
                  identity: { ...d.identity, inReceiptOfRetirementBenefit },
                }));
              }}
            />
            <span>Received a NIBTT retirement pension this pay period</span>
          </label>
        {/if}

        <div class="gross-row">
          <span class="gross-label">Gross Salary</span>
          <CurrencyInput
            valueCents={baseSalaryCents}
            onChange={readOnly
              ? undefined
              : (cents) => updateDraft((d) => ({ ...d, baseSalaryCents: cents }))}
            readOnly={readOnly}
            ariaLabel="Gross salary"
            size="gross"
          />
        </div>

        <div class="hairline"></div>

        <section class="ledger-section">
          <div class="section-head">
            <span class="section-label">BENEFITS / ALLOWANCES</span>
            {#if !readOnly}
              <button type="button" class="add-link" onclick={toggleBenefitComposer}>
                <Plus size={14} strokeWidth={2} aria-hidden="true" />
                <span>Add benefit</span>
              </button>
            {/if}
          </div>

          {#if !readOnly && benefitOpen}
            <div class="composer-row">
              <div class="composer-fields">
                <select class="inline-select" bind:value={benefitKey} aria-label="Benefit preset">
                  {#each QUICK_BENEFITS as preset (preset.key)}
                    <option value={preset.key}>{preset.label}</option>
                  {/each}
                  <option value="custom">Custom…</option>
                </select>
                {#if benefitKey === 'custom'}
                  <input
                    class="inline-input"
                    bind:value={benefitCustomLabel}
                    placeholder="Benefit label"
                    maxlength={100}
                    aria-label="Benefit label"
                    {@attach focusNow}
                  />
                {/if}
                <span class="taxable-control">
                  <span>Taxable</span>
                  <ToggleSwitch
                    checked={benefitTaxable}
                    onChange={(next) => (benefitTaxable = next)}
                    label="Taxable benefit"
                  />
                </span>
                <CurrencyInput
                  valueCents={benefitAmount}
                  onChange={(cents) => (benefitAmount = cents)}
                  ariaLabel="New benefit amount"
                  size="row"
                />
              </div>
              <div class="composer-btns">
                <button type="button" class="mini-btn primary" onclick={addBenefit}>Add</button>
                <button
                  type="button"
                  class="mini-icon-btn"
                  aria-label="Cancel add benefit"
                  onclick={() => (benefitOpen = false)}
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          {/if}

          {#each additions as line (line.id)}
            <div class={`ledger-row ${readOnly ? 'is-readonly' : ''}`}>
              <div class="ledger-row-main">
                <input
                  class="row-label-input"
                  value={line.label}
                  maxlength={100}
                  placeholder="Benefit label"
                  readonly={readOnly}
                  aria-label="Benefit label"
                  oninput={(event) => updateBenefit(line.id, { label: event.currentTarget.value })}
                />
                <span class="taxable-control">
                  <span>Taxable</span>
                  <ToggleSwitch
                    checked={line.payeTaxable}
                    disabled={readOnly}
                    label={`Taxable ${line.label || 'benefit'}`}
                    onChange={(on) =>
                      updateBenefit(line.id, {
                        treatment: on
                          ? line.treatment === 'CUSTOM'
                            ? 'TI'
                            : line.treatment
                          : 'CUSTOM',
                        payeTaxable: on,
                        hscEmolument: on,
                      })}
                  />
                </span>
                <CurrencyInput
                  valueCents={line.amountCents}
                  readOnly={readOnly}
                  ariaLabel={`${line.label || 'Benefit'} amount`}
                  onChange={(cents) => updateBenefit(line.id, { amountCents: cents })}
                  size="row"
                />
              </div>
              {#if !readOnly}
                <button
                  type="button"
                  class="row-remove"
                  aria-label={`Remove ${line.label || 'benefit'}`}
                  onclick={() =>
                    updateDraft((d) => ({
                      ...d,
                      additions: d.additions.filter((item) => item.id !== line.id),
                    }))}
                >
                  <Trash2 size={15} strokeWidth={1.8} />
                </button>
              {/if}
            </div>
          {/each}
        </section>

        <section class="ledger-section">
          <div class="section-head">
            <span class="section-label">OTHER DEDUCTIONS</span>
            {#if !readOnly}
              <button type="button" class="add-link" onclick={toggleDeductionComposer}>
                <Plus size={14} strokeWidth={2} aria-hidden="true" />
                <span>Add deduction</span>
              </button>
            {/if}
          </div>

          {#if !readOnly && deductionOpen}
            <div class="composer-row">
              <div class="composer-fields">
                <select
                  class="inline-select"
                  bind:value={deductionKey}
                  aria-label="Deduction preset"
                >
                  {#each DEDUCTION_PRESETS as preset (preset.key)}
                    <option value={preset.key}>{preset.label}</option>
                  {/each}
                </select>
                {#if deductionKey === 'custom-deduction'}
                  <input
                    class="inline-input"
                    bind:value={deductionCustomLabel}
                    placeholder="Deduction label"
                    maxlength={100}
                    aria-label="Deduction label"
                    {@attach focusNow}
                  />
                {/if}
                <CurrencyInput
                  valueCents={deductionAmount}
                  onChange={(cents) => (deductionAmount = cents)}
                  ariaLabel="New deduction amount"
                  size="row"
                />
              </div>
              <div class="composer-btns">
                <button type="button" class="mini-btn primary" onclick={addDeduction}>
                  Add
                </button>
                <button
                  type="button"
                  class="mini-icon-btn"
                  aria-label="Cancel add deduction"
                  onclick={() => (deductionOpen = false)}
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          {/if}

          {#each deductions as line (line.id)}
            <div class={`ledger-row ${readOnly ? 'is-readonly' : ''}`}>
              <div class="ledger-row-main deduction">
                <input
                  class="row-label-input"
                  value={line.label}
                  maxlength={100}
                  placeholder="Deduction label"
                  readonly={readOnly}
                  aria-label="Deduction label"
                  oninput={(event) =>
                    updateDeduction(line.id, { label: event.currentTarget.value })}
                />
                <CurrencyInput
                  valueCents={line.amountCents}
                  readOnly={readOnly}
                  ariaLabel={`${line.label || 'Deduction'} amount`}
                  onChange={(cents) => updateDeduction(line.id, { amountCents: cents })}
                  size="row"
                />
              </div>
              {#if !readOnly}
                <button
                  type="button"
                  class="row-remove"
                  aria-label={`Remove ${line.label || 'deduction'}`}
                  onclick={() =>
                    updateDraft((d) => ({
                      ...d,
                      deductions: d.deductions.filter((item) => item.id !== line.id),
                    }))}
                >
                  <Trash2 size={15} strokeWidth={1.8} />
                </button>
              {/if}
            </div>
          {/each}
        </section>
      </div>

      <section class="summary-panel" aria-label="Payslip summary">
        <p class="section-label summary-label">SUMMARY</p>
        <div class="summary-row">
          <span class="summary-row-label is-strong">Gross Pay</span>
          <span class="summary-row-value num">{formatTTD(result.grossCashCents)}</span>
        </div>
        {#if result.nisEmployeeCents !== 0}
          <div class="summary-row">
            <span class="summary-row-label">NIS</span>
            <span class="summary-row-value num">−{formatTTD(result.nisEmployeeCents)}</span>
          </div>
        {/if}
        {#if result.healthSurchargeCents !== 0}
          <div class="summary-row">
            <span class="summary-row-label">Health Surcharge</span>
            <span class="summary-row-value num">
              −{formatTTD(result.healthSurchargeCents)}
            </span>
          </div>
        {/if}
        {#if result.payeCents !== 0}
          <div class="summary-row">
            <span class="summary-row-label">PAYE</span>
            <span class="summary-row-value num">−{formatTTD(result.payeCents)}</span>
          </div>
        {/if}
        {#if otherDeductions !== 0}
          <div class="summary-row">
            <span class="summary-row-label">Other Deductions</span>
            <span class="summary-row-value num">−{formatTTD(otherDeductions)}</span>
          </div>
        {/if}
        <div class="summary-hairline"></div>
        <div class="summary-net">
          <span>Net Pay</span>
          <span class="summary-net-value num">{formatTTD(result.netPayCents)}</span>
        </div>
        {#if employerNis !== 0}
          <p class="summary-employer">NIS employer contribution: {formatTTD(employerNis)}</p>
        {/if}
      </section>

      <CalculationDetails {result} />

      <div class="ledger-actions-pad">
        {#if draftSaveError && !saved}
          <div class="ledger-error-strip" role="alert">
            <span class="ledger-error-strip-text">Changes couldn’t be stored</span>
            <button type="button" class="ledger-error-retry" onclick={retryDraftSave}>
              Retry
            </button>
          </div>
        {/if}

        {#if actionError}
          <div class="ledger-error-strip" role="alert">
            <div class="ledger-error-strip-text">
              <span>Changes couldn’t be stored</span>
              {#if actionError.message}
                <span class="ledger-error-detail">{actionError.message}</span>
              {/if}
            </div>
            {#if actionError.retry}
              <button
                type="button"
                class="ledger-error-retry"
                onclick={() => actionError?.retry?.()}
              >
                Retry
              </button>
            {/if}
          </div>
        {/if}

        {#if correction && correctionBlocks.length > 0}
          <div class="ledger-error-strip is-blocking" role="alert">
            <div class="ledger-error-strip-text">
              {#each correctionBlocks as message (message)}
                <span>{message}</span>
              {/each}
            </div>
          </div>
        {/if}

        {#if result.netPayCents < 0}
          <p class="ledger-error" role="alert">
            Net pay is below zero — reduce deductions or adjust pay before saving.
          </p>
        {/if}

        <div class="ledger-actions">
          {#if usingSaved && saved}
            <div class="actions-left">
              <button type="button" class="ghost-action" onclick={handlePreview}>
                <Eye size={16} strokeWidth={1.8} aria-hidden="true" />
                <span>Preview</span>
              </button>
              <button type="button" class="ghost-action" onclick={handlePrint}>
                <Printer size={16} strokeWidth={1.8} aria-hidden="true" />
                <span>Print</span>
              </button>
              <EmailPopover
                employeeName={saved.identity.fullName}
                employeeNumber={saved.identity.employeeNumber}
                employeeEmail={saved.identity.email}
                companyName={docCompany.tradeName?.trim() || docCompany.legalName}
                year={store.period.year}
                month={store.period.month}
                grossCents={saved.result.grossCashCents}
                netCents={saved.result.netPayCents}
                issueRef={saved.issueRef}
              />
            </div>
            <div class="actions-right">
              <button type="button" class="btn-secondary" onclick={startCorrection}>
                Correct payslip
              </button>
              <div class="more-wrap" bind:this={moreWrapRef}>
                <button
                  type="button"
                  class="btn-secondary more-btn"
                  aria-haspopup="menu"
                  aria-expanded={moreOpen}
                  onclick={() => (moreOpen = !moreOpen)}
                >
                  <span>More</span>
                  <ChevronDown size={15} strokeWidth={1.8} aria-hidden="true" />
                </button>
                {#if moreOpen}
                  <div class="more-menu" role="menu">
                    <button
                      type="button"
                      class="more-menu-item is-danger"
                      role="menuitem"
                      onclick={() => {
                        moreOpen = false;
                        voidOpen = true;
                      }}
                    >
                      Void without replacement
                    </button>
                  </div>
                {/if}
              </div>
              <button
                type="button"
                class="btn-primary"
                onclick={handleExport}
                disabled={exporting}
              >
                <Download size={16} strokeWidth={1.9} aria-hidden="true" />
                <span>{exporting ? 'Exporting…' : 'Export PDF'}</span>
              </button>
            </div>
          {:else if correction}
            <div class="actions-left">
              <button
                type="button"
                class="ghost-action"
                onclick={cancelCorrection}
                disabled={replacing}
              >
                Cancel correction
              </button>
            </div>
            <div class="actions-right">
              <button
                type="button"
                class="btn-primary"
                onclick={requestReplacement}
                disabled={replacing}
              >
                {replacing ? 'Saving…' : 'Save replacement'}
              </button>
            </div>
          {:else}
            <div class="actions-left">
              <button type="button" class="ghost-action" onclick={handlePreview}>
                <Eye size={16} strokeWidth={1.8} aria-hidden="true" />
                <span>Preview</span>
              </button>
              <button type="button" class="ghost-action" onclick={handlePrint}>
                <Printer size={16} strokeWidth={1.8} aria-hidden="true" />
                <span>Print</span>
              </button>
              <EmailPopover
                employeeName={identity.fullName}
                employeeNumber={identity.employeeNumber}
                employeeEmail={identity.email}
                companyName={docCompany.tradeName?.trim() || docCompany.legalName}
                year={store.period.year}
                month={store.period.month}
                grossCents={result.grossCashCents}
                netCents={result.netPayCents}
              />
            </div>
            <div class="actions-right">
              <button
                type="button"
                class="btn-secondary"
                onclick={() => requestSave(false)}
                disabled={saving || !draft || result.netPayCents < 0}
              >
                <Save size={16} strokeWidth={1.9} aria-hidden="true" />
                <span>{saving ? 'Saving…' : 'Save payslip'}</span>
              </button>
              <button
                type="button"
                class="btn-primary"
                onclick={() => requestSave(true)}
                disabled={saving || exporting || !draft || result.netPayCents < 0}
              >
                <Download size={16} strokeWidth={1.9} aria-hidden="true" />
                <span>
                  {saving ? 'Saving…' : exporting ? 'Exporting…' : 'Save & export PDF'}
                </span>
              </button>
            </div>
          {/if}
        </div>

        {#if usingSaved}
          <div class="ledger-next-row">
            {#if nextPending}
              <button type="button" class="ledger-next-link" onclick={goToNextPending}>
                Next pending
              </button>
            {:else}
              <button
                type="button"
                class="ledger-next-link"
                onclick={() => store.setView('summary')}
              >
                View payroll summary
              </button>
            {/if}
          </div>
        {/if}
      </div>
    </div>

    {#if review}
      <Modal
        title="Review before saving"
        onClose={() => {
          if (!saving) review = null;
        }}
      >
        <strong>
          {identity.fullName} · {monthHeading(store.period.year, store.period.month)}
        </strong>
        {#each review.warnings as message (message)}
          <p class="save-warning">{message}</p>
        {/each}
        {#snippet footer()}
          <button
            class="btn-secondary"
            type="button"
            {@attach focusNow}
            onclick={() => (review = null)}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            class="btn-primary"
            type="button"
            onclick={confirmReviewedSave}
            disabled={saving}
          >
            {saving ? 'Saving…' : 'Confirm and save'}
          </button>
        {/snippet}
      </Modal>
    {/if}

    {#if previewProjection}
      <PreviewModal
        projection={previewProjection}
        notSaved={!usingSaved}
        onClose={() => (previewProjection = null)}
      />
    {/if}

    {#if resetOpen && !saved && draft && employee}
      <Modal
        title="Reset to defaults"
        onClose={() => {
          if (!resetBusy) resetOpen = false;
        }}
      >
        <p class="modal-copy">
          This discards your edits for {monthHeading(store.period.year, store.period.month)} and
          resets these lines to the employee's defaults:
        </p>
        <ul class="reset-list">
          {#each resetItems as item (item)}
            <li>{item}</li>
          {/each}
        </ul>
        {#snippet footer()}
          <button
            type="button"
            class="btn-secondary"
            onclick={() => (resetOpen = false)}
            disabled={resetBusy}
          >
            Cancel
          </button>
          <button
            type="button"
            class="btn-primary"
            onclick={() => void confirmReset()}
            disabled={resetBusy}
          >
            {resetBusy ? 'Resetting…' : 'Reset to defaults'}
          </button>
        {/snippet}
      </Modal>
    {/if}

    {#if idsPrompt}
      <Modal title="Company details missing" onClose={() => (idsPrompt = null)} width={480}>
        <p class="modal-copy">
          Some company details are blank. Blank rows are omitted on the PDF:
        </p>
        <ul class="missing-ids-list">
          {#each idsPrompt.missing as item (item)}
            <li>{item}</li>
          {/each}
        </ul>
        <p class="muted-note">You can add them later in Company.</p>
        {#snippet footer()}
          <button type="button" class="btn-secondary" onclick={completeCompanyDetailsFromPrompt}>
            Complete company details
          </button>
          <button type="button" class="btn-primary" onclick={continueWithoutIds}>
            Continue without IDs
          </button>
        {/snippet}
      </Modal>
    {/if}

    {#if blockedCorrection && saved}
      <Modal
        title="Later months are saved"
        onClose={() => (blockedCorrection = null)}
        width={480}
      >
        <p class="modal-copy">
          {blockedLatestName} is already saved for {savedFirstName}. Start with {blockedLatestName} so year-to-date deductions stay accurate.
        </p>
        <ol class="correction-order">
          {#each correctionOrder as step (step)}
            <li>{step}</li>
          {/each}
        </ol>
        {#snippet footer()}
          <button type="button" class="btn-secondary" onclick={() => (blockedCorrection = null)}>
            Cancel
          </button>
          <button type="button" class="btn-primary" onclick={reviewLatestBlocked}>
            Review {blockedLatestName}
          </button>
        {/snippet}
      </Modal>
    {/if}

    {#if correctionConfirm && saved}
      <Modal title="Save replacement" onClose={closeReplacementConfirm} width={480}>
        <p class="modal-copy">
          {identity.fullName} · {monthHeading(store.period.year, store.period.month)}
        </p>
        <div class="replace-compare">
          <div>
            <span>Original Net Pay</span>
            <strong class="num">{formatTTD(correctionConfirm.oldNetCents)}</strong>
          </div>
          <div>
            <span>New Net Pay</span>
            <strong class="num">{formatTTD(correctionConfirm.newNetCents)}</strong>
          </div>
        </div>
        {#if correctionConfirm.warnings.length > 0}
          <div class="replace-warnings">
            {#each correctionConfirm.warnings as message (message)}
              <p class="save-warning">{message}</p>
            {/each}
          </div>
        {/if}
        <label class="field-label" for="correction-reason">Reason</label>
        <input
          id="correction-reason"
          class="text-input"
          value={replacementReason}
          {@attach focusNow}
          placeholder="Why is this payslip being corrected?"
          oninput={(event) => {
            replacementReason = event.currentTarget.value;
            replacementError = null;
          }}
        />
        {#if replacementError}
          <p class="form-error" role="alert">{replacementError}</p>
        {/if}
        {#snippet footer()}
          <button
            type="button"
            class="btn-secondary"
            onclick={closeReplacementConfirm}
            disabled={replacing}
          >
            Cancel
          </button>
          <button
            type="button"
            class="btn-primary"
            onclick={() => void submitReplacement()}
            disabled={replacing || !replacementReason.trim()}
          >
            {replacing ? 'Saving…' : 'Void original & save replacement'}
          </button>
        {/snippet}
      </Modal>
    {/if}

    {#if voidOpen && saved}
      <VoidDialog payslip={saved} onClose={() => (voidOpen = false)} />
    {/if}
  </main>
{/if}

<style>
  .row-label-input:not([readonly]) {
    border: 1px solid var(--hairline);
    border-radius: 3px;
    height: 36px;
    padding: 0 10px;
  }

  .row-label-input:not([readonly]):hover {
    border-color: #b8c5be;
  }

  .row-label-input:not([readonly]):focus {
    border-color: var(--green);
  }
</style>

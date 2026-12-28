<script lang="ts">
  import { untrack } from 'svelte';
  import Download from '@lucide/svelte/icons/download';
  import Eye from '@lucide/svelte/icons/eye';
  import Plus from '@lucide/svelte/icons/plus';
  import Printer from '@lucide/svelte/icons/printer';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
  import { db } from '@/data/db';
  import { saveEmployee, setEmployeeStatus } from '@/data/repo';
  import {
    SUPPORTED_END,
    SUPPORTED_START,
    ageOnDate,
    isSupportedPeriod,
    isValidDateOnly,
    nextPeriod,
    periodEndDate,
  } from '@/domain/calendar';
  import { createPresetDeduction, createPresetEarning } from '@/domain/earnings';
  import { formatTTD, monthHeading } from '@/domain/money';
  import { validateBirNumber, validateEmail, validateNisNumber } from '@/domain/validate';
  import { computeYearToDate, expectedEmployedMonths } from '@/domain/ytd';
  import { projectionFromSnapshot, type PayslipProjection } from '@/paper/projection';
  import type {
    Deduction,
    Draft,
    Earning,
    Employee,
    PayslipSnapshot,
    Period,
  } from '@/domain/types';
  import CurrencyInput from './CurrencyInput.svelte';
  import Modal from './Modal.svelte';
  import {
    comparePeriods,
    createDraftForPeriod,
    currentMaxPeriod,
    draftDiffersFromDefaults,
    logoDataUrlFor,
    payForPeriod,
    schedulePay,
  } from './engine';
  import PreviewModal from './PreviewModal.svelte';
  import { store } from './store.svelte';

  let { employee }: { employee: Employee } = $props();

  const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  const YEARS: number[] = [];
  for (let y = SUPPORTED_START.year; y <= SUPPORTED_END.year; y += 1) YEARS.push(y);

  const maxPeriod = currentMaxPeriod();

  function defaultEffectiveFrom(employeeId: string, payslips: readonly PayslipSnapshot[]): Period {
    let candidate: Period = isSupportedPeriod(maxPeriod)
      ? maxPeriod
      : { year: SUPPORTED_START.year, month: SUPPORTED_START.month };
    const hasSavedCurrent = payslips.some(
      (p) =>
        p.employeeId === employeeId &&
        p.taxYear === candidate.year &&
        p.month === candidate.month,
    );
    if (hasSavedCurrent) {
      const next = nextPeriod(candidate, 1);
      if (isSupportedPeriod(next)) candidate = next;
    }
    return candidate;
  }

  function sameDates(a: PayslipSnapshot, employeeNow: Employee): boolean {
    return (
      (a.identity.dateOfBirth ?? '') === (employeeNow.dateOfBirth ?? '') &&
      a.identity.startDate === employeeNow.startDate &&
      (a.identity.endDate ?? '') === (employeeNow.endDate ?? '')
    );
  }

  interface PendingPrompt {
    updated: Employee;
    untouched: Draft[];
    edited: Draft[];
    effectiveFrom: Period;
  }

  function initialEffective(): Period {
    const next = defaultEffectiveFrom(employee.id, store.payslips);
    const latest = employee.paySchedule?.[0];
    return latest && comparePeriods(latest, next) > 0
      ? { year: latest.year, month: latest.month }
      : next;
  }

  // The parent keys by employee ID. Same-employee live queries must preserve unsaved edits.
  const initial = untrack(() => employee);
  let fullName = $state(initial.fullName);
  let employeeNumber = $state(initial.employeeNumber);
  let jobTitle = $state(initial.jobTitle ?? '');
  let email = $state(initial.email ?? '');
  let nisNumber = $state(initial.nisNumber);
  let birNumber = $state(initial.birNumber);
  let dateOfBirth = $state(initial.dateOfBirth ?? '');
  let startDate = $state(initial.startDate);
  let endDate = $state(initial.endDate ?? '');
  let inReceipt = $state(initial.inReceiptOfRetirementBenefit ?? false);
  let effective = $state<Period>(initialEffective());
  const initialPay = untrack(() => payForPeriod(initial, effective));
  let baseSalaryCents = $state(initialPay.baseSalaryCents);
  let allowances = $state<Earning[]>(initialPay.defaultAllowances.map((a) => ({ ...a })));
  let deductions = $state<Deduction[]>(initialPay.defaultDeductions.map((d) => ({ ...d })));

  let error = $state('');
  let saving = $state(false);
  let archiveBusy = $state(false);
  let pendingPrompt = $state<PendingPrompt | null>(null);
  let previewProjection = $state<PayslipProjection | null>(null);
  let exportingId = $state<string | null>(null);
  let ytdYear = $state<number>(maxPeriod.year);

  const ageAtPeriod = $derived.by(() => {
    const dob = dateOfBirth.trim();
    if (!dob || !isValidDateOnly(dob)) return -1;
    return ageOnDate(dob, periodEndDate(maxPeriod.year, maxPeriod.month));
  });
  const showRetirement = $derived(ageAtPeriod >= 60 && ageAtPeriod <= 64);

  const originalPay = $derived(payForPeriod(employee, effective));
  const changedPay = $derived(
    baseSalaryCents !== originalPay.baseSalaryCents ||
      JSON.stringify(allowances) !== JSON.stringify(originalPay.defaultAllowances) ||
      JSON.stringify(deductions) !== JSON.stringify(originalPay.defaultDeductions),
  );

  const savedForEmployee = $derived(store.payslips.filter((p) => p.employeeId === employee.id));
  const flaggedSlips = $derived(
    savedForEmployee
      .filter((p) => !sameDates(p, employee))
      .sort((a, b) =>
        comparePeriods({ year: a.taxYear, month: a.month }, { year: b.taxYear, month: b.month }),
      ),
  );
  const flaggedIds = $derived(new Set(flaggedSlips.map((p) => p.id)));

  const ytdYears = $derived.by(() => {
    const years = new Set<number>(savedForEmployee.map((p) => p.taxYear));
    years.add(maxPeriod.year);
    return Array.from(years).sort((a, b) => b - a);
  });
  const activeYtdYear = $derived(
    ytdYears.includes(ytdYear) ? ytdYear : (ytdYears[0] ?? maxPeriod.year),
  );
  const throughMonth = $derived(
    activeYtdYear === maxPeriod.year ? maxPeriod.month : activeYtdYear > maxPeriod.year ? 0 : 12,
  );
  const ytd = $derived(
    computeYearToDate(
      store.payslips,
      employee.id,
      activeYtdYear,
      throughMonth,
      employee.startDate,
    ),
  );
  const yearSavedSlips = $derived(
    savedForEmployee
      .filter((p) => p.taxYear === activeYtdYear && p.month <= throughMonth)
      .sort((a, b) => b.month - a.month),
  );
  const ytdSavedMonths = $derived(new Set(yearSavedSlips.map((p) => p.month)).size);
  const expectedYtdMonths = $derived(
    expectedEmployedMonths(
      activeYtdYear,
      throughMonth + 1,
      employee.startDate,
      employee.endDate,
    ),
  );
  const ytdTotalMonths = $derived(
    expectedYtdMonths.length > 0 ? expectedYtdMonths.length : Math.max(throughMonth, 1),
  );
  const coverageText = $derived(
    yearSavedSlips.length === 0
      ? `No saved payslips for ${activeYtdYear}`
      : `${ytdSavedMonths} of ${ytdTotalMonths} ${
          ytdTotalMonths === 1 ? 'month' : 'months'
        } saved${ytd.partial ? ' · Partial year' : ''}`,
  );
  const flaggedList = $derived(flaggedSlips.map((p) => monthHeading(p.taxYear, p.month)).join(', '));

  function addAllowance() {
    const base = createPresetEarning('custom', 0);
    allowances = [...allowances, { ...base, label: '', recurring: true, treatment: 'TI', isCash: true }];
  }

  function addDeduction() {
    const base = createPresetDeduction('credit-union', 0);
    deductions = [...deductions, { ...base, label: '', recurring: true, authorized: true }];
  }

  function changeEffective(next: Period) {
    if (!changedPay) {
      const pay = payForPeriod(employee, next);
      baseSalaryCents = pay.baseSalaryCents;
      allowances = pay.defaultAllowances.map((a) => ({ ...a }));
      deductions = pay.defaultDeductions.map((d) => ({ ...d }));
    }
    effective = next;
  }

  function projectionFor(slip: PayslipSnapshot): PayslipProjection {
    const plain = $state.snapshot(slip) as PayslipSnapshot;
    const logoId = plain.logoAssetId ?? plain.company.logoAssetId;
    return projectionFromSnapshot(plain, logoDataUrlFor(store.brandAssets, logoId));
  }

  function handlePreview(slip: PayslipSnapshot) {
    previewProjection = projectionFor(slip);
  }

  function handlePrint(slip: PayslipSnapshot) {
    store.printProjectionNow(projectionFor(slip));
  }

  async function handleExport(slip: PayslipSnapshot) {
    exportingId = slip.id;
    try {
      const { exportPayslipPdf } = await import('@/pdf/render');
      const savedFile = await exportPayslipPdf(projectionFor(slip));
      if (savedFile.status === 'saved') store.showToast(`Saved ${savedFile.fileName}`);
      else if (savedFile.status === 'error') store.showToast(savedFile.message, 'error');
    } catch (err) {
      store.showToast(err instanceof Error ? err.message : 'Could not export PDF.', 'error');
    } finally {
      exportingId = null;
    }
  }

  async function handleArchiveToggle() {
    archiveBusy = true;
    const nextStatus = employee.status === 'active' ? 'archived' : 'active';
    try {
      await setEmployeeStatus(db, employee.id, nextStatus);
      store.showToast(nextStatus === 'archived' ? 'Employee archived' : 'Employee restored');
    } catch (err) {
      store.showToast(
        err instanceof Error ? err.message : 'Could not update employee status.',
        'error',
      );
    } finally {
      archiveBusy = false;
    }
  }

  async function commitSave(
    updated: Employee,
    untouched: Draft[],
    edited: Draft[],
    mode: 'keep' | 'review' | null,
  ) {
    saving = true;
    error = '';
    try {
      const plainUpdated = $state.snapshot(updated) as Employee;
      const draftUpdates = untouched.map((draft) => {
        const plainDraft = $state.snapshot(draft) as Draft;
        return {
          draft: plainDraft,
          pay: createDraftForPeriod(
            plainUpdated,
            plainDraft.taxYear,
            plainDraft.month,
            plainDraft.isOneOff,
          ),
        };
      });
      const saved = await saveEmployee(db, plainUpdated, draftUpdates);
      fullName = saved.fullName;
      employeeNumber = saved.employeeNumber;
      jobTitle = saved.jobTitle ?? '';
      email = saved.email ?? '';
      nisNumber = saved.nisNumber;
      birNumber = saved.birNumber;
      dateOfBirth = saved.dateOfBirth ?? '';
      startDate = saved.startDate;
      endDate = saved.endDate ?? '';
      inReceipt = saved.inReceiptOfRetirementBenefit ?? false;
      const pay = payForPeriod(saved, effective);
      baseSalaryCents = pay.baseSalaryCents;
      allowances = pay.defaultAllowances.map((a) => ({ ...a }));
      deductions = pay.defaultDeductions.map((d) => ({ ...d }));
      pendingPrompt = null;
      store.showToast('Employee saved');
      if (mode === 'review' && edited.length > 0) {
        const earliest = [...edited].sort((a, b) =>
          comparePeriods({ year: a.taxYear, month: a.month }, { year: b.taxYear, month: b.month }),
        )[0];
        store.setPeriod({ year: earliest.taxYear, month: earliest.month });
        store.setSelectedEmployeeId(saved.id);
        store.setView('payslips');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not save employee.';
      error = message;
      pendingPrompt = null;
      store.showToast(message, 'error');
    } finally {
      saving = false;
    }
  }

  async function handleSave() {
    error = '';
    const trimmedName = fullName.trim();
    if (!trimmedName) {
      error = 'Full name is required.';
      return;
    }
    const trimmedNumber = employeeNumber.trim();
    if (!trimmedNumber) {
      error = 'Employee number is required.';
      return;
    }
    const trimmedDob = dateOfBirth.trim();
    if (trimmedDob && !isValidDateOnly(trimmedDob)) {
      error = 'Enter a valid date of birth.';
      return;
    }
    if (!startDate || !isValidDateOnly(startDate)) {
      error = 'Enter the employment start date.';
      return;
    }
    if (trimmedDob && trimmedDob >= startDate) {
      error = 'Date of birth must be before the start date.';
      return;
    }
    const trimmedEnd = endDate.trim();
    if (trimmedEnd) {
      if (!isValidDateOnly(trimmedEnd)) {
        error = 'Enter a valid employment end date.';
        return;
      }
      if (trimmedEnd < startDate) {
        error = 'End date cannot be before the start date.';
        return;
      }
    }
    const emailCheck = validateEmail(email);
    if (!emailCheck.ok) {
      error = emailCheck.error;
      return;
    }
    const nisCheck = validateNisNumber(nisNumber);
    if (!nisCheck.ok) {
      error = nisCheck.error;
      return;
    }
    const birCheck = validateBirNumber(birNumber);
    if (!birCheck.ok) {
      error = birCheck.error;
      return;
    }
    if (!Number.isInteger(baseSalaryCents) || baseSalaryCents < 0) {
      error = 'Enter a valid base monthly salary.';
      return;
    }
    if (allowances.some((a) => !a.label.trim())) {
      error = 'Each default benefit needs a label.';
      return;
    }
    if (deductions.some((d) => !d.label.trim())) {
      error = 'Each default deduction needs a label.';
      return;
    }
    if (!isSupportedPeriod(effective)) {
      error = 'Choose a supported effective-from month.';
      return;
    }

    const base = $state.snapshot(employee) as Employee;
    const nowIso = new Date().toISOString();
    const profile: Employee = {
      ...base,
      fullName: trimmedName,
      employeeNumber: trimmedNumber,
      jobTitle: jobTitle.trim() || undefined,
      email: emailCheck.value || undefined,
      nisNumber: nisCheck.value ?? '',
      birNumber: birCheck.value ?? '',
      dateOfBirth: trimmedDob || undefined,
      startDate,
      endDate: trimmedEnd || undefined,
      baseSalaryCents: Math.round(baseSalaryCents),
      defaultAllowances: allowances.map((a) => ({ ...a, label: a.label.trim() })),
      defaultDeductions: deductions.map((d) => ({ ...d, label: d.label.trim() })),
      inReceiptOfRetirementBenefit: showRetirement ? inReceipt : false,
      updatedAt: nowIso,
    };

    if (!changedPay) {
      await commitSave(
        {
          ...profile,
          baseSalaryCents: base.baseSalaryCents,
          defaultAllowances: base.defaultAllowances,
          defaultDeductions: base.defaultDeductions,
        },
        [],
        [],
        null,
      );
      return;
    }
    const updated = schedulePay(employee, profile, effective);
    const change = payForPeriod(updated, effective);
    const inRange = store.drafts.filter((d) => {
      if (d.employeeId !== employee.id) return false;
      if (comparePeriods({ year: d.taxYear, month: d.month }, effective) < 0) return false;
      if (payForPeriod(updated, { year: d.taxYear, month: d.month }) !== change) return false;
      return !store.payslips.some(
        (p) => p.employeeId === d.employeeId && p.taxYear === d.taxYear && p.month === d.month,
      );
    });
    const edited = inRange.filter((d) => draftDiffersFromDefaults(d, employee));
    const untouched = inRange.filter((d) => !draftDiffersFromDefaults(d, employee));

    if (edited.length > 0) {
      pendingPrompt = { updated, untouched, edited, effectiveFrom: effective };
      return;
    }
    await commitSave(updated, untouched, [], null);
  }

  async function handlePromptChoice(mode: 'keep' | 'review') {
    if (!pendingPrompt) return;
    await commitSave(pendingPrompt.updated, pendingPrompt.untouched, pendingPrompt.edited, mode);
  }
</script>

<main class="view-page">
  <div class="view-inner view-wide detail-inner">
    <button type="button" class="detail-back" onclick={() => store.setEmployeeDetailId(null)}>
      <span aria-hidden="true">←</span>
      <span>All employees</span>
    </button>

    <header class="view-head detail-head">
      <div>
        <h1 class="view-title">{employee.fullName}</h1>
        <p class="view-subtitle">
          {employee.employeeNumber}{employee.jobTitle ? ` · ${employee.jobTitle}` : ''}
        </p>
      </div>
      <span
        class={`status-pill ${employee.status === 'active' ? 'is-active' : 'is-archived'}`}
      >
        {employee.status === 'active' ? 'Active' : 'Archived'}
      </span>
    </header>

    {#if flaggedSlips.length > 0}
      <div class="review-banner" role="status">
        <div class="review-banner-head">
          <TriangleAlert size={16} aria-hidden="true" />
          <strong>Saved payslips flagged for review</strong>
        </div>
        <p class="review-banner-copy">
          Saved payslips flagged for review: {flaggedList} — saved slips keep their original
          figures.
        </p>
        <p class="review-banner-note">
          Date of birth or employment dates changed. Open a flagged slip and use Correct in
          Payslips if a replacement is needed.
        </p>
      </div>
    {/if}

    <section class="detail-section" aria-labelledby="employee-profile-title">
      <h2 id="employee-profile-title" class="detail-section-title">Profile &amp; recurring pay</h2>
      <div class="form-grid">
        <label class="form-field span-2">
          <span class="field-label">Full name *</span>
          <input class="text-input" bind:value={fullName} />
        </label>
        <label class="form-field">
          <span class="field-label">Employee # *</span>
          <input class="text-input" bind:value={employeeNumber} />
        </label>
        <label class="form-field">
          <span class="field-label">Job title</span>
          <input class="text-input" bind:value={jobTitle} />
        </label>
        <label class="form-field">
          <span class="field-label">Email</span>
          <input type="email" class="text-input" bind:value={email} />
        </label>
        <label class="form-field">
          <span class="field-label">NIS #</span>
          <input class="text-input" bind:value={nisNumber} placeholder="010 123 456" />
        </label>
        <label class="form-field">
          <span class="field-label">BIR #</span>
          <input class="text-input" bind:value={birNumber} placeholder="1234567" />
        </label>
        <div class="form-field">
          <span class="field-label">Base monthly salary *</span>
          <div class="field-currency">
            <CurrencyInput
              valueCents={baseSalaryCents}
              onChange={(cents) => (baseSalaryCents = cents)}
              ariaLabel="Base monthly salary"
              size="row"
            />
          </div>
        </div>
        <label class="form-field">
          <span class="field-label">Date of birth</span>
          <input type="date" class="text-input" bind:value={dateOfBirth} />
        </label>
        <label class="form-field">
          <span class="field-label">Start date *</span>
          <input type="date" class="text-input" bind:value={startDate} />
        </label>
        <label class="form-field">
          <span class="field-label">End date</span>
          <input
            type="date"
            class="text-input"
            bind:value={endDate}
            min={startDate || undefined}
          />
        </label>
        {#if showRetirement}
          <label class="form-check span-2">
            <input type="checkbox" bind:checked={inReceipt} />
            <span>In receipt of NIBTT retirement pension</span>
          </label>
        {/if}
      </div>

      <div class="modal-section detail-lines">
        <div class="modal-section-head">
          <span>Default recurring benefits</span>
          <button type="button" class="add-link" onclick={addAllowance}>
            <Plus size={14} aria-hidden="true" />
            <span>Add benefit</span>
          </button>
        </div>
        {#if allowances.length === 0}
          <p class="modal-empty">None</p>
        {:else}
          {#each allowances as line, index (line.id)}
            <div class="compact-edit-row">
              <input
                class="text-input compact"
                value={line.label}
                placeholder="Benefit label"
                aria-label="Default benefit label"
                oninput={(e) => {
                  const value = e.currentTarget.value;
                  allowances = allowances.map((item, i) =>
                    i === index ? { ...item, label: value } : item,
                  );
                }}
              />
              <CurrencyInput
                valueCents={line.amountCents}
                onChange={(cents) => {
                  allowances = allowances.map((item, i) =>
                    i === index ? { ...item, amountCents: cents } : item,
                  );
                }}
                ariaLabel="Default benefit amount"
                size="row"
              />
              <button
                type="button"
                class="mini-icon-btn"
                aria-label="Remove default benefit"
                onclick={() => {
                  allowances = allowances.filter((_, i) => i !== index);
                }}
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </div>
          {/each}
        {/if}
      </div>

      <div class="modal-section detail-lines">
        <div class="modal-section-head">
          <span>Default recurring deductions</span>
          <button type="button" class="add-link" onclick={addDeduction}>
            <Plus size={14} aria-hidden="true" />
            <span>Add deduction</span>
          </button>
        </div>
        {#if deductions.length === 0}
          <p class="modal-empty">None</p>
        {:else}
          {#each deductions as line, index (line.id)}
            <div class="compact-edit-row">
              <input
                class="text-input compact"
                value={line.label}
                placeholder="Deduction label"
                aria-label="Default deduction label"
                oninput={(e) => {
                  const value = e.currentTarget.value;
                  deductions = deductions.map((item, i) =>
                    i === index ? { ...item, label: value } : item,
                  );
                }}
              />
              <CurrencyInput
                valueCents={line.amountCents}
                onChange={(cents) => {
                  deductions = deductions.map((item, i) =>
                    i === index ? { ...item, amountCents: cents } : item,
                  );
                }}
                ariaLabel="Default deduction amount"
                size="row"
              />
              <button
                type="button"
                class="mini-icon-btn"
                aria-label="Remove default deduction"
                onclick={() => {
                  deductions = deductions.filter((_, i) => i !== index);
                }}
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </div>
          {/each}
        {/if}
      </div>

      <div class="archive-row">
        <div class="archive-info">
          <strong>{employee.status === 'active' ? 'Active employee' : 'Archived employee'}</strong>
          <span class="archive-note">
            {employee.status === 'active'
              ? 'Archiving hides this employee from the default list and does not erase pay history.'
              : 'Archived employees are hidden from the default list. Restoring keeps pay history unchanged.'}
          </span>
        </div>
        <button
          type="button"
          class="btn-secondary"
          onclick={() => void handleArchiveToggle()}
          disabled={archiveBusy}
        >
          {archiveBusy
            ? 'Updating…'
            : employee.status === 'active'
              ? 'Archive employee'
              : 'Restore employee'}
        </button>
      </div>

      <div class="effective-from-row">
        <div class="effective-from-field">
          <span class="field-label">Effective from</span>
          <div class="effective-selects">
            <select
              class="filter-select"
              aria-label="Effective from month"
              value={effective.month}
              onchange={(e) =>
                changeEffective({ ...effective, month: Number(e.currentTarget.value) })}
            >
              {#each MONTH_NAMES as name, index (name)}
                <option value={index + 1}>{name}</option>
              {/each}
            </select>
            <select
              class="filter-select"
              aria-label="Effective from year"
              value={effective.year}
              onchange={(e) =>
                changeEffective({ ...effective, year: Number(e.currentTarget.value) })}
            >
              {#each YEARS as year (year)}
                <option value={year}>{year}</option>
              {/each}
            </select>
          </div>
        </div>
        <p class="effective-from-note">
          Applies from this month until the next scheduled change. Earlier months and saved
          payslips stay unchanged. You can review edited pending payslips before saving.
        </p>
      </div>

      {#if error}
        <p class="form-error" role="alert">{error}</p>
      {/if}
      <div class="detail-save-row">
        <button
          type="button"
          class="btn-primary"
          onclick={() => void handleSave()}
          disabled={saving}
        >
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </section>

    <section class="detail-section" aria-labelledby="employee-ytd-title">
      <div class="detail-section-head">
        <h2 id="employee-ytd-title" class="detail-section-title">Year to date</h2>
        <label class="ytd-year-field">
          <span class="field-label">Year</span>
          <select
            class="filter-select"
            aria-label="Year-to-date year"
            value={activeYtdYear}
            onchange={(e) => (ytdYear = Number(e.currentTarget.value))}
          >
            {#each ytdYears as year (year)}
              <option value={year}>{year}</option>
            {/each}
          </select>
        </label>
      </div>
      <div class="summary-strip ytd-personal">
        <div class="summary-strip-top">
          <h3 class="summary-strip-title">Personal year to date · {activeYtdYear}</h3>
          <span class="summary-strip-coverage">{coverageText}</span>
        </div>
        <div class="summary-strip-grid">
          <div>
            <span>Cash gross</span>
            <strong>{formatTTD(ytd.cashGrossCents)}</strong>
          </div>
          <div>
            <span>Employee NIS</span>
            <strong>{formatTTD(ytd.employeeNisCents)}</strong>
          </div>
          <div>
            <span>Employer NIS</span>
            <strong>{formatTTD(ytd.employerNisCents)}</strong>
          </div>
          <div>
            <span>Health Surcharge</span>
            <strong>{formatTTD(ytd.hsCents)}</strong>
          </div>
          <div>
            <span>PAYE</span>
            <strong>{formatTTD(ytd.payeCents)}</strong>
          </div>
          <div>
            <span>Net pay</span>
            <strong>{formatTTD(ytd.netCents)}</strong>
          </div>
        </div>
        <p class="summary-caption">
          Calculated from saved payslips only · excludes pending and voided records.
        </p>
      </div>
    </section>

    <section class="detail-section" aria-labelledby="employee-saved-title">
      <div class="detail-section-head">
        <h2 id="employee-saved-title" class="detail-section-title">
          Saved payslips · {activeYtdYear}
        </h2>
      </div>
      {#if yearSavedSlips.length === 0}
        <p class="saved-slips-empty">No saved payslips for {activeYtdYear}</p>
      {:else}
        <ul class="personal-slip-list">
          {#each yearSavedSlips as slip (slip.id)}
            <li class="personal-slip-row">
              <div class="personal-slip-main">
                <div class="personal-slip-heading">
                  <strong>{monthHeading(slip.taxYear, slip.month)}</strong>
                  <span class="status-pill is-active">Saved</span>
                  {#if flaggedIds.has(slip.id)}
                    <span class="review-flag">Needs review</span>
                  {/if}
                </div>
                <span class="personal-slip-meta">Ref {slip.issueRef}</span>
                <div class="personal-slip-figures">
                  <span>
                    Gross <strong>{formatTTD(slip.result.grossCashCents)}</strong>
                  </span>
                  <span>
                    Net <strong>{formatTTD(slip.result.netPayCents)}</strong>
                  </span>
                </div>
              </div>
              <div class="personal-slip-actions">
                <button type="button" class="table-action" onclick={() => handlePreview(slip)}>
                  <Eye size={14} aria-hidden="true" />
                  <span>Preview</span>
                </button>
                <button
                  type="button"
                  class="table-action"
                  onclick={() => void handleExport(slip)}
                  disabled={exportingId === slip.id}
                >
                  <Download size={14} aria-hidden="true" />
                  <span>{exportingId === slip.id ? 'Exporting…' : 'Export PDF'}</span>
                </button>
                <button type="button" class="table-action" onclick={() => handlePrint(slip)}>
                  <Printer size={14} aria-hidden="true" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  class="table-action is-green"
                  onclick={() =>
                    store.navigateToEmployeePayslip(employee.id, {
                      year: slip.taxYear,
                      month: slip.month,
                    })}
                >
                  Correct in Payslips
                </button>
              </div>
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  </div>

  {#if pendingPrompt}
    <Modal
      title="Update pending payslips?"
      onClose={() => {
        if (!saving) pendingPrompt = null;
      }}
      width={540}
    >
      {#snippet footer()}
        <button
          type="button"
          class="btn-secondary"
          onclick={() => void handlePromptChoice('keep')}
          disabled={saving}
        >
          Keep my edits
        </button>
        <button
          type="button"
          class="btn-primary"
          onclick={() => void handlePromptChoice('review')}
          disabled={saving}
        >
          {saving ? 'Saving…' : 'Review changes'}
        </button>
      {/snippet}
      <p class="modal-copy">
        Some pending payslips from
        {monthHeading(pendingPrompt.effectiveFrom.year, pendingPrompt.effectiveFrom.month)}
        onward have edits. Their edits will be kept.
      </p>
      <ul class="pending-prompt-list">
        {#each [...pendingPrompt.edited].sort((a, b) =>
          comparePeriods(
            { year: a.taxYear, month: a.month },
            { year: b.taxYear, month: b.month },
          )) as draft (draft.id)}
          <li>{monthHeading(draft.taxYear, draft.month)}</li>
        {/each}
      </ul>
      <p class="modal-copy">
        Untouched pending payslips from this month onward will use the new defaults. Choose
        Review changes to open the earliest edited month in Payslips, or Keep my edits to stay
        here. Saved payslips keep their original figures.
      </p>
    </Modal>
  {/if}

  {#if previewProjection}
    <PreviewModal projection={previewProjection} onClose={() => (previewProjection = null)} />
  {/if}
</main>

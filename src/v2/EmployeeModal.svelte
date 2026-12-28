<script lang="ts">
  import Plus from '@lucide/svelte/icons/plus';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import { db } from '@/data/db';
  import { saveDraftRecord, saveEmployee } from '@/data/repo';
  import { ageOnDate, isValidDateOnly, periodEndDate } from '@/domain/calendar';
  import { createPresetDeduction, createPresetEarning, makeId } from '@/domain/earnings';
  import { validateBirNumber, validateEmail, validateNisNumber } from '@/domain/validate';
  import { EMPTY_TD1, type Deduction, type Draft, type Earning, type Employee } from '@/domain/types';
  import CurrencyInput from './CurrencyInput.svelte';
  import Modal from './Modal.svelte';
  import ToggleSwitch from './ToggleSwitch.svelte';
  import { createDraftForPeriod, draftKeyFor } from './engine';
  import { store } from './store.svelte';

  const modalState = store.employeeModal;
  const existing = modalState?.employee;
  const oneOff = Boolean(modalState?.oneOff) && !existing;

  let fullName = $state(existing?.fullName ?? '');
  let employeeNumber = $state(existing?.employeeNumber ?? '');
  let jobTitle = $state(existing?.jobTitle ?? '');
  let email = $state(existing?.email ?? '');
  let nisNumber = $state(existing?.nisNumber ?? '');
  let birNumber = $state(existing?.birNumber ?? '');
  let dateOfBirth = $state(existing?.dateOfBirth ?? '');
  let startDate = $state(existing?.startDate ?? '2026-01-01');
  let baseSalaryCents = $state(existing?.baseSalaryCents ?? 0);
  let archived = $state(existing?.status === 'archived');
  let inReceipt = $state(existing?.inReceiptOfRetirementBenefit ?? false);
  let allowances = $state<Earning[]>(
    existing?.defaultAllowances.map((a) => ({ ...a })) ?? [],
  );
  let deductions = $state<Deduction[]>(
    existing?.defaultDeductions.map((d) => ({ ...d })) ?? [],
  );
  let error = $state('');
  let saving = $state(false);

  const ageAtPeriod = $derived.by(() => {
    const dob = dateOfBirth.trim();
    if (!dob || !isValidDateOnly(dob)) return -1;
    return ageOnDate(dob, periodEndDate(store.period.year, store.period.month));
  });
  const showRetirement = $derived(ageAtPeriod >= 60 && ageAtPeriod <= 64);

  function addAllowance() {
    const base = createPresetEarning('custom', 0);
    allowances = [...allowances, { ...base, label: '', recurring: true, treatment: 'TI', isCash: true }];
  }

  function addDeduction() {
    const base = createPresetDeduction('credit-union', 0);
    deductions = [...deductions, { ...base, label: '', recurring: true, authorized: true }];
  }

  async function handleSave() {
    error = '';
    if (!fullName.trim()) {
      error = 'Full name is required.';
      return;
    }
    if (!employeeNumber.trim()) {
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

    const base = existing ? ($state.snapshot(existing) as Employee) : null;
    const nowIso = new Date().toISOString();
    const employee: Employee = {
      id: base?.id ?? makeId('emp'),
      employeeNumber: employeeNumber.trim(),
      fullName: fullName.trim(),
      jobTitle: jobTitle.trim() || undefined,
      email: email.trim() || undefined,
      nisNumber: nisCheck.value ?? '',
      birNumber: birCheck.value ?? '',
      dateOfBirth: trimmedDob || undefined,
      startDate,
      payFrequency: 'monthly',
      baseSalaryCents,
      defaultAllowances: allowances.map((a) => ({ ...a, label: a.label.trim() })),
      defaultDeductions: deductions.map((d) => ({
        ...d,
        label: d.label.trim(),
        authorized: true,
      })),
      td1Reliefs: base ? { ...base.td1Reliefs } : { ...EMPTY_TD1 },
      inReceiptOfRetirementBenefit: showRetirement ? inReceipt : false,
      residentDeclaration: base?.residentDeclaration ?? true,
      hsExemptPensionOnly: base?.hsExemptPensionOnly,
      hsExemptNibttBenefit: base?.hsExemptNibttBenefit,
      bankName: base?.bankName,
      accountNumberLast4: base?.accountNumberLast4,
      status: oneOff || archived ? 'archived' : 'active',
      ...(oneOff ? { historyOnly: true } : {}),
      createdAt: base?.createdAt ?? nowIso,
      updatedAt: nowIso,
    };

    saving = true;
    try {
      const saved = await saveEmployee(db, $state.snapshot(employee) as Employee);
      if (oneOff) {
        const key = draftKeyFor(saved.id, store.period.year, store.period.month);
        const draft = createDraftForPeriod(saved, store.period.year, store.period.month, true);
        const record = $state.snapshot({
          ...draft,
          id: `draft_${key}`,
          draftKey: key,
          updatedAt: nowIso,
        }) as Draft;
        await saveDraftRecord(db, record);
        store.setSelectedEmployeeId(saved.id);
        store.setView('payslips');
        store.showToast('One-off payslip started');
      } else if (!existing && store.view === 'payslips') {
        store.setSelectedEmployeeId(saved.id);
        store.showToast('Employee added');
      } else {
        store.showToast('Employee saved');
      }
      store.closeEmployeeModal();
    } catch (err) {
      error = err instanceof Error ? err.message : 'Could not save employee.';
    } finally {
      saving = false;
    }
  }
</script>

<Modal
  title={oneOff ? 'New one-off payslip' : existing ? 'Edit employee' : 'Add employee'}
  onClose={() => store.closeEmployeeModal()}
  width={640}
>
  {#snippet footer()}
    <button
      type="button"
      class="btn-secondary"
      onclick={() => store.closeEmployeeModal()}
      disabled={saving}
    >
      Cancel
    </button>
    <button type="button" class="btn-primary" onclick={() => void handleSave()} disabled={saving}>
      {saving ? 'Saving…' : oneOff ? 'Start payslip' : 'Save employee'}
    </button>
  {/snippet}

  <div class="form-grid">
    <label class="form-field span-2">
      <span class="field-label">Full name *</span>
      <input
        class="text-input"
        bind:value={fullName}
        data-initial-focus
        placeholder="e.g. Asha Mohammed"
      />
    </label>
    <label class="form-field">
      <span class="field-label">Employee # *</span>
      <input class="text-input" bind:value={employeeNumber} placeholder="E-0001" />
    </label>
    <label class="form-field">
      <span class="field-label">Job title</span>
      <input class="text-input" bind:value={jobTitle} />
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
      <span class="field-label">Email</span>
      <input type="email" class="text-input" bind:value={email} />
    </label>
    <label class="form-field">
      <span class="field-label">Start date *</span>
      <input type="date" class="text-input" bind:value={startDate} />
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
      <span class="field-label">Archived</span>
      <div class="inline-toggle-field">
        <ToggleSwitch
          checked={archived}
          onChange={(next) => (archived = next)}
          label="Archived"
          disabled={oneOff}
        />
        <span class="muted-note">{archived ? 'Archived' : 'Active'}</span>
      </div>
    </div>
    {#if showRetirement}
      <label class="form-check span-2">
        <input type="checkbox" bind:checked={inReceipt} />
        <span>In receipt of NIBTT retirement pension</span>
      </label>
    {/if}
  </div>

  <div class="modal-section">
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

  <div class="modal-section">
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

  {#if error}
    <p class="form-error" role="alert">{error}</p>
  {/if}
</Modal>

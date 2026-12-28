<script lang="ts">
  import { db } from '@/data/db';
  import {
    applyBackup,
    parseBackupText,
    summarizeBackup,
    type BackupEnvelope,
    type BackupSummary,
  } from '@/data/backup';
  import { patchSettings, saveCompanyProfile, saveEmployee } from '@/data/repo';
  import { periodStartDate } from '@/domain/calendar';
  import { makeId } from '@/domain/earnings';
  import { formatDateDMY } from '@/domain/money';
  import { EMPTY_TD1, type Employee } from '@/domain/types';
  import { openTextFile } from '@/platform/files';
  import BrandMark from './BrandMark.svelte';
  import CurrencyInput from './CurrencyInput.svelte';
  import Modal from './Modal.svelte';
  import { currentMaxPeriod, isSelectablePayPeriod } from './engine';
  import { store } from './store.svelte';

  const focusNow = (node: HTMLElement) => {
    node.focus();
  };

  function generateEmployeeNumber(employees: readonly Employee[]): string {
    let max = 0;
    for (const employee of employees) {
      const match = /^E-(\d+)$/i.exec(employee.employeeNumber.trim());
      if (match) max = Math.max(max, Number(match[1]));
    }
    return `E-${String(max + 1).padStart(4, '0')}`;
  }

  interface RestoreTarget {
    envelope: BackupEnvelope;
    summary: BackupSummary;
  }

  let step = $state<1 | 2>(store.company ? 2 : 1);

  let legalName = $state(store.company?.legalName ?? '');
  let companyBusy = $state(false);
  let companyError = $state('');
  let companyRetry = $state(false);

  let fullName = $state('');
  let baseSalaryCents = $state(0);
  let employeeNumber = $state(generateEmployeeNumber(store.employees));
  const employeeId = makeId('emp');
  let jobTitle = $state('');
  let employeeBusy = $state(false);
  let employeeError = $state('');
  let employeeRetryKind = $state<'add' | 'skip' | null>(null);

  let restoreTarget = $state.raw<RestoreTarget | null>(null);
  let restoreBusy = $state(false);
  let restoreError = $state('');

  async function handleContinue() {
    if (companyBusy) return;
    companyError = '';
    companyRetry = false;
    const trimmed = legalName.trim();
    if (!trimmed) {
      companyError = 'Enter your company legal name.';
      return;
    }
    if (trimmed.length > 200) {
      companyError = 'Company legal name must be 200 characters or fewer.';
      return;
    }
    companyBusy = true;
    try {
      await saveCompanyProfile(db, {
        id: 'default',
        legalName: trimmed,
        address: '',
        birFileNumber: '',
        nisEmployerRegistrationNumber: '',
        logoAssetId: null,
        printBusinessAddress: true,
      });
      step = 2;
    } catch (err) {
      companyError = err instanceof Error ? err.message : 'Could not save company details.';
      companyRetry = true;
    } finally {
      companyBusy = false;
    }
  }

  async function handleSkip() {
    if (employeeBusy) return;
    employeeError = '';
    employeeRetryKind = null;
    employeeBusy = true;
    try {
      await patchSettings(db, { setupDismissed: true });
      store.setView('payslips');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not open Payslips.';
      employeeError = message;
      employeeRetryKind = 'skip';
      store.showToast(message, 'error');
    } finally {
      employeeBusy = false;
    }
  }

  async function handleAddEmployee() {
    if (employeeBusy) return;
    employeeError = '';
    employeeRetryKind = null;

    const trimmedName = fullName.trim();
    const trimmedNumber = employeeNumber.trim();
    const trimmedJobTitle = jobTitle.trim();

    if (!trimmedName) {
      employeeError = 'Full name is required.';
      return;
    }
    if (trimmedName.length > 200) {
      employeeError = 'Full name must be 200 characters or fewer.';
      return;
    }
    if (!Number.isInteger(baseSalaryCents) || baseSalaryCents < 0) {
      employeeError = 'Enter a valid monthly gross salary.';
      return;
    }
    if (!trimmedNumber) {
      employeeError = 'Employee number is required.';
      return;
    }
    if (trimmedNumber.length > 50) {
      employeeError = 'Employee number must be 50 characters or fewer.';
      return;
    }
    if (
      store.employees.some(
        (existing) => existing.employeeNumber.trim().toLowerCase() === trimmedNumber.toLowerCase(),
      )
    ) {
      employeeError = `Employee number ${trimmedNumber} is already in use.`;
      return;
    }
    if (trimmedJobTitle.length > 100) {
      employeeError = 'Job title must be 100 characters or fewer.';
      return;
    }

    const max = currentMaxPeriod();
    const nowIso = new Date().toISOString();
    const employee: Employee = {
      id: employeeId,
      employeeNumber: trimmedNumber,
      fullName: trimmedName,
      ...(trimmedJobTitle ? { jobTitle: trimmedJobTitle } : {}),
      nisNumber: '',
      birNumber: '',
      startDate: periodStartDate(max.year, max.month),
      payFrequency: 'monthly',
      baseSalaryCents,
      defaultAllowances: [],
      defaultDeductions: [],
      td1Reliefs: { ...EMPTY_TD1 },
      inReceiptOfRetirementBenefit: false,
      residentDeclaration: true,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    employeeBusy = true;
    try {
      const saved = await saveEmployee(db, employee);
      try {
        await patchSettings(db, {
          setupDismissed: true,
          selectedEmployeeId: saved.id,
          view: 'studio',
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Could not finish setup.';
        employeeError = message;
        employeeRetryKind = 'add';
        store.showToast(message, 'error');
        return;
      }
      store.setSelectedEmployeeId(saved.id);
      if (isSelectablePayPeriod(max)) store.setPeriod(max);
      store.setView('payslips');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not save employee.';
      employeeError = message;
      employeeRetryKind = 'add';
      store.showToast(message, 'error');
    } finally {
      employeeBusy = false;
    }
  }

  function handleBack() {
    if (employeeBusy) return;
    companyError = '';
    companyRetry = false;
    employeeError = '';
    employeeRetryKind = null;
    step = 1;
  }

  async function handlePickRestore() {
    restoreError = '';
    try {
      const opened = await openTextFile({
        filters: [{ name: 'JSON', extensions: ['json'] }],
        title: 'Restore backup',
        accept: '.json,application/json',
      });
      if (opened.status === 'cancelled') return;
      if (opened.status === 'error') {
        restoreError = opened.message;
        return;
      }
      const parsed = parseBackupText(opened.text);
      if (!parsed.ok) {
        restoreError = parsed.errors[0] ?? 'Invalid backup file.';
        return;
      }
      restoreTarget = {
        envelope: parsed.envelope,
        summary: summarizeBackup(parsed.envelope),
      };
      restoreBusy = false;
    } catch (err) {
      restoreError = err instanceof Error ? err.message : 'Could not read backup.';
    }
  }

  function closeRestore() {
    if (restoreBusy) return;
    restoreTarget = null;
    restoreError = '';
  }

  async function confirmRestore() {
    if (!restoreTarget || restoreBusy) return;
    const target = restoreTarget;
    restoreBusy = true;
    restoreError = '';
    try {
      await applyBackup(db, target.envelope, 'replace');
      await patchSettings(db, { setupDismissed: true });
      restoreTarget = null;
      restoreError = '';
      restoreBusy = false;
      store.setView('payslips');
    } catch (err) {
      restoreError = err instanceof Error ? err.message : 'Could not restore backup.';
      restoreBusy = false;
    }
  }

  function retryEmployee() {
    if (employeeRetryKind === 'skip') void handleSkip();
    else void handleAddEmployee();
  }
</script>

<main class="onboarding-page">
  <div class="onboarding-inner">
    <div class="onboarding-brand">
      <BrandMark size={26} />
      <span>Dingo</span>
    </div>

    {#if step === 1}
      <div class="onboarding-restore">
        <span>Returning with a backup file?</span>
        <button
          type="button"
          class="onboarding-restore-link"
          onclick={() => void handlePickRestore()}
          disabled={companyBusy}
        >
          Restore backup
        </button>
      </div>

      <p class="onboarding-step-label">Step 1 of 2 · Company</p>
      <h1 class="onboarding-title">Set up your company</h1>
      <p class="onboarding-copy">
        Start with your legal name. Logo, contact details and tax IDs can be added later in
        Company.
      </p>

      <form
        onsubmit={(event) => {
          event.preventDefault();
          void handleContinue();
        }}
      >
        <div class="form-grid">
          <label class="form-field span-2">
            <span class="field-label">Legal name *</span>
            <input
              class="text-input"
              bind:value={legalName}
              {@attach focusNow}
              placeholder="e.g. Cedar Grove Services Ltd"
            />
          </label>
        </div>

        {#if restoreError && !restoreTarget}
          <div class="onboarding-error" role="alert">
            <span>{restoreError}</span>
          </div>
        {/if}

        {#if companyError}
          <div class="onboarding-error" role="alert">
            <span>{companyError}</span>
            {#if companyRetry}
              <button
                type="button"
                class="onboarding-retry"
                onclick={() => void handleContinue()}
                disabled={companyBusy}
              >
                Retry
              </button>
            {/if}
          </div>
        {/if}

        <div class="onboarding-actions">
          <div class="onboarding-actions-right">
            <button type="submit" class="btn-primary" disabled={companyBusy}>
              {companyBusy ? 'Saving…' : 'Continue'}
            </button>
          </div>
        </div>
      </form>
    {:else}
      <p class="onboarding-step-label">Step 2 of 2 · First employee</p>
      <h1 class="onboarding-title">Add your first employee</h1>

      <form
        onsubmit={(event) => {
          event.preventDefault();
          void handleAddEmployee();
        }}
      >
        <div class="form-grid">
          <label class="form-field span-2">
            <span class="field-label">Full name *</span>
            <input
              class="text-input"
              bind:value={fullName}
              {@attach focusNow}
              placeholder="e.g. Asha Mohammed"
            />
          </label>

          <div class="form-field">
            <span class="field-label">Monthly gross salary *</span>
            <div class="field-currency">
              <CurrencyInput
                valueCents={baseSalaryCents}
                onChange={(cents) => (baseSalaryCents = cents)}
                ariaLabel="Monthly gross salary"
                size="row"
              />
            </div>
          </div>

          <label class="form-field">
            <span class="field-label">Employee #</span>
            <input
              class="text-input"
              bind:value={employeeNumber}
              placeholder="E-0001"
            />
          </label>

          <label class="form-field span-2">
            <span class="field-label">Job title</span>
            <input class="text-input" bind:value={jobTitle} />
          </label>
        </div>

        {#if employeeError}
          <div class="onboarding-error" role="alert">
            <span>{employeeError}</span>
            {#if employeeRetryKind}
              <button
                type="button"
                class="onboarding-retry"
                onclick={retryEmployee}
                disabled={employeeBusy}
              >
                Retry
              </button>
            {/if}
          </div>
        {/if}

        <div class="onboarding-actions">
          <button
            type="button"
            class="btn-quiet"
            onclick={handleBack}
            disabled={employeeBusy}
          >
            Back
          </button>
          <div class="onboarding-actions-right">
            <button
              type="button"
              class="btn-secondary"
              onclick={() => void handleSkip()}
              disabled={employeeBusy}
            >
              Skip for now
            </button>
            <button type="submit" class="btn-primary" disabled={employeeBusy}>
              {employeeBusy ? 'Saving…' : 'Add employee & open payslips'}
            </button>
          </div>
        </div>
      </form>
    {/if}
  </div>

  {#if restoreTarget}
    <Modal title="Restore backup" onClose={closeRestore} width={520}>
      <p class="modal-copy">
        {restoreTarget.summary.companyName ?? 'Unnamed company'} · {formatDateDMY(
          restoreTarget.summary.exportedAt.slice(0, 10),
        )}
      </p>
      <div class="restore-summary">
        <span>{restoreTarget.summary.counts.employees} employees</span>
        <span>{restoreTarget.summary.counts.payslips} payslips</span>
        <span>{restoreTarget.summary.counts.voided} voided</span>
      </div>
      <p class="muted-note">
        This replaces all company, employee, payslip and pending data on this device with the
        backup. Existing data stays untouched if the restore fails.
      </p>
      {#if restoreError}
        <p class="form-error" role="alert">{restoreError}</p>
      {/if}

      {#snippet footer()}
        <button
          type="button"
          class="btn-secondary"
          onclick={closeRestore}
          disabled={restoreBusy}
        >
          Cancel
        </button>
        <button
          type="button"
          class="btn-primary"
          onclick={() => void confirmRestore()}
          disabled={restoreBusy}
        >
          {restoreBusy ? 'Restoring…' : 'Restore backup'}
        </button>
      {/snippet}
    </Modal>
  {/if}
</main>

<script lang="ts">
  import { onMount } from 'svelte';
  import Download from '@lucide/svelte/icons/download';
  import FolderOpen from '@lucide/svelte/icons/folder-open';
  import Upload from '@lucide/svelte/icons/upload';
  import { db } from '@/data/db';
  import {
    applyBackup,
    backupToText,
    buildBackupEnvelope,
    parseBackupText,
    previewBackup,
    type BackupEnvelope,
    type BackupPreview,
  } from '@/data/backup';
  import { getDesktopDbInfo, revealDesktopDbFolder, type DesktopDbInfo } from '@/data/desktopSync';
  import { processLogoFile } from '@/data/logo';
  import {
    clearAllData,
    markBackupExported,
    patchSettings,
    saveBrandAsset,
    saveCompanyProfile,
  } from '@/data/repo';
  import { formatDateDMY } from '@/domain/money';
  import type { CompanyProfile, PaperSize } from '@/domain/types';
  import { validateEmail, validatePayeAccount } from '@/domain/validate';
  import { openTextFile, saveTextFile } from '@/platform/files';
  import { isDesktop } from '@/platform/runtime';
  import Modal from './Modal.svelte';
  import { store } from './store.svelte';

  const PAPER_SIZES: PaperSize[] = ['A4', 'Letter'];

  function todayStamp(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate(),
    ).padStart(2, '0')}`;
  }

  function formatFileSize(bytes: number): string {
    if (!Number.isFinite(bytes) || bytes < 0) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  const desktop = isDesktop();
  const revealLabel =
    typeof navigator !== 'undefined' && /mac/i.test(navigator.platform)
      ? 'Reveal in Finder'
      : 'Show in folder';

  let mounted = true;

  let legalName = $state(store.company?.legalName ?? '');
  let tradeName = $state(store.company?.tradeName ?? '');
  let address = $state(store.company?.address ?? '');
  let phone = $state(store.company?.phone ?? '');
  let email = $state(store.company?.email ?? '');
  let birFileNumber = $state(store.company?.birFileNumber ?? '');
  let payeAccountNumber = $state(store.company?.payeAccountNumber ?? '');
  let nisEmployerRegistrationNumber = $state(store.company?.nisEmployerRegistrationNumber ?? '');
  let formDirty = $state(false);
  let formError = $state('');
  let savingDetails = $state(false);

  let pendingLogoAssetId = $state<string | null>(null);
  let logoBusy = $state(false);
  let dragOver = $state(false);
  let fileInput = $state<HTMLInputElement | undefined>(undefined);

  let backupBusy = $state(false);
  let restoreTarget = $state.raw<{ envelope: BackupEnvelope; preview: BackupPreview } | null>(null);
  let restoreBusy = $state(false);
  let restoreError = $state('');

  let clearOpen = $state(false);
  let clearConfirm = $state('');
  let clearError = $state('');
  let clearBusy = $state(false);

  let dbInfo = $state<DesktopDbInfo | null>(null);
  let revealBusy = $state(false);

  const activeLogoId = $derived(store.company?.logoAssetId ?? pendingLogoAssetId);
  const logoAsset = $derived(store.brandAssets.find((asset) => asset.id === activeLogoId));
  const paper = $derived(store.settings?.paper ?? 'A4');
  const lastBackupText = $derived(
    store.settings?.lastBackupAt
      ? `Last backup exported ${formatDateDMY(store.settings.lastBackupAt.slice(0, 10))}`
      : 'No backup exported yet',
  );
  const clearTarget = $derived(store.company?.legalName?.trim() ?? '');
  const clearMatches = $derived(clearTarget.length > 0 && clearConfirm.trim() === clearTarget);

  $effect(() => {
    const company = store.company;
    if (formDirty) return;
    legalName = company?.legalName ?? '';
    tradeName = company?.tradeName ?? '';
    address = company?.address ?? '';
    phone = company?.phone ?? '';
    email = company?.email ?? '';
    birFileNumber = company?.birFileNumber ?? '';
    payeAccountNumber = company?.payeAccountNumber ?? '';
    nisEmployerRegistrationNumber = company?.nisEmployerRegistrationNumber ?? '';
  });

  async function refreshDbInfo() {
    if (!desktop) return;
    try {
      const info = await getDesktopDbInfo();
      if (mounted) dbInfo = info;
    } catch {
      if (mounted) dbInfo = null;
    }
  }

  onMount(() => {
    mounted = true;
    if (desktop) void refreshDbInfo();
    return () => {
      mounted = false;
    };
  });

  async function handleSaveDetails() {
    formError = '';
    if (!legalName.trim()) {
      formError = 'Company legal name is required.';
      return;
    }
    const emailValue = email.trim();
    if (emailValue) {
      const emailCheck = validateEmail(emailValue);
      if (!emailCheck.ok) {
        formError = emailCheck.error;
        return;
      }
    }
    const payeValue = payeAccountNumber.trim();
    if (payeValue) {
      const payeCheck = validatePayeAccount(payeValue);
      if (!payeCheck.ok) {
        formError = payeCheck.error;
        return;
      }
      payeAccountNumber = payeCheck.value ?? payeValue;
    }
    savingDetails = true;
    try {
      const company = store.company;
      await saveCompanyProfile(db, {
        id: 'default',
        legalName: legalName.trim(),
        ...(tradeName.trim() ? { tradeName: tradeName.trim() } : {}),
        address: address.trim(),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        ...(emailValue ? { email: emailValue } : {}),
        birFileNumber: birFileNumber.trim(),
        ...(payeValue ? { payeAccountNumber: payeValue.toUpperCase() } : {}),
        nisEmployerRegistrationNumber: nisEmployerRegistrationNumber.trim(),
        logoAssetId: company?.logoAssetId ?? pendingLogoAssetId ?? null,
        printBusinessAddress: company?.printBusinessAddress ?? true,
      });
      formDirty = false;
      pendingLogoAssetId = null;
      store.showToast('Company details saved');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not save company details.';
      formError = message;
      store.showToast(message, 'error');
    } finally {
      savingDetails = false;
    }
  }

  async function handleLogoFile(file: File) {
    logoBusy = true;
    try {
      const processed = await processLogoFile(file);
      if (!processed.ok) {
        store.showToast(processed.error, 'error');
        return;
      }
      const asset = await saveBrandAsset(db, processed.asset);
      if (store.company) {
        const company = $state.snapshot(store.company) as CompanyProfile;
        await saveCompanyProfile(db, { ...company, logoAssetId: asset.id });
      } else {
        pendingLogoAssetId = asset.id;
      }
      store.showToast('Logo updated');
    } catch (err) {
      store.showToast(err instanceof Error ? err.message : 'Could not process logo.', 'error');
    } finally {
      logoBusy = false;
    }
  }

  async function handleRemoveLogo() {
    try {
      if (store.company) {
        const company = $state.snapshot(store.company) as CompanyProfile;
        await saveCompanyProfile(db, { ...company, logoAssetId: null });
        pendingLogoAssetId = null;
      } else {
        pendingLogoAssetId = null;
      }
      store.showToast('Logo removed');
    } catch (err) {
      store.showToast(err instanceof Error ? err.message : 'Could not remove logo.', 'error');
    }
  }

  async function handlePaperSize(next: PaperSize) {
    try {
      await patchSettings(db, { paper: next });
      store.showToast(`Paper size set to ${next}`);
    } catch (err) {
      store.showToast(
        err instanceof Error ? err.message : 'Could not update preference.',
        'error',
      );
    }
  }

  async function handleExportBackup(): Promise<boolean> {
    backupBusy = true;
    try {
      const envelope = await buildBackupEnvelope(db);
      const text = backupToText(envelope);
      const result = await saveTextFile({
        suggestedName: `dingo-backup-${todayStamp()}.json`,
        text,
        filters: [{ name: 'JSON', extensions: ['json'] }],
        mimeType: 'application/json',
        title: 'Export backup',
      });
      if (result.status === 'saved') {
        await markBackupExported(db, new Date().toISOString());
        store.showToast(`Saved ${result.fileName}`);
        await refreshDbInfo();
        return true;
      }
      if (result.status === 'error') store.showToast(result.message, 'error');
      return false;
    } catch (err) {
      store.showToast(err instanceof Error ? err.message : 'Could not export backup.', 'error');
      return false;
    } finally {
      if (mounted) backupBusy = false;
    }
  }

  async function handleRestoreBackup() {
    try {
      const opened = await openTextFile({
        filters: [{ name: 'JSON', extensions: ['json'] }],
        title: 'Restore backup',
        accept: '.json,application/json',
      });
      if (opened.status === 'cancelled') return;
      if (opened.status === 'error') {
        store.showToast(opened.message, 'error');
        return;
      }
      const parsed = parseBackupText(opened.text);
      if (!parsed.ok) {
        store.showToast(parsed.errors[0] ?? 'Invalid backup file.', 'error');
        return;
      }
      const preview = await previewBackup(db, parsed.envelope);
      restoreError = '';
      restoreTarget = { envelope: parsed.envelope, preview };
    } catch (err) {
      store.showToast(err instanceof Error ? err.message : 'Could not read backup.', 'error');
    }
  }

  async function applyRestore(mode: 'merge' | 'replace') {
    if (!restoreTarget) return;
    restoreBusy = true;
    restoreError = '';
    try {
      const envelope = $state.snapshot(restoreTarget.envelope) as BackupEnvelope;
      await applyBackup(db, envelope, mode);
      restoreTarget = null;
      formDirty = false;
      pendingLogoAssetId = null;
      store.showToast(mode === 'replace' ? 'Backup restored' : 'Backup merged');
      await refreshDbInfo();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not apply backup.';
      restoreError = message;
      store.showToast(message, 'error');
    } finally {
      if (mounted) restoreBusy = false;
    }
  }

  async function handleRevealDb() {
    revealBusy = true;
    try {
      await revealDesktopDbFolder();
    } catch (err) {
      store.showToast(
        err instanceof Error ? err.message : 'Could not reveal the database file.',
        'error',
      );
    } finally {
      if (mounted) revealBusy = false;
    }
  }

  function openClear() {
    clearConfirm = '';
    clearError = '';
    clearOpen = true;
  }

  function closeClear() {
    if (clearBusy) return;
    clearOpen = false;
    clearConfirm = '';
    clearError = '';
  }

  async function handleClearAll() {
    if (!clearMatches || clearBusy) return;
    clearBusy = true;
    clearError = '';
    try {
      await clearAllData(db);
      store.printProjection = null;
      clearOpen = false;
      clearConfirm = '';
      formDirty = false;
      pendingLogoAssetId = null;
      store.showToast('All data cleared');
      void refreshDbInfo();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not clear data.';
      clearError = message;
      store.showToast(message, 'error');
    } finally {
      if (mounted) clearBusy = false;
    }
  }
</script>

<main class="view-page">
  <div class="view-inner company-inner">
    <header class="view-head">
      <div>
        <h1 class="view-title">Company</h1>
        <p class="view-subtitle">Business profile, logo and data</p>
      </div>
    </header>

    <section class="company-section" aria-labelledby="business-profile-title">
      <h2 id="business-profile-title" class="company-section-title">Business profile</h2>
      <div class="form-grid">
        <label class="form-field span-2">
          <span class="field-label">Legal name *</span>
          <input
            class="text-input"
            value={legalName}
            oninput={(e) => {
              legalName = e.currentTarget.value;
              formDirty = true;
            }}
          />
        </label>
        <label class="form-field">
          <span class="field-label">Trade name</span>
          <input
            class="text-input"
            value={tradeName}
            oninput={(e) => {
              tradeName = e.currentTarget.value;
              formDirty = true;
            }}
          />
        </label>
        <label class="form-field">
          <span class="field-label">Phone</span>
          <input
            class="text-input"
            value={phone}
            oninput={(e) => {
              phone = e.currentTarget.value;
              formDirty = true;
            }}
          />
        </label>
        <label class="form-field span-2">
          <span class="field-label">Address</span>
          <input
            class="text-input"
            value={address}
            oninput={(e) => {
              address = e.currentTarget.value;
              formDirty = true;
            }}
          />
        </label>
        <label class="form-field">
          <span class="field-label">Email</span>
          <input
            type="email"
            class="text-input"
            value={email}
            oninput={(e) => {
              email = e.currentTarget.value;
              formDirty = true;
            }}
          />
        </label>
      </div>
    </section>

    <section class="company-section" aria-labelledby="business-ids-title">
      <h2 id="business-ids-title" class="company-section-title">Business IDs</h2>
      <div class="form-grid">
        <label class="form-field">
          <span class="field-label">BIR File #</span>
          <input
            class="text-input"
            value={birFileNumber}
            oninput={(e) => {
              birFileNumber = e.currentTarget.value;
              formDirty = true;
            }}
          />
        </label>
        <label class="form-field">
          <span class="field-label">PAYE Account #</span>
          <input
            class="text-input"
            value={payeAccountNumber}
            placeholder="PYE-12345678"
            oninput={(e) => {
              payeAccountNumber = e.currentTarget.value;
              formDirty = true;
            }}
          />
        </label>
        <label class="form-field">
          <span class="field-label">NIS Employer Reg #</span>
          <input
            class="text-input"
            value={nisEmployerRegistrationNumber}
            oninput={(e) => {
              nisEmployerRegistrationNumber = e.currentTarget.value;
              formDirty = true;
            }}
          />
        </label>
      </div>
      {#if formError}
        <p class="form-error" role="alert">{formError}</p>
      {/if}
      <div class="company-form-actions">
        <button
          type="button"
          class="btn-primary"
          onclick={() => void handleSaveDetails()}
          disabled={savingDetails}
        >
          {savingDetails ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </section>

    <section class="company-section" aria-labelledby="company-logo-title">
      <h2 id="company-logo-title" class="company-section-title">Logo</h2>
      <div class="logo-uploader-row">
        <div
          class={`logo-dropzone ${dragOver ? 'is-dragover' : ''}`}
          ondragover={(e) => {
            e.preventDefault();
            dragOver = true;
          }}
          ondragleave={() => (dragOver = false)}
          ondrop={(e) => {
            e.preventDefault();
            dragOver = false;
            const file = e.dataTransfer?.files?.[0];
            if (file) void handleLogoFile(file);
          }}
          onclick={() => fileInput?.click()}
          role="button"
          tabindex="0"
          aria-label="Upload company logo"
          onkeydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInput?.click();
            }
          }}
        >
          {#if logoAsset}
            <span class="logo-thumb">
              <img src={logoAsset.dataUrl} alt="Company logo preview" />
            </span>
          {:else}
            <span class="logo-drop-placeholder">
              <Upload size={18} strokeWidth={1.8} aria-hidden="true" />
              <span>{logoBusy ? 'Processing…' : 'Drop logo here or click to upload'}</span>
            </span>
          {/if}
        </div>
        <input
          bind:this={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          class="sr-only"
          tabindex="-1"
          aria-hidden="true"
          onchange={(e) => {
            const input = e.currentTarget;
            const file = input.files?.[0];
            input.value = '';
            if (file) void handleLogoFile(file);
          }}
        />
        {#if logoAsset}
          <button
            type="button"
            class="btn-secondary"
            onclick={() => void handleRemoveLogo()}
            disabled={logoBusy}
          >
            Remove
          </button>
        {/if}
      </div>
      <p class="muted-note">PNG, JPG, WebP or SVG</p>
    </section>

    <section class="company-section" aria-labelledby="company-prefs-title">
      <h2 id="company-prefs-title" class="company-section-title">Preferences</h2>
      <div class="pref-row">
        <span class="field-label">Paper size</span>
        <div class="segmented" role="group" aria-label="Paper size">
          {#each PAPER_SIZES as size (size)}
            <button
              type="button"
              class={`segment-btn ${paper === size ? 'is-active' : ''}`}
              aria-pressed={paper === size}
              onclick={() => void handlePaperSize(size)}
            >
              {size}
            </button>
          {/each}
        </div>
      </div>
    </section>

    <section class="company-section storage-section" aria-labelledby="storage-title">
      <h2 id="storage-title" class="company-section-title">Data &amp; storage</h2>

      {#if desktop}
        <div class="storage-row">
          <div class="storage-info">
            <strong>tt-payslip.sqlite</strong>
            <span class="storage-path">{dbInfo ? dbInfo.path : '—'}</span>
            <span class="storage-meta">
              {dbInfo ? formatFileSize(dbInfo.sizeBytes) : '—'}{dbInfo && !dbInfo.exists
                ? ' · File not created yet'
                : ''}
            </span>
          </div>
          <button
            type="button"
            class="btn-secondary"
            onclick={() => void handleRevealDb()}
            disabled={revealBusy}
          >
            <FolderOpen size={15} aria-hidden="true" />
            <span>{revealLabel}</span>
          </button>
        </div>
      {/if}

      <div class="storage-row">
        <div class="storage-info">
          <strong>Backup</strong>
          <span class="storage-meta">{lastBackupText}</span>
        </div>
        <div class="backup-actions">
          <button
            type="button"
            class="btn-secondary"
            onclick={() => void handleExportBackup()}
            disabled={backupBusy}
          >
            <Download size={15} aria-hidden="true" />
            <span>{backupBusy ? 'Exporting…' : 'Export backup'}</span>
          </button>
          <button
            type="button"
            class="btn-secondary"
            onclick={() => void handleRestoreBackup()}
            disabled={restoreBusy || clearBusy}
          >
            <Upload size={15} aria-hidden="true" />
            <span>Restore backup</span>
          </button>
        </div>
      </div>
    </section>

    <section class="company-section storage-danger" aria-labelledby="clear-data-title">
      <h2 id="clear-data-title" class="company-section-title">Clear all data</h2>
      <div class="storage-row">
        <div class="storage-info">
          <strong>Remove everything on this device</strong>
          <span class="storage-meta">
            Company profile, employees, saved and pending payslips, voided records and audit
            history.
          </span>
        </div>
        <button type="button" class="btn-danger" onclick={openClear} disabled={clearBusy}>
          Clear all data
        </button>
      </div>
      <p class="muted-note storage-note">
        Export a backup first if you may need this data again. Exported backup files remain on your
        computer.
      </p>
    </section>
  </div>

  {#if restoreTarget}
    <Modal
      title="Restore backup"
      onClose={() => {
        if (!restoreBusy) {
          restoreTarget = null;
          restoreError = '';
        }
      }}
      width={540}
    >
      {#snippet footer()}
        <button
          type="button"
          class="btn-secondary"
          onclick={() => {
            restoreTarget = null;
            restoreError = '';
          }}
          disabled={restoreBusy}
        >
          Cancel
        </button>
        <button
          type="button"
          class="btn-secondary"
          onclick={() => void applyRestore('merge')}
          disabled={restoreBusy}
        >
          {restoreBusy ? 'Applying…' : 'Keep existing & merge'}
        </button>
        <button
          type="button"
          class="btn-danger"
          onclick={() => void applyRestore('replace')}
          disabled={restoreBusy}
        >
          {restoreBusy ? 'Applying…' : 'Replace all'}
        </button>
      {/snippet}
      <p class="modal-copy">
        <strong>{restoreTarget.preview.companyName ?? 'Unnamed company'}</strong> · Exported{' '}
        {formatDateDMY(restoreTarget.preview.exportedAt.slice(0, 10))}
      </p>
      <div class="restore-summary">
        <span>{restoreTarget.preview.counts.employees} employees</span>
        <span>{restoreTarget.preview.counts.payslips} payslips</span>
        <span>{restoreTarget.preview.counts.voided} voided</span>
      </div>
      <p class="modal-copy restore-stats">
        {restoreTarget.preview.newRecords} new · {restoreTarget.preview.identicalRecords} identical ·{' '}
        {restoreTarget.preview.conflicts.length} conflict{restoreTarget.preview.conflicts.length === 1
          ? ''
          : 's'}
      </p>
      {#if restoreTarget.preview.conflicts.length > 0}
        <ul class="conflict-list">
          {#each restoreTarget.preview.conflicts.slice(0, 8) as conflict, index (`${index}-${conflict}`)}
            <li>{conflict}</li>
          {/each}
          {#if restoreTarget.preview.conflicts.length > 8}
            <li>…and {restoreTarget.preview.conflicts.length - 8} more conflicts.</li>
          {/if}
        </ul>
      {/if}
      <p class="modal-copy">
        Keep existing &amp; merge keeps current records and adds new ones. Replace all clears current
        records first, then restores this backup.
      </p>
      {#if restoreError}
        <p class="form-error" role="alert">{restoreError}</p>
      {/if}
    </Modal>
  {/if}

  {#if clearOpen}
    <Modal title="Clear all data" onClose={closeClear} width={520}>
      {#snippet footer()}
        <button type="button" class="btn-secondary" onclick={closeClear} disabled={clearBusy}>
          Cancel
        </button>
        <button
          type="button"
          class="btn-danger"
          onclick={() => void handleClearAll()}
          disabled={!clearMatches || clearBusy || backupBusy}
        >
          {clearBusy ? 'Clearing…' : 'Clear all data'}
        </button>
      {/snippet}
      <p class="modal-copy">
        This removes the company profile, employees, saved payslips, pending payslips, voided
        records, remittances and audit history from this device. Exported backup files remain on your
        computer.
      </p>
      <div class="clear-backup-row">
        <button
          type="button"
          class="btn-secondary"
          onclick={() => void handleExportBackup()}
          disabled={backupBusy || clearBusy}
        >
          <Download size={15} aria-hidden="true" />
          <span>{backupBusy ? 'Exporting…' : 'Export backup'}</span>
        </button>
        <div class="clear-backup-info">
          <span>{lastBackupText}</span>
          <span class="muted-note">Export a backup first if you may need this data.</span>
        </div>
      </div>
      <p class="modal-copy">
        Type the company legal name <strong>{clearTarget || '—'}</strong> to confirm. This cannot be
        undone.
      </p>
      <label class="field-label" for="clear-confirm-name">Company legal name</label>
      <input
        id="clear-confirm-name"
        class="text-input clear-confirm-input"
        value={clearConfirm}
        autocomplete="off"
        spellcheck="false"
        placeholder={clearTarget}
        disabled={clearBusy || backupBusy}
        oninput={(e) => (clearConfirm = e.currentTarget.value)}
        data-initial-focus
      />
      {#if !clearTarget}
        <p class="form-error" role="alert">Set a company legal name before clearing data.</p>
      {/if}
      {#if clearError}
        <p class="form-error" role="alert">{clearError}</p>
      {/if}
    </Modal>
  {/if}
</main>

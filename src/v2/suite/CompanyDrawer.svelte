<script lang="ts">
  import { untrack } from 'svelte';
  import { processLogoFile } from '@/data/logo';
  import { parseFormationMonth } from '@/domain/levies';
  import type { BrandAsset } from '@/domain/schemas';
  import LogoPreview from '../LogoPreview.svelte';
  import ActionIcon from '../ActionIcon.svelte';
  import { EMPTY_SUITE_COMPANY, type SuiteCompanyForm } from './types';
  import '../../styles/v22-suite.css';

  let {
    open,
    company,
    logoAsset,
    onSave,
    onClear,
    onClose,
  }: {
    open: boolean;
    company: SuiteCompanyForm;
    logoAsset: BrandAsset | null;
    onSave: (next: SuiteCompanyForm, logo: BrandAsset | null) => void | Promise<void>;
    onClear: () => void | Promise<void>;
    onClose: () => void;
  } = $props();

  const titleId = $props.id();
  let drawer: HTMLDialogElement;
  let fields: HTMLDivElement;
  let picker: HTMLInputElement;
  let draft = $state({ ...EMPTY_SUITE_COMPANY });
  let formationText = $state('');
  let logo = $state.raw<BrandAsset | null>(null);
  let uploading = $state(false);
  let saving = $state(false);
  let confirming = $state(false);
  let dragging = $state(false);
  const empty = $derived(
    !logo &&
      !logoAsset &&
      !formationText.trim() &&
      !Object.values(draft).some(Boolean) &&
      !Object.values(company).some(Boolean),
  );
  let error = $state('');
  let uploadId = 0;

  function toFormationDisplay(iso: string): string {
    const parsed = parseFormationMonth(iso);
    if (!parsed) return '';
    return `${String(parsed.month).padStart(2, '0')}/${parsed.year}`;
  }

  function parseFormationInput(raw: string): { ok: true; value: string } | { ok: false } {
    const trimmed = raw.trim();
    if (!trimmed) return { ok: true, value: '' };
    const match = /^(\d{2})\/(\d{4})$/.exec(trimmed);
    if (!match) return { ok: false };
    const iso = `${match[2]}-${match[1]}`;
    return parseFormationMonth(iso) ? { ok: true, value: iso } : { ok: false };
  }

  function formatFormationInput(raw: string): string {
    const digits = raw.replace(/\D/g, '').slice(0, 6);
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }

  $effect(() => {
    if (!open) return;
    draft = untrack(() => ({ ...company }));
    formationText = untrack(() => toFormationDisplay(company.formationMonth));
    logo = untrack(() => logoAsset);
    error = '';
    uploading = false;
    confirming = false;
    dragging = false;
    drawer.showModal();
    fields.scrollTop = 0;
    return () => {
      uploadId++;
      drawer.close();
      draft = { ...EMPTY_SUITE_COMPANY };
      formationText = '';
      logo = null;
    };
  });

  async function upload(file?: File) {
    if (!file) return;
    const id = ++uploadId;
    uploading = true;
    error = '';
    const result = await processLogoFile(file);
    if (id !== uploadId) return;
    uploading = false;
    if (result.ok) logo = result.asset;
    else error = result.error;
  }

  async function persist(action: () => void | Promise<void>) {
    saving = true;
    error = '';
    try {
      await action();
      onClose();
    } catch (cause) {
      if (action === onClear) {
        draft = { ...company };
        formationText = toFormationDisplay(company.formationMonth);
        logo = logoAsset;
      }
      error = cause instanceof Error ? cause.message : 'Could not update company details.';
      fields.scrollTop = 0;
    } finally {
      saving = false;
    }
  }

  function save(event: SubmitEvent) {
    event.preventDefault();
    if (confirming || uploading || saving) return;
    const parsed = parseFormationInput(formationText);
    if (!parsed.ok) {
      error = 'Date formed: enter MM/YYYY or leave blank.';
      fields.scrollTop = 0;
      return;
    }
    void persist(() => onSave({ ...draft, formationMonth: parsed.value }, logo));
  }

  function clearCompany() {
    confirming = false;
    uploadId++;
    uploading = false;
    void persist(onClear);
  }
</script>

<dialog
  class="suite-dialog suite-drawer"
  bind:this={drawer}
  aria-labelledby={titleId}
  oncancel={(event) => {
    event.preventDefault();
    if (!saving) onClose();
  }}
  onmousedown={(event) => {
    if (!saving && event.target === event.currentTarget) onClose();
  }}
>
  <form onsubmit={save} inert={saving}>
    <header>
      <h2 id={titleId}>Company</h2>
      <button type="button" class="suite-close" aria-label="Close company details" onclick={onClose}>
        <ActionIcon name="close" />
      </button>
    </header>
    <div class="suite-drawer-body" bind:this={fields}>
      <div>
        <input
          hidden
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          bind:this={picker}
          onchange={() => {
            upload(picker.files?.[0]);
            picker.value = '';
          }}
        />
        <div class="suite-logo-row">
          <button
            type="button"
            class={['suite-logo-upload', { dragging }]}
            aria-busy={uploading}
            onclick={() => picker.click()}
            ondragover={(event) => {
              event.preventDefault();
              dragging = true;
            }}
            ondragleave={() => (dragging = false)}
            ondrop={(event) => {
              event.preventDefault();
              dragging = false;
              upload(event.dataTransfer?.files[0]);
            }}
          >
            {#if logo}
              <LogoPreview dataUrl={logo.dataUrl} size={48} />
            {:else}
              <ActionIcon name="upload" />
            {/if}
            {uploading ? 'Uploading…' : logo ? 'Change logo' : 'Upload logo'}
          </button>
          {#if logo}
            <button
              type="button"
              class="suite-btn-secondary"
              disabled={uploading}
              onclick={() => {
                logo = null;
                error = '';
              }}
            >Remove</button>
          {/if}
        </div>
        {#if error}<p role="alert">{error}</p>{/if}
      </div>
      <label>Company name<input bind:value={draft.legalName} maxlength="120" autocomplete="organization" /></label>
      <label>
        <span>Trade name <span class="suite-optional">(optional)</span></span>
        <input bind:value={draft.tradeName} maxlength="120" />
      </label>
      <label>Address<textarea bind:value={draft.address} maxlength="200" rows="2" autocomplete="street-address"></textarea></label>
      <div class="suite-contact">
        <label>Phone<input type="tel" bind:value={draft.phone} maxlength="40" autocomplete="tel" /></label>
        <label>Email<input type="email" bind:value={draft.email} maxlength="120" autocomplete="email" /></label>
      </div>
      <hr />
      <label>
        <span>Date formed <span class="suite-optional">(optional)</span></span>
        <input
          type="text"
          inputmode="numeric"
          placeholder="MM/YYYY"
          maxlength="7"
          autocomplete="off"
          value={formationText}
          oninput={(event) => {
            const input = event.currentTarget;
            const formatted = formatFormationInput(input.value);
            if (input.value !== formatted) input.value = formatted;
            formationText = formatted;
            if (error.startsWith('Date formed:')) error = '';
          }}
        />
      </label>
      <label>BIR file number<input bind:value={draft.birFileNumber} maxlength="40" /></label>
      <label>PAYE account number<input bind:value={draft.payeAccountNumber} maxlength="40" /></label>
      <label>NIS employer number<input bind:value={draft.nisEmployerRegistrationNumber} maxlength="40" /></label>
    </div>
    <footer>
      {#if confirming}
        <span>Clear all details?</span>
        <div class="suite-confirm-actions">
          <button type="button" class="suite-btn-secondary" onclick={() => (confirming = false)}>Cancel</button>
          <button type="button" class="suite-btn-danger" onclick={clearCompany}>Clear</button>
        </div>
      {:else}
        <button type="button" class="suite-btn-secondary" disabled={empty || uploading} onclick={() => (confirming = true)}>Clear</button>
        <button type="submit" class="suite-btn-primary" disabled={uploading}>Save</button>
      {/if}
    </footer>
  </form>
</dialog>

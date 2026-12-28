<script lang="ts">
  import { Copy, Mail } from '@lucide/svelte';
  import {
    buildEmailContent,
    buildShareSummaryText,
    copyTextToClipboard,
  } from '@/platform/sharing';
  import { store } from './store.svelte';

  let {
    employeeName,
    employeeNumber,
    employeeEmail,
    companyName,
    year,
    month,
    grossCents,
    netCents,
    issueRef,
  }: {
    employeeName: string;
    employeeNumber: string;
    employeeEmail?: string;
    companyName: string;
    year: number;
    month: number;
    grossCents: number;
    netCents: number;
    issueRef?: string;
  } = $props();

  let open = $state(false);
  let wrapEl: HTMLDivElement | undefined = $state();

  let firstName = $derived(employeeName.trim().split(/\s+/)[0] || 'there');
  let summary = $derived(
    buildShareSummaryText({
      employeeFullName: employeeName,
      employeeNumber,
      companyName,
      year,
      month,
      grossCents,
      netCents,
      issueRef,
      includeAmounts: true,
    }),
  );
  let email = $derived(
    buildEmailContent({
      firstName,
      recipientEmail: employeeEmail,
      companyName,
      year,
      month,
      includeAmounts: true,
      grossCents,
      netCents,
    }),
  );

  $effect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (wrapEl && !wrapEl.contains(event.target as Node)) open = false;
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') open = false;
    };
    document.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  });
</script>

<div class="email-wrap" bind:this={wrapEl}>
  <button
    type="button"
    class="ghost-action"
    aria-expanded={open}
    onclick={() => (open = !open)}
  >
    <Mail size={16} strokeWidth={1.8} aria-hidden="true" />
    <span>Email summary</span>
  </button>
  {#if open}
    <div class="email-popover" role="dialog" aria-label="Email payslip summary">
      <p class="popover-title">Share summary</p>
      <p class="popover-copy">Attach the downloaded PDF yourself.</p>
      <div class="popover-actions">
        <button
          type="button"
          class="popover-btn"
          onclick={async () => {
            const ok = await copyTextToClipboard(summary);
            store.showToast(ok ? 'Summary copied' : 'Could not copy summary', ok ? 'success' : 'error');
          }}
        >
          <Copy size={14} aria-hidden="true" />
          <span>Copy summary</span>
        </button>
        {#if email.mailtoUrl}
          <a class="popover-btn" href={email.mailtoUrl} onclick={() => (open = false)}>
            <Mail size={14} aria-hidden="true" />
            <span>{employeeEmail ? `Email ${firstName}` : 'Open email'}</span>
          </a>
        {:else}
          <button type="button" class="popover-btn" disabled>
            <Mail size={14} aria-hidden="true" />
            <span>Open email</span>
          </button>
        {/if}
      </div>
      {#if !email.mailtoUrl && email.error}
        <p class="popover-hint">{email.error}</p>
      {/if}
    </div>
  {/if}
</div>

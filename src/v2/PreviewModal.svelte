<script lang="ts">
  import { X } from '@lucide/svelte';
  import type { PayslipProjection } from '@/paper/projection';
  import PayslipSheet from './PayslipSheet.svelte';

  let {
    projection,
    notSaved = false,
    onClose,
  }: { projection: PayslipProjection; notSaved?: boolean; onClose: () => void } = $props();

  let dialog: HTMLDialogElement | undefined = $state();

  $effect(() => {
    const node = dialog;
    if (!node) return;
    node.showModal();
    return () => {
      if (node.open) node.close();
    };
  });
</script>

<dialog
  bind:this={dialog}
  class="preview-backdrop"
  aria-label="Payslip preview"
  oncancel={(event) => {
    event.preventDefault();
    onClose();
  }}
  onmousedown={(event) => {
    if (event.target === event.currentTarget) onClose();
  }}
>
  <div class={`preview-shell ${notSaved ? 'has-unsaved' : ''}`}>
    <button type="button" class="preview-close" onclick={onClose} aria-label="Close preview">
      <X size={20} />
    </button>
    {#if notSaved}
      <div class="preview-unsaved-row">
        <span class="not-saved-stamp" role="status">Not saved</span>
      </div>
    {/if}
    <div class="preview-scroll">
      <PayslipSheet {projection} />
    </div>
  </div>
</dialog>

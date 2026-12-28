<script lang="ts">
  import type { Snippet } from 'svelte';
  import { X } from '@lucide/svelte';

  let {
    title,
    onClose,
    children,
    footer,
    width = 560,
  }: {
    title: string;
    onClose: () => void;
    children: Snippet;
    footer?: Snippet;
    width?: number;
  } = $props();

  const titleId = $props.id();
  let dialog: HTMLDialogElement | undefined = $state();

  $effect(() => {
    const node = dialog;
    if (!node) return;
    node.showModal();
    node.querySelector<HTMLElement>('[data-initial-focus]')?.focus();
    return () => {
      if (node.open) node.close();
    };
  });
</script>

<dialog
  bind:this={dialog}
  aria-labelledby={titleId}
  class="modal-backdrop"
  oncancel={(event) => {
    event.preventDefault();
    onClose();
  }}
  onmousedown={(event) => {
    if (event.target === event.currentTarget) onClose();
  }}
>
  <div class="modal-card" style={`width: min(${width}px, calc(100vw - 32px))`}>
    <div class="modal-head">
      <h2 id={titleId}>{title}</h2>
      <button type="button" class="icon-btn" onclick={onClose} aria-label="Close">
        <X size={18} />
      </button>
    </div>
    <div class="modal-body">{@render children()}</div>
    {#if footer}
      <div class="modal-foot">{@render footer()}</div>
    {/if}
  </div>
</dialog>

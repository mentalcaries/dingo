<script lang="ts">
  import { X } from '@lucide/svelte';
  import { store } from './store.svelte';
  let toast = $derived(store.toast);
</script>

{#if toast}
  <div
    class={`toast toast-${toast.kind}`}
    role={toast.kind === 'error' ? 'alert' : 'status'}
  >
    <span>{toast.text}</span>
    <button type="button" class="toast-close" onclick={store.dismissToast} aria-label="Dismiss">
      <X size={14} />
    </button>
  </div>
{/if}

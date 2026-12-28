<script lang="ts">
  import { onMount, type Component } from 'svelte';
  import WebOneTimeApp from '../v2/WebOneTimeApp.svelte';
  import { isDesktop } from '../platform/runtime';

  function detectDesktop(): boolean {
    if (typeof window === 'undefined') return false;
    const mode = new URLSearchParams(window.location.search).get('mode');
    return mode === 'desktop' || isDesktop();
  }

  const desktopRequested = detectDesktop();
  let DesktopApp = $state<Component | null>(null);

  onMount(async () => {
    if (!desktopRequested) return;
    const mod = await import('../v2/DesktopApp.svelte');
    DesktopApp = mod.default;
  });
</script>

{#if desktopRequested}
  {#if DesktopApp}
    <DesktopApp />
  {:else}
    <div class="boot-screen">
      <p>Loading workspace…</p>
    </div>
  {/if}
{:else}
  <WebOneTimeApp />
{/if}

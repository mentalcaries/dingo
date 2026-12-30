<script lang="ts">
  import type { Snippet } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import BrandMark from '../BrandMark.svelte';
  import ActionIcon from '../ActionIcon.svelte';
  import LogoPreview from '../LogoPreview.svelte';
  import SuiteIcon from '../SuiteIcon.svelte';
  import { SUITE_NAV_ITEMS, type SuiteToolId } from './types';
  import '../../styles/v22-suite.css';

  let {
    activeTool,
    companyName,
    logoDataUrl,
    onNavigate,
    onOpenCompany,
    children,
  }: {
    activeTool: SuiteToolId;
    companyName: string;
    logoDataUrl?: string;
    onNavigate: (tool: SuiteToolId) => void;
    onOpenCompany: () => void;
    children: Snippet;
  } = $props();

  const mobile = new MediaQuery('(max-width: 860px)');
  let menu: HTMLDialogElement | undefined = $state();
</script>

{#snippet brand()}
  <div class="suite-brand"><BrandMark size={32} />Dingo</div>
{/snippet}

{#snippet sidebar()}
  <div class="suite-rail">
    <div class="suite-rail-head">
      {@render brand()}
      {#if mobile.current}
        <button type="button" class="suite-close" aria-label="Close menu" onclick={() => menu?.close()}>
          <ActionIcon name="close" />
        </button>
      {/if}
    </div>
    <nav aria-label="Dingo">
      {#each SUITE_NAV_ITEMS as item (item.id)}
        <button
          type="button"
          aria-current={item.id === activeTool ? 'page' : undefined}
          onclick={() => {
            menu?.close();
            onNavigate(item.id);
          }}
        >
          <SuiteIcon name={item.icon} active={item.id === activeTool} />
          <span>{item.label}</span>
        </button>
      {/each}
    </nav>
    <div class="suite-company-link">
      <button
        type="button"
        aria-haspopup="dialog"
        onclick={() => {
          menu?.close();
          onOpenCompany();
        }}
      >
        {#if logoDataUrl}
          <LogoPreview dataUrl={logoDataUrl} size={20} />
        {:else}
          <SuiteIcon name="company" />
        {/if}
        <span class="suite-company-name">{companyName.trim() || 'Company details'}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="var(--muted)" aria-hidden="true">
          <path d="M8 4L16 12L8 20L6.4 18.4L12.8 12L6.4 5.6Z" />
        </svg>
      </button>
    </div>
  </div>
{/snippet}

<div class="suite-shell">
  {#if mobile.current}
    <header class="suite-mobile-bar">
      {@render brand()}
      <button type="button" aria-label="Open menu" aria-haspopup="dialog" onclick={() => menu?.showModal()}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M2 4H22V7H2ZM2 11H22V14H2ZM2 18H17L14 21H2Z" />
        </svg>
      </button>
    </header>
    <dialog
      bind:this={menu}
      class="suite-dialog suite-menu"
      aria-label="Menu"
      onmousedown={(event) => {
        if (event.target === event.currentTarget) menu?.close();
      }}
    >
      {@render sidebar()}
    </dialog>
  {:else}
    {@render sidebar()}
  {/if}
  <main class="suite-workspace">{@render children()}</main>
</div>

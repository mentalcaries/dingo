<script lang="ts">
  import LogoPreview from './LogoPreview.svelte';
  import { logoDataUrlFor } from './engine';
  import { store, type V2View } from './store.svelte';

  const NAV_ITEMS: Array<{ label: string; view: V2View }> = [
    { label: 'Payslips', view: 'payslips' },
    { label: 'Employees', view: 'employees' },
    { label: 'Payroll Summary', view: 'summary' },
    { label: 'Company', view: 'company' },
  ];

  let companyName = $derived(
    store.company?.tradeName?.trim() || store.company?.legalName?.trim() || 'Dingo',
  );
  let logoUrl = $derived(logoDataUrlFor(store.brandAssets, store.company?.logoAssetId));
</script>

<header class="topbar">
  <div class="top-brand">
    <LogoPreview dataUrl={logoUrl} size={26} className="top-logo" />
    <span class="top-company" title={companyName}>{companyName}</span>
  </div>
  <nav class="top-nav" aria-label="Primary">
    {#each NAV_ITEMS as item (item.view)}
      <button
        type="button"
        class={`nav-item ${store.view === item.view ? 'is-active' : ''}`}
        aria-current={store.view === item.view ? 'page' : undefined}
        onclick={() => store.setView(item.view)}
      >
        {item.label}
      </button>
    {/each}
  </nav>
</header>

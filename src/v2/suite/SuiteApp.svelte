<script lang="ts">
  import { onMount } from 'svelte';
  import type { DeadlinePeriod } from '@/domain/deadlines';
  import { currentQuarterInPortOfSpain } from '@/domain/levies';
  import { staffStore } from './staffStore.svelte';
  import WebOneTimeApp from '../WebOneTimeApp.svelte';
  import CompanyDrawer from './CompanyDrawer.svelte';
  import OverviewView from './OverviewView.svelte';
  import NisPaymentsView from './NisPaymentsView.svelte';
  import BirMonthlyView from './BirMonthlyView.svelte';
  import LeviesView from './LeviesView.svelte';
  import IncomeTaxView from './IncomeTaxView.svelte';
  import SuiteShell from './SuiteShell.svelte';
  import { companyStore } from './companyStore.svelte';
  import { SUITE_NAV_ITEMS, type SuiteToolId } from './types';

  function toolFromHash(): SuiteToolId {
    if (typeof window === 'undefined') return 'overview';
    const raw = window.location.hash.replace(/^#/, '');
    return SUITE_NAV_ITEMS.find(({ id }) => id === raw)?.id ?? 'overview';
  }

  let activeTool = $state<SuiteToolId>(toolFromHash());
  let companyOpen = $state(false);
  let companyReady: Promise<void>;

  let leviesPeriod = $state(currentQuarterInPortOfSpain());

  function navigate(tool: SuiteToolId, period?: DeadlinePeriod) {
    if (period?.kind === 'month') staffStore.setPeriod({ year: period.year, month: period.month });
    if (period?.kind === 'quarter') leviesPeriod = { year: period.year, quarter: period.quarter };
    activeTool = tool;
    window.scrollTo({ top: 0 });
    if (typeof window !== 'undefined' && window.location.hash !== `#${tool}`) {
      window.location.hash = tool;
    }
  }

  onMount(() => {
    staffStore.load();
    companyReady = companyStore.load();
    if (!window.location.hash) {
      history.replaceState(null, '', `#${activeTool}`);
    }
    const sync = () => {
      activeTool = toolFromHash();
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  });
</script>

<SuiteShell
  {activeTool}
  companyName={companyStore.displayName}
  logoDataUrl={companyStore.logoAsset?.dataUrl}
  onNavigate={navigate}
  onOpenCompany={async () => {
    await companyReady;
    companyOpen = true;
  }}
>
  {#if activeTool === 'overview'}
    <OverviewView onNavigate={navigate} />
  {:else if activeTool === 'nis'}
    <NisPaymentsView />
  {:else if activeTool === 'bir'}
    <BirMonthlyView />
  {/if}
  <div hidden={activeTool !== 'payslips'}>
    <WebOneTimeApp
      embedded
      externalCompany={companyStore.company}
      externalLogo={companyStore.logoAsset}
    />
  </div>
  <div hidden={activeTool !== 'levies'}>
    <LeviesView bind:year={leviesPeriod.year} bind:quarter={leviesPeriod.quarter} />
  </div>
  <div hidden={activeTool !== 'income-tax'}>
    <IncomeTaxView />
  </div>
</SuiteShell>

<CompanyDrawer
  open={companyOpen}
  company={companyStore.company}
  logoAsset={companyStore.logoAsset}
  onSave={companyStore.save}
  onClear={companyStore.clear}
  onClose={() => (companyOpen = false)}
/>

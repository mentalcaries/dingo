<script lang="ts">
  import { onMount } from 'svelte';
  import { db } from '@/data/db';
  import { applyBackup, parseBackupText } from '@/data/backup';
  import { scheduleDesktopSync } from '@/data/desktopSync';
  import { openTextFile } from '@/platform/files';
  import OnboardingFlow from './OnboardingFlow.svelte';
  import PayslipsView from './PayslipsView.svelte';
  import PayslipSheet from './PayslipSheet.svelte';
  import Toast from './Toast.svelte';
  import TopBar from './TopBar.svelte';
  import EmployeesView from './EmployeesView.svelte';
  import EmployeeModal from './EmployeeModal.svelte';
  import PayrollSummaryView from './PayrollSummaryView.svelte';
  import CompanyView from './CompanyView.svelte';
  import { store } from './store.svelte';
  import '../styles/v21-shell.css';

  let busy = $state(false);
  let message = $state('');

  onMount(() => {
    store.mount();
    return store.destroy;
  });

  $effect(() => {
    if (!store.desktopError) message = '';
  });

  async function restore() {
    message = '';
    busy = true;
    try {
      const opened = await openTextFile({
        filters: [{ name: 'JSON', extensions: ['json'] }],
        title: 'Restore backup',
        accept: '.json,application/json',
      });
      if (opened.status === 'cancelled') return;
      if (opened.status === 'error') {
        message = opened.message;
        return;
      }
      const parsed = parseBackupText(opened.text);
      if (!parsed.ok) {
        message = parsed.errors[0] ?? 'Invalid backup file.';
        return;
      }
      await applyBackup(db, parsed.envelope, 'replace');
      await scheduleDesktopSync(db, { meta: { indexeddb_migrated: 'true' } });
      store.retryHydration();
    } catch (err) {
      message = err instanceof Error ? err.message : 'Could not restore backup.';
    } finally {
      busy = false;
    }
  }
</script>

{#if !store.ready}
  {#if store.desktopError}
    <main class="desktop-error-screen">
      <section class="desktop-error-card">
        <h1>Local database unavailable</h1>
        <p>
          Dingo could not open its local database. Your existing file has not been replaced.
        </p>
        <p class="desktop-error-detail">{store.desktopError}</p>
        {#if message}
          <p class="form-error">{message}</p>
        {/if}
        <div class="desktop-error-actions">
          <button
            type="button"
            class="btn-primary"
            onclick={() => store.retryHydration()}
            disabled={busy}
          >
            Retry
          </button>
          <button type="button" class="btn-secondary" onclick={() => void restore()} disabled={busy}>
            Restore backup
          </button>
        </div>
      </section>
    </main>
  {:else}
    <div class="boot-screen">
      <p>Loading workspace…</p>
    </div>
  {/if}
{:else if !store.settings?.setupDismissed && store.employees.length === 0}
  {#key store.company?.id}
    <OnboardingFlow />
  {/key}
  <Toast />
{:else}
  <div id="app-shell">
    {#if store.syncError}
      <div class="sync-banner" role="alert">
        <span>Changes couldn’t be stored</span>
        <button type="button" class="sync-retry" onclick={() => store.retrySync()}>Retry</button>
      </div>
    {/if}
    <TopBar />
    {#if store.view === 'payslips'}
      <PayslipsView />
    {:else if store.view === 'employees'}
      <EmployeesView />
    {:else if store.view === 'summary'}
      <PayrollSummaryView />
    {:else if store.view === 'company'}
      <CompanyView />
    {/if}
  </div>
  {#if store.employeeModal}
    {#key store.employeeModal}
      <EmployeeModal />
    {/key}
  {/if}
  <Toast />
  <div id="print-root">
    {#if store.printProjection}
      <PayslipSheet projection={store.printProjection} />
    {/if}
  </div>
{/if}

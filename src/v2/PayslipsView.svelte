<script lang="ts">
  import StaffRegister from './StaffRegister.svelte';
  import PayslipLedger from './PayslipLedger.svelte';
  import { store } from './store.svelte';
  import '../styles/v21-payslips.css';

  let mobileStaffOpen = $state(false);
  const hasEmployees = $derived(store.employees.length > 0);

  $effect(() => {
    if (!mobileStaffOpen || store.employeeModal) return;
    const close = () => {
      mobileStaffOpen = false;
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    const desktop = window.matchMedia('(min-width: 960px)');
    desktop.addEventListener('change', close);
    window.addEventListener('keydown', onKey);
    return () => {
      desktop.removeEventListener('change', close);
      window.removeEventListener('keydown', onKey);
    };
  });

  $effect(() => {
    if (!hasEmployees) mobileStaffOpen = false;
  });
</script>

<div class={`payslips-view ${hasEmployees ? '' : 'is-solo'}`}>
  {#if hasEmployees}
    <StaffRegister
      mobileOpen={mobileStaffOpen}
      onCloseMobile={() => {
        mobileStaffOpen = false;
      }}
    />
  {/if}
  {#key `${store.selectedEmployeeId}:${store.period.year}:${store.period.month}`}
    <PayslipLedger
      mobileStaffOpen={mobileStaffOpen}
      onOpenStaff={() => {
        mobileStaffOpen = true;
      }}
    />
  {/key}
</div>

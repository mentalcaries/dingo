<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import Circle from '@lucide/svelte/icons/circle';
  import Plus from '@lucide/svelte/icons/plus';
  import Search from '@lucide/svelte/icons/search';
  import { nextPeriod } from '@/domain/calendar';
  import { monthHeading } from '@/domain/money';
  import {
    comparePeriods,
    currentMaxPeriod,
    eligibleEmployeesForPeriod,
    employeePeriodStatus,
    isSelectablePayPeriod,
  } from './engine';
  import { store } from './store.svelte';

  const STATUS_LABEL = {
    saved: 'Saved',
    pending: 'Pending',
  } as const;

  let { mobileOpen, onCloseMobile }: { mobileOpen: boolean; onCloseMobile: () => void } = $props();

  let query = $state('');
  let showArchived = $state(false);

  const max = $derived(currentMaxPeriod());
  const isPast = $derived(comparePeriods(store.period, max) < 0);
  const canPrev = $derived(isSelectablePayPeriod(nextPeriod(store.period, -1)));
  const canNext = $derived(isSelectablePayPeriod(nextPeriod(store.period, 1)));

  const eligible = $derived(
    eligibleEmployeesForPeriod(store.employees, store.payslips, store.drafts, store.period),
  );

  const savedCount = $derived(
    eligible.filter(
      (employee) =>
        employeePeriodStatus(employee.id, store.period.year, store.period.month, store.payslips) ===
        'saved',
    ).length,
  );

  const hasArchived = $derived(eligible.some((employee) => employee.status === 'archived'));

  const visibleEmployees = $derived.by(() => {
    const sorted = [...eligible].sort((a, b) => a.fullName.localeCompare(b.fullName));
    const q = query.trim().toLowerCase();
    return sorted.filter((employee) => {
      const archivedAllowed =
        employee.status !== 'archived' || showArchived || employee.id === store.selectedEmployeeId;
      if (!archivedAllowed) return false;
      if (!q) return true;
      return (
        employee.fullName.toLowerCase().includes(q) ||
        employee.employeeNumber.toLowerCase().includes(q) ||
        (employee.jobTitle ?? '').toLowerCase().includes(q)
      );
    });
  });

  const rows = $derived(
    visibleEmployees.map((employee) => {
      const status = employeePeriodStatus(
        employee.id,
        store.period.year,
        store.period.month,
        store.payslips,
      );
      return {
        employee,
        selected: employee.id === store.selectedEmployeeId,
        status,
      };
    }),
  );
</script>

{#if mobileOpen}
  <button
    type="button"
    class="staff-scrim"
    aria-label="Close staff register"
    onclick={onCloseMobile}
  ></button>
{/if}
<aside class={`staff-register ${mobileOpen ? 'is-open' : ''}`} aria-label="Staff register">
  <div class="staff-top">
    <p class="staff-period-label">PAY PERIOD</p>
    <div class="month-row">
      <h1 class="month-heading">{monthHeading(store.period.year, store.period.month)}</h1>
      <div class="month-nav">
        <button
          type="button"
          class="chevron-btn"
          aria-label="Previous month"
          disabled={!canPrev}
          onclick={() => store.shiftPeriod(-1)}
        >
          <ChevronLeft size={18} strokeWidth={1.9} />
        </button>
        <button
          type="button"
          class="chevron-btn"
          aria-label="Next month"
          disabled={!canNext}
          title={canNext
            ? undefined
            : `You can prepare payslips through ${monthHeading(max.year, max.month)}`}
          onclick={() => store.shiftPeriod(1)}
        >
          <ChevronRight size={18} strokeWidth={1.9} />
        </button>
      </div>
    </div>

    <div class="staff-period-meta">
      <p class="staff-progress">{savedCount} of {eligible.length} saved</p>
      {#if isPast}
        <button type="button" class="staff-this-month" onclick={() => store.setPeriod(max)}>
          This month
        </button>
      {/if}
    </div>

    <label class="staff-search">
      <Search size={18} strokeWidth={1.8} aria-hidden="true" />
      <input
        type="search"
        bind:value={query}
        placeholder="Find employee"
        aria-label="Find employee"
      />
    </label>

    <div class="staff-list-head">
      <p class="staff-label">EMPLOYEES&nbsp;&nbsp; / &nbsp;{eligible.length}</p>
      {#if hasArchived}
        <label class="staff-archived-toggle">
          <input type="checkbox" bind:checked={showArchived} />
          <span>Show archived</span>
        </label>
      {/if}
    </div>
  </div>

  <div class="staff-list">
    {#if eligible.length === 0}
      <p class="staff-empty">No employees for this month.</p>
    {:else if visibleEmployees.length === 0 && query.trim()}
      <div class="staff-empty staff-empty-action">
        <p>No search matches.</p>
        <button type="button" class="staff-clear-search" onclick={() => (query = '')}>
          Clear search
        </button>
      </div>
    {:else if visibleEmployees.length === 0}
      <p class="staff-empty">No active employees for this month.</p>
    {:else}
      {#each rows as row (row.employee.id)}
        <button
          type="button"
          class={`staff-row ${row.selected ? 'is-selected' : ''}`}
          aria-pressed={row.selected}
          onclick={() => {
            store.setSelectedEmployeeId(row.employee.id);
            onCloseMobile();
          }}
        >
          <span class="staff-row-text">
            <span class="staff-name">{row.employee.fullName}</span>
            <span class={`staff-status status-${row.status}`}>{STATUS_LABEL[row.status]}</span>
          </span>
          {#if row.status === 'saved'}
            <Check
              class={`staff-status-icon status-${row.status}`}
              size={17}
              strokeWidth={1.7}
              aria-hidden="true"
            />
          {:else}
            <Circle
              class={`staff-status-icon status-${row.status}`}
              size={17}
              strokeWidth={1.7}
              aria-hidden="true"
            />
          {/if}
        </button>
      {/each}
    {/if}
  </div>

  <div class="staff-foot">
    <button type="button" class="staff-add-btn" onclick={() => store.openEmployeeModal()}>
      <Plus size={18} strokeWidth={1.9} aria-hidden="true" />
      <span>Add employee</span>
    </button>
    <button
      type="button"
      class="staff-oneoff-btn"
      onclick={() => store.openEmployeeModal({ oneOff: true })}
    >
      New one-off payslip
    </button>
  </div>
</aside>

<style>
  button.staff-scrim {
    border: none;
    padding: 0;
  }
</style>

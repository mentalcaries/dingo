<script lang="ts">
  import Plus from '@lucide/svelte/icons/plus';
  import Search from '@lucide/svelte/icons/search';
  import { formatTTD } from '@/domain/money';
  import EmployeeDetailView from './EmployeeDetailView.svelte';
  import { currentMaxPeriod, payForPeriod } from './engine';
  import { store } from './store.svelte';

  let query = $state('');
  let showArchived = $state(false);

  const detailEmployee = $derived(
    store.employeeDetailId
      ? (store.employees.find((e) => e.id === store.employeeDetailId && !e.historyOnly) ?? null)
      : null,
  );

  $effect(() => {
    if (store.employeeDetailId && !detailEmployee) store.setEmployeeDetailId(null);
  });

  const allEmployees = $derived(store.employees.filter((e) => !e.historyOnly));

  const rows = $derived.by(() => {
    const list = allEmployees
      .filter((e) => showArchived || e.status === 'active')
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
        return a.fullName.localeCompare(b.fullName);
      });
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (e) =>
        e.fullName.toLowerCase().includes(q) ||
        e.employeeNumber.toLowerCase().includes(q) ||
        (e.jobTitle ?? '').toLowerCase().includes(q) ||
        (e.email ?? '').toLowerCase().includes(q),
    );
  });

  const hasQuery = $derived(query.trim().length > 0);
  const maxPeriod = currentMaxPeriod();
</script>

{#if detailEmployee}
  {#key detailEmployee.id}
    <EmployeeDetailView employee={detailEmployee} />
  {/key}
{:else}
  <main class="view-page">
    <div class="view-inner view-wide">
      <header class="view-head">
        <div>
          <h1 class="view-title">Employees</h1>
          <p class="view-subtitle">Staff register</p>
        </div>
        <div class="view-head-actions">
          <label class="search-field bordered">
            <Search size={17} strokeWidth={1.8} aria-hidden="true" />
            <input
              type="search"
              bind:value={query}
              placeholder="Search employees"
              aria-label="Search employees"
            />
          </label>
          <button type="button" class="btn-primary" onclick={() => store.openEmployeeModal()}>
            <Plus size={16} strokeWidth={2} aria-hidden="true" />
            <span>Add employee</span>
          </button>
        </div>
      </header>

      <div class="filter-row employees-filter-row">
        <label class="archived-toggle">
          <input type="checkbox" bind:checked={showArchived} />
          <span>Show archived</span>
        </label>
      </div>

      <div class="table-wrap">
        <table class="ledger-table employees-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Employee #</th>
              <th>Job Title</th>
              <th class="align-right">Base Salary</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {#each rows as employee (employee.id)}
              <tr
                class="employee-row"
                tabindex="0"
                role="button"
                aria-label={`Open ${employee.fullName}`}
                onclick={() => store.setEmployeeDetailId(employee.id)}
                onkeydown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    store.setEmployeeDetailId(employee.id);
                  }
                }}
              >
                <td>
                  <span class="table-primary">{employee.fullName}</span>
                  {#if employee.email}
                    <span class="table-secondary">{employee.email}</span>
                  {/if}
                </td>
                <td class="mono-like">{employee.employeeNumber}</td>
                <td>
                  {#if employee.jobTitle}
                    {employee.jobTitle}
                  {:else}
                    <span class="table-muted">—</span>
                  {/if}
                </td>
                <td class="align-right num">
                  {formatTTD(payForPeriod(employee, maxPeriod).baseSalaryCents)}
                </td>
                <td>
                  <span
                    class={`status-pill ${employee.status === 'active' ? 'is-active' : 'is-archived'}`}
                  >
                    {employee.status === 'active' ? 'Active' : 'Archived'}
                  </span>
                </td>
              </tr>
            {/each}
            {#if rows.length === 0}
              <tr>
                <td colspan="5" class="table-empty">
                  {#if hasQuery}
                    No employees match that search.
                  {:else if allEmployees.length === 0}
                    <div class="empty-list">
                      <p>No employees yet.</p>
                      <button
                        type="button"
                        class="btn-primary"
                        onclick={() => store.openEmployeeModal()}
                      >
                        <Plus size={16} strokeWidth={2} aria-hidden="true" />
                        <span>Add employee</span>
                      </button>
                    </div>
                  {:else}
                    <div class="empty-list">
                      <p>No active employees.</p>
                      <button type="button" class="add-link" onclick={() => (showArchived = true)}>
                        Show archived
                      </button>
                    </div>
                  {/if}
                </td>
              </tr>
            {/if}
          </tbody>
        </table>
      </div>
    </div>
  </main>
{/if}

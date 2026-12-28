<script lang="ts">
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import { formatTTD, monthHeading } from '@/domain/money';
  import type { PayslipSnapshot, Period } from '@/domain/types';
  import { projectionFromSnapshot, type PayslipProjection } from '@/paper/projection';
  import {
    currentMaxPeriod,
    eligibleEmployeesForPeriod,
    logoDataUrlFor,
  } from './engine';
  import PreviewModal from './PreviewModal.svelte';
  import { store } from './store.svelte';

  const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  interface RollupRow {
    month: number;
    savedLabel: string;
    incomplete: boolean;
    firstPendingId: string | null;
    monthSlips: PayslipSnapshot[];
    totals: {
      grossCents: number;
      nisCents: number;
      hsCents: number;
      payeCents: number;
      netCents: number;
    } | null;
  }

  const maxPeriod = currentMaxPeriod();

  let selectedYear = $state<number>(maxPeriod.year);
  let expandedMonth = $state<number | null>(null);
  let previewProjection = $state<PayslipProjection | null>(null);
  let exportingId = $state<string | null>(null);

  const years = $derived.by((): number[] => {
    const set = new Set<number>();
    for (const slip of store.payslips) {
      if (slip.taxYear <= maxPeriod.year) set.add(slip.taxYear);
    }
    set.add(maxPeriod.year);
    return Array.from(set).sort((a, b) => b - a);
  });

  const activeYear = $derived(
    years.includes(selectedYear) ? selectedYear : (years[0] ?? maxPeriod.year),
  );
  const maxMonth = $derived(activeYear === maxPeriod.year ? maxPeriod.month : 12);

  const yearSlips = $derived(
    store.payslips.filter((p) => p.taxYear === activeYear && p.month <= maxMonth),
  );

  const annual = $derived.by(() => {
    let grossCents = 0;
    let employeeNisCents = 0;
    let employerNisCents = 0;
    let hsCents = 0;
    let payeCents = 0;
    let netCents = 0;
    for (const slip of yearSlips) {
      grossCents += slip.result.grossCashCents;
      employeeNisCents += slip.result.nisEmployeeCents;
      employerNisCents += slip.result.nisEmployerCents;
      hsCents += slip.result.healthSurchargeCents;
      payeCents += slip.result.payeCents;
      netCents += slip.result.netPayCents;
    }
    return {
      grossCents,
      employeeNisCents,
      employerNisCents,
      nibttCents: employeeNisCents + employerNisCents,
      hsCents,
      payeCents,
      netCents,
    };
  });

  const rows = $derived.by((): RollupRow[] => {
    const list: RollupRow[] = [];
    for (let month = 1; month <= maxMonth; month += 1) {
      const period: Period = { year: activeYear, month };
      const eligible = eligibleEmployeesForPeriod(
        store.employees,
        store.payslips,
        store.drafts,
        period,
      );
      const monthSlips = yearSlips.filter((p) => p.month === month);
      if (eligible.length === 0 && monthSlips.length === 0) continue;
      const savedCount = eligible.filter((e) =>
        monthSlips.some((p) => p.employeeId === e.id),
      ).length;
      const savedLabel =
        eligible.length > 0 ? `${savedCount} of ${eligible.length} saved` : 'Saved';
      const incomplete = eligible.length > 0 && savedCount < eligible.length;
      const firstPending = incomplete
        ? eligible.find((e) => !monthSlips.some((p) => p.employeeId === e.id))
        : undefined;
      let totals: RollupRow['totals'] = null;
      if (monthSlips.length > 0) {
        let grossCents = 0;
        let nisCents = 0;
        let hsCents = 0;
        let payeCents = 0;
        let netCents = 0;
        for (const slip of monthSlips) {
          grossCents += slip.result.grossCashCents;
          nisCents += slip.result.nisEmployeeCents + slip.result.nisEmployerCents;
          hsCents += slip.result.healthSurchargeCents;
          payeCents += slip.result.payeCents;
          netCents += slip.result.netPayCents;
        }
        totals = { grossCents, nisCents, hsCents, payeCents, netCents };
      }
      list.push({
        month,
        savedLabel,
        incomplete,
        firstPendingId: firstPending?.id ?? null,
        monthSlips,
        totals,
      });
    }
    return list;
  });

  function projectionFor(slip: PayslipSnapshot): PayslipProjection {
    const plain = $state.snapshot(slip) as PayslipSnapshot;
    const logoId = plain.logoAssetId ?? plain.company.logoAssetId;
    return projectionFromSnapshot(plain, logoDataUrlFor(store.brandAssets, logoId));
  }

  async function exportSlip(slip: PayslipSnapshot) {
    exportingId = slip.id;
    try {
      const { exportPayslipPdf } = await import('@/pdf/render');
      const savedFile = await exportPayslipPdf(projectionFor(slip));
      if (savedFile.status === 'saved') store.showToast(`Saved ${savedFile.fileName}`);
      else if (savedFile.status === 'error') store.showToast(savedFile.message, 'error');
    } catch (err) {
      store.showToast(err instanceof Error ? err.message : 'Could not export PDF.', 'error');
    } finally {
      exportingId = null;
    }
  }

  function finishMonth(row: RollupRow) {
    store.setPeriod({ year: activeYear, month: row.month });
    if (row.firstPendingId) store.setSelectedEmployeeId(row.firstPendingId);
    store.setView('payslips');
  }

  function changeYear(next: number) {
    selectedYear = next;
    expandedMonth = null;
    previewProjection = null;
  }
</script>

<main class="view-page">
  <div class="view-inner view-wide summary-inner">
    <header class="view-head">
      <div>
        <h1 class="view-title">Payroll Summary</h1>
        <p class="view-subtitle">Saved payroll totals by year and month</p>
      </div>
    </header>

    <div class="filter-row summary-filter-row">
      <label class="summary-year-field">
        <span class="field-label">Year</span>
        <select
          class="filter-select"
          aria-label="Payroll summary year"
          value={activeYear}
          onchange={(e) => changeYear(Number(e.currentTarget.value))}
        >
          {#each years as year (year)}
            <option value={year}>{year}</option>
          {/each}
        </select>
      </label>
    </div>

    {#if yearSlips.length === 0}
      <div class="summary-empty" role="status">
        <p class="summary-empty-title">No saved payslips</p>
        <p class="muted-note">
          Save a payslip in Payslips to see monthly and annual totals for {activeYear}.
        </p>
      </div>
    {:else}
      <section class="summary-strip" aria-label={`Annual payroll totals for ${activeYear}`}>
        <div class="summary-strip-top">
          <h2 class="summary-strip-title">Annual totals · {activeYear}</h2>
          <span class="summary-strip-coverage">
            {rows.filter((row) => !row.incomplete).length} of {rows.length} months complete
          </span>
        </div>
        <div class="summary-strip-grid summary-totals-grid">
          <div>
            <span>Gross pay</span>
            <strong>{formatTTD(annual.grossCents)}</strong>
          </div>
          <div>
            <span>Employee NIS</span>
            <strong>{formatTTD(annual.employeeNisCents)}</strong>
          </div>
          <div>
            <span>Employer NIS</span>
            <strong>{formatTTD(annual.employerNisCents)}</strong>
          </div>
          <div>
            <span>NIBTT total</span>
            <strong>{formatTTD(annual.nibttCents)}</strong>
            <em class="summary-cell-note">Employee NIS + Employer NIS</em>
          </div>
          <div>
            <span>PAYE</span>
            <strong>{formatTTD(annual.payeCents)}</strong>
          </div>
          <div>
            <span>Health Surcharge</span>
            <strong>{formatTTD(annual.hsCents)}</strong>
          </div>
          <div>
            <span>IRD total</span>
            <strong>{formatTTD(annual.payeCents + annual.hsCents)}</strong>
            <em class="summary-cell-note">PAYE + Health Surcharge</em>
          </div>
          <div>
            <span>Net pay</span>
            <strong>{formatTTD(annual.netCents)}</strong>
          </div>
        </div>
        <p class="summary-caption">
          Calculated from saved payslips · excludes voided records and is not a record of payment.
        </p>
      </section>

      <section class="summary-rollup" aria-labelledby="monthly-rollup-title">
        <h2 id="monthly-rollup-title" class="detail-section-title">Month-by-month rollup</h2>
        {#if rows.length === 0}
          <p class="muted-note">No months to show for {activeYear}.</p>
        {:else}
          <div class="summary-table-wrap">
            <table class="monthly-rollup summary-table">
              <thead>
                <tr>
                  <th scope="col">Period</th>
                  <th scope="col">Saved</th>
                  <th scope="col" class="align-right">Gross</th>
                  <th scope="col" class="align-right" title="Employee and employer NIS">NIBTT</th>
                  <th scope="col" class="align-right">Health Surcharge</th>
                  <th scope="col" class="align-right">PAYE</th>
                  <th scope="col" class="align-right">Net Pay</th>
                </tr>
              </thead>
              <tbody>
                {#each rows.slice().reverse() as row (row.month)}
                  <tr class={expandedMonth === row.month ? 'is-expanded' : undefined}>
                    <td>
                      <button
                        type="button"
                        class="rollup-expand"
                        aria-expanded={expandedMonth === row.month}
                        aria-controls={`rollup-detail-${row.month}`}
                        onclick={() => {
                          expandedMonth = expandedMonth === row.month ? null : row.month;
                        }}
                      >
                        {#if expandedMonth === row.month}
                          <ChevronDown size={15} aria-hidden="true" />
                        {:else}
                          <ChevronRight size={15} aria-hidden="true" />
                        {/if}
                        <span>{monthHeading(activeYear, row.month)}</span>
                      </button>
                    </td>
                    <td>
                      <span class="rollup-saved-count">{row.savedLabel}</span>
                      {#if row.incomplete}
                        <button
                          type="button"
                          class="table-action is-green rollup-finish"
                          onclick={() => finishMonth(row)}
                        >
                          Finish {MONTH_NAMES[row.month - 1] ?? ''} payroll
                        </button>
                      {/if}
                    </td>
                    <td class="align-right num">
                      {row.totals ? formatTTD(row.totals.grossCents) : '—'}
                    </td>
                    <td
                      class="align-right num"
                      title={row.totals ? 'Employee and employer NIS' : undefined}
                    >
                      {row.totals ? formatTTD(row.totals.nisCents) : '—'}
                    </td>
                    <td class="align-right num">
                      {row.totals ? formatTTD(row.totals.hsCents) : '—'}
                    </td>
                    <td class="align-right num">
                      {row.totals ? formatTTD(row.totals.payeCents) : '—'}
                    </td>
                    <td class="align-right num">
                      {row.totals ? formatTTD(row.totals.netCents) : '—'}
                    </td>
                  </tr>
                  {#if expandedMonth === row.month}
                    <tr class="rollup-detail-row" id={`rollup-detail-${row.month}`}>
                      <td colspan={7}>
                        {#if row.monthSlips.length === 0}
                          <p class="rollup-detail-empty">
                            No saved payslips for {monthHeading(activeYear, row.month)}.
                          </p>
                        {:else}
                          <div class="rollup-slips">
                            {#each [...row.monthSlips].sort((a, b) =>
                              a.identity.fullName.localeCompare(b.identity.fullName)) as slip (slip.id)}
                              <div class="rollup-slip">
                                <div class="rollup-slip-meta">
                                  <strong>
                                    {slip.identity.fullName} · {slip.identity.employeeNumber}
                                  </strong>
                                  <span>
                                    {slip.issueRef} · Net pay {formatTTD(slip.result.netPayCents)}
                                  </span>
                                </div>
                                <div class="rollup-slip-actions">
                                  <button
                                    type="button"
                                    class="table-action"
                                    onclick={() => (previewProjection = projectionFor(slip))}
                                  >
                                    Preview
                                  </button>
                                  <button
                                    type="button"
                                    class="table-action"
                                    onclick={() => void exportSlip(slip)}
                                    disabled={exportingId === slip.id}
                                  >
                                    {exportingId === slip.id ? 'Exporting…' : 'Export PDF'}
                                  </button>
                                  <button
                                    type="button"
                                    class="table-action"
                                    onclick={() =>
                                      store.printProjectionNow(projectionFor(slip))}
                                  >
                                    Print
                                  </button>
                                </div>
                              </div>
                            {/each}
                          </div>
                        {/if}
                      </td>
                    </tr>
                  {/if}
                {/each}
              </tbody>
            </table>
          </div>
        {/if}
      </section>
    {/if}
  </div>

  {#if previewProjection}
    <PreviewModal projection={previewProjection} onClose={() => (previewProjection = null)} />
  {/if}
</main>

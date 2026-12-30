<script lang="ts">
  import { SvelteSet } from 'svelte/reactivity';
  import ActionIcon from '../ActionIcon.svelte';
  import PeriodStepper from './PeriodStepper.svelte';
  import ToggleSwitch from '../ToggleSwitch.svelte';
  import { isSupportedPeriod, nextPeriod } from '@/domain/calendar';
  import { formatTTD, monthHeading } from '@/domain/money';
  import type { Calculation } from '@/domain/types';
  import {
    exportBirReportPdf,
    printBirReportPdf,
    type BirReportData,
    type SuiteReportCompany,
  } from '@/pdf/suiteReports';
  import CurrencyInput from '../CurrencyInput.svelte';
  import DateInput from '../DateInput.svelte';
  import MonthRangePicker from '../MonthRangePicker.svelte';
  import { companyStore } from './companyStore.svelte';
  import { computeSuiteEmployeePayroll } from './payrollCalc';
  import { staffStore } from './staffStore.svelte';
  import type { SuiteStaffRow } from './types';

  type ActionBusy = 'print' | 'pdf' | null;
  type DetailGroup = {
    id: string;
    name: string;
    meta: string;
    lines: Array<{ label: string; value: string }>;
  };

  let busy = $state<ActionBusy>(null);
  let statusMessage = $state('');
  let errorMessage = $state('');

  const expanded = new SvelteSet<string>();
  const removable = $derived(staffStore.rows.some((row) => staffStore.canRemove(row)));
  const hasInvalidDates = $derived(Object.values(staffStore.invalidDates).some(
    (dates) => Boolean(dates.birth),
  ));
  const period = $derived(staffStore.period);
  const previousPeriod = $derived(nextPeriod(staffStore.period, -1));
  const followingPeriod = $derived(nextPeriod(staffStore.period, 1));
  const canGoPrevious = $derived(isSupportedPeriod(previousPeriod));
  const canGoNext = $derived(isSupportedPeriod(followingPeriod));

  const copySource = $derived(staffStore.copySourcePeriod);

  const computedRows = $derived.by<Array<{ row: SuiteStaffRow; result: Calculation | null; estimate: Calculation | null }>>(() =>
    staffStore.rows.map((row) => {
      const outcome = computeSuiteEmployeePayroll(row, staffStore.period);
      return { row, result: outcome.result, estimate: outcome.estimate };
    }),
  );

  const totals = $derived.by(() => {
    let healthSurchargeCents = 0;
    let payeCents = 0;
    for (const { result } of computedRows) {
      if (!result) continue;
      healthSurchargeCents += result.healthSurchargeCents;
      payeCents += result.payeCents;
    }
    return { healthSurchargeCents, payeCents, totalCents: healthSurchargeCents + payeCents };
  });

  const detailGroups = $derived.by<DetailGroup[]>(() => {
    const groups: DetailGroup[] = [];
    for (const { row, result } of computedRows) {
      if (!result) continue;
      const healthSurchargeCents = result.healthSurchargeCents;
      const payeCents = result.payeCents;
      if (healthSurchargeCents <= 0 && payeCents <= 0) continue;
      const metaParts: string[] = [];
      if (
        healthSurchargeCents > 0 &&
        result.healthSurchargeWeeks > 0 &&
        result.healthSurchargeWeeklyRateCents > 0
      ) {
        metaParts.push(
          `${result.healthSurchargeWeeks} ${result.healthSurchargeWeeks === 1 ? 'week' : 'weeks'} × ${formatTTD(result.healthSurchargeWeeklyRateCents)}`,
        );
      }
      const lines: DetailGroup['lines'] = [];
      if (healthSurchargeCents > 0) {
        lines.push({ label: 'Health Surcharge', value: formatTTD(healthSurchargeCents) });
      }
      if (payeCents > 0) lines.push({ label: 'PAYE', value: formatTTD(payeCents) });
      const rowTotal = healthSurchargeCents + payeCents;
      if (rowTotal > 0) lines.push({ label: 'Total', value: formatTTD(rowTotal) });
      groups.push({
        id: row.id,
        name: row.fullName.trim() || 'Employee',
        meta: metaParts.join(' · '),
        lines,
      });
    }
    return groups;
  });

  const viewRows = $derived.by(() =>
    computedRows.map(({ row, result, estimate }) => {
      const healthSurcharge = result?.healthSurchargeCents ?? 0;
      const paye = result?.payeCents ?? 0;
      const estimatedPaye = estimate?.payeCents ?? 0;
      return { row, healthSurcharge, paye, estimatedPaye, rowTotal: healthSurcharge + paye };
    }),
  );

  function clearActionNote() {
    if (statusMessage) statusMessage = '';
    if (errorMessage) errorMessage = '';
  }

  function patchRow(id: string, patch: Partial<SuiteStaffRow>) {
    staffStore.updateRow(id, patch);
    clearActionNote();
  }

  function removeRow(id: string) {
    expanded.delete(id);
    staffStore.removeRow(id);
    clearActionNote();
  }

  function updateGross(row: SuiteStaffRow, cents: number) {
    if (!row.payeTouched && !row.includePaye && row.grossSalaryCents === 0 && cents > 0) {
      patchRow(row.id, { grossSalaryCents: cents, includePaye: true, payeTouched: true });
      return;
    }
    patchRow(row.id, { grossSalaryCents: cents });
  }

  function addEmployee() {
    staffStore.addRow({ includePaye: true, select: false });
    clearActionNote();
  }

  function changePeriod(delta: 1 | -1) {
    const target = nextPeriod(staffStore.period, delta);
    if (!isSupportedPeriod(target)) return;
    staffStore.setPeriod(target);
    clearActionNote();
  }

  function reportCompany(): SuiteReportCompany {
    return {
      ...companyStore.company,
      logoDataUrl: companyStore.logoAsset?.dataUrl,
    };
  }

  function buildReportData(): BirReportData {
    const employees = computedRows.flatMap(({ row, result }) => {
      if (!result) return [];
      const healthSurchargeCents = result.healthSurchargeCents;
      const payeCents = result.payeCents;
      if (
        result.grossCashCents <= 0 &&
        healthSurchargeCents <= 0 &&
        payeCents <= 0
      ) {
        return [];
      }
      return [
        {
          fullName: row.fullName.trim() || 'Employee',
          grossSalaryCents: result.grossCashCents,
          healthSurchargeCents,
          payeCents,
          totalCents: healthSurchargeCents + payeCents,
        },
      ];
    });
    return {
      company: reportCompany(),
      year: staffStore.period.year,
      month: staffStore.period.month,
      employees,
      totals: {
        healthSurchargeCents: totals.healthSurchargeCents,
        payeCents: totals.payeCents,
        totalCents: totals.totalCents,
      },
    };
  }

  async function handlePrint() {
    if (busy) return;
    busy = 'print';
    statusMessage = '';
    errorMessage = '';
    try {
      const result = await printBirReportPdf(buildReportData());
      if (!result.ok) errorMessage = result.error;
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'Could not prepare PDF for printing.';
    } finally {
      busy = null;
    }
  }

  async function handleDownloadPdf() {
    if (busy) return;
    busy = 'pdf';
    statusMessage = '';
    errorMessage = '';
    try {
      const result = await exportBirReportPdf(buildReportData());
      if (result.status === 'saved') statusMessage = `Saved ${result.fileName}`;
      else if (result.status === 'error') errorMessage = result.message;
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'Could not export PDF.';
    } finally {
      busy = null;
    }
  }
</script>

<section class="suite-page">
  <header class="suite-head">
    <h1>Health Surcharge &amp; PAYE</h1>
    <PeriodStepper
      label={monthHeading(period.year, period.month)}
      prevDisabled={!canGoPrevious}
      nextDisabled={!canGoNext}
      onStep={changePeriod}
    />
  </header>

  <table class="suite-ledger-table staff-table bir-table">
    <thead>
      <tr>
        <th scope="col" class="col-name">Employee</th>
        <th scope="col" class="col-gross">Gross salary</th>
        <th scope="col" class="col-hs">Health Surcharge</th>
        <th scope="col" class="col-paye">PAYE</th>
        <th scope="col" class="col-total">Total</th>
        {#if removable}<th scope="col" class="col-remove"><span class="sr-only">Remove</span></th>{/if}
      </tr>
    </thead>
    {#each viewRows as { row, healthSurcharge, paye, estimatedPaye, rowTotal } (row.id)}
      <tbody class="staff-group">
        <tr class="staff-main">
          <td class="cell-name">
            <input
              class="text-input name-input"
              type="text"
              placeholder="Employee name"
              aria-label="Employee name"
              autocomplete="off"
              spellcheck="false"
              value={row.fullName}
              oninput={(event) => patchRow(row.id, { fullName: event.currentTarget.value })}
            />
          </td>
          <td class="cell-gross" data-label="Gross salary">
            <CurrencyInput
              valueCents={row.grossSalaryCents}
              onChange={(cents) => updateGross(row, cents)}
              ariaLabel="Gross salary"
            />
          </td>
          <td class="cell-calc" data-label="Health Surcharge">
            {healthSurcharge > 0 ? formatTTD(healthSurcharge) : '—'}
          </td>
          <td class="cell-calc" data-label="PAYE">
            {paye > 0 ? formatTTD(paye) : '—'}
          </td>
          <td class="cell-calc cell-total" data-label="Total">
            {rowTotal > 0 ? formatTTD(rowTotal) : '—'}
          </td>
          {#if removable}
            <td class="cell-remove">
              <button
                type="button"
                class="staff-remove"
                aria-label={`Remove ${row.fullName.trim() || 'employee'}`}
                onclick={() => removeRow(row.id)}
              >
                <ActionIcon name="close" />
              </button>
            </td>
          {/if}
        </tr>
        <tr class="staff-meta-row">
          <td colspan={removable ? 6 : 5} class="staff-meta-cell">
            <div class="staff-toolbar">
              <button
                type="button"
                class="staff-details-btn"
                aria-expanded={expanded.has(row.id)}
                onclick={() => expanded.has(row.id) ? expanded.delete(row.id) : expanded.add(row.id)}
              >
                <ActionIcon name="chevron-down" />Details
              </button>
              {#if estimatedPaye > 0}
                <span class="staff-paye-inline">
                  <span>Include PAYE</span>
                  <ToggleSwitch
                    checked={row.includePaye}
                    label={`Include PAYE for ${row.fullName.trim() || 'employee'}`}
                    onChange={(on) => patchRow(row.id, { includePaye: on, payeTouched: true })}
                  />
                </span>
              {/if}
            </div>
            {#if expanded.has(row.id)}
              <div class="staff-meta bir-meta">
                <div class="meta-field">
                  <label for={`dob-${row.id}`}>Date of birth</label>
                  <DateInput
                    id={`dob-${row.id}`}
                    value={row.dateOfBirth ?? ''}
                    ariaLabel="Date of birth"
                    invalid={Boolean(staffStore.invalidDates[row.id]?.birth)}
                    invalidText={staffStore.invalidDates[row.id]?.birth}
                    onValidityChange={(_, text) => staffStore.setDateError(row.id, 'birth', text)}
                    onChange={(iso) => patchRow(row.id, { dateOfBirth: iso })}
                  />
                </div>
                <div class="meta-field">
                  <label for={`worked-${row.id}`}>Dates worked</label>
                  <MonthRangePicker
                    id={`worked-${row.id}`}
                    year={period.year}
                    month={period.month}
                    startDate={row.startDate ?? ''}
                    endDate={row.endDate ?? ''}
                    onChange={(startDate, endDate) => patchRow(row.id, { startDate, endDate })}
                  />
                </div>
              </div>
            {/if}
            {#if staffStore.invalidDates[row.id]?.birth}
              <p class="staff-date-error" role="alert">Date of birth: enter a valid date in DD/MM/YYYY format.</p>
            {/if}
          </td>
        </tr>
      </tbody>
    {/each}
  </table>

  <div class="suite-table-actions">
    <button type="button" class="suite-add-btn" onclick={addEmployee}>
      <ActionIcon name="plus" />
      Add employee
    </button>
    {#if copySource}
      <button
        type="button"
        class="suite-link-btn"
        onclick={() => {
          staffStore.copyFromPeriod(copySource);
          clearActionNote();
        }}
      >
        Copy staff from {monthHeading(copySource.year, copySource.month)}
      </button>
    {/if}
  </div>

  {#if totals.totalCents > 0}
    <section class="suite-summary-band">
      <div class="suite-band-lines">
        {#if totals.healthSurchargeCents > 0}
          <div class="suite-band-line">
            <span>Health Surcharge</span>
            <span>{formatTTD(totals.healthSurchargeCents)}</span>
          </div>
        {/if}
        {#if totals.payeCents > 0}
          <div class="suite-band-line">
            <span>PAYE</span>
            <span>{formatTTD(totals.payeCents)}</span>
          </div>
        {/if}
      </div>
      <div class="suite-band-total">
        <span class="suite-band-total-label">Total BIR Remittance</span>
        <span class="suite-band-total-value">{formatTTD(totals.totalCents)}</span>
      </div>
    </section>
  {/if}

  {#if detailGroups.length > 0}
    <details class="suite-calc-details">
      <summary>Calculation details</summary>
      <div class="suite-calc-body">
        {#each detailGroups as group (group.id)}
          <section class="suite-calc-group">
            <h3>
              {group.name}
              {#if group.meta}<span class="suite-calc-meta"> · {group.meta}</span>{/if}
            </h3>
            {#each group.lines as line}
              <div class={['suite-calc-line', line.label === 'Total' && 'is-total']}>
                <span>{line.label}</span>
                <span class="suite-calc-value">{line.value}</span>
              </div>
            {/each}
          </section>
        {/each}
      </div>
    </details>
  {/if}

  {#if errorMessage || statusMessage}
    <p
      class={['suite-status', errorMessage && 'is-error']}
      role={errorMessage ? 'alert' : 'status'}
    >
      {errorMessage || statusMessage}
    </p>
  {/if}

  <div class="suite-actions">
    <button
      type="button"
      class="suite-btn-secondary"
      disabled={busy !== null || !staffStore.hasSalary || hasInvalidDates}
      onclick={handlePrint}
    >
      <ActionIcon name="print" />
      Print
    </button>
    <button
      type="button"
      class="suite-btn-primary"
      disabled={busy !== null || !staffStore.hasSalary || hasInvalidDates}
      onclick={handleDownloadPdf}
    >
      <ActionIcon name="download" />
      Download PDF
    </button>
  </div>
</section>

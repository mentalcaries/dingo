<script lang="ts">
  import { SvelteSet } from 'svelte/reactivity';
  import ActionIcon from '../ActionIcon.svelte';
  import PeriodStepper from './PeriodStepper.svelte';
  import { isSupportedPeriod, nextPeriod } from '@/domain/calendar';
  import { formatTTD, monthHeading } from '@/domain/money';
  import type { Calculation } from '@/domain/types';
  import {
    buildNibttCsv,
    nibttCsvFilename,
    validateNibttCsvRows,
    type NibttCsvPersonInput,
    type NibttCsvValidationIssue,
  } from '@/domain/nibttCsv';
  import { saveBinaryFile } from '@/platform/files';
  import {
    exportNisReportPdf,
    printNisReportPdf,
    type NisReportData,
    type SuiteReportCompany,
  } from '@/pdf/suiteReports';
  import CurrencyInput from '../CurrencyInput.svelte';
  import DateInput from '../DateInput.svelte';
  import MonthRangePicker from '../MonthRangePicker.svelte';
  import { companyStore } from './companyStore.svelte';
  import { computeSuiteEmployeePayroll } from './payrollCalc';
  import { staffStore } from './staffStore.svelte';
  import type { SuiteStaffRow } from './types';

  type CsvRowIssue = { field: NibttCsvValidationIssue['field']; message: string };
  type ActionBusy = 'csv' | 'print' | 'pdf' | null;
  type DetailGroup = {
    id: string;
    name: string;
    meta: string;
    lines: Array<{ label: string; value: string }>;
  };

  let csvErrors = $state<Record<string, CsvRowIssue[]>>({});
  let busy = $state<ActionBusy>(null);
  let statusMessage = $state('');
  let errorMessage = $state('');

  const expanded = new SvelteSet<string>();
  const removable = $derived(staffStore.rows.some((row) => staffStore.canRemove(row)));
  const hasInvalidDates = $derived(Object.values(staffStore.invalidDates).some(
    (dates) => Boolean(dates.birth || dates.employed),
  ));
  const period = $derived(staffStore.period);
  const previousPeriod = $derived(nextPeriod(staffStore.period, -1));
  const followingPeriod = $derived(nextPeriod(staffStore.period, 1));
  const canGoPrevious = $derived(isSupportedPeriod(previousPeriod));
  const canGoNext = $derived(isSupportedPeriod(followingPeriod));
  const companyName = $derived(companyStore.displayName || 'Dingo');

  const copySource = $derived(staffStore.copySourcePeriod);

  const computedRows = $derived.by<Array<{ row: SuiteStaffRow; result: Calculation | null }>>(() =>
    staffStore.rows.map((row) => ({
      row,
      result: computeSuiteEmployeePayroll(row, staffStore.period).result,
    })),
  );

  const totals = $derived.by(() => {
    let employeeCents = 0;
    let employerCents = 0;
    for (const { result } of computedRows) {
      if (!result) continue;
      employeeCents += result.nisEmployeeCents;
      employerCents += result.nisEmployerCents;
    }
    return { employeeCents, employerCents, totalCents: employeeCents + employerCents };
  });

  const detailGroups = $derived.by<DetailGroup[]>(() => {
    const groups: DetailGroup[] = [];
    for (const { row, result } of computedRows) {
      if (!result) continue;
      const employeeCents = result.nisEmployeeCents;
      const employerCents = result.nisEmployerCents;
      if (employeeCents <= 0 && employerCents <= 0) continue;
      const metaParts: string[] = [];
      if (result.earningsClass) metaParts.push(`Class ${result.earningsClass}`);
      if (result.contributionWeeks > 0) {
        metaParts.push(`${result.contributionWeeks} ${result.contributionWeeks === 1 ? 'week' : 'weeks'}`);
      }
      const lines: DetailGroup['lines'] = [];
      if (employeeCents > 0) lines.push({ label: 'Employee NIS', value: formatTTD(employeeCents) });
      if (employerCents > 0) {
        lines.push({ label: 'NIS employer contribution', value: formatTTD(employerCents) });
      }
      const rowTotal = employeeCents + employerCents;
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
    computedRows.map(({ row, result }) => {
      const errors = csvErrors[row.id] ?? [];
      return {
        row,
        errors,
        nisIssue: errors.some((issue) => issue.field === 'NationalInsuranceNumber'),
        nameIssue: errors.some((issue) => issue.field === 'FullName'),
        employeeNis: result?.nisEmployeeCents ?? 0,
        employerNis: result?.nisEmployerCents ?? 0,
      };
    }),
  );

  function clearRowIssue(id: string) {
    if (!csvErrors[id]) return;
    const rest = { ...csvErrors };
    delete rest[id];
    csvErrors = rest;
  }

  function clearActionNote() {
    if (statusMessage) statusMessage = '';
    if (errorMessage) errorMessage = '';
  }

  function patchRow(id: string, patch: Partial<SuiteStaffRow>) {
    staffStore.updateRow(id, patch);
    clearRowIssue(id);
    clearActionNote();
  }

  function pasteNis(event: ClipboardEvent & { currentTarget: HTMLInputElement }) {
    const text = event.clipboardData?.getData('text');
    if (!text) return;
    event.preventDefault();
    const input = event.currentTarget;
    const start = input.selectionStart ?? 0;
    const end = input.selectionEnd ?? start;
    const space = input.maxLength - input.value.length + end - start;
    input.setRangeText(text.replace(/\D/g, '').slice(0, space), start, end, 'end');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function removeRow(id: string) {
    expanded.delete(id);
    staffStore.removeRow(id);
    clearRowIssue(id);
    clearActionNote();
  }

  function addEmployee() {
    staffStore.addRow();
    clearActionNote();
  }

  function changePeriod(delta: 1 | -1) {
    const target = nextPeriod(staffStore.period, delta);
    if (!isSupportedPeriod(target)) return;
    staffStore.setPeriod(target);
    csvErrors = {};
    clearActionNote();
  }

  function reportCompany(): SuiteReportCompany {
    return {
      ...companyStore.company,
      logoDataUrl: companyStore.logoAsset?.dataUrl,
    };
  }

  function buildReportData(): NisReportData {
    const employees = computedRows.flatMap(({ row, result }) => {
      if (!result) return [];
      const nisEmployeeCents = result.nisEmployeeCents;
      const nisEmployerCents = result.nisEmployerCents;
      if (
        result.grossCashCents <= 0 &&
        nisEmployeeCents <= 0 &&
        nisEmployerCents <= 0
      ) {
        return [];
      }
      return [
        {
          fullName: row.fullName.trim() || 'Employee',
          grossSalaryCents: result.grossCashCents,
          nisEmployeeCents,
          nisEmployerCents,
          totalCents: nisEmployeeCents + nisEmployerCents,
        },
      ];
    });
    return {
      company: reportCompany(),
      year: staffStore.period.year,
      month: staffStore.period.month,
      employees,
      totals: {
        employeeCents: totals.employeeCents,
        employerCents: totals.employerCents,
        totalCents: totals.totalCents,
      },
    };
  }

  async function handleExportCsv() {
    if (busy) return;
    statusMessage = '';
    errorMessage = '';

    const inputs: NibttCsvPersonInput[] = computedRows.map(({ row, result }) => ({
      nisNumber: row.nisNumber ?? '',
      fullName: row.fullName,
      dateOfBirth: row.dateOfBirth || undefined,
      dateEmployed: row.dateEmployed || undefined,
      salaryForPeriodCents: result?.nisInsurableEarningsCents ?? row.grossSalaryCents,
      nis: { weeks: result?.weeks ?? [] },
    }));

    const issues = validateNibttCsvRows(inputs);
    if (issues.length > 0) {
      const nextErrors: Record<string, CsvRowIssue[]> = {};
      let globalMessage = '';
      for (const issue of issues) {
        if (issue.rowIndex < 0) {
          globalMessage ||= issue.message;
          continue;
        }
        const target = computedRows[issue.rowIndex];
        if (!target) continue;
        (nextErrors[target.row.id] ??= []).push({ field: issue.field, message: issue.message });
      }
      csvErrors = nextErrors;
      errorMessage =
        Object.keys(nextErrors).length > 0
          ? 'Fix the highlighted rows before exporting CSV.'
          : globalMessage || 'Fix the highlighted rows before exporting CSV.';
      return;
    }
    csvErrors = {};

    busy = 'csv';
    try {
      const csv = buildNibttCsv(inputs);
      const saved = await saveBinaryFile({
        suggestedName: nibttCsvFilename(companyName, staffStore.period.year, staffStore.period.month),
        data: new TextEncoder().encode(csv),
        mimeType: 'text/csv',
        filters: [{ name: 'CSV', extensions: ['csv'] }],
        title: 'Export CSV',
      });
      if (saved.status === 'saved') statusMessage = `Saved ${saved.fileName}`;
      else if (saved.status === 'error') errorMessage = saved.message;
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'Could not export CSV.';
    } finally {
      busy = null;
    }
  }

  async function handlePrint() {
    if (busy) return;
    busy = 'print';
    statusMessage = '';
    errorMessage = '';
    try {
      const result = await printNisReportPdf(buildReportData());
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
      const result = await exportNisReportPdf(buildReportData());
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
    <h1>NIS Payments</h1>
    <PeriodStepper
      label={monthHeading(period.year, period.month)}
      prevDisabled={!canGoPrevious}
      nextDisabled={!canGoNext}
      onStep={changePeriod}
    />
  </header>

  <table class="suite-ledger-table staff-table nis-table">
    <thead>
      <tr>
        <th scope="col" class="col-name">Employee</th>
        <th scope="col" class="col-gross">Gross salary</th>
        <th scope="col" class="col-emp">Employee NIS</th>
        <th scope="col" class="col-er">NIS employer contribution</th>
        {#if removable}<th scope="col" class="col-remove"><span class="sr-only">Remove</span></th>{/if}
      </tr>
    </thead>
    {#each viewRows as { row, errors, nisIssue, nameIssue, employeeNis, employerNis } (row.id)}
      <tbody class="staff-group">
        <tr class="staff-main">
          <td class="cell-name">
            <input
              class={['text-input name-input', nameIssue && 'is-invalid']}
              aria-invalid={nameIssue}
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
              onChange={(cents) => patchRow(row.id, { grossSalaryCents: cents })}
              ariaLabel="Gross salary"
            />
          </td>
          <td class="cell-calc" data-label="Employee NIS">
            {employeeNis > 0 ? formatTTD(employeeNis) : '—'}
          </td>
          <td class="cell-calc cell-er" data-label="NIS employer contribution">
            {employerNis > 0 ? formatTTD(employerNis) : '—'}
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
          <td colspan={removable ? 5 : 4} class="staff-meta-cell">
            <div class="staff-toolbar">
              <div class="staff-nis-inline">
                <label for={`nis-${row.id}`}>NIS #</label>
                <input
                  id={`nis-${row.id}`}
                  class={['text-input meta-input', nisIssue && 'is-invalid']}
                  type="text"
                  placeholder="9-digit NIS #"
                  maxlength="9"
                  inputmode="numeric"
                  autocomplete="off"
                  spellcheck="false"
                  aria-invalid={nisIssue}
                  value={row.nisNumber ?? ''}
                  onpaste={pasteNis}
                  oninput={(event) => {
                    const input = event.currentTarget;
                    input.value = input.value.replace(/\D/g, '');
                    patchRow(row.id, { nisNumber: input.value });
                  }}
                />
              </div>
              <button
                type="button"
                class="staff-details-btn"
                aria-expanded={expanded.has(row.id)}
                onclick={() => expanded.has(row.id) ? expanded.delete(row.id) : expanded.add(row.id)}
              >
                <ActionIcon name="chevron-down" />Details
              </button>
            </div>
            {#if expanded.has(row.id)}
              <div class="staff-meta nis-meta">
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
                  <label for={`employed-${row.id}`}>Date employed</label>
                  <DateInput
                    id={`employed-${row.id}`}
                    value={row.dateEmployed ?? ''}
                    ariaLabel="Date employed"
                    invalid={Boolean(staffStore.invalidDates[row.id]?.employed)}
                    invalidText={staffStore.invalidDates[row.id]?.employed}
                    onValidityChange={(_, text) => staffStore.setDateError(row.id, 'employed', text)}
                    onChange={(iso) => patchRow(row.id, { dateEmployed: iso })}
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
            {#if staffStore.invalidDates[row.id]?.birth || staffStore.invalidDates[row.id]?.employed}
              <p class="staff-date-error" role="alert">
                {staffStore.invalidDates[row.id]?.birth ? 'Date of birth' : 'Date employed'}: enter a valid date in DD/MM/YYYY format.
              </p>
            {/if}
            {#if errors.length > 0}
              <p class="staff-row-error" role="alert">
                {errors.map((issue) => issue.message).join(' · ')}
              </p>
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
          csvErrors = {};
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
        {#if totals.employeeCents > 0}
          <div class="suite-band-line">
            <span>Employee NIS</span>
            <span>{formatTTD(totals.employeeCents)}</span>
          </div>
        {/if}
        {#if totals.employerCents > 0}
          <div class="suite-band-line">
            <span>NIS employer contribution</span>
            <span>{formatTTD(totals.employerCents)}</span>
          </div>
        {/if}
      </div>
      <div class="suite-band-total">
        <span class="suite-band-total-label">Total NIBTT Remittance</span>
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
      onclick={handleExportCsv}
    >
      <ActionIcon name="csv" />
      Export CSV
    </button>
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

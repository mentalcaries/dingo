<script lang="ts">
  import ActionIcon from '../ActionIcon.svelte';
  import PeriodStepper from './PeriodStepper.svelte';
  import {
    SUPPORTED_END,
    SUPPORTED_START,
    currentPeriodInPortOfSpain,
  } from '@/domain/calendar';
  import { estimateAnnualIncomeTax } from '@/domain/incomeTax';
  import { findNisClassRowByMonthly, getRateTableForPeriod } from '@/domain/rates/schedules';
  import { formatTTD } from '@/domain/money';
  import { exportIncomeTaxReportPdf, printIncomeTaxReportPdf } from '@/pdf/suiteReports';
  import CurrencyInput from '../CurrencyInput.svelte';
  import { companyStore } from './companyStore.svelte';

  const MIN_TAX_YEAR = SUPPORTED_START.year;
  const MAX_TAX_YEAR = SUPPORTED_END.year;
  const currentYear = currentPeriodInPortOfSpain().year;

  let taxYear = $state(Math.min(MAX_TAX_YEAR, Math.max(MIN_TAX_YEAR, currentYear)));
  let annualGrossCents = $state(0);
  let manualNisCents = $state(0);
  let estimateFromSalary = $state(false);
  const annualEmployeeNisCents = $derived(estimateFromSalary ? estimatedNisCents() : manualNisCents);
  let busy = $state(false);
  let status = $state<{ kind: 'error' | 'note'; message: string } | null>(null);

  const prevDisabled = $derived(taxYear <= MIN_TAX_YEAR);
  const nextDisabled = $derived(taxYear >= MAX_TAX_YEAR);
  const estimate = $derived(
    estimateAnnualIncomeTax({
      taxYear,
      annualGrossCents,
      annualEmployeeNisCents,
    }),
  );
  const brackets = $derived(
    estimate.brackets.filter((bracket) => bracket.taxCents > 0 && bracket.taxableCents > 0),
  );

  function estimatedNisCents() {
    const rates = getRateTableForPeriod(taxYear, 1);
    if (!rates || annualGrossCents <= 0) return 0;
    const row = findNisClassRowByMonthly(rates.classes, Math.round(annualGrossCents / 12));
    return (row?.employeeWeeklyCents ?? 0) * 52;
  }

  function stepYear(delta: -1 | 1) {
    const next = taxYear + delta;
    if (next < MIN_TAX_YEAR || next > MAX_TAX_YEAR) return;
    taxYear = next;
    status = null;
  }

  function reportData() {
    return {
      company: { ...companyStore.company, logoDataUrl: companyStore.logoAsset?.dataUrl },
      taxYear,
      annualGrossCents,
      annualEmployeeNisCents,
      personalAllowanceCents: estimate.personalAllowanceCents,
      deductibleNisCents: estimate.deductibleNisCents,
      chargeableIncomeCents: estimate.chargeableIncomeCents,
      annualTaxCents: estimate.annualTaxCents,
      monthlyEquivalentCents: estimate.monthlyEquivalentCents,
      brackets: estimate.brackets,
    };
  }

  async function handlePrint() {
    if (busy || annualGrossCents <= 0) return;
    busy = true;
    status = null;
    try {
      const result = await printIncomeTaxReportPdf(reportData());
      if (!result.ok) status = { kind: 'error', message: result.error };
    } catch (err) {
      status = {
        kind: 'error',
        message: err instanceof Error ? err.message : 'Could not print report.',
      };
    } finally {
      busy = false;
    }
  }

  async function handleDownload() {
    if (busy || annualGrossCents <= 0) return;
    busy = true;
    status = null;
    try {
      const result = await exportIncomeTaxReportPdf(reportData());
      if (result.status === 'error') {
        status = { kind: 'error', message: result.message };
      } else if (result.status === 'saved') {
        status = { kind: 'note', message: `Saved ${result.fileName}` };
      }
    } catch (err) {
      status = {
        kind: 'error',
        message: err instanceof Error ? err.message : 'Could not export PDF.',
      };
    } finally {
      busy = false;
    }
  }
</script>

<div class="suite-page">
  <header class="suite-head">
    <h1>Income Tax</h1>
    <PeriodStepper unit="tax year" label={String(taxYear)} {prevDisabled} {nextDisabled} onStep={stepYear} />
  </header>

  <div class="suite-form-stack">
    <div class="suite-field">
      <label class="field-label" for="annual-gross">Annual gross income</label>
      <CurrencyInput
        id="annual-gross"
        valueCents={annualGrossCents}
        onChange={(cents) => {
          annualGrossCents = cents;
          status = null;
        }}
        ariaLabel="Annual gross income"
        size="gross"
      />
    </div>

    <div class="suite-field">
      <div class="suite-field-head">
        <label class="field-label" for="annual-nis">Annual NIS contributions</label>
        <button
          type="button"
          class="suite-link-btn"
          disabled={annualGrossCents <= 0}
          onclick={() => {
            estimateFromSalary = true;
            status = null;
          }}
        >
          Estimate from salary
        </button>
      </div>
      <CurrencyInput
        id="annual-nis"
        valueCents={annualEmployeeNisCents}
        onChange={(cents) => {
          estimateFromSalary = false;
          manualNisCents = cents;
          status = null;
        }}
        ariaLabel="Annual NIS contributions"
        size="gross"
      />
    </div>
  </div>

  {#if annualGrossCents > 0}
    <section class="suite-results-section">
      <table class="suite-ledger-table">
        <tbody>
          {#if estimate.personalAllowanceCents > 0}
            <tr class="is-muted">
              <td>Personal allowance</td>
              <td>{formatTTD(estimate.personalAllowanceCents)}</td>
            </tr>
          {/if}
          {#if estimate.deductibleNisCents > 0}
            <tr class="is-muted">
              <td>NIS relief (70%)</td>
              <td>{formatTTD(estimate.deductibleNisCents)}</td>
            </tr>
          {/if}
          {#if estimate.chargeableIncomeCents > 0}
            <tr class="is-strong">
              <td>Chargeable income</td>
              <td>{formatTTD(estimate.chargeableIncomeCents)}</td>
            </tr>
          {/if}
        </tbody>
      </table>

      {#if brackets.length > 0}
        <p class="suite-section-kicker" style="margin-top: 22px;">Tax brackets</p>
        <table class="suite-ledger-table">
          <tbody>
            {#each brackets as bracket (bracket.label)}
              <tr>
                <td>
                  {bracket.label}
                  <span class="bracket-base">on {formatTTD(bracket.taxableCents)}</span>
                </td>
                <td>{formatTTD(bracket.taxCents)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      {/if}

      {#if estimate.annualTaxCents > 0}
        <div class="suite-summary-band">
          <div class="suite-band-total">
            <span class="suite-band-total-label">Annual Tax</span>
            <span class="suite-band-total-value">{formatTTD(estimate.annualTaxCents)}</span>
          </div>
          {#if estimate.monthlyEquivalentCents > 0}
            <p class="suite-band-note">
              <span>Monthly equivalent</span>
              <span>{formatTTD(estimate.monthlyEquivalentCents)}</span>
            </p>
          {/if}
        </div>
      {:else}
        <div class="suite-summary-band is-neutral">
          <div class="suite-band-total">
            <span class="suite-band-total-label">Annual Tax</span>
            <span class="suite-band-total-value">{formatTTD(0)}</span>
          </div>
          <p class="suite-band-note">
            <span>Within the {formatTTD(estimate.personalAllowanceCents)} personal allowance — no income tax payable.</span>
          </p>
        </div>
      {/if}

      <details class="suite-calc-details">
        <summary>Calculation details</summary>
        <div class="suite-calc-body">
          <div class="suite-calc-group">
            {#if estimate.personalAllowanceCents > 0}
              <div class="suite-calc-line">
                <span>Personal allowance</span>
                <span class="suite-calc-value">{formatTTD(estimate.personalAllowanceCents)}</span>
              </div>
            {/if}
            {#if estimate.deductibleNisCents > 0}
              <div class="suite-calc-line">
                <span>NIS relief (70%)</span>
                <span class="suite-calc-value">{formatTTD(estimate.deductibleNisCents)}</span>
              </div>
            {/if}
            {#if estimate.chargeableIncomeCents > 0}
              <div class="suite-calc-line is-total">
                <span>Chargeable income</span>
                <span class="suite-calc-value">{formatTTD(estimate.chargeableIncomeCents)}</span>
              </div>
            {/if}
          </div>
          {#if brackets.length > 0 || estimate.annualTaxCents > 0}
            <div class="suite-calc-group">
              {#each brackets as bracket (bracket.label)}
                <div class="suite-calc-line">
                  <span>{bracket.label} on {formatTTD(bracket.taxableCents)}</span>
                  <span class="suite-calc-value">{formatTTD(bracket.taxCents)}</span>
                </div>
              {/each}
              {#if estimate.annualTaxCents > 0}
                <div class="suite-calc-line is-total">
                  <span>Annual Tax</span>
                  <span class="suite-calc-value">{formatTTD(estimate.annualTaxCents)}</span>
                </div>
              {/if}
              {#if estimate.monthlyEquivalentCents > 0}
                <div class="suite-calc-line">
                  <span>Monthly equivalent</span>
                  <span class="suite-calc-value">{formatTTD(estimate.monthlyEquivalentCents)}</span>
                </div>
              {/if}
            </div>
          {/if}
        </div>
      </details>
    </section>
  {/if}

  {#if status}
    <p
      class={['suite-status', status.kind === 'error' && 'is-error']}
      role={status.kind === 'error' ? 'alert' : 'status'}
    >
      {status.message}
    </p>
  {/if}

  <div class="suite-actions">
    <button
      type="button"
      class="suite-btn-secondary"
      onclick={() => void handlePrint()}
      disabled={busy || annualGrossCents <= 0}
      aria-busy={busy}
    >
      <ActionIcon name="print" />
      <span>Print</span>
    </button>
    <button
      type="button"
      class="suite-btn-primary"
      onclick={() => void handleDownload()}
      disabled={busy || annualGrossCents <= 0}
      aria-busy={busy}
    >
      <ActionIcon name="download" />
      <span>Download PDF</span>
    </button>
  </div>
</div>

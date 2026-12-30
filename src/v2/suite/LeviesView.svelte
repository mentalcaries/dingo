<script lang="ts">
  import ActionIcon from '../ActionIcon.svelte';
  import PeriodStepper from './PeriodStepper.svelte';
  import {
    calculateQuarterlyTaxes,
    nextQuarter,
    parseFormationMonth,
    quarterLabel,
    type Quarter,
  } from '@/domain/levies';
  import { formatTTD } from '@/domain/money';
  import { exportLeviesReportPdf, printLeviesReportPdf } from '@/pdf/suiteReports';
  import CurrencyInput from '../CurrencyInput.svelte';
  import ToggleSwitch from '../ToggleSwitch.svelte';
  import { companyStore } from './companyStore.svelte';

  let { year = $bindable(), quarter = $bindable() }: { year: number; quarter: Quarter } = $props();
  let grossReceiptsCents = $state(0);
  let netProfitCents = $state(0);
  let postAnniversaryTouched = $state(false);
  let postAnniversaryInputCents = $state(0);
  let registeredWithinThreeYears = $state(false);
  let underTurnoverThreshold = $state(false);
  let busy = $state(false);
  let status = $state<{ kind: 'error' | 'note'; message: string } | null>(null);

  const periodLabel = $derived(quarterLabel(year, quarter));
  const formationMonth = $derived(companyStore.company.formationMonth);
  const hasFormationMonth = $derived(parseFormationMonth(formationMonth) !== null);
  const taxes = $derived(
    calculateQuarterlyTaxes({
      year,
      quarter,
      grossReceiptsCents,
      netProfitCents,
      formationMonth,
      postAnniversaryReceiptsCents: postAnniversaryTouched ? postAnniversaryInputCents : undefined,
      registeredWithinThreeYears,
      underTurnoverThreshold,
    }),
  );
  const hasInput = $derived(grossReceiptsCents > 0 || netProfitCents > 0);
  const postAnniversaryDisplayCents = $derived(
    postAnniversaryTouched ? postAnniversaryInputCents : grossReceiptsCents,
  );

  function stepQuarter(delta: -1 | 1) {
    const next = nextQuarter(year, quarter, delta);
    year = next.year;
    quarter = next.quarter;
    postAnniversaryTouched = false;
    postAnniversaryInputCents = 0;
    status = null;
  }

  function reportData() {
    return {
      company: { ...companyStore.company, logoDataUrl: companyStore.logoAsset?.dataUrl },
      year,
      quarter,
      grossReceiptsCents,
      netProfitCents,
      registeredWithinThreeYears: taxes.threeYearStatus === 'exempt',
      corporationTaxCents: taxes.corporationTaxCents,
      businessLevyCents: taxes.businessLevyCents,
      greenFundLevyCents: taxes.greenFundLevyCents,
      totalCents: taxes.totalCents,
      lines: taxes.lines,
    };
  }

  async function handlePrint() {
    if (busy || taxes.totalCents <= 0) return;
    busy = true;
    status = null;
    try {
      const result = await printLeviesReportPdf(reportData());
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
    if (busy || taxes.totalCents <= 0) return;
    busy = true;
    status = null;
    try {
      const result = await exportLeviesReportPdf(reportData());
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
    <h1>Quarterly Taxes</h1>
    <PeriodStepper unit="quarter" label={periodLabel} onStep={stepQuarter} />
  </header>

  <div class="suite-form-stack">
    <div class="suite-field">
      <label class="field-label" for="levy-receipts">Quarterly revenue</label>
      <CurrencyInput
        id="levy-receipts"
        valueCents={grossReceiptsCents}
        onChange={(cents) => {
          grossReceiptsCents = cents;
          status = null;
        }}
        ariaLabel="Quarterly revenue"
        size="gross"
      />
    </div>

    <div class="suite-field">
      <label class="field-label" for="levy-profit">
        Quarterly net profit <span class="field-optional">(optional)</span>
      </label>
      <CurrencyInput
        id="levy-profit"
        valueCents={netProfitCents}
        onChange={(cents) => {
          netProfitCents = cents;
          status = null;
        }}
        ariaLabel="Quarterly net profit"
        size="gross"
      />
    </div>

    {#if taxes.threeYearStatus === 'partial' && grossReceiptsCents > 0 && taxes.anniversaryLabel}
      <div class="suite-field">
        <label class="field-label" for="levy-post-anniversary">
          Revenue from {taxes.anniversaryLabel} onward
        </label>
        <CurrencyInput
          id="levy-post-anniversary"
          valueCents={postAnniversaryDisplayCents}
          onChange={(cents) => {
            postAnniversaryTouched = true;
            postAnniversaryInputCents = cents;
            status = null;
          }}
          ariaLabel={`Revenue from ${taxes.anniversaryLabel} onward`}
          size="gross"
        />
      </div>
    {/if}

    {#if !hasFormationMonth}
      <div
        class="suite-inline-toggle"
        {@attach (node) => {
          const btn = node.querySelector('button');
          if (btn) btn.id = 'levy-registered';
        }}
      >
        <label for="levy-registered">Company under 3 years old</label>
        <ToggleSwitch
          checked={registeredWithinThreeYears}
          label="Company under 3 years old"
          onChange={(next) => {
            registeredWithinThreeYears = next;
            status = null;
          }}
        />
      </div>
    {/if}

    {#if taxes.threeYearStatus !== 'exempt'}
      <div
        class="suite-inline-toggle"
        {@attach (node) => {
          const btn = node.querySelector('button');
          if (btn) btn.id = 'levy-threshold';
        }}
      >
        <label for="levy-threshold">Annual revenue under TT$ 360,000</label>
        <ToggleSwitch
          checked={underTurnoverThreshold}
          label="Annual revenue under TT$ 360,000"
          onChange={(next) => {
            underTurnoverThreshold = next;
            status = null;
          }}
        />
      </div>
    {/if}
  </div>

  {#if hasInput && taxes.totalCents > 0}
    <section class="suite-results-section">
      {#if taxes.lines.length > 0}
        <p class="suite-section-kicker">Quarterly taxes</p>
        <table class="suite-ledger-table">
          <tbody>
            {#each taxes.lines as line (line.label)}
              <tr>
                <td>{line.label}</td>
                <td>{formatTTD(line.amountCents)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      {/if}

      <div class="suite-summary-band">
        <div class="suite-band-total">
          <span class="suite-band-total-label">Total Quarterly Taxes</span>
          <span class="suite-band-total-value">{formatTTD(taxes.totalCents)}</span>
        </div>
      </div>

      <details class="suite-calc-details">
        <summary>Calculation details</summary>
        <div class="suite-calc-body">
          <div class="suite-calc-group">
            {#if taxes.greenFundLevyCents > 0}
              <div class="suite-calc-line">
                <span>Green Fund Levy ({formatTTD(grossReceiptsCents)} × 0.3%)</span>
                <span class="suite-calc-value">{formatTTD(taxes.greenFundLevyCents)}</span>
              </div>
            {/if}
            {#if taxes.corporationTaxCents > 0}
              <div class="suite-calc-line">
                <span>Corporation Tax ({formatTTD(netProfitCents)} × 30%)</span>
                <span class="suite-calc-value">{formatTTD(taxes.corporationTaxCents)}</span>
              </div>
            {/if}
            {#if taxes.businessLevyGrossCents > 0}
              <div class="suite-calc-line">
                <span>Business Levy ({formatTTD(taxes.businessLevyBaseCents)} × 0.6%)</span>
                <span class="suite-calc-value">{formatTTD(taxes.businessLevyGrossCents)}</span>
              </div>
              {#if taxes.businessLevyCreditCents > 0}
                <div class="suite-calc-line">
                  <span>Corporation Tax credit</span>
                  <span class="suite-calc-value">−{formatTTD(taxes.businessLevyCreditCents)}</span>
                </div>
              {/if}
              {#if taxes.businessLevyCreditCents > 0 && taxes.businessLevyCents > 0}
                <div class="suite-calc-line">
                  <span>Business Levy balance</span>
                  <span class="suite-calc-value">{formatTTD(taxes.businessLevyCents)}</span>
                </div>
              {/if}
            {/if}
            <div class="suite-calc-line is-total">
              <span>Total Quarterly Taxes</span>
              <span class="suite-calc-value">{formatTTD(taxes.totalCents)}</span>
            </div>
          </div>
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
      disabled={busy || taxes.totalCents <= 0}
      aria-busy={busy}
    >
      <ActionIcon name="print" />
      <span>Print</span>
    </button>
    <button
      type="button"
      class="suite-btn-primary"
      onclick={() => void handleDownload()}
      disabled={busy || taxes.totalCents <= 0}
      aria-busy={busy}
    >
      <ActionIcon name="download" />
      <span>Download PDF</span>
    </button>
  </div>
</div>

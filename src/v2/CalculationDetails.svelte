<script lang="ts">
  import type { Calculation } from '@/domain/types';
  import { buildCalculationBreakdown, type BreakdownLine } from './breakdown';

  let {
    result,
    estimated = false,
    payeExcluded = false,
  }: {
    result: Calculation;
    estimated?: boolean;
    payeExcluded?: boolean;
  } = $props();

  const breakdown = $derived(buildCalculationBreakdown(result, { estimated, payeExcluded }));
</script>

{#snippet rows(lines: BreakdownLine[])}
  {#each lines as line}
    <div class={['calc-line', line.strong && 'calc-result']}>
      <span>{line.label}</span>
      <span class="calc-line-value">{line.value}</span>
    </div>
  {/each}
{/snippet}

{#if breakdown}
  <details class="ledger-pad calc-details">
    <summary class="calc-details-summary">Calculation details</summary>
    <div class="calc-body">
      {#if breakdown.meta.length > 0}
        <div class="calc-meta">
          {@render rows(breakdown.meta)}
        </div>
      {/if}
      {#each breakdown.sections as section (section.heading)}
        <section class="calc-section">
          <h3 class="calc-heading">{section.heading}</h3>
          {@render rows(section.lines)}
        </section>
      {/each}
    </div>
  </details>
{/if}

<style>
  .calc-details {
    margin-top: 14px;
    color: var(--muted);
    font-size: 13.5px;
    line-height: 20px;
    font-variant-numeric: tabular-nums;
  }

  .calc-details-summary {
    cursor: pointer;
    display: list-item;
    list-style-position: inside;
    padding: 10px 0;
    width: fit-content;
    max-width: 100%;
    font-weight: 500;
    user-select: none;
  }

  .calc-details-summary:hover {
    color: var(--green);
  }

  .calc-details-summary:focus-visible {
    outline: 2px solid var(--green);
    outline-offset: 2px;
    border-radius: 2px;
  }

  .calc-body {
    padding: 4px 0;
  }

  .calc-meta {
    padding-bottom: 8px;
  }

  .calc-section {
    padding: 12px 0;
    border-top: 1px solid var(--hairline);
  }

  .calc-section:last-child {
    padding-bottom: 4px;
  }

  .calc-heading {
    margin: 0 0 6px;
    color: var(--ink);
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.08em;
    line-height: 1.3;
    text-transform: uppercase;
  }

  .calc-line {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 14px;
    padding: 4px 0;
  }

  .calc-line > span:first-child {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .calc-line-value {
    flex: 0 0 auto;
    color: var(--ink);
    font-weight: 500;
    text-align: right;
    white-space: nowrap;
  }

  .calc-result,
  .calc-result .calc-line-value {
    color: var(--ink);
    font-weight: 700;
  }

  @media (max-width: 760px) {
    .calc-line {
      gap: 10px;
    }
  }
</style>

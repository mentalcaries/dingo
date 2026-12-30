<script lang="ts">
  import ActionIcon from '../ActionIcon.svelte';

  let {
    label, unit = 'month', onStep, prevDisabled = false, nextDisabled = false, onCurrent,
  }: {
    label: string;
    unit?: 'month' | 'quarter' | 'tax year';
    onStep: (direction: -1 | 1) => void;
    prevDisabled?: boolean;
    nextDisabled?: boolean;
    onCurrent?: () => void;
  } = $props();
</script>

<div class="period-stepper" role="group" aria-label={unit === 'month' ? 'Pay period' : unit}>
  <button type="button" aria-label={`Previous ${unit}`} disabled={prevDisabled} onclick={() => onStep(-1)}>
    <ActionIcon name="chevron-left" />
  </button>
  <span class={unit === 'tax year' ? 'year' : undefined} aria-live="polite">{label}</span>
  <button type="button" aria-label={`Next ${unit}`} disabled={nextDisabled} onclick={() => onStep(1)}>
    <ActionIcon name="chevron-right" />
  </button>
  {#if onCurrent}
    <button type="button" class="current" onclick={onCurrent}>{unit === 'month' ? 'This month' : 'Current'}</button>
  {/if}
</div>

<style>
  .period-stepper {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    font-size: 16px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  span { min-width: 8.5em; text-align: center; }
  .year { min-width: 4.5em; }
  button {
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    border: 1px solid var(--hairline);
    border-radius: 4px;
    background: var(--workspace);
  }
  button:hover:enabled { background: var(--register); }
  button:disabled { opacity: 0.35; }
  .current { width: auto; padding-inline: 10px; color: var(--green); font-size: 14px; }
  @media (max-width: 480px) {
    .period-stepper { font-size: 14px; gap: 5px; }
  }
</style>

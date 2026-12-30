<script lang="ts">
  import { untrack } from 'svelte';
  import { formatAmountWithCommas } from '@/domain/money';
  import { parseCurrencyCents, sanitizeCurrencyText } from './currency';

  let {
    id,
    valueCents,
    onChange,
    readOnly = false,
    ariaLabel,
    size = 'row',
  }: {
    id?: string;
    valueCents: number;
    onChange?: (cents: number) => void;
    readOnly?: boolean;
    ariaLabel: string;
    size?: 'gross' | 'row';
  } = $props();

  let text = $state(formatAmountWithCommas(untrack(() => valueCents)));
  let focused = $state(false);

  $effect(() => {
    if (!focused) text = formatAmountWithCommas(valueCents);
  });
</script>

{#if readOnly}
  <span class={`currency-field is-readonly size-${size}`} aria-label={ariaLabel}>
    <span class="currency-prefix">TT$</span>
    <span>{formatAmountWithCommas(valueCents)}</span>
  </span>
{:else}
  <label class={`currency-field size-${size} is-editable`}>
    <span class="currency-prefix">TT$</span>
    <input
      {id}
      class={['currency-input text-input', valueCents === 0 && !focused && 'is-empty']}
      aria-label={ariaLabel}
      inputmode="decimal"
      autocomplete="off"
      spellcheck="false"
      value={text}
      onfocus={(event) => {
        focused = true;
        event.currentTarget.select();
      }}
      oninput={(event) => {
        const input = event.currentTarget;
        const sanitized = sanitizeCurrencyText(input.value);
        if (input.value !== sanitized) input.value = sanitized;
        text = sanitized;
        onChange?.(parseCurrencyCents(sanitized));
      }}
      onblur={() => {
        focused = false;
        text = formatAmountWithCommas(valueCents);
      }}
    />
  </label>
{/if}

<style>
  .currency-field .currency-input.text-input {
    flex: 1;
    height: auto;
    min-width: 6ch;
    max-width: none;
    padding: 0;
    border: none;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
    color: inherit;
    font-size: inherit;
    font-weight: inherit;
    outline: none;
    text-align: right;
  }

  .currency-field .currency-input.text-input:focus {
    border: none;
    box-shadow: none;
  }

  .currency-field .currency-input.is-empty {
    color: #8b9692;
    font-weight: 400;
  }
</style>

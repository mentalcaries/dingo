<script lang="ts">
  import { X } from '@lucide/svelte';
  import { formatDmyInput, formatIsoToDmy, parseDmyToIso } from './dates';

  let {
    id,
    value,
    placeholder = 'DD/MM/YYYY',
    invalid = false,
    ariaLabel,
    autocomplete = 'off',
    onChange,
    onValidityChange,
  }: {
    id?: string;
    value: string;
    placeholder?: string;
    invalid?: boolean;
    ariaLabel?: string;
    autocomplete?: 'off' | 'bday';
    onChange: (iso: string) => void;
    onValidityChange?: (incomplete: boolean) => void;
  } = $props();

  let focused = $state(false);
  let draft = $state('');
  let display = $derived(focused ? draft : formatIsoToDmy(value));
  let hasText = $derived(display.length > 0);
  let inputEl: HTMLInputElement | undefined = $state();

  function handleFocus() {
    draft = formatIsoToDmy(value);
    focused = true;
  }

  function handleInput(event: Event & { currentTarget: HTMLInputElement }) {
    const formatted = formatDmyInput(event.currentTarget.value);
    draft = formatted;
    event.currentTarget.value = formatted;

    if (!formatted) {
      onValidityChange?.(false);
      onChange('');
      return;
    }

    if (formatted.length === 10) {
      const parsed = parseDmyToIso(formatted);
      if (parsed.ok) {
        onValidityChange?.(false);
        onChange(parsed.iso);
      } else {
        onValidityChange?.(true);
        onChange('');
      }
    } else {
      onValidityChange?.(false);
      if (value) onChange('');
    }
  }

  function handlePaste(event: ClipboardEvent) {
    event.preventDefault();
    const raw = event.clipboardData?.getData('text') ?? '';
    const formatted = formatDmyInput(raw);
    draft = formatted;
    if (inputEl) inputEl.value = formatted;

    if (!formatted) {
      onValidityChange?.(false);
      onChange('');
      return;
    }

    const parsed = parseDmyToIso(formatted);
    if (parsed.ok) {
      onValidityChange?.(false);
      onChange(parsed.iso);
    } else {
      onValidityChange?.(formatted.length > 0);
      onChange('');
    }
  }

  function handleBlur() {
    const raw = draft.trim();
    focused = false;
    if (!raw) {
      onValidityChange?.(false);
      if (value) onChange('');
      return;
    }
    const parsed = parseDmyToIso(raw);
    if (parsed.ok) {
      onValidityChange?.(false);
      onChange(parsed.iso);
    } else {
      onValidityChange?.(true);
      if (value) onChange('');
    }
  }

  function handleClear() {
    draft = '';
    onValidityChange?.(false);
    onChange('');
    inputEl?.focus();
  }
</script>

<div class={['date-input-wrap', invalid && 'is-invalid']}>
  <input
    {id}
    bind:this={inputEl}
    type="text"
    inputmode="numeric"
    {autocomplete}
    spellcheck={false}
    class="date-input"
    value={display}
    {placeholder}
    aria-label={ariaLabel}
    aria-invalid={invalid}
    onfocus={handleFocus}
    oninput={handleInput}
    onpaste={handlePaste}
    onblur={handleBlur}
  />
  {#if hasText}
    <button
      type="button"
      class="date-clear"
      aria-label="Clear date"
      onmousedown={(event) => event.preventDefault()}
      onclick={handleClear}
    >
      <X size={14} strokeWidth={2} aria-hidden="true" />
    </button>
  {/if}
</div>

<script lang="ts">
  import ActionIcon from './ActionIcon.svelte';
  import { formatDmyInput, formatIsoToDmy, parseDmyToIso } from './dates';

  let {
    id,
    value,
    placeholder = 'DD/MM/YYYY',
    invalid = false,
    invalidText,
    ariaLabel,
    autocomplete = 'off',
    onChange,
    onValidityChange,
  }: {
    id?: string;
    value: string;
    placeholder?: string;
    invalid?: boolean;
    invalidText?: string;
    ariaLabel?: string;
    autocomplete?: 'off' | 'bday';
    onChange: (iso: string) => void;
    onValidityChange?: (incomplete: boolean, text: string) => void;
  } = $props();

  let focused = $state(false);
  let draft = $state('');
  let display = $derived(focused ? draft : (invalidText || formatIsoToDmy(value)));
  let hasText = $derived(display.length > 0);
  let inputEl: HTMLInputElement | undefined = $state();

  function handleFocus() {
    draft = display;
    focused = true;
  }

  function handleInput(event: Event & { currentTarget: HTMLInputElement }) {
    const formatted = formatDmyInput(event.currentTarget.value);
    draft = formatted;
    event.currentTarget.value = formatted;

    if (!formatted) {
      onValidityChange?.(false, '');
      onChange('');
      return;
    }

    if (formatted.length === 10) {
      const parsed = parseDmyToIso(formatted);
      if (parsed.ok) {
        onValidityChange?.(false, '');
        onChange(parsed.iso);
      } else {
        onValidityChange?.(true, formatted);
        onChange('');
      }
    } else {
      onValidityChange?.(false, '');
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
      onValidityChange?.(false, '');
      onChange('');
      return;
    }

    const parsed = parseDmyToIso(formatted);
    if (parsed.ok) {
      onValidityChange?.(false, '');
      onChange(parsed.iso);
    } else {
      onValidityChange?.(true, formatted);
      onChange('');
    }
  }

  function handleBlur() {
    const raw = draft.trim();
    focused = false;
    if (!raw) {
      onValidityChange?.(false, '');
      if (value) onChange('');
      return;
    }
    const parsed = parseDmyToIso(raw);
    if (parsed.ok) {
      onValidityChange?.(false, '');
      onChange(parsed.iso);
    } else {
      onValidityChange?.(true, raw);
      if (value) onChange('');
    }
  }

  function handleClear() {
    draft = '';
    onValidityChange?.(false, '');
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
    class="date-input text-input"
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
      <ActionIcon name="close" />
    </button>
  {/if}
</div>

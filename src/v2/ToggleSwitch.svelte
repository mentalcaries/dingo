<script lang="ts">
  let {
    checked,
    onChange,
    label,
    disabled = false,
  }: {
    checked: boolean;
    onChange: (next: boolean) => void;
    label: string;
    disabled?: boolean;
  } = $props();
</script>

<button
  type="button"
  role="switch"
  aria-checked={checked}
  aria-label={label}
  class={`switch ${checked ? 'is-on' : ''}`}
  onclick={() => onChange(!checked)}
  disabled={disabled}
>
  <span class="switch-thumb"></span>
</button>

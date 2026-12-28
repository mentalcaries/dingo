<script lang="ts">
  let { size = 24 }: { size?: number } = $props();
</script>

<svg
  class="brand-mark"
  width={size}
  height={size}
  viewBox="0 0 32 32"
  aria-hidden="true"
  focusable="false"
>
  <path
    d="M4 2H16C24 2 30 8 30 16C30 24 24 30 16 30H15V23H16C20 23 23 20 23 16C23 12 20 9 16 9H11V19H4Z"
    fill="currentColor"
  />
  <path d="M4 21H13V30Z" fill="currentColor" />
</svg>

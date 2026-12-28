<script lang="ts">
  import BrandMark from './BrandMark.svelte';

  let {
    dataUrl,
    size = 26,
    className = '',
  }: { dataUrl?: string; size?: number; className?: string } = $props();
</script>

{#if dataUrl}
  <span
    class={`logo-preview ${className}`}
    style:width={`${size}px`}
    style:height={`${size}px`}
  >
    <img src={dataUrl} alt="" />
  </span>
{:else}
  <BrandMark {size} />
{/if}

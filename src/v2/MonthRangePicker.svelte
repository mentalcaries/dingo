<script lang="ts">
  import { Calendar, X } from '@lucide/svelte';
  import { monthHeading } from '@/domain/money';
  import { buildMonthCalendarCells, formatMonthRangeLabel } from './dates';

  const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

  let {
    id,
    year,
    month,
    startDate,
    endDate,
    onChange,
  }: {
    id?: string;
    year: number;
    month: number;
    startDate: string;
    endDate: string;
    onChange: (startDate: string, endDate: string) => void;
  } = $props();

  let open = $state(false);
  let pendingStart = $state('');
  let hoverIso = $state('');
  let wrapEl: HTMLDivElement | undefined = $state();

  let cells = $derived(buildMonthCalendarCells(year, month));
  let hasRange = $derived(Boolean(startDate || endDate));
  let label = $derived(formatMonthRangeLabel(startDate, endDate));
  let heading = $derived(monthHeading(year, month));

  let activeBounds = $derived.by<{ start: string; end: string }>(() => {
    if (pendingStart) {
      const target = hoverIso || pendingStart;
      return pendingStart <= target
        ? { start: pendingStart, end: target }
        : { start: target, end: pendingStart };
    }
    if (startDate && endDate) return { start: startDate, end: endDate };
    if (startDate) return { start: startDate, end: startDate };
    if (endDate) return { start: endDate, end: endDate };
    return { start: '', end: '' };
  });

  function toggleOpen() {
    if (open) {
      closePopover();
    } else {
      pendingStart = '';
      hoverIso = '';
      open = true;
    }
  }

  function closePopover() {
    open = false;
    pendingStart = '';
    hoverIso = '';
  }

  function handleDayClick(iso: string) {
    if (!pendingStart) {
      pendingStart = iso;
      hoverIso = iso;
      return;
    }
    const [start, end] = pendingStart <= iso ? [pendingStart, iso] : [iso, pendingStart];
    pendingStart = '';
    hoverIso = '';
    open = false;
    onChange(start, end);
  }

  function handleClear(event: MouseEvent) {
    event.stopPropagation();
    closePopover();
    onChange('', '');
  }

  function dayClasses(iso: string): string {
    const isEdge = iso === activeBounds.start || iso === activeBounds.end;
    const isStart = iso === activeBounds.start && activeBounds.start !== activeBounds.end;
    const isEnd = iso === activeBounds.end && activeBounds.start !== activeBounds.end;
    const isBetween =
      Boolean(activeBounds.start && activeBounds.end) &&
      iso > activeBounds.start &&
      iso < activeBounds.end;
    return [
      'range-day',
      isEdge && 'is-edge',
      isStart && 'is-start',
      isEnd && 'is-end',
      isBetween && 'is-in-range',
      pendingStart === iso && 'is-pending',
    ]
      .filter(Boolean)
      .join(' ');
  }

  function isDaySelected(iso: string): boolean {
    if (!activeBounds.start || !activeBounds.end) return false;
    return iso >= activeBounds.start && iso <= activeBounds.end;
  }

  $effect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (wrapEl && !wrapEl.contains(event.target as Node)) {
        closePopover();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closePopover();
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  });
</script>

<div class="range-wrap" bind:this={wrapEl}>
  <button
    {id}
    type="button"
    class={['range-trigger', hasRange && 'has-value', open && 'is-open']}
    aria-haspopup="dialog"
    aria-expanded={open}
    onclick={toggleOpen}
  >
    <Calendar size={15} strokeWidth={1.8} class="range-icon" aria-hidden="true" />
    <span class="range-label">{label || 'Full month'}</span>
  </button>

  {#if hasRange}
    <button
      type="button"
      class="range-clear"
      aria-label="Reset to full month"
      onclick={handleClear}
    >
      <X size={14} strokeWidth={2} aria-hidden="true" />
    </button>
  {/if}

  {#if open}
    <div
      class="range-popover"
      role="dialog"
      tabindex="-1"
      aria-label="Choose dates worked"
      onmouseleave={() => {
        if (pendingStart) hoverIso = pendingStart;
      }}
    >
      <div class="range-popover-head">
        <span class="range-month">{heading}</span>
        {#if hasRange || pendingStart}
          <button
            type="button"
            class="range-reset-link"
            onclick={() => {
              closePopover();
              onChange('', '');
            }}
          >
            Full month
          </button>
        {/if}
      </div>

      <div class="range-weekdays" aria-hidden="true">
        {#each WEEKDAYS as day}
          <span>{day}</span>
        {/each}
      </div>

      <div class="range-grid" role="grid" aria-label={heading}>
        {#each cells as cell}
          {#if cell}
            <button
              type="button"
              class={dayClasses(cell.iso)}
              aria-label={`${cell.day} ${heading}`}
              aria-pressed={isDaySelected(cell.iso)}
              onmouseenter={() => {
                if (pendingStart) hoverIso = cell.iso;
              }}
              onfocus={() => {
                if (pendingStart) hoverIso = cell.iso;
              }}
              onclick={() => handleDayClick(cell.iso)}
            >
              {cell.day}
            </button>
          {:else}
            <span class="range-blank" aria-hidden="true"></span>
          {/if}
        {/each}
      </div>

      <p class="range-hint">
        {pendingStart ? 'Pick an end date' : 'Pick a start and end date'}
      </p>
    </div>
  {/if}
</div>

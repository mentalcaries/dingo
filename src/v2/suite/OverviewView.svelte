<script lang="ts">
  import { currentPeriodInPortOfSpain } from '@/domain/calendar';
  import { getUpcomingDeadlines, type DeadlinePeriod } from '@/domain/deadlines';
  import { monthHeading } from '@/domain/money';
  import SuiteIcon from '../SuiteIcon.svelte';
  import { SUITE_NAV_ITEMS, type SuiteToolId } from './types';

  let { onNavigate }: { onNavigate: (tool: SuiteToolId, period?: DeadlinePeriod) => void } = $props();

  const TOOL_DESCRIPTIONS: Record<Exclude<SuiteToolId, 'overview'>, string> = {
    payslips: 'Create a payslip for an employee.',
    nis: 'Calculate staff and employer contributions.',
    bir: 'Calculate monthly payments to the BIR.',
    levies: 'Work out quarterly Green Fund, Business Levy, and Corporation Tax.',
    'income-tax': 'Estimate tax on annual income.',
  };

  const deadlines = getUpcomingDeadlines();
  const period = currentPeriodInPortOfSpain();
  const monthLabel = monthHeading(period.year, period.month);
  const tools = SUITE_NAV_ITEMS.flatMap((item) =>
    item.id === 'overview' ? [] : [{ ...item, description: TOOL_DESCRIPTIONS[item.id] }],
  );
</script>

<div class="suite-page overview">
  <header class="suite-head">
    <h1>Overview</h1>
    <span class="month">{monthLabel}</span>
  </header>

  <p class="suite-section-kicker overview-kicker">Upcoming deadlines</p>
  <div class="suite-deadline-strip">
    {#each deadlines as deadline (deadline.id)}
      <button
        type="button"
        class={['deadline', deadline.date === deadlines[0].date && 'nearest']}
        onclick={() => onNavigate(deadline.targetTool, deadline.period)}
      >
        <span class="deadline-copy">
          <time datetime={deadline.date}>{deadline.formattedDate}</time>
          <span class="deadline-label">{deadline.label}</span>
        </span>
        <svg
          class="arrow"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M2 10.6h15l-6-6 2-2 9.4 9.4-9.4 9.4-2-2 6-6h-15z" />
        </svg>
      </button>
    {/each}
  </div>

  <p class="suite-section-kicker overview-kicker tools-kicker">Tools</p>
  <div class="suite-tool-grid">
    {#each tools as tool (tool.id)}
      <button type="button" class="tool" onclick={() => onNavigate(tool.id)}>
        <span class="tool-icon"><SuiteIcon name={tool.icon} size={32} /></span>
        <span class="tool-copy">
          <span class="tool-title">{tool.label}</span>
          <span class="tool-description">{tool.description}</span>
        </span>
        <svg
          class="arrow"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M2 10.6h15l-6-6 2-2 9.4 9.4-9.4 9.4-2-2 6-6h-15z" />
        </svg>
      </button>
    {/each}
  </div>
</div>

<style>
  .month {
    color: var(--muted);
    font-size: 16px;
    font-weight: 500;
    line-height: 1.3;
  }

  .overview-kicker {
    margin: 28px 0 12px;
  }

  .tools-kicker {
    margin-bottom: 14px;
  }

  .suite-deadline-strip {
    align-items: start;
    column-gap: 24px;
  }

  .deadline {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    column-gap: 12px;
    width: 100%;
    cursor: pointer;
  }

  .deadline-copy {
    min-width: 0;
  }

  .deadline time {
    color: var(--ink);
    transition: color 0.12s ease;
  }

  .deadline.nearest time {
    color: var(--green);
  }

  .deadline-label {
    display: block;
    margin-top: 6px;
    color: var(--ink);
    font-size: 15px;
    font-weight: 500;
    line-height: 20px;
  }

  .arrow {
    flex: 0 0 auto;
    color: var(--brand);
    transition: transform 0.12s ease;
  }

  .deadline:hover time,
  .tool:hover .tool-title {
    color: var(--green);
  }

  .deadline:hover .arrow,
  .tool:hover .arrow {
    transform: translateX(3px);
  }

  .deadline:focus-visible,
  .tool:focus-visible {
    outline: 2px solid var(--green);
    outline-offset: 4px;
    border-radius: 2px;
  }

  .tool {
    width: 100%;
    cursor: pointer;
  }

  .tool-icon {
    display: inline-flex;
    flex: 0 0 auto;
    color: var(--brand);
  }

  .tool-copy {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .tool-title {
    color: var(--ink);
    font-size: 18px;
    font-weight: 600;
    letter-spacing: -0.35px;
    line-height: 1.3;
    transition: color 0.12s ease;
  }

  .tool-description {
    color: var(--muted);
    font-size: 14px;
    font-weight: 400;
    line-height: 1.4;
  }
</style>

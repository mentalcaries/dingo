<script lang="ts">
  import type { PayslipSnapshot } from '@/domain/types';
  import { voidPayslip } from '@/data/issue';
  import { db } from '@/data/db';
  import { formatTTD, monthHeading } from '@/domain/money';
  import Modal from './Modal.svelte';
  import { eligibleEmployeesForPeriod } from './engine';
  import { store } from './store.svelte';

  let { payslip, onClose }: { payslip: PayslipSnapshot; onClose: () => void } = $props();

  let reason = $state('');
  let error = $state('');
  let busy = $state(false);

  let impact = $derived.by(() => {
    const period = { year: payslip.taxYear, month: payslip.month };
    const monthSlipsBefore = store.payslips.filter(
      (p) => p.taxYear === payslip.taxYear && p.month === payslip.month,
    );
    const monthSlipsAfter = monthSlipsBefore.filter((p) => p.id !== payslip.id);
    const remainingActive = store.payslips.filter((p) => p.id !== payslip.id);
    const eligibleBefore = eligibleEmployeesForPeriod(
      store.employees,
      store.payslips,
      store.drafts,
      period,
    );
    const eligibleAfter = eligibleEmployeesForPeriod(
      store.employees,
      remainingActive,
      store.drafts,
      period,
    );
    const savedBefore = eligibleBefore.filter((e) =>
      monthSlipsBefore.some((p) => p.employeeId === e.id),
    ).length;
    const savedAfter = eligibleAfter.filter((e) =>
      monthSlipsAfter.some((p) => p.employeeId === e.id),
    ).length;
    const beforeText =
      eligibleBefore.length > 0
        ? `${savedBefore} of ${eligibleBefore.length} saved`
        : `${monthSlipsBefore.length} saved`;
    const afterText =
      eligibleAfter.length > 0
        ? `${savedAfter} of ${eligibleAfter.length} saved`
        : `${monthSlipsAfter.length} saved`;
    return {
      beforeText,
      afterText,
      employeeNisCents: payslip.result.nisEmployeeCents,
      employerNisCents: payslip.result.nisEmployerCents,
      nisTotalCents: payslip.result.nisEmployeeCents + payslip.result.nisEmployerCents,
      hsCents: payslip.result.healthSurchargeCents,
      payeCents: payslip.result.payeCents,
      netCents: payslip.result.netPayCents,
    };
  });

  let periodLabel = $derived(monthHeading(payslip.taxYear, payslip.month));

  async function confirm() {
    if (!reason.trim()) {
      error = 'Enter a reason to void this payslip.';
      return;
    }
    busy = true;
    error = '';
    try {
      await voidPayslip(db, payslip.id, reason);
      store.showToast('Payslip voided');
      onClose();
    } catch (err) {
      error = err instanceof Error ? err.message : 'Could not void this payslip.';
    } finally {
      busy = false;
    }
  }
</script>

<Modal title="Void without replacement" {onClose} width={520}>
  <p class="modal-copy">
    Use this only for a payslip issued in error. It removes the payslip from active payroll
    and does not issue a replacement. The original record is retained separately.
  </p>
  <p class="void-slip-line">
    <strong>{payslip.identity.fullName}</strong> · {periodLabel} · {payslip.issueRef}
  </p>

  <div class="void-impact" aria-label="Impact on totals">
    <p class="void-impact-title">Impact on payroll totals</p>
    <p class="void-impact-row">
      Saved for {periodLabel}: <strong>{impact.beforeText}</strong> → <strong>{impact.afterText}</strong>
    </p>
    <div class="void-impact-grid">
      <div>
        <span>Net pay removed</span>
        <strong>{formatTTD(impact.netCents)}</strong>
      </div>
      <div>
        <span>PAYE removed</span>
        <strong>{formatTTD(impact.payeCents)}</strong>
      </div>
      <div>
        <span>Health Surcharge removed</span>
        <strong>{formatTTD(impact.hsCents)}</strong>
      </div>
      <div>
        <span>NIS removed</span>
        <strong>{formatTTD(impact.nisTotalCents)}</strong>
        <em class="void-impact-note">
          Employee {formatTTD(impact.employeeNisCents)} · Employer {formatTTD(impact.employerNisCents)}
        </em>
      </div>
    </div>
    <p class="void-impact-copy">
      {periodLabel} was included in previously reported payroll totals. After voiding, the
      month no longer counts toward annual totals and is flagged for reconciliation.
    </p>
    <p class="void-impact-copy">
      This is not a payment record. Check any returns already filed for {periodLabel}.
    </p>
  </div>

  <label class="field-label" for="void-reason">Reason</label>
  <input
    id="void-reason"
    class="text-input"
    bind:value={reason}
    data-initial-focus
    placeholder="Why is this payslip being voided?"
  />
  {#if error}
    <p class="form-error" role="alert">{error}</p>
  {/if}

  {#snippet footer()}
    <button type="button" class="btn-secondary" onclick={onClose} disabled={busy}>
      Cancel
    </button>
    <button type="button" class="btn-danger" onclick={() => { void confirm(); }} disabled={busy}>
      {busy ? 'Voiding…' : 'Void without replacement'}
    </button>
  {/snippet}
</Modal>

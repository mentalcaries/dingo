<script lang="ts">
  import type { PayslipProjection } from '@/paper/projection';
  import { formatDateDMY, formatTTD } from '@/domain/money';

  let { projection: p }: { projection: PayslipProjection } = $props();

  let earnings = $derived([
    { label: p.base.label, amountCents: p.base.amountCents },
    ...p.earnings.lines.map((line) => ({
      label: line.valueOnly ? `${line.label} · value only` : line.label,
      amountCents: line.amountCents,
    })),
  ]);

  let deductions = $derived([
    { label: p.statutory.nis.label, amountCents: p.statutory.nis.amountCents },
    { label: p.statutory.health.label, amountCents: p.statutory.health.amountCents },
    { label: p.statutory.paye.label, amountCents: p.statutory.paye.amountCents },
    ...p.otherDeductions.preTax.map((line) => ({
      label: line.label,
      amountCents: line.amountCents,
    })),
    ...p.otherDeductions.postTax.map((line) => ({
      label: line.label,
      amountCents: line.amountCents,
    })),
  ]);
</script>

<article class="payslip-sheet">
  <header class="sheet-head">
    <div class="sheet-company">
      {#if p.company.logoDataUrl}
        <img class="sheet-logo" src={p.company.logoDataUrl} alt="" />
      {/if}
      <div>
        <p class="sheet-company-name">{p.company.legalName}</p>
        {#if p.company.tradeName}
          <p class="sheet-muted">{p.company.tradeName}</p>
        {/if}
        {#if p.company.address}
          <p class="sheet-muted">{p.company.address}</p>
        {/if}
        {#if p.company.phone || p.company.email}
          <p class="sheet-muted">
            {[p.company.phone, p.company.email].filter(Boolean).join(' · ')}
          </p>
        {/if}
        {#if p.company.birFileNumber || p.company.payeAccountNumber}
          <p class="sheet-muted">
            {[
              p.company.birFileNumber ? `BIR File No. ${p.company.birFileNumber}` : null,
              p.company.payeAccountNumber ? `PAYE A/C ${p.company.payeAccountNumber}` : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        {/if}
        {#if p.company.nisEmployerRegistrationNumber}
          <p class="sheet-muted">
            NIS Employer Reg. No. {p.company.nisEmployerRegistrationNumber}
          </p>
        {/if}
      </div>
    </div>
    <div class="sheet-doc">
      <p class="sheet-title">PAYSLIP</p>
      <p class="sheet-muted">{p.periodLabel}</p>
      <p class="sheet-muted">Ref {p.issueRef}</p>
      {#if p.preview}
        <p class="sheet-preview-tag">PREVIEW — NOT ISSUED</p>
      {/if}
    </div>
  </header>

  <section class="sheet-meta">
    <div>
      <p class="sheet-meta-name">
        {p.employee.fullName} · {p.employee.employeeNumber}
      </p>
      {#if p.employee.jobTitle}
        <p class="sheet-muted">{p.employee.jobTitle}</p>
      {/if}
      {#if p.employee.nisNumber || p.employee.birNumber}
        <p class="sheet-muted">
          {[
            p.employee.nisNumber ? `NIS No. ${p.employee.nisNumber}` : null,
            p.employee.birNumber ? `BIR/TIN ${p.employee.birNumber}` : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      {/if}
    </div>
    <div class="sheet-meta-right">
      <p class="sheet-muted">
        Period {formatDateDMY(p.pay.startDate)} – {formatDateDMY(p.pay.endDate)}
      </p>
      <p class="sheet-muted">Pay date {formatDateDMY(p.pay.payDate)}</p>
    </div>
  </section>

  <section class="sheet-columns">
    <div class="sheet-col">
      <p class="sheet-col-title">Earnings</p>
      {#each earnings as line, index (`${line.label}-${index}`)}
        <div class="sheet-line">
          <span>{line.label}</span>
          <span class="num">{formatTTD(line.amountCents)}</span>
        </div>
      {/each}
      <div class="sheet-total">
        <span>Cash gross</span>
        <span class="num">{formatTTD(p.earnings.cashGrossCents)}</span>
      </div>
    </div>
    <div class="sheet-col">
      <p class="sheet-col-title">Deductions</p>
      {#each deductions as line, index (`${line.label}-${index}`)}
        <div class="sheet-line">
          <span>{line.label}</span>
          <span class="num">{formatTTD(line.amountCents)}</span>
        </div>
      {/each}
      <div class="sheet-total">
        <span>Total deductions</span>
        <span class="num">{formatTTD(p.totals.totalDeductionsCents)}</span>
      </div>
    </div>
  </section>

  <section class="sheet-net">
    <div>
      <p class="sheet-net-label">NET PAY</p>
      <p class="sheet-muted">Employer NIS {formatTTD(p.employer.totalCents)}</p>
    </div>
    <p class="sheet-net-amount num">{formatTTD(p.totals.netPayCents)}</p>
  </section>

  <section class="sheet-ytd">
    <p class="sheet-col-title">Year to date · {p.ytd.coverageLabel}</p>
    <div class="sheet-ytd-grid">
      <div>
        <span>Cash gross</span>
        <strong class="num">{formatTTD(p.ytd.cashGrossCents)}</strong>
      </div>
      <div>
        <span>Taxable gross</span>
        <strong class="num">{formatTTD(p.ytd.taxableGrossCents)}</strong>
      </div>
      <div>
        <span>NIS employee</span>
        <strong class="num">{formatTTD(p.ytd.employeeNisCents)}</strong>
      </div>
      <div>
        <span>NIS employer</span>
        <strong class="num">{formatTTD(p.ytd.employerNisCents)}</strong>
      </div>
      <div>
        <span>Health Surcharge</span>
        <strong class="num">{formatTTD(p.ytd.hsCents)}</strong>
      </div>
      <div>
        <span>PAYE</span>
        <strong class="num">{formatTTD(p.ytd.payeCents)}</strong>
      </div>
      <div>
        <span>Net pay</span>
        <strong class="num">{formatTTD(p.ytd.netCents)}</strong>
      </div>
    </div>
  </section>

  <footer class="sheet-foot">
    <span>Generated {formatDateDMY(p.generatedDate)}</span>
    <span>{p.preview ? 'Draft preview' : `Ref ${p.issueRef}`}</span>
  </footer>
</article>

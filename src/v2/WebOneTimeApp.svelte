<script lang="ts">
  import ActionIcon from './ActionIcon.svelte';
  import SuiteIcon from './SuiteIcon.svelte';
  import PeriodStepper from './suite/PeriodStepper.svelte';
  import { processLogoFile } from '@/data/logo';
  import {
    SUPPORTED_END,
    SUPPORTED_START,
    currentPeriodInPortOfSpain,
    isSupportedPeriod,
    isValidDateOnly,
    nextPeriod,
    periodEndDate,
    periodStartDate,
    todayInPortOfSpain,
  } from '@/domain/calendar';
  import { createPresetDeduction, createPresetEarning } from '@/domain/earnings';
  import { formatTTD, monthHeading } from '@/domain/money';
  import type { BrandAsset } from '@/domain/schemas';
  import { EMPTY_TD1, EMPTY_YTD } from '@/domain/types';
  import type {
    Calculation,
    CompanyProfile,
    Deduction,
    Earning,
    Employee,
    Period,
    Ytd,
  } from '@/domain/types';
  import { computeYtdAtIssue } from '@/domain/ytd';
  import { projectPayslip, type PayslipProjection } from '@/paper/projection';
  import {
    buildEmailContent,
    buildShareSummaryText,
    copyTextToClipboard,
  } from '@/platform/sharing';
  import CalculationDetails from './CalculationDetails.svelte';
  import CurrencyInput from './CurrencyInput.svelte';
  import DateInput from './DateInput.svelte';
  import LogoPreview from './LogoPreview.svelte';
  import Modal from './Modal.svelte';
  import MonthRangePicker from './MonthRangePicker.svelte';
  import PayslipSheet from './PayslipSheet.svelte';
  import PreviewModal from './PreviewModal.svelte';
  import ToggleSwitch from './ToggleSwitch.svelte';
  import { companyStore } from './suite/companyStore.svelte';
  import { computeSuiteEmployeePayroll } from './suite/payrollCalc';
  import { staffStore } from './suite/staffStore.svelte';
  import type { SuiteCompanyForm, SuiteStaffRow } from './suite/types';

  let {
    externalCompany,
    externalLogo,
    embedded = false,
  }: {
    externalCompany?: SuiteCompanyForm;
    externalLogo?: BrandAsset | null;
    embedded?: boolean;
  } = $props();

  const DEFAULT_COMPANY_NAME = 'Your Company';
  const desktopDownloadUrl = (import.meta.env.PUBLIC_DESKTOP_DOWNLOAD_URL ?? '').trim();

  interface CompanyForm {
    legalName: string;
    tradeName: string;
    address: string;
    phone: string;
    email: string;
    birFileNumber: string;
    payeAccountNumber: string;
    nisEmployerRegistrationNumber: string;
  }

  const EMPTY_COMPANY: CompanyForm = {
    legalName: '',
    tradeName: '',
    address: '',
    phone: '',
    email: '',
    birFileNumber: '',
    payeAccountNumber: '',
    nisEmployerRegistrationNumber: '',
  };

  interface OneTimeForm {
    employeeName: string;
    payDate: string;
    dateOfBirth: string;
    startDate: string;
    endDate: string;
    grossSalaryCents: number;
    includePaye: boolean;
    additions: Earning[];
    deductions: Deduction[];
  }

  function emptyForm(): OneTimeForm {
    return {
      employeeName: '',
      payDate: todayInPortOfSpain(),
      dateOfBirth: '',
      startDate: '',
      endDate: '',
      grossSalaryCents: 0,
      includePaye: false,
      additions: [],
      deductions: [],
    };
  }

  interface CalcOutcome {
    error: string | null;
    result: Calculation | null;
    estimate: Calculation | null;
    ytd: Ytd | null;
  }

  interface ToastState {
    text: string;
    kind: 'success' | 'error' | 'info';
  }

  function comparePeriods(a: Period, b: Period): number {
    if (a.year !== b.year) return a.year - b.year;
    return a.month - b.month;
  }

  function currentMaxPeriod(): Period {
    const current = currentPeriodInPortOfSpain();
    if (isSupportedPeriod(current)) return current;
    if (
      current.year < SUPPORTED_START.year ||
      (current.year === SUPPORTED_START.year && current.month < SUPPORTED_START.month)
    ) {
      return { year: SUPPORTED_START.year, month: SUPPORTED_START.month };
    }
    return { year: SUPPORTED_END.year, month: SUPPORTED_END.month };
  }

  let localForm = $state.raw<OneTimeForm>(emptyForm());
  let company = $state.raw<CompanyForm>({ ...EMPTY_COMPANY });
  let logoAsset = $state.raw<BrandAsset | null>(null);
  let effectiveCompany = $derived(
    embedded ? (externalCompany ?? companyStore.company) : company,
  );
  let effectiveLogo = $derived(
    embedded ? (externalLogo !== undefined ? externalLogo : companyStore.logoAsset) : logoAsset,
  );
  let logoBusy = $state(false);
  let logoError = $state('');
  let dragOver = $state(false);
  let localPeriod = $state.raw<Period>(currentMaxPeriod());
  let disclosureOpen = $state(false);
  let payDateIncomplete = $state(false);
  let dobIncomplete = $state(false);
  let emailOpen = $state(false);
  let previewProjection = $state.raw<PayslipProjection | null>(null);
  let resetConfirmOpen = $state(false);
  let exporting = $state(false);
  let printing = $state(false);
  let exportError = $state('');
  let lastSavedFileName = $state('');
  let dirtySinceDownload = $state(false);
  let toast = $state.raw<ToastState | null>(null);
  let revision = 0;

  let fileInput: HTMLInputElement | undefined = $state();
  let emailWrap: HTMLDivElement | undefined = $state();

  let activeRow = $derived(embedded ? staffStore.activeRow : null);
  let form = $derived<OneTimeForm>(
    activeRow
      ? {
          employeeName: activeRow.fullName,
          payDate: activeRow.payDate ?? '',
          dateOfBirth: activeRow.dateOfBirth ?? '',
          startDate: activeRow.startDate ?? '',
          endDate: activeRow.endDate ?? '',
          grossSalaryCents: activeRow.grossSalaryCents,
          includePaye: activeRow.includePaye,
          additions: activeRow.additions,
          deductions: activeRow.deductions,
        }
      : localForm,
  );
  let period = $derived<Period>(embedded ? staffStore.period : localPeriod);
  let copySource = $derived(embedded ? staffStore.copySourcePeriod : null);

  const maxPeriod = currentMaxPeriod();
  let atMaxPeriod = $derived(comparePeriods(period, maxPeriod) >= 0);
  let prevTarget = $derived(nextPeriod(period, -1));
  let prevDisabled = $derived(!isSupportedPeriod(prevTarget));
  let nextDisabled = $derived(
    embedded
      ? !isSupportedPeriod(nextPeriod(period, 1))
      : atMaxPeriod || !isSupportedPeriod(nextPeriod(period, 1)),
  );
  let hasPayDate = $derived(form.payDate.trim() !== '');
  let hasDob = $derived(form.dateOfBirth.trim() !== '');
  let hasStartDate = $derived(form.startDate.trim() !== '');
  let hasEndDate = $derived(form.endDate.trim() !== '');
  let payDateInvalid = $derived(payDateIncomplete || (hasPayDate && !isValidDateOnly(form.payDate)));
  let dobInvalid = $derived(dobIncomplete || (hasDob && !isValidDateOnly(form.dateOfBirth)));
  let startInvalid = $derived(hasStartDate && !isValidDateOnly(form.startDate));
  let endInvalid = $derived(hasEndDate && !isValidDateOnly(form.endDate));
  let datesOrderInvalid = $derived(
    hasDob &&
      hasStartDate &&
      !dobInvalid &&
      !startInvalid &&
      form.dateOfBirth >= form.startDate,
  );
  let rangeOrderInvalid = $derived(
    hasStartDate &&
      hasEndDate &&
      !startInvalid &&
      !endInvalid &&
      form.endDate < form.startDate,
  );
  let dateError = $derived(
    payDateInvalid
      ? 'Enter a valid pay date (DD/MM/YYYY) or leave it blank.'
      : dobInvalid
        ? 'Enter a valid date of birth (DD/MM/YYYY) or leave it blank.'
        : datesOrderInvalid
          ? 'Date of birth must be before the start date.'
          : rangeOrderInvalid
            ? 'End date must be on or after the start date.'
            : '',
  );

  let calcOutcome = $derived.by<CalcOutcome>(() => {
    const rowForCalc: SuiteStaffRow = activeRow ?? {
      id: 'one-time',
      fullName: form.employeeName,
      payDate: form.payDate,
      dateOfBirth: form.dateOfBirth,
      startDate: form.startDate,
      endDate: form.endDate,
      grossSalaryCents: form.grossSalaryCents,
      additions: form.additions,
      deductions: form.deductions,
      includePaye: form.includePaye,
    };
    const outcome = computeSuiteEmployeePayroll(rowForCalc, period, {
      payDateIncomplete,
      dobIncomplete,
    });
    if (outcome.error || !outcome.result) {
      return { error: outcome.error, result: null, estimate: null, ytd: null };
    }
    const { ytd } = computeYtdAtIssue({
      prior: EMPTY_YTD,
      current: outcome.result,
      expectedMissingMonths: [],
    });
    return { error: null, result: outcome.result, estimate: outcome.estimate, ytd };
  });

  let result = $derived(calcOutcome.result);
  let estimateResult = $derived(calcOutcome.estimate);
  let hasEstimatedPaye = $derived((estimateResult?.payeCents ?? 0) > 0);
  let canCalculate = $derived(result !== null && result.grossCashCents > 0 && calcOutcome.ytd !== null);
  let calcError = $derived(calcOutcome.error);

  let projection = $derived.by<PayslipProjection | null>(() => {
    const currentResult = calcOutcome.result;
    const currentYtd = calcOutcome.ytd;
    if (!currentResult || !currentYtd) return null;
    const nowIso = new Date().toISOString();
    const address = effectiveCompany.address.trim();
    const companyProfile: CompanyProfile = {
      id: 'default',
      legalName: effectiveCompany.legalName.trim() || DEFAULT_COMPANY_NAME,
      ...(effectiveCompany.tradeName.trim()
        ? { tradeName: effectiveCompany.tradeName.trim() }
        : {}),
      address,
      ...(effectiveCompany.phone.trim() ? { phone: effectiveCompany.phone.trim() } : {}),
      ...(effectiveCompany.email.trim() ? { email: effectiveCompany.email.trim() } : {}),
      birFileNumber: effectiveCompany.birFileNumber.trim(),
      ...(effectiveCompany.payeAccountNumber.trim()
        ? { payeAccountNumber: effectiveCompany.payeAccountNumber.trim() }
        : {}),
      nisEmployerRegistrationNumber: effectiveCompany.nisEmployerRegistrationNumber.trim(),
      logoAssetId: null,
      printBusinessAddress: address.length > 0,
      updatedAt: nowIso,
    };
    const identity: Employee = {
      id: 'one-time',
      employeeNumber: '',
      fullName: form.employeeName.trim() || 'Employee',
      nisNumber: '',
      birNumber: '',
      ...(hasDob && !dobInvalid ? { dateOfBirth: form.dateOfBirth } : {}),
      startDate:
        hasStartDate && !startInvalid
          ? form.startDate
          : periodStartDate(period.year, period.month),
      ...(hasEndDate && !endInvalid ? { endDate: form.endDate } : {}),
      payFrequency: 'monthly',
      baseSalaryCents: form.grossSalaryCents,
      defaultAllowances: [],
      defaultDeductions: [],
      td1Reliefs: { ...EMPTY_TD1 },
      inReceiptOfRetirementBenefit: false,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    return projectPayslip({
      company: companyProfile,
      identity,
      result: currentResult,
      ytd: currentYtd,
      payDate: hasPayDate && !payDateInvalid ? form.payDate : '',
      paper: 'A4',
      logoDataUrl: effectiveLogo?.dataUrl,
      issueRef: '',
      generatedAt: nowIso,
      preview: false,
      isOneOff: true,
    });
  });

  let fullName = $derived(form.employeeName.trim() || 'New payslip');
  let companyName = $derived(
    effectiveCompany.tradeName.trim() || effectiveCompany.legalName.trim() || 'Dingo',
  );
  let summaryCompanyLabel = $derived(
    effectiveCompany.legalName.trim() ||
      effectiveCompany.tradeName.trim() ||
      'Company details & logo',
  );
  let emailCompanyName = $derived(
    effectiveCompany.legalName.trim() || effectiveCompany.tradeName.trim() || 'our company',
  );
  let emailFirstName = $derived(form.employeeName.trim().split(/\s+/)[0] || 'there');
  let otherDeductions = $derived(
    result ? result.preTaxDeductionsCents + result.postTaxDeductionsCents : 0,
  );
  let negativeNet = $derived(result !== null && result.netPayCents < 0);
  let actionsTitle = $derived(
    !canCalculate
      ? (calcError ?? 'Complete the required details to calculate this payslip.')
      : undefined,
  );
  let exportTitle = $derived(
    !canCalculate
      ? actionsTitle
      : negativeNet
        ? 'Deductions are higher than gross pay.'
        : undefined,
  );

  let shareSummary = $derived.by(() => {
    if (!result) return '';
    return buildShareSummaryText({
      employeeFullName: fullName,
      employeeNumber: '',
      companyName: emailCompanyName,
      year: period.year,
      month: period.month,
      grossCents: result.grossCashCents,
      netCents: result.netPayCents,
      includeAmounts: true,
    });
  });

  let emailContent = $derived(
    buildEmailContent({
      firstName: emailFirstName,
      companyName: emailCompanyName,
      year: period.year,
      month: period.month,
      includeAmounts: true,
      grossCents: result?.grossCashCents,
      netCents: result?.netPayCents,
    }),
  );
  let mailtoHref = $derived(
    emailContent.mailtoUrl ??
      `mailto:?subject=${encodeURIComponent(emailContent.subject)}&body=${encodeURIComponent(emailContent.body)}`,
  );

  let isPopulated = $derived(
    form.employeeName.trim() !== '' ||
      form.payDate !== todayInPortOfSpain() ||
      form.dateOfBirth !== '' ||
      form.startDate !== '' ||
      form.endDate !== '' ||
      form.grossSalaryCents !== 0 ||
      form.includePaye ||
      form.additions.length > 0 ||
      form.deductions.length > 0 ||
      (!embedded &&
        (logoAsset !== null || Object.values(company).some((value) => value.trim() !== ''))),
  );

  function markDirty() {
    revision += 1;
    dirtySinceDownload = true;
    lastSavedFileName = '';
    exportError = '';
  }

  function showToast(text: string, kind: ToastState['kind'] = 'success') {
    toast = { text, kind };
  }

  function updateForm(patch: Partial<OneTimeForm>) {
    if (embedded && activeRow) {
      const rowPatch: Partial<SuiteStaffRow> = {};
      if (patch.employeeName !== undefined) rowPatch.fullName = patch.employeeName;
      if (patch.payDate !== undefined) rowPatch.payDate = patch.payDate;
      if (patch.dateOfBirth !== undefined) rowPatch.dateOfBirth = patch.dateOfBirth;
      if (patch.startDate !== undefined) rowPatch.startDate = patch.startDate;
      if (patch.endDate !== undefined) rowPatch.endDate = patch.endDate;
      if (patch.grossSalaryCents !== undefined) rowPatch.grossSalaryCents = patch.grossSalaryCents;
      if (patch.includePaye !== undefined) {
        rowPatch.includePaye = patch.includePaye;
        rowPatch.payeTouched = true;
      }
      if (patch.additions !== undefined) rowPatch.additions = patch.additions;
      if (patch.deductions !== undefined) rowPatch.deductions = patch.deductions;
      staffStore.updateRow(activeRow.id, rowPatch);
      markDirty();
      return;
    }
    localForm = { ...localForm, ...patch };
    markDirty();
  }

  function updateCompany(patch: Partial<CompanyForm>) {
    company = { ...company, ...patch };
    if (!embedded) markDirty();
  }

  function applyPeriod(next: Period) {
    if (embedded) {
      staffStore.setPeriod(next);
      markDirty();
      return;
    }
    localPeriod = next;
    const minDate = periodStartDate(next.year, next.month);
    const maxDate = periodEndDate(next.year, next.month);
    const outOfRange =
      (localForm.startDate !== '' && (localForm.startDate < minDate || localForm.startDate > maxDate)) ||
      (localForm.endDate !== '' && (localForm.endDate < minDate || localForm.endDate > maxDate));
    if (outOfRange) {
      localForm = { ...localForm, startDate: '', endDate: '' };
    }
    markDirty();
  }

  function goPrev() {
    if (prevDisabled) return;
    applyPeriod(prevTarget);
  }

  function goNext() {
    if (nextDisabled) return;
    applyPeriod(nextPeriod(period, 1));
  }

  function goThisMonth() {
    if (embedded) {
      applyPeriod(maxPeriod);
      return;
    }
    if (atMaxPeriod) return;
    applyPeriod(maxPeriod);
  }

  function handleAddBenefit() {
    const line = createPresetEarning('bonus', 0);
    updateForm({ additions: [...form.additions, line] });
  }

  function updateBenefit(id: string, patch: Partial<Earning>) {
    updateForm({
      additions: form.additions.map((line) => (line.id === id ? { ...line, ...patch } : line)),
    });
  }

  function removeBenefit(id: string) {
    updateForm({ additions: form.additions.filter((line) => line.id !== id) });
  }

  function handleAddDeduction() {
    const line: Deduction = { ...createPresetDeduction('credit-union', 0), authorized: true };
    updateForm({ deductions: [...form.deductions, line] });
  }

  function updateDeduction(id: string, patch: Partial<Deduction>) {
    updateForm({
      deductions: form.deductions.map((line) =>
        line.id === id ? { ...line, ...patch } : line,
      ),
    });
  }

  function removeDeduction(id: string) {
    updateForm({ deductions: form.deductions.filter((line) => line.id !== id) });
  }

  async function handleLogoFile(file: File) {
    logoBusy = true;
    logoError = '';
    try {
      const processed = await processLogoFile(file);
      if (!processed.ok) {
        logoError = processed.error;
        return;
      }
      logoAsset = processed.asset;
      if (!embedded) markDirty();
    } catch (err) {
      logoError = err instanceof Error ? err.message : 'Could not process logo.';
    } finally {
      logoBusy = false;
    }
  }

  function handleRemoveLogo() {
    if (!logoAsset) return;
    logoAsset = null;
    logoError = '';
    if (!embedded) markDirty();
  }

  function handlePreview() {
    if (!projection) return;
    previewProjection = projection;
  }

  async function handlePrint() {
    if (!projection || printing) return;
    printing = true;
    try {
      const { printPayslipPdf } = await import('@/pdf/render');
      const outcome = await printPayslipPdf(projection);
      if (!outcome.ok) showToast(outcome.error, 'error');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not prepare payslip for printing.', 'error');
    } finally {
      printing = false;
    }
  }

  async function handleCopySummary() {
    if (!shareSummary) return;
    const ok = await copyTextToClipboard(shareSummary);
    showToast(ok ? 'Summary copied' : 'Could not copy summary', ok ? 'success' : 'error');
  }

  async function handleExport() {
    if (!projection || exporting) return;
    const exportingRevision = revision;
    exportError = '';
    exporting = true;
    try {
      const { exportPayslipPdf } = await import('@/pdf/render');
      const savedFile = await exportPayslipPdf(projection);
      if (revision !== exportingRevision) return;
      if (savedFile.status === 'saved') {
        dirtySinceDownload = false;
        lastSavedFileName = savedFile.fileName;
      } else if (savedFile.status === 'error') {
        exportError = savedFile.message;
        showToast(savedFile.message, 'error');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not export PDF.';
      exportError = message;
      showToast(message, 'error');
    } finally {
      exporting = false;
    }
  }

  function resetAll() {
    revision += 1;
    if (embedded && activeRow) {
      staffStore.resetRow(activeRow.id);
    } else {
      localForm = emptyForm();
      company = { ...EMPTY_COMPANY };
      logoAsset = null;
      logoError = '';
      logoBusy = false;
      dragOver = false;
      localPeriod = currentMaxPeriod();
      disclosureOpen = false;
    }
    payDateIncomplete = false;
    dobIncomplete = false;
    emailOpen = false;
    previewProjection = null;
    resetConfirmOpen = false;
    exporting = false;
    printing = false;
    exportError = '';
    lastSavedFileName = '';
    dirtySinceDownload = false;
    toast = null;
  }

  let lastActiveRowId = $state<string | null>(null);
  $effect(() => {
    if (!embedded) return;
    const currentId = staffStore.activeRowId;
    if (lastActiveRowId !== null && lastActiveRowId !== currentId) {
      payDateIncomplete = false;
      dobIncomplete = false;
      emailOpen = false;
      previewProjection = null;
      exportError = '';
      lastSavedFileName = '';
      dirtySinceDownload = false;
    }
    lastActiveRowId = currentId;
  });

  function handleResetClick() {
    if (isPopulated) resetConfirmOpen = true;
    else resetAll();
  }

  $effect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      toast = null;
    }, 5000);
    return () => window.clearTimeout(timer);
  });

  $effect(() => {
    if (!emailOpen) return;
    const onPointer = (event: MouseEvent) => {
      if (emailWrap && !emailWrap.contains(event.target as Node)) emailOpen = false;
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') emailOpen = false;
    };
    document.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  });

  $effect(() => {
    if (!canCalculate || negativeNet) emailOpen = false;
  });

  $effect(() => {
    if (embedded || !dirtySinceDownload) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  });
</script>

<div class={embedded ? 'suite-page web-embedded' : 'web-page'}>
  <div class="web-screen">
    {#if !embedded}
      <header class="web-topbar">
      <div class="web-topbar-left">
        <LogoPreview dataUrl={logoAsset?.dataUrl} size={28} />
        <span class="web-brand-name">{companyName}</span>
      </div>
      {#if desktopDownloadUrl}
        <div class="web-topbar-right">
          <a
            class="web-info-btn"
            href={desktopDownloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            style="display: inline-flex; align-items: center; text-decoration: none;"
          >
            Desktop app
          </a>
        </div>
      {/if}
      </header>
    {/if}

    <svelte:element this={embedded ? 'div' : 'main'} class={['web-inner', embedded && 'suite-page']}>
      {#if !embedded}
      <section class="web-disclosure" aria-label="Company details and logo">
        <button
          type="button"
          class="web-disclosure-head"
          aria-expanded={disclosureOpen}
          aria-controls="web-company-panel"
          onclick={() => (disclosureOpen = !disclosureOpen)}
        >
          <span class="web-disclosure-summary">
            {#if logoAsset}
              <img src={logoAsset.dataUrl} alt="" />
            {:else}
              <SuiteIcon name="company" size={16} />
            {/if}
            <span>{summaryCompanyLabel}</span>
          </span>
          <ActionIcon name="chevron-down" class={`web-chevron ${disclosureOpen ? 'is-open' : ''}`} />
        </button>

        {#if disclosureOpen}
          <div class="web-disclosure-body" id="web-company-panel">
            <div class="form-grid web-company-grid">
              <div class="form-field span-2">
                <label class="field-label" for="web-company-legal">Company name</label>
                <input
                  id="web-company-legal"
                  class="text-input"
                  value={company.legalName}
                  placeholder="Your Company"
                  maxlength={120}
                  autocomplete="off"
                  oninput={(event) =>
                    updateCompany({ legalName: event.currentTarget.value })}
                />
              </div>
              <div class="form-field">
                <label class="field-label" for="web-company-trade">Trading as</label>
                <input
                  id="web-company-trade"
                  class="text-input"
                  value={company.tradeName}
                  maxlength={120}
                  autocomplete="off"
                  oninput={(event) =>
                    updateCompany({ tradeName: event.currentTarget.value })}
                />
              </div>
              <div class="form-field">
                <label class="field-label" for="web-company-phone">Phone</label>
                <input
                  id="web-company-phone"
                  type="tel"
                  class="text-input"
                  value={company.phone}
                  maxlength={40}
                  autocomplete="off"
                  oninput={(event) => updateCompany({ phone: event.currentTarget.value })}
                />
              </div>
              <div class="form-field span-2">
                <label class="field-label" for="web-company-address">Address</label>
                <input
                  id="web-company-address"
                  class="text-input"
                  value={company.address}
                  maxlength={200}
                  autocomplete="off"
                  oninput={(event) => updateCompany({ address: event.currentTarget.value })}
                />
              </div>
              <div class="form-field">
                <label class="field-label" for="web-company-email">Email</label>
                <input
                  id="web-company-email"
                  type="email"
                  class="text-input"
                  value={company.email}
                  maxlength={120}
                  autocomplete="off"
                  oninput={(event) => updateCompany({ email: event.currentTarget.value })}
                />
              </div>
              <div class="form-field">
                <label class="field-label" for="web-company-bir">BIR file #</label>
                <input
                  id="web-company-bir"
                  class="text-input"
                  value={company.birFileNumber}
                  maxlength={40}
                  autocomplete="off"
                  oninput={(event) =>
                    updateCompany({ birFileNumber: event.currentTarget.value })}
                />
              </div>
              <div class="form-field">
                <label class="field-label" for="web-company-paye">PAYE account #</label>
                <input
                  id="web-company-paye"
                  class="text-input"
                  value={company.payeAccountNumber}
                  maxlength={40}
                  autocomplete="off"
                  oninput={(event) =>
                    updateCompany({ payeAccountNumber: event.currentTarget.value })}
                />
              </div>
              <div class="form-field">
                <label class="field-label" for="web-company-nis">NIS employer #</label>
                <input
                  id="web-company-nis"
                  class="text-input"
                  value={company.nisEmployerRegistrationNumber}
                  maxlength={40}
                  autocomplete="off"
                  oninput={(event) =>
                    updateCompany({ nisEmployerRegistrationNumber: event.currentTarget.value })}
                />
              </div>
            </div>

            <div class="web-logo-field">
              <span class="field-label">Logo</span>
              <div class="logo-uploader-row">
                <div
                  class={`logo-dropzone web-logo-dropzone ${dragOver ? 'is-dragover' : ''}`}
                  role="button"
                  tabindex="0"
                  aria-label="Upload company logo"
                  onclick={() => fileInput?.click()}
                  onkeydown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      fileInput?.click();
                    }
                  }}
                  ondragover={(event) => {
                    event.preventDefault();
                    dragOver = true;
                  }}
                  ondragleave={() => (dragOver = false)}
                  ondrop={(event) => {
                    event.preventDefault();
                    dragOver = false;
                    const file = event.dataTransfer?.files?.[0];
                    if (file) void handleLogoFile(file);
                  }}
                >
                  {#if logoAsset}
                    <span class="logo-thumb">
                      <img src={logoAsset.dataUrl} alt="Company logo preview" />
                    </span>
                  {:else}
                    <span class="logo-drop-placeholder">
                      <ActionIcon name="upload" />
                      <span>{logoBusy ? 'Processing…' : 'Drop logo here or click to upload'}</span>
                    </span>
                  {/if}
                </div>
                {#if logoAsset}
                  <button type="button" class="btn-secondary web-logo-remove" onclick={handleRemoveLogo}>
                    Remove logo
                  </button>
                {/if}
                <input
                  bind:this={fileInput}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  class="sr-only"
                  tabindex="-1"
                  aria-hidden="true"
                  onchange={(event) => {
                    const input = event.currentTarget;
                    const file = input.files?.[0];
                    input.value = '';
                    if (file) void handleLogoFile(file);
                  }}
                />
              </div>
              <p class="web-field-note">PNG, JPG, WebP or SVG (max 2 MB)</p>
              {#if logoBusy}
                <p class="web-field-note" role="status">Processing logo…</p>
              {/if}
              {#if logoError}
                <p class="web-inline-note" role="alert">{logoError}</p>
              {/if}
            </div>
          </div>
        {/if}
      </section>
      {/if}

      <div class="ledger-inner web-ledger">
        <div class="ledger-pad">
          {#snippet payPeriod()}
            <PeriodStepper
              label={monthHeading(period.year, period.month)}
              {prevDisabled}
              {nextDisabled}
              onStep={(direction) => direction < 0 ? goPrev() : goNext()}
              onCurrent={atMaxPeriod ? undefined : goThisMonth}
            />
          {/snippet}
          {#if embedded}
            <header class="suite-head">
              <h1>Payslips</h1>
              {@render payPeriod()}
            </header>
            {#if staffStore.rows.length > 1}
              <div class="suite-staff-strip" role="tablist" aria-label="Employees for this month">
                {#each staffStore.rows as row, index (row.id)}
                  <div
                    class={[
                      'suite-staff-chip',
                      row.id === staffStore.activeRowId && 'is-active',
                    ]}
                  >
                    <button
                      type="button"
                      class="suite-staff-chip-select"
                      role="tab"
                      aria-selected={row.id === staffStore.activeRowId}
                      onclick={() => staffStore.selectRow(row.id)}
                    >
                      {row.fullName.trim() || `Employee ${index + 1}`}
                    </button>
                    <button
                      type="button"
                      class="suite-staff-chip-remove"
                      aria-label={`Remove ${row.fullName.trim() || `Employee ${index + 1}`}`}
                      onclick={() => staffStore.removeRow(row.id)}
                    >
                      <ActionIcon name="close" size={12} />
                    </button>
                  </div>
                {/each}
                <button
                  type="button"
                  class="suite-link-btn suite-staff-strip-add"
                  onclick={() => staffStore.addRow()}
                >
                  + Add employee
                </button>
              </div>
            {/if}
          {:else}
          <header class="ledger-head">
            <div class="ledger-head-left">
              <h1 class="employee-title">{fullName}</h1>
              <div class="ledger-subtitle">
                <span>
                  Payslip <span class="subtitle-slash">/</span>
                  {monthHeading(period.year, period.month)}
                </span>
              </div>
            </div>
            <div class="ledger-net">
              <span class="net-label">NET PAY</span>
              {#if result}
                <span class="net-value num">{formatTTD(result.netPayCents)}</span>
              {:else}
                <span class="net-value web-net-withheld">—</span>
              {/if}
            </div>
          </header>

          <div class="top-rule"></div>
          {/if}

          <div class="form-grid web-form-grid">
            <div class={['form-field', embedded && 'span-2']}>
              {#if embedded && staffStore.rows.length === 1}
                <div class="suite-label-row">
                  <label class="field-label" for="web-employee-name">Employee name</label>
                  {#if copySource}
                    <button
                      type="button"
                      class="suite-link-btn"
                      onclick={() => staffStore.copyFromPeriod(copySource)}
                    >
                      Copy staff from {monthHeading(copySource.year, copySource.month)}
                    </button>
                  {:else if isPopulated}
                    <button
                      type="button"
                      class="suite-link-btn"
                      onclick={() => staffStore.addRow()}
                    >
                      + Add employee
                    </button>
                  {/if}
                </div>
              {:else}
                <label class="field-label" for="web-employee-name">Employee name</label>
              {/if}
              <input
                id="web-employee-name"
                class="text-input"
                value={form.employeeName}
                placeholder="Full name"
                maxlength={120}
                autocomplete="off"
                oninput={(event) => updateForm({ employeeName: event.currentTarget.value })}
              />
            </div>

            {#if !embedded}
              <div class="form-field">
                <span class="field-label">Pay period</span>
                {@render payPeriod()}
              </div>
            {/if}

            <div class="web-form-row-3 span-2">
              <div class="form-field">
                <label class="field-label" for="web-pay-date">Pay date</label>
                <DateInput
                  id="web-pay-date"
                  value={form.payDate}
                  invalid={payDateInvalid}
                  autocomplete="off"
                  onChange={(iso) => updateForm({ payDate: iso })}
                  onValidityChange={(incomplete) => {
                    payDateIncomplete = incomplete;
                  }}
                />
              </div>

              <div class="form-field">
                <label class="field-label" for="web-dates-worked">
                  Dates worked <span class="field-optional">(optional)</span>
                </label>
                <MonthRangePicker
                  id="web-dates-worked"
                  year={period.year}
                  month={period.month}
                  startDate={form.startDate}
                  endDate={form.endDate}
                  onChange={(start, end) => updateForm({ startDate: start, endDate: end })}
                />
              </div>

              <div class="form-field">
                <label class="field-label" for="web-dob">
                  Date of birth <span class="field-optional">(optional)</span>
                </label>
                <DateInput
                  id="web-dob"
                  value={form.dateOfBirth}
                  invalid={dobInvalid || datesOrderInvalid}
                  autocomplete="bday"
                  onChange={(iso) => updateForm({ dateOfBirth: iso })}
                  onValidityChange={(incomplete) => {
                    dobIncomplete = incomplete;
                  }}
                />
              </div>
            </div>

            {#if dateError}
              <p class="web-inline-note span-2" role="alert">{dateError}</p>
            {/if}
          </div>

          <div class="hairline"></div>
          <div class="gross-row">
            <label class="gross-label" for="web-gross">Gross salary</label>
            <CurrencyInput
              id="web-gross"
              valueCents={form.grossSalaryCents}
              onChange={(cents) => {
                if (cents !== form.grossSalaryCents) updateForm({ grossSalaryCents: cents });
              }}
              ariaLabel="Gross salary"
              size="gross"
            />
          </div>

          <div class="hairline"></div>

          <section class="ledger-section">
            <div class="section-head">
              <span class="section-label">BENEFITS / ALLOWANCES</span>
              <button type="button" class="add-link" onclick={handleAddBenefit}>
                <ActionIcon name="plus" />
                <span>Add benefit</span>
              </button>
            </div>
            {#each form.additions as line (line.id)}
              <div class="ledger-row">
                <div class="ledger-row-main">
                  <input
                    class="row-label-input"
                    value={line.label}
                    maxlength={100}
                    placeholder="Benefit label"
                    aria-label="Benefit label"
                    oninput={(event) =>
                      updateBenefit(line.id, { label: event.currentTarget.value })}
                  />
                  <span class="taxable-control">
                    <span>Taxable</span>
                    <ToggleSwitch
                      checked={line.payeTaxable}
                      label={`Taxable ${line.label || 'benefit'}`}
                      onChange={(on) =>
                        updateBenefit(line.id, {
                          treatment: on
                            ? line.treatment === 'CUSTOM'
                              ? 'TI'
                              : line.treatment
                            : 'CUSTOM',
                          payeTaxable: on,
                          hscEmolument: on,
                        })}
                    />
                  </span>
                  <CurrencyInput
                    valueCents={line.amountCents}
                    ariaLabel={`${line.label || 'Benefit'} amount`}
                    onChange={(cents) => {
                      if (cents !== line.amountCents) {
                        updateBenefit(line.id, { amountCents: cents });
                      }
                    }}
                    size="row"
                  />
                </div>
                <button
                  type="button"
                  class="row-remove"
                  aria-label={`Remove ${line.label || 'benefit'}`}
                  onclick={() => removeBenefit(line.id)}
                >
                  <ActionIcon name="trash" />
                </button>
              </div>
            {/each}
          </section>

          <section class="ledger-section">
            <div class="section-head">
              <span class="section-label">OTHER DEDUCTIONS</span>
              <button type="button" class="add-link" onclick={handleAddDeduction}>
                <ActionIcon name="plus" />
                <span>Add deduction</span>
              </button>
            </div>
            {#each form.deductions as line (line.id)}
              <div class="ledger-row">
                <div class="ledger-row-main deduction">
                  <input
                    class="row-label-input"
                    value={line.label}
                    maxlength={100}
                    placeholder="Deduction label"
                    aria-label="Deduction label"
                    oninput={(event) =>
                      updateDeduction(line.id, { label: event.currentTarget.value })}
                  />
                  <CurrencyInput
                    valueCents={line.amountCents}
                    ariaLabel={`${line.label || 'Deduction'} amount`}
                    onChange={(cents) => {
                      if (cents !== line.amountCents) {
                        updateDeduction(line.id, { amountCents: cents });
                      }
                    }}
                    size="row"
                  />
                </div>
                <button
                  type="button"
                  class="row-remove"
                  aria-label={`Remove ${line.label || 'deduction'}`}
                  onclick={() => removeDeduction(line.id)}
                >
                  <ActionIcon name="trash" />
                </button>
              </div>
            {/each}
          </section>
        </div>

        {#if result && result.grossCashCents > 0}
          <section class={embedded ? 'suite-summary-band' : 'summary-panel'} aria-label="Payslip summary">
            {#if embedded}
              <div class="suite-band-lines">
                <div class="suite-band-line">
                  <span style="color: var(--ink); font-weight: 600;">Gross Pay</span>
                  <span>{formatTTD(result.grossCashCents)}</span>
                </div>
                {#if result.nisEmployeeCents !== 0}
                  <div class="suite-band-line">
                    <span>NIS</span>
                    <span>−{formatTTD(result.nisEmployeeCents)}</span>
                  </div>
                {/if}
                {#if result.healthSurchargeCents !== 0}
                  <div class="suite-band-line">
                    <span>Health Surcharge</span>
                    <span>−{formatTTD(result.healthSurchargeCents)}</span>
                  </div>
                {/if}
                {#if hasEstimatedPaye}
                  <div class="suite-band-line">
                    <span class="summary-paye-toggle">
                      <span>{form.includePaye ? 'PAYE' : 'Include PAYE'}</span>
                      <ToggleSwitch
                        checked={form.includePaye}
                        label="Include PAYE"
                        onChange={(on) => updateForm({ includePaye: on })}
                      />
                    </span>
                    {#if form.includePaye && result.payeCents !== 0}
                      <span>−{formatTTD(result.payeCents)}</span>
                    {/if}
                  </div>
                {/if}
                {#if otherDeductions !== 0}
                  <div class="suite-band-line">
                    <span>Other Deductions</span>
                    <span>−{formatTTD(otherDeductions)}</span>
                  </div>
                {/if}
              </div>
              <div class="suite-band-total">
                <span class="suite-band-total-label">Net Pay</span>
                <span class="suite-band-total-value">{formatTTD(result.netPayCents)}</span>
              </div>
              {#if result.nisEmployerCents !== 0}
                <p class="suite-band-note">
                  <span>NIS employer contribution</span>
                  <span>{formatTTD(result.nisEmployerCents)}</span>
                </p>
              {/if}
            {:else}
              <p class="section-label summary-label">SUMMARY</p>
              <div class="summary-row">
                <span class="summary-row-label is-strong">Gross Pay</span>
                <span class="summary-row-value num">{formatTTD(result.grossCashCents)}</span>
              </div>
              {#if result.nisEmployeeCents !== 0}
                <div class="summary-row">
                  <span class="summary-row-label">NIS</span>
                  <span class="summary-row-value num">−{formatTTD(result.nisEmployeeCents)}</span>
                </div>
              {/if}
              {#if result.healthSurchargeCents !== 0}
                <div class="summary-row">
                  <span class="summary-row-label">Health Surcharge</span>
                  <span class="summary-row-value num">
                    −{formatTTD(result.healthSurchargeCents)}
                  </span>
                </div>
              {/if}
              {#if hasEstimatedPaye}
                <div class="summary-row summary-paye-row">
                  <span class="summary-row-label summary-paye-toggle">
                    <span>{form.includePaye ? 'PAYE' : 'Include PAYE'}</span>
                    <ToggleSwitch
                      checked={form.includePaye}
                      label="Include PAYE"
                      onChange={(on) => updateForm({ includePaye: on })}
                    />
                  </span>
                  {#if form.includePaye && result.payeCents !== 0}
                    <span class="summary-row-value num">−{formatTTD(result.payeCents)}</span>
                  {/if}
                </div>
              {/if}
              {#if otherDeductions !== 0}
                <div class="summary-row">
                  <span class="summary-row-label">Other Deductions</span>
                  <span class="summary-row-value num">−{formatTTD(otherDeductions)}</span>
                </div>
              {/if}
              <div class="summary-hairline"></div>
              <div class="summary-net">
                <span>Net Pay</span>
                <span class="summary-net-value num">{formatTTD(result.netPayCents)}</span>
              </div>
              {#if result.nisEmployerCents !== 0}
                <p class="summary-employer">
                  NIS employer contribution: {formatTTD(result.nisEmployerCents)}
                </p>
              {/if}
            {/if}
          </section>
        {:else if calcError}
          <p class="web-missing-copy" role="alert">{calcError}</p>
        {/if}

        {#if estimateResult && estimateResult.grossCashCents > 0}
          <CalculationDetails result={estimateResult} estimated payeExcluded={!form.includePaye} />
        {/if}

        <div class={embedded ? undefined : 'ledger-actions-pad'}>
          {#if negativeNet}
            <p class="ledger-error" role="alert">
              Deductions are higher than gross pay.
            </p>
          {/if}
          {#if exportError}
            <p class="ledger-error web-export-error" role="alert">{exportError}</p>
          {/if}
          {#if lastSavedFileName && !dirtySinceDownload}
            <p class="web-saved-status" role="status">Saved {lastSavedFileName}</p>
          {/if}
          <div class={embedded ? 'suite-actions' : 'ledger-actions'}>
            <button
              type="button"
              class={[embedded ? 'suite-btn-secondary suite-action-lead' : 'ghost-action', 'web-reset-btn']}
              onclick={handleResetClick}
            >
              <ActionIcon name="reset" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              class={embedded ? 'suite-btn-secondary' : 'ghost-action'}
              onclick={handlePreview}
              disabled={!canCalculate || negativeNet}
              title={actionsTitle}
            >
              <ActionIcon name="preview" />
              <span>Preview</span>
            </button>
            <button
              type="button"
              class={embedded ? 'suite-btn-secondary' : 'ghost-action'}
              onclick={() => { void handlePrint(); }}
              disabled={!canCalculate || negativeNet || printing}
              title={actionsTitle}
            >
              <ActionIcon name="print" />
              <span>{printing ? 'Preparing…' : 'Print'}</span>
            </button>
            <div class="email-wrap" bind:this={emailWrap}>
              <button
                type="button"
                class={embedded ? 'suite-btn-secondary' : 'ghost-action'}
                aria-expanded={emailOpen}
                onclick={() => (emailOpen = !emailOpen)}
                disabled={!canCalculate || negativeNet}
                title={actionsTitle}
              >
                <ActionIcon name="mail" />
                <span>Email summary</span>
              </button>
              {#if emailOpen && canCalculate && !negativeNet}
                <div
                  class="email-popover web-email-popover"
                  role="dialog"
                  aria-label="Email payslip summary"
                >
                  <p class="popover-title">Email summary</p>
                  <p class="popover-copy">Download the PDF first to attach it to your email.</p>
                  <div class="popover-actions">
                    <button
                      type="button"
                      class="popover-btn"
                      onclick={() => { void handleCopySummary(); }}
                    >
                      <ActionIcon name="copy" />
                      <span>Copy summary</span>
                    </button>
                    <a class="popover-btn" href={mailtoHref} onclick={() => (emailOpen = false)}>
                      <ActionIcon name="mail" />
                      <span>Open email</span>
                    </a>
                  </div>
                </div>
              {/if}
            </div>
            <button
              type="button"
              class={embedded ? 'suite-btn-primary' : 'btn-primary'}
              onclick={() => { void handleExport(); }}
              disabled={!canCalculate || exporting || negativeNet}
              title={exportTitle}
            >
              <ActionIcon name="download" />
              <span>{exporting ? 'Exporting…' : 'Download PDF'}</span>
            </button>
          </div>
        </div>
      </div>
    </svelte:element>
  </div>

  {#if toast}
    <div
      class={`toast ${
        toast.kind === 'error' ? 'toast-error' : toast.kind === 'info' ? 'toast-info' : ''
      }`}
      role={toast.kind === 'error' ? 'alert' : 'status'}
    >
      <span>{toast.text}</span>
      <button type="button" class="toast-close" onclick={() => (toast = null)} aria-label="Dismiss">
        <ActionIcon name="close" />
      </button>
    </div>
  {/if}

  {#if previewProjection}
    <PreviewModal projection={previewProjection} onClose={() => (previewProjection = null)} />
  {/if}

  {#if resetConfirmOpen}
    <Modal title="Reset this payslip?" onClose={() => (resetConfirmOpen = false)} width={480}>
      <p class="modal-copy">
        {#if embedded}
          This clears this employee's details, benefits, and deductions. Other employees and
          downloaded PDFs stay intact.
        {:else}
          This clears the company details, logo, employee details, benefits, deductions and pay
          period. Downloaded PDFs stay on your device.
        {/if}
      </p>
      {#snippet footer()}
        <button
          type="button"
          class="btn-secondary"
          onclick={() => (resetConfirmOpen = false)}
        >
          Cancel
        </button>
        <button type="button" class="btn-danger" onclick={resetAll}>Reset</button>
      {/snippet}
    </Modal>
  {/if}

  {#if !embedded}
    <div id="print-root">
      {#if projection}
        <PayslipSheet projection={projection} />
      {/if}
    </div>
  {/if}
</div>

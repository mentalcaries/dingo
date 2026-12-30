# Dingo Web Suite Specification

Single source of truth for planning, implementing, polishing, and reviewing the **Dingo Web Suite**. Update the checklist in §6 as each stage completes.

> All rules in [AGENTS.md](../AGENTS.md) apply throughout this spec.

---

## 1. Scope & Non-Goals

- **In scope (Web-only)**: The non-desktop entry branch in `src/routes/+page.svelte` becomes the Dingo Web Suite with `Overview` + 5 tools + shared `Company` slide-over drawer.
- **Out of scope**: Do **not** modify `src/v2/DesktopApp.svelte`, `src-tauri/`, or rebuild `Dingo.app`. Do **not** add user accounts, backend servers, cloud sync, or automated filing APIs.
- **Design reference**: `design/tt-payslip.pen`, page **`Suite`** (see [SUITE_MOCKUPS.md](./SUITE_MOCKUPS.md)):

| Screen / Asset | Pencil Node ID | Purpose |
| --- | --- | --- |
| Custom Icon Set | `UfBAD` | 7 bespoke geometric SVG icons matching the folded-slip Dingo mark |
| Overview — Calendar Ledger | `G9quHM` | Default landing screen with upcoming deadlines + 2-column tool index |
| Payslips Active | `J93O2` | Single-employee payslip generator inside the suite shell (no inline company row) |
| Company Drawer Open | `CnoQb` | Shared `420px` right-hand drawer persisted in browser |
| NIS Payments | `Huf7l` | Monthly NIBTT remittance worksheet + official online CSV export |
| Health Surcharge & PAYE | `iGyko` | Monthly BIR remittance worksheet |
| Quarterly Taxes | `aNVNM` | Quarterly Green Fund, Business Levy & Corporation Tax calculator |
| Income Tax Estimator | `xvQft` | Annual personal income tax estimator |

---

## 2. Locked Copy & Restraint Rules

- **Sidebar navigation (exact labels)**:
  1. `Overview`
  2. `Payslips`
  3. `NIS Payments`
  4. `Health Surcharge & PAYE`
  5. `Quarterly Taxes`
  6. `Income Tax`
  - Pinned bottom row: `Company` (displays saved company/trade name once entered, or `Company details` when empty)
- **Overview deadline labels (exact, zero qualifiers)**:
  - `Quarterly Taxes` (end of quarter: 31 Mar, 30 Jun, 30 Sep, 31 Dec)
  - `Health Surcharge & PAYE` (15th of following month)
  - `NIS payments` (15th of following month)
- **Standard labels**: `NIS employer contribution`, `Calculation details`, `Download PDF`, `Print`, `Preview`, `Export CSV`, `Clear`, `Save`.
- **Forbidden everywhere in UI & PDFs**:
  - No `"grace period"`, no Monday-counting explainers, no `"Age exemption or partial month"` labels, no `"Paid by employer, not deducted from employee pay"`.
  - No `PREVIEW`, `ESTIMATE`, `ONE-TIME`, `COMING SOON`, `BETA`, or `NEW` badges.
  - No `$0.00` statutory, deduction, levy, or tax-bracket rows.
  - No `Page 1 of 1` on single-page PDFs (page numbers appear only when `pageCount > 1`).
  - No generic Lucide / React Icons / shadcn-style icons in suite navigation or tool headers.
  - No color pickers, emojis, gradients, lock icons, or legal disclaimer walls inside the workspace.

---

## 3. Architecture, State & Persistence Contract

- **Suite navigation**: Reactive client-side view state (synced with URL hash, e.g., `#overview`, `#payslips`, `#nis`, `#bir`, `#levies`, `#income-tax`), defaulting to **`Overview` (`G9quHM`)**. Every deadline item and tool row navigates straight to its tool.
- **Shared Company store (`src/v2/suite/companyStore.svelte.ts`)**:
  - Persists company text fields in `localStorage` (`legalName`, `tradeName`, `address`, `phone`, `email`, `formationMonth` as `MM/YYYY` optional, `birFileNumber`, `payeAccountNumber`, `nisEmployerRegistrationNumber`).
  - Persists uploaded logo asset in `IndexedDB` (same `processLogoFile` processing pipeline as Payslips).
  - Controlled solely from the shared `420px` **`Company` slide-over drawer (`CnoQb`)** pinned at the bottom of the left sidebar.
  - Drawer includes explicit **`Save`** and **`Clear`** actions (`Clear` wipes both `localStorage` fields and `IndexedDB` logo for shared computers).
  - **Payslips** removes its inline company disclosure row and reads directly from this shared store.
- **Shared Monthly Payroll Store (`src/v2/suite/staffStore.svelte.ts`)**:
  - Persists per-month payroll rows in browser `localStorage` (`dingo.web.payroll.v1`), keyed by `YYYY-MM`, alongside the active pay period (`{ year, month }`) and active payslip employee.
  - Shared live across **`Payslips`**, **`NIS Payments`**, and **`Health Surcharge & PAYE`** — entering or editing an employee in any of the three immediately reflects in the other two.
  - Row shape: `id`, `fullName`, `nisNumber` (optional, 9 digits), `dateOfBirth` (optional), `dateEmployed` (optional), `payDate` (optional), `startDate` / `endDate` (optional worked range), `grossSalaryCents`, `additions`, `deductions`, `includePaye`, `payeTouched`.
  - When stepping into an empty month while another month has staff, offers a quiet **`Copy staff from <Month>`** action that copies employee profile fields, base salary, `includePaye`, and recurring items while resetting `startDate`/`endDate` to full month and `payDate` to today.
- **Single Shared Payroll Engine (`src/v2/suite/payrollCalc.ts`)**:
  - `computeSuiteEmployeePayroll(row, period)` wraps `calculatePayroll` (`src/domain/payroll.ts`) for **`Payslips`**, **`NIS Payments`**, **`Health Surcharge & PAYE`**, and **`NIBTT CSV`** export so partial-month proration, counted Mondays (`startDate..endDate`), age/Class Z rules, benefits, deductions, and `includePaye` match to the exact cent everywhere.

---

## 4. Domain & Math Specifications

All monetary math uses integer cents. Existing `src/domain/` engines are reused with zero duplication.

### 4.1 NIS Payments (`Huf7l`)
- Reuses `computeNisMonth` (`src/domain/nis.ts`) and `getRateTableForPeriod` (`src/domain/rates/schedules.ts`: 2026 `16.2%`, 2027 `19.2%` from 4 Jan 2027).
- Shows per-employee Gross, Employee NIS, and `NIS employer contribution`, plus `#E6F8DB` **Total NIBTT Remittance** band (`Employee NIS + NIS employer contribution`).
- Optional inline fields per row (or clean expandable/compact edit row): `NIS #`, `Date of birth`, `Date employed`, `Dates worked` — kept unobtrusive so quick calculation stays fast.

### 4.2 Official NIBTT Online Upload CSV (`src/domain/nibttCsv.ts`)
Must match NIBTT's documented Online NI Payment format (`https://apps.nibtt.net/EOBP/docs/NI184.csv`):

- **Exact 11-column header** (no trailing space, exact casing):
  ```csv
  NationalInsuranceNumber,Surname,FirstName,DateOfBirth,DateEmployed,SalaryForPeriod,Week1,Week2,Week3,Week4,Week5
  ```
- **Formatting rules**:
  - Alphanumeric characters and spaces only where appropriate — strip `$`, `,`, `.`, `-`, and other punctuation from names and numeric fields.
  - `NationalInsuranceNumber`: 9 digits only.
  - `Surname` / `FirstName`: split from `fullName` (last token → `Surname`, remaining leading tokens → `FirstName`; allow explicit override if edited; uppercase cleanly). Single-word names use `fullName` as `Surname` and `0` as `FirstName`.
  - `DateOfBirth`, `DateEmployed`: strictly `yyyymmdd` (or `0` when omitted).
  - `SalaryForPeriod`: integer cents (`TT$ 10,000.00` → `1000000`).
  - `Week1`–`Week5`: derived from `NisMonthResult.weeks[i]` as `employeeCents + employerCents` (covers standard & Class Z); `0` for unworked weeks and `0` for `Week5` in 4-Monday months.
  - **Zero blank fields**: every missing/empty field outputs `0` (never blank, never `-`).
  - **Filename**: `<EmployerName>_NI184_<YYYY-MM>.csv` (alphanumeric-safe company name, fallback `Dingo`).
- **Pre-export validation**:
  - Require a valid 9-digit `NationalInsuranceNumber` and non-empty employee name on each row when clicking **`Export CSV`**; surface missing rows inline clearly without blocking PDF/on-screen calculation.
  - Verify byte/field accuracy with unit tests covering 4-Monday months, 5-Monday months, partial-month worked ranges, Class Z, omitted DOB/dateEmployed, punctuation stripping, and 2026 vs 2027 rate tables.
- **Note**: NIBTT's published sample file contains illustrative placeholder week integers; isolating formatting in `src/domain/nibttCsv.ts` allows adjusting a single line if live portal validation reveals any discrepancy.

### 4.3 Health Surcharge & PAYE (`iGyko`)
- Reuses `calculatePayroll` (`src/domain/payroll.ts`) with `payeMethod: 'annualized'` for each employee in the shared session staff list.
- Displays per-employee Gross, Health Surcharge, PAYE (omit column/row values that are zero where appropriate; omit zero statutory lines in summary/PDF), and Total BIR.
- `#E6F8DB` **Total BIR Remittance** band shows Health Surcharge + PAYE = total due on the 15th.
- Keeps Health Surcharge strictly separate from NIS totals.

### 4.4 Quarterly Taxes (`src/domain/levies.ts`)
- Quarter selector (`Q1–Q4` for selected year, e.g., `Q4 2026 · Oct–Dec`).
- Inputs: `Quarterly revenue` (`CurrencyInput`), `Quarterly net profit` (optional `CurrencyInput`).
- Company age rule: Reads optional `Date formed (MM/YYYY)` from `Company` details (auto-evaluating the 3-year / 36-month Business Levy exemption per quarter, including a partial-quarter post-anniversary revenue input when the 3-year mark falls inside the quarter). When no formation date is set, shows a `Company under 3 years old` toggle (default OFF).
- Turnover threshold rule: When not under 3 years old, shows an `Annual revenue under TT$ 360,000` toggle (default OFF; exempts Business Levy when ON).
- Rates & IRD credit rule:
  - `Green Fund Levy`: `0.3%` (`30 bps`, half-up) on quarterly revenue — **always applies from Day 1**, regardless of Business Levy exemption.
  - `Corporation Tax`: `30%` (`3000 bps`, half-up) on quarterly net profit (when `> 0`).
  - `Business Levy`: `0.6%` (`60 bps`, half-up) on quarterly revenue (or post-anniversary revenue for a split quarter), exempt under 3 years or under TT$ 360,000 annual revenue. Corporation Tax credits against Business Levy (CTA s. 3A / s. 109(3)) — you pay `max(Corporation Tax, Business Levy)` plus Green Fund Levy.
  - Zero-value lines are omitted from the UI ledger, summary, and PDF.
  - `Total Quarterly Taxes`: `Green Fund Levy + Corporation Tax + Business Levy balance`.

### 4.5 Income Tax Estimator (`src/domain/incomeTax.ts`)
- Tax year selector (default current year).
- Inputs: `Annual gross income` (`CurrencyInput`), optional annual NIS deduction (`CurrencyInput` or computed helper).
- Reuses `PAYE_2026_2027` (`src/domain/rates/schedules.ts`):
  - Personal allowance: `TT$ 90,000.00`
  - Deductible NIS: `70%` of annual employee NIS, capped by `combinedPoolCapAnnualCents` (`TT$ 60,000.00`)
  - Brackets: `25%` up to `TT$ 1,000,000.00` chargeable income, `30%` above
- Omit the `30%` bracket row (and any zero row) when `0`.
- Outputs **Annual Tax** in `#E6F8DB` + quiet monthly equivalent (`÷ 12`, rounded half-up to cents).

### 4.6 T&T Deadlines (`src/domain/deadlines.ts`)
- Pure function computing the next upcoming dates from `todayInPortOfSpain()` (`America/Port_of_Spain`):
  - `Quarterly Taxes` → end of current/next quarter (`31 Mar`, `30 Jun`, `30 Sep`, `31 Dec`)
  - `Health Surcharge & PAYE` → `15th` of following month (or current month if before/on the 15th)
  - `NIS payments` → `15th` of following month (or current month if before/on the 15th)
- Each deadline carries `{ id, label, date, formattedDate, targetTool }` — no filler qualifiers.

---

## 5. UI/UX Consistency & PDF/Print Parity

- **Custom geometric icons (`src/v2/SuiteIcon.svelte`)**: Bespoke SVG icons extracted from `UfBAD` (`Overview`, `Payslips`, `NIS Payments` nib-inspired monogram, `Health Surcharge & PAYE` clipped slip + medical cross, `Quarterly Taxes`, `Income Tax`, `Company`). Zero Lucide icons in suite navigation or tool headers.
- **Reused components**:
  - `CurrencyInput.svelte` (strict numeric-only sanitizer, bordered input, label focus)
  - `DateInput.svelte` & `MonthRangePicker.svelte`
  - `ToggleSwitch.svelte`
  - `CalculationDetails.svelte` (closed-by-default native `<details>`, hides zero rows)
  - `BrandMark.svelte` / `LogoPreview.svelte`
- **Visual tokens (`src/styles/app.css`)**: `#FFFFFF` workspace, `#EAF5FA` `224px` left rail (`1px` `#D2DFE4` right border), `#BDECFD` active pill, `#E6F8DB` summary band, `#8FE56E` primary CTA (`#1D2523` text), `#1D2523` ink rules, `DM Sans` with `tabular-nums`.
- **PDF & Print parity (`src/pdf/suiteReports.ts`)**:
  - Reuses `src/pdf/render.ts` primitives, fonts, margins, logo embedding, company header block, natural totals positioning, and single-page footer (no `Page 1 of 1`).
  - `Print` and `Download PDF` on **every** tool render the exact same `pdf-lib` bytes (via `printPdfBytes` / hidden `blob:` iframe + fallback).
  - Clean filenames: `<CompanyName>_NIS_<YYYY-MM>.pdf`, `<CompanyName>_BIR_<YYYY-MM>.pdf`, `<CompanyName>_QuarterlyTaxes_<YYYY-QN>.pdf`, `<CompanyName>_IncomeTax_<YYYY>.pdf`.

---

## 6. Planned vs. Implemented Checklist

### Phase 1 — Domain Modules & Unit Tests
- [x] `src/domain/deadlines.ts` + tests
- [x] `src/domain/levies.ts` + tests
- [x] `src/domain/incomeTax.ts` + tests
- [x] `src/domain/nibttCsv.ts` + tests (exact 11-column NIBTT format, 4/5-Monday, Class Z, zero-fill, punctuation strip, validation)

### Phase 2 — Suite Shell, Custom Icons & Shared Stores
- [x] `src/v2/SuiteIcon.svelte` (7 custom geometric SVGs from `UfBAD`)
- [x] `src/v2/suite/companyStore.svelte.ts` (`localStorage` + `IndexedDB` logo + `Clear`)
- [x] `src/v2/suite/staffStore.svelte.ts` (session-only list shared by NIS & PAYE/HS)
- [x] `src/v2/suite/CompanyDrawer.svelte` (`420px` slide-over drawer matching `CnoQb`)
- [x] `src/v2/suite/SuiteShell.svelte` (`224px` `#EAF5FA` sidebar + hash routing + responsive mobile menu)
- [x] Update `src/routes/+page.svelte` non-desktop branch to mount `SuiteApp`
- [x] Remove inline company disclosure row from `WebOneTimeApp.svelte` and connect it to `companyStore`

### Phase 3 — Views, CSV Export & PDF/Print Reports
- [x] `src/v2/suite/OverviewView.svelte` (Calendar Ledger `G9quHM` with clickable deadlines + 2-column tool index)
- [x] `src/v2/suite/NisPaymentsView.svelte` (`Huf7l` + shared staff list + `Export CSV` + `Print`/`Download PDF`)
- [x] `src/v2/suite/BirMonthlyView.svelte` (`iGyko` + shared staff list + `Print`/`Download PDF`)
- [x] `src/v2/suite/LeviesView.svelte` (`aNVNM` + `Calculation details` + `Print`/`Download PDF`)
- [x] `src/v2/suite/IncomeTaxView.svelte` (`xvQft` + `Calculation details` + `Print`/`Download PDF`)
- [x] `src/pdf/suiteReports.ts` + `src/tests/suite-pdf.test.ts` coverage for all 4 report PDFs (exact Print = PDF parity, zero-value hiding, no `Page 1 of 1`)

### Phase 4 — Polish, Visual QA & Final Review
- [x] `pnpm typecheck`, `pnpm test`, `pnpm build` clean
- [x] Chrome / Ghostscript visual verification of all screens + generated PDFs against Pencil frames and `AGENTS.md`
- [x] Verify `src/v2/DesktopApp.svelte` and `src-tauri/` are untouched
- [x] Final audit by Gemini Hydrogen against every item in this spec (`PASS` — 0 Critical, 0 Important)

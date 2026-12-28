# Track 13 — T&T Small-Business UX & Workflow Patterns

**Scope:** UX research, information architecture, screen-by-screen specs, copy, and sharing workflow for a local-first Trinidad & Tobago payslip maker (installable PWA + Tauri v2 desktop, no backend).  
**Audience:** product designer, frontend engineers, copywriter, QA.  
**Companion tracks:** `01`–`12`, `14`. Where this report shows dollar figures they are **illustrative** and must be replaced by the calculation engine output locked in `SUMMARY.md` and `09-calculation-test-matrix.md`.

---

## 0. TL;DR — twelve decisions to lock

1. **One primary job per screen.** The app has one hero verb — **Run payroll** — with a 4-tap happy path: *month → review → tweak → finalize & share*.
2. **Mondays are shown, never implied.** Every month header carries a chip like `4 Mondays · Mon 4, 11, 18, 25 Jan`. Tapping it explains the NIBTT rule.
3. **Statutory rates are not editable.** Unlike Excel, owners cannot accidentally overwrite a rate; every payslip stores the rate schedule and effective date it used.
4. **"Why this number?" is a first-class interaction.** Every statutory figure (NIS, Health Surcharge, PAYE, Employer NIS) opens the same bottom-sheet/drawer explaining the calculation in plain English, step by step.
5. **Prevent, don't just warn.** Age exemptions (60+ Health Surcharge, Class Z), Monday count, rate effective dates and negative-net-pay blocks are automatic guardrails. Warnings are reserved for things only the owner can judge.
6. **Local means private — and we say so.** No account, no cloud, no analytics on salary data. A "Hide amounts" eye toggle covers shoulder-surfing, and shared text messages carry only the minimum needed.
7. **Sharing is channel-based, not email-only.** Send matrix: **Share payslip (Web Share with PDF)** where supported → **Save PDF + attach** via mail client → **WhatsApp text** → **Copy summary** → **Print**. T&T workers often have WhatsApp and no email.
8. **No batch BCC, ever.** Each worker gets their own message. The app never composes one message containing multiple employees' pay.
9. **Phone-first layout, desktop-efficient.** Bottom tab bar and card layouts under 768 px; sidebar + split-pane master/detail at ≥ 1024 px. Touch targets ≥ 44 px.
10. **Plain-language labels with TT$ and `DD/MM/YYYY`.** "Take-home pay (net pay)" not "Net"; "NIS" always paired with "National Insurance" on first use.
11. **Immutable history + visible backups.** Finalized batches snapshot rates, Monday dates and line items. Dashboard nudges backup when overdue; Backup screen shows last backup and storage use.
12. **Remittance is part of the workflow.** Each finalized month produces a "What to pay by the 15th" card (NIBTT total vs IRD total), a local paid/not-paid tracker with reference notes, and a TD4 reminder in February.

---

## 1. Research: what T&T employers must do (and where they trip)

### 1.1 Statutory obligations at a glance

| Obligation | Authority | Rule (as published) | UX consequence |
|---|---|---|---|
| Deduct NIS at source and remit combined employee + employer NIS | NIBTT (National Insurance Act, Chap. 32:01) | Deduct no later than when wages are paid. Remit to NIBTT "on or before the last day of the month", with a **grace period to the 15th of the following month**. If not paid by the 15th: **25% penalty** from the 16th and **15% p.a. interest** on the total (contributions + penalty) from the 16th of the second month. | Dashboard deadline card; remittance totals; copy-to-clipboard; "Mark as paid" with reference. |
| Submit contribution data (NI 184 + NI 187) | NIBTT | Due by the last day of the month; not late until after the **15th of the following month**. Late/non-submission: **TT$1,000 + TT$20/day**; up to TT$1,000 for inaccurate/incomplete data. | Help explains forms; finalized batch exposes per-month totals and Monday count needed to fill NI 184. (Form auto-fill is not required for v1.) |
| Count contribution weeks for monthly-paid staff | NIBTT | "Where salaries are paid in respect of a fortnight or calendar month, the number of contributions due are based on the **number of Mondays in the said fortnight or month**." Contribution week = Monday–Sunday. | Auto-count Mondays; show dates; allow an override only with a reason (see §5.4). |
| Deduct Health Surcharge and remit with PAYE | IRD (Health Surcharge Act, Chap. 75:05) | **TT$8.25/week** if monthly emoluments > TT$469.99 (or weekly > TT$109.00), else **TT$4.80/week**. Exempt: under 16, 60 and over, or pension-only income. Employee-only; remitted on the **PAYE/Health Surcharge Monthly Return by the 15th** of the following month. | Auto tier + auto age exemption from DOB; "Why?" shows weekly rate × Mondays; DOB required for every employee. |
| Deduct PAYE and remit | IRD (Income Tax Act, Chap. 75:01; PAYE Regulations) | Deduct each pay; remit by the **15th of the month following** deduction. Late: **25% of the deduction or TT$40, whichever is greater**, plus **20% p.a. interest**; summary conviction fine up to TT$30,000 and/or 2 years. | PAYE shown with annualised "why"; deadline card groups PAYE + Health Surcharge as "IRD". |
| Issue payslips | IRD | "The PAYE Regulations require the employer to give a statement of emoluments paid and the taxes deducted for each pay period (pay slips)." | Payslip PDF + accessible HTML preview; print layout. |
| Keep records | IRD / NIBTT | IRD: keep records of earnings and tax deducted and make them available for inspection (penalty for non-compliance TT$15,000 and/or 2 years). | Immutable history, per-employee YTD, JSON backup export/import, backup nudges. |
| Year-end certificates | IRD | Issue **TD4** certificates to each employee and submit a copy plus **TD4 Summary** to IRD **no later than the last day of February** following the income year. | February dashboard reminder; Help explains what to do. TD4 export is a sensible v1.1 feature. |
| Register as employer / register workers | NIBTT / IRD | Register within 14 days of hiring first employee (NIBTT); employee gives BIR file number and TD1 to employer. Domestics, casual agricultural workers and paid apprentices are covered. | Onboarding asks for BIR/PAYE/NIS numbers (skippable) with "Where do I find this?"; glossary explains TD1/TD4. |

> **Weekend/holiday rule:** Tolley (LexisNexis) notes that where the 15th falls on a weekend the deadline is treated as the next available working day. IRD's own page simply says "on or before the 15th". UX: show `Due 15 Jan 2027`; when the 15th is a Saturday/Sunday show `Due Mon 17 Jan (15th is a Sunday)` with a tooltip citing both.

### 1.2 Remittance calendar (what the app computes)

For a payroll month `M` (e.g. January 2027):

| What | Who collects | Due | Basis |
|---|---|---|---|
| PAYE + Health Surcharge (employee deductions) | IRD | 15th of `M+1` (next working day if weekend) | Monthly return |
| NIS employee + NIS employer | NIBTT | 15th of `M+1` grace (statutory due date: last day of `M`) | NI 184 + NI 187 |
| TD4 certificates + TD4 summary | IRD | Last day of February of the following year | Annual |

The two deadlines share the same date (the 15th), which is why the UI groups them as **"Pay over by 15 <Month>"** with two lines: **NIBTT** and **IRD**. Never merge them into one total without labels — they are paid to different bodies.

> First contribution weeks for January 2027 begin Monday 4 January 2027 — the same date the 2027 NIS schedule takes effect (per Track 01; confirm final numbers there).

### 1.3 Pain points → failure mode → product guardrail

| Pain point (what owners say) | How it shows up in Excel/Word | Product intervention | Where |
|---|---|---|---|
| "How many Mondays this month?" | Manual calendar counting; 4 vs 5 weeks confused with "4.33 weeks"; copying last month's NIS | Auto-chip `4 Mondays · 4, 11, 18, 25 Jan`; NIS and Health Surcharge recalc when month changes; override needs a reason | Run Payroll header; Why drawer |
| "Health Surcharge is $33, right?" | Applied $33 every month (misses 5-Monday months at $41.25); higher $8.25 rate applied to everyone including over-60s and workers under 16; tier not re-checked when pay drops | Rate auto-selected from monthly emoluments; DOB drives exemption; 30-day birthday notice before exemption starts; live tier chip (`$8.25/wk` or `$4.80/wk`) with "Why?" | Employees, Run Payroll |
| "I forgot the 70% NIS relief" / "PAYE too high" | Owner taxes full salary or applies personal allowance only; inconsistent month to month | PAYE engine always applies 70% of annual employee NIS (subject to the TT$60,000 combined cap); Why drawer shows the relief line explicitly even when it is TT$0.00 | Why drawer; Help/Rates |
| "Which NIS class is she in?" / "Rates changed in January" | Hard-coded class lookup table; old rate in copied template; transposed class | Class computed from insurable earnings on every edit; chip updates live (`Class XIV → XV`); schedules selected by effective date (5 Jan 2026, 4 Jan 2027); rates read-only with effective date shown | Employee form; Run Payroll; Help/Rates |
| "The spreadsheet broke / formatting is ugly" | Columns shift; payslips pasted into Word; inconsistent currency/date formats; formulas overwritten | Fixed payslip template; `TT$ 12,000.00` and `DD/MM/YYYY` everywhere; preview matches PDF; no layout controls | Preview; PDF |
| "Records? It's somewhere in my email / a memory stick" | No version history; file overwritten each month; TD4 totals reconstructed painfully in February | Immutable finalized batches; searchable History; per-employee YTD; one-click JSON backup + backup-age nudge; TD4 reminder | History; Backup; Dashboard |
| "I forgot the 15th deadline" | Phone reminder; late penalties 25% + interest | Deadline card counted down from last finalized month; paid/not-paid tracking; optional browser notification while app is open (no push backend) | Dashboard; Remittance card |
| "I don't want staff seeing each other's salary" | Shared Excel file emailed around; salaries visible on screen in a shop or office | Local-only storage; `Hide amounts` toggle; no single batch message; share payloads exclude NIS/BIR numbers; optional app lock (see §13) | Global; Share modal |
| "Domestic helper / casual worker 'doesn't count'" | Paid cash with no payslip or NIS | Onboarding and Help state plainly that domestic, casual agricultural and paid apprentice workers are covered; no "contractor" shortcut in v1 | Onboarding; Help |
| "Nobody explained what these deductions mean" | Confusion, disputes, distrust | Glossary, plain-language labels, per-figure explanations, printable "About your deductions" blurb in Help | Help; Why drawer |
| "No email for my worker" | Payslip cannot be delivered | Print, Save PDF, WhatsApp share; email optional on employee record | Share modal |

### 1.4 Who we're designing for

**Device reality (Trinidad & Tobago).** DataReportal's *Digital 2026: Trinidad and Tobago* reports 1.28 million internet users (84.7% of the population), 2.04 million cellular connections (135% of population, 98.2% broadband-class), and a top platform mix of Facebook/WhatsApp. ConnectivePros' 2025 summary of T&T traffic reports 68.9% Android vs 29.8% iOS. The practical conclusion is **Android-phone-first web experience** with a full desktop Tauri app for owners who do payroll at a desk.

| Archetype | Example | Payroll shape | Key needs |
|---|---|---|---|
| **Shop owner** (retail, mini-mart, pharmacy, salon) | 2–10 staff, monthly salaries, some overtime | Stable monthly pay; cash-flow sensitivity | 60-second run, take-home totals, hide amounts at counter, print or WhatsApp |
| **Contractor / trade** (construction, plumbing, electrical, landscaping) | 3–15 workers, sometimes fortnightly, site allowances, overtime | Variable pay; high worker churn | Fast add/leave, allowances presets, clear "total cost to you" |
| **Security / cleaning firm** | 10–40 guards/cleaners, overtime, shift allowances | Mostly monthly, many employees | Search, bulk add, combined batch PDF, remittance totals, confidentiality |
| **Small office / professional practice** | 1–8 staff, fixed salaries, TD1 reliefs | Simple, low variation | TD1 section, accurate PAYE, email PDF to staff |
| **Domestic employer** | 1–2 helpers, monthly | One fixed salary, maybe a bonus at Christmas | Onboarding in under 5 minutes, Guided first payslip, print/WhatsApp, no jargon |

**Jobs to be done**

- *"Get this month's payslips out to my staff correctly, before the 15th, without messing up NIS or Health Surcharge."*
- *"Tell me how much I must pay over to NIBTT and IRD, and when."*
- *"Keep a record I can show if IRD or NIBTT asks, and give TD4 figures in February."*
- *"Don't let anyone else see what I pay my staff."*

---

## 2. Design principles & voice

### 2.1 Seven principles

1. **Show the working.** No black-box numbers. Every statutory amount has a "Why?" path to a plain-English formula with the inputs and rate source.
2. **Guard the expensive mistakes.** Auto-count Mondays, auto-pick class/tier, auto-apply age exemptions, snap rates to effective dates, block negative net pay, warn when deadlines are near.
3. **Shortest path to done.** The Dashboard's primary button always knows the next step (set up → run → finalize → share → pay over).
4. **Local is a feature.** Say what stays on the device; never require an account or connection.
5. **Phone-first, thumb-friendly.** One column, big targets, bottom actions on mobile. Desktop gets density, not different rules.
6. **Plain talk, TT$.** Write like a helpful accountant sitting beside the owner — not like tax legislation.
7. **Never lose a record, never rewrite history.** Finalizing creates an immutable snapshot; corrections create a new version and say so.

### 2.2 Words we use

| Use | Avoid | Why |
|---|---|---|
| Take-home pay (net pay) | Net | Low-literacy users understand "take-home" |
| Pay before deductions (gross pay) | Gross, emoluments (unexplained) | Jargon |
| NIS (National Insurance) | N.I., contributions | Pair first use with expanded name |
| Health Surcharge | HS, HSC | Abbreviation is not familiar |
| PAYE (income tax) | Pay As You Earn, P.A.Y.E. | Say what it is |
| Mondays this month · contribution weeks | Weeks, 4.33 weeks | Matches the actual rule |
| Pay over (by 15 Feb) | Remit | "Remit" is banking language; body text may use "pay over / submit" |
| Worker / employee | Resource, headcount | Direct |
| Pay period: January 2027 | 2027-01, Jan-27 | Month name always shown |
| `TT$ 8,500.00` | `$8500`, `TTD 8500` | Consistent currency with symbol |
| `05/01/2027` or `5 January 2027` | `1/5/27`, `2027-01-05` | T&T convention is `DD/MM/YYYY` (ICU `en_TT`) |
| Tax year: 1 January – 31 December | FY, YTD (unexplained) | PAYE/TD4 follow the calendar year |

**Voice:** calm, direct, second person ("you"), short sentences, no humour in error states, never blame ("That NIS number doesn't look right" → "Enter a 9-digit NIS number, like 123456789"). Sentence case for labels, buttons and headings. Buttons are verbs: **Run payroll**, **Save PDF**, **Copy summary**, **Generate all payslips**, **Copy to February**.

---

## 3. Information architecture

### 3.1 Route map

| Route | Screen | Nav placement | Notes |
|---|---|---|---|
| `/onboarding` | First-run wizard (4 steps) | Not in nav; full-screen | Only when no company profile exists; resumable |
| `/` | **Dashboard** (one page) | Home tab / sidebar | Next-step card, deadlines, backup nudge |
| `/employees` | Employees list | Staff tab / sidebar | Search, filter Active/Left |
| `/employees/new`, `/employees/:id` | Add / edit employee | Modal on desktop; full page on mobile | Tabs: Details · Pay & TD1 · YTD · History |
| `/payroll` | Run Payroll — redirects to current or draft month | Payroll tab / sidebar (primary) | `/payroll/:yyyymm` e.g. `/payroll/202701` |
| `/payroll/:yyyymm` | Batch view + selected employee detail (`?emp=:id`) | — | Draft lives here; finalized redirects to History detail |
| `/payroll/:yyyymm/payslip/:empId` | **Payslip Preview** | — | Desktop split pane; mobile full page |
| `/history` | History (batches by month) | History tab / sidebar | Year filter, search |
| `/history/:yyyymm` | Batch detail + Remittance card | — | Download all, copy to next month, correct payslip |
| `/settings/company` | **Company Settings** | Sidebar secondary / Dashboard gear | Business identity, registrations, payslip defaults, appearance |
| `/backup` | **Backup & Restore** | Sidebar secondary / Settings link | Export, import, last backup, storage |
| `/help` | **Help & Rates** | Sidebar secondary / Dashboard "?" | Tabs: Guide · Rates · Calendar · Glossary |
| `*` | Not found | — | "This page doesn't exist. [Go to Dashboard]" |

### 3.2 App shell & navigation

**Desktop (≥ 1024 px) — left sidebar, 248 px**

```
┌────────────────────┐──────────────────────────────────────────────┐
│ [logo] Island Supplies │  January 2027 ▾        Offline ✓  [👁] [Install] │
│ ├ Dashboard         │                                              │
│ ├ Run Payroll  ●    │                 page content                 │
│ ├ Employees         │                                              │
│ ├ History           │                                              │
│ │                   │                                              │
│ ├ Help & Rates      │                                              │
│ ├ Backup            │                                              │
│ └ Settings          │                                              │
│ Local-only · v1.0   │                                              │
└────────────────────┘──────────────────────────────────────────────┘
```

- **Run Payroll** is visually emphasized (filled pill) and is the default focus after onboarding.
- Sidebar bottom shows a quiet lock icon + "Saved on this device only".
- Top bar: business name/mark, month context (only where month matters), offline/sync status, **Hide amounts** eye button, **Install app** (hidden when already installed or in Tauri).

**Tablet (640–1023 px):** icon rail 76 px with tooltips; content two columns where useful.

**Mobile (< 640 px) — bottom tab bar**

`Home · Payroll · Staff · History` (64 px + `env(safe-area-inset-bottom)`), primary action buttons pinned to a sticky bottom bar above the tabs. Secondary destinations (Help, Backup, Settings, Install) live in a top-right ⋯ / gear menu and as cards/links on the Dashboard.

| Tab | Icon (label always visible) | Badge |
|---|---|---|
| Home | House — "Home" | Dot if deadline ≤ 3 days or draft exists |
| Payroll | Receipt — "Payroll" | Dot if current month is draft |
| Staff | People — "Staff" | — |
| History | Clock-arrow — "History" | — |

### 3.3 Global elements

- **Offline pill:** `Offline · everything still works` (neutral info tone, not an error). Online with installed PWA shows nothing; Tauri never shows it.
- **Hide amounts (eye toggle):** replaces every TT$ figure with `TT$ ••••••`, keeps counts and dates. Persists for the session (reset on reload) and is remembered in Settings as "Start with amounts hidden" for counter/office use. Keyboard shortcut `Ctrl/⌘ + Shift + H`; button has `aria-pressed`. Toast: `Amounts hidden`.
- **Toasts:** bottom-center on desktop, above sticky bar on mobile; `role="status"`, auto-dismiss 4 s (errors 8 s and include action). Max one at a time.
- **Month context:** month selector is always `← [January 2027 ▾] →` with the full month name and year; never an ambiguous `01/27`.
- **Local-time dates:** all stored dates as ISO `YYYY-MM-DD`; display via a single formatter `formatTTDate()` → `DD/MM/YYYY`, long form `4 January 2027`, weekday short `Mon 4 Jan`. Use `en-TT` conventions: `TT$` prefix, `,` thousands, `.` decimals (Consolas/Tabular numerals for amounts).
- **Dialogs vs sheets:** desktop = centred dialog (max 560 px) or right drawer (420 px) for "Why?"; mobile = bottom sheet at 90% height with drag handle and visible close button. Focus is trapped, `Esc` closes, focus returns to trigger.

### 3.4 Lifecycle states

```
DRAFT ──Finalize──▶ FINALIZED ──Mark paid──▶ PAID (optional flags per authority)
  │                     │
  │                     └─Correct payslip─▶ FINALIZED v2 (v1 kept, both in History)
  └─Copy to next month─▶ new DRAFT (next month)
```

- **Draft:** editable, not in History, autosaved to IndexedDB (`Saved just now`).
- **Finalized:** immutable snapshot (employee details at time of pay, rates, Monday dates, line items, results). Shown in History and YTD.
- **Paid:** optional local flags for NIBTT and IRD with date + reference note. Not a legal filing.
- **Corrected:** new version supersedes old; History shows `v2 · Corrected 27/01/2027 — Bonus omitted`; YTD uses the latest version only. YTD recalculation must exclude superseded versions.

---

## 4. First-run onboarding wizard

**Goal:** company profile + first employee in under 4 minutes; the user reaches a ready-to-run payroll state.  
**Frame:** full-screen, centred card (max 640 px), progress `Step 2 of 4`, persistent `Save and finish later` (stores draft in IndexedDB; Dashboard shows "Finish setting up" card). Back button never loses data. No jargon without a hint. Auto-advance is **not** used.

### Step 1 — Welcome

> **Heading:** Payslips for your business, sorted.
> **Body:** Work out NIS, Health Surcharge and PAYE for your staff, make their payslips, and keep your records — all on this device. Nothing is uploaded.
> **Three bullets:** `Correct T&T rates, built in` · `Works offline` · `Your salary data stays here`
> **Primary:** `Set up my business`  **Secondary:** `I've used this before — restore a backup`
> **Fine print:** Takes about 4 minutes. You can change everything later.

If a backup exists (detected via file picker), `Restore a backup` goes to `/backup?restore=1`.

### Step 2 — Your business

| Field | Required | Hints & behaviour |
|---|---|---|
| Trading name | Yes | "The name your staff know, e.g. Island Supplies" |
| Legal name | No | Prefills from trading name; "Only if it's different from your trading name" |
| Business address | Yes (single textarea, 2 lines) | Shown on payslips |
| Phone | No | `(868) 555-0100` mask-free; accepts any format |
| Email | No | Used as "From/Reply" hint in email summaries only |
| Logo | No | Upload PNG/JPG; cropped square preview; auto-compressed (max 512 px, ≤ 200 KB); `Remove`; "Optional — shown at the top of each payslip" |

Collapsible **"Registration numbers (you can add these later)"**:

| Field | Label | Helper link |
|---|---|---|
| BIR File Number | "BIR file number" | "Where do I find this?" |
| PAYE Account Number | "PAYE account number" | "Usually the same as your BIR number — leave blank if so" |
| NIS Employer Registration Number | "NIS employer registration number" | "On your NIS employer registration certificate" |

Helper popover text: *"You got your BIR file number and PAYE account number from the Inland Revenue Division, and your NIS employer number from NIBTT. If you don't have them handy, leave them blank — we'll remind you before your first payslip."*

**Buttons:** `Back` · `Continue`. **Validation:** trading name + address required; errors inline + summary. Incomplete registration numbers are allowed but flagged: Dashboard checklist item "Add your BIR / PAYE / NIS numbers before you share payslips".

### Step 3 — Your first employee

> **Heading:** Who do you pay?
> **Body:** Add one person now. You can add the rest after. This includes full-time, part-time, casual and domestic help.

| Field | Required | Notes |
|---|---|---|
| First name / Last name | Yes | Sentence case; accept apostrophes and hyphens |
| Job title | No | e.g. "Cashier", "Security Officer" |
| Date of birth | Yes for payroll | "We only use this to check age rules for Health Surcharge and NIS." `DD/MM/YYYY` |
| Start date | Yes (defaults to today) | `DD/MM/YYYY` |
| Pay type | Yes (default `Monthly`) | v1 scope is monthly-paid; Weekly/Fortnightly hidden unless Track 2 extends scope |
| Basic monthly salary | Yes | Prefix `TT$`; accepts `8,500`, `8500.00`, `$8500`; normalises on blur to `8,500.00` |
| NIS number | No | "9 digits, on the NIS card" — allow `123 456 789`; normalise digits |
| BIR file number | No | "Their personal BIR number, not yours" |
| Email | No | Used for "Email payslip" subject/body |
| Mobile / WhatsApp | No | "For WhatsApp sharing. Use their own number." |
| TD1 / annual reliefs | Collapsed | "Most owners can skip this for now" |

**Live helper under salary:** `Class XIV · Estimated NIS employee TT$149.90/wk · Employer TT$…/wk` (from the calculation engine; link `Why?`).  
**Buttons:** `Back` · `Add employee & continue`. Secondary text link: `Skip — I'll add staff later`.

### Step 4 — Ready

> **Heading:** You're set up, {Trading name}.
> **Next card:** `Run January 2027 payroll` — `4 Mondays · Mon 4, 11, 18, 25 Jan` · `1 employee · Estimated take-home TT$…`
> **Buttons:** `Run my first payroll →` (primary) · `Go to Dashboard`
> **Checklist (if registration numbers missing):** `Add your BIR / PAYE number` · `Add your NIS employer number` · `Back up your data` (each links to the right screen).

### Onboarding micro-rules

- Never ask for a password or account.
- One column; large inputs (min 48 px tall, 16 px text) for thumb typing.
- Every salary/DOB edit updates the preview immediately.
- If the user closes mid-way, reopening returns to the saved step with the same values.
- Accessible: each step is an `<h1>`, progress bar has text `Step 2 of 4`, errors announced via summary focus.

---

## 5. Screen-by-screen specifications

### 5.1 Dashboard (one page)

**Goal:** Answer "what do I need to do next?" without scrolling. At 1280×800 everything essential fits in one viewport; on mobile it is a single vertical stack with the same priority order.

**Layout (desktop wireframe)**

```
┌──────────────────────────────────────────────────────────────────────────┐
│ Island Supplies Ltd · January 2027                    Offline ✓  👁  [Install]│
│                                                                          │
│ SECTION A — What needs you now                                           │
│ ┌─ Money to pay over ──────────────────────────────────────────────────┐ │
│ │ December 2026 payroll · due Fri 15 Jan 2027                          │ │
│ │  NIBTT  TT$2,145.60   IRD (PAYE + Health Surcharge)  TT$1,876.20     │ │
│ │  [View totals] [Mark as paid]                       in 23 days       │ │
│ └──────────────────────────────────────────────────────────────────────┘ │
│ ┌─ Run January 2027 payroll ───────────────────────────────────────────┐ │
│ │  4 Mondays: Mon 4, 11, 18, 25 January        [Draft saved 14:02]     │ │
│ │  8 employees · Estimated take-home TT$42,310.00                      │ │
│ │  [ Run payroll → ]   [ Continue draft ]                              │ │
│ └──────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│ SECTION B — Snapshot (3 compact tiles)                                   │
│  Active staff: 8     Last payroll (Dec): TT$56,210.00 net     Backup: 12 days ago ⚠ │
│                                                                          │
│ SECTION C — Recent activity (max 4 rows)                                 │
│  Dec 2026 · finalized 28/12/2026 · 8 payslips · [Open]                   │
│  Nov 2026 · finalized 27/11/2026 · 8 payslips · [Open]                   │
└──────────────────────────────────────────────────────────────────────────┘
```

**Rules & states**

| State | What Section A shows |
|---|---|
| No employees yet | Onboarding checklist card: `Add your first employee` → `/employees/new` |
| Current month has a draft | Primary card: `Continue January 2027 payroll` (+ `Start over` in ⋯, destructive confirm) |
| Current month already finalized | Primary card becomes: `January 2027 is done ✓` with `View payslips` and `Copy to February 2027`; secondary reminder to pay over by 15 Feb |
| Previous month finalized but not marked paid | Deadline card at top, amber if ≤ 5 days, red if overdue; `Mark as paid` opens small dialog with `Reference (optional)` and `Paid on` (default today) |
| Next month has a draft | Card shows `February 2027 draft` above current-month done state |
| A rate change takes effect next month/this month | Blue info strip inside the Run card: `New NIS rates start Mon 4 Jan 2027. January's payslips will use them automatically. [See what changed]` (copy finalized wording from Track 01) |
| Backup older than 14 days (or never) | `Backup` tile turns amber: `Last backup: never — back up now` → `/backup` |
| January–February | Deadline card adds a third line: `TD4 certificates for 2026 are due by 28 February 2027` with `What's this?` |

**Estimated take-home** on the Run card comes from a non-persisted dry-run with current salaries and no overtime/bonus, displayed as "Estimated". If no draft exists, clicking **Run payroll** creates the draft for the selected month (or current month) and opens `/payroll/:yyyymm`.

**Mobile order:** deadline card (if any) → primary Run card → backup nudge → snapshot tiles (horizontal scroll or 2×2 grid) → recent activity.

**Copy (exact strings)**

- Deadline title: `Money to pay over` / due line: `Due Fri 15 Jan 2027`
- Overdue line: `Was due Fri 15 Jan 2027 — pay as soon as possible`
- Paid state: `Paid ✓ NIBTT 14/01/2027 · IRD 14/01/2027`
- Backup overdue: `Back up your records` / `Your last backup was 23 days ago.`
- Empty activity: `No payslips yet. Your finalized months will appear here.`

**Accessibility:** Section A is the first landmark after `<h1>`; the primary Run button is the first tab stop after the skip link. Deadline urgency is conveyed by text + icon, not colour alone (`role="status"` only when countdown crosses a day, not every render).

---

### 5.2 Employees (list)

**Goal:** scan who you pay, spot missing info, jump to edit.

**Layout**

- Header: `Employees` (`8 active · 1 left`), primary `Add employee`, search input (`Search name or job title`) with `type="search"`, filter chips `Active` / `Left`.
- Desktop table (≥ 1024 px): `Name` (+ job title muted) · `Monthly basic` · `NIS class` chip · `Health Surcharge` chip (`$8.25/wk`, `$4.80/wk`, or `Exempt`) · `Contact` (email/WhatsApp icons) · row ⋯ menu (`Edit`, `View payslips`, `Mark as left`).
- Tablet/mobile: cards — name + job title, basic pay right-aligned, chips row, tap opens detail. No horizontal scrolling.
- Missing-info chips: `No NIS number` (neutral amber), `No date of birth` (amber), `No TD1` is **not** shown as missing (TD1 is optional; absence just means personal allowance only).

**Row-level "attention" chips** (surfaced here so owners find them before payday):

- `Turns 60 on 14/03/2027` — amber until the exemption month passes; tooltip "Health Surcharge stops from their 60th birthday. Check the exact rule in Help." (Exact month/day boundary per Track 03.)
- `NIS Class Z from 12/08/2027` (age 65) — info chip.
- `Left 31/12/2026` — excluded from new runs automatically.

**States**

- Empty: illustration/icon + **"No staff yet"** / `Add the people you pay. Full-time, part-time, casual and domestic help all count.` / `[Add your first employee]`.
- No search results: `No one matches "karen". Check the spelling or clear the search.` / `[Clear search]`.
- Left filter empty: `No former staff.`

**Quick actions:** `Mark as left` (date picker, default end of current month) keeps history and removes from future runs; `Delete employee` only if the employee has **no payslips** (otherwise only Archive, to protect records). Confirmation copy: `Delete {name}? This cannot be undone. {Name} has no payslips.`

---

### 5.3 Employee detail (add / edit)

**Desktop:** right-side page or dialog with tabs; **Mobile:** full page, tabs as segmented control.

**Tab 1 — Details**

- Name, job title, start date, date of birth (`DD/MM/YYYY` hint), email, mobile/WhatsApp with helper "We strip spaces and +1 for you; T&T numbers can be entered as 868-555-0100", employee ID (optional), department (optional).
- `Status`: Active / Left (with leaving date).
- Status panel (read-only, live): `NIS class XIV` · `Health Surcharge $8.25/wk` · `Class Z from …` · `Turns 60 on …` — each with `Why?`.
- Privacy note: `These details stay on this device.` (The fields are never shown in the share summary.)

**Tab 2 — Pay & TD1**

- Basic monthly salary (`TT$` prefix) with live class/tier preview and `Why?`.
- **TD1 / Annual reliefs** — collapsed by default:
  - `Pension / annuity contributions (annual)` — TT$; helper "Approved pension, deferred annuity or widow's & orphan's fund"
  - `Other approved TD1 deductions (annual)` — TT$; helper "e.g. first-time homeowner, tertiary education, covenanted donations, alimony. Ask your accountant if you're unsure."
  - Read-only note: `The 70% NIS relief and the TT$60,000 combined cap on pension + NIS relief are applied automatically.` with `How?` link.
- **Recurring additions & deductions** (repeat every month in drafts): e.g. `Travelling allowance TT$800.00 · not taxed` (preset chips show taxability tags per Track 6), `Staff loan repayment TT$200.00 · after tax`. Each row: name, amount, preset, `Taxable for PAYE?` / `Insurable for NIS?` derived from preset (advanced override hidden under `Advanced`), one-time vs recurring toggle.
- TD1 is annual, so editing it mid-year affects the current run's annualisation; show a note: `Changes apply from your next payroll run.`

**Tab 3 — YTD (calendar year)**

- Year selector (default current year), table: `Gross pay`, `NIS (employee)`, `Health Surcharge`, `PAYE`, `Other deductions`, `Take-home`, `Employer NIS` + monthly rows (Jan–Dec) with status. Footer: `YTD figures follow the calendar year (1 Jan – 31 Dec)` with `?` explaining the NIS contribution year separately (see §8.5).
- Actions: `Download YTD summary (PDF)` (useful for TD4 prep), `View payslips`.

**Tab 4 — History**

- List of that employee's finalized payslips grouped by year, with version markers, `View`, `PDF`, `Share`.

**Validation examples (GOV.UK style: say what happened + how to fix)**

| Situation | Message |
|---|---|
| Blank required field | `Enter a first name` |
| Bad date | `Enter date of birth as DD/MM/YYYY, like 14/03/1980` |
| Future date of birth | `Date of birth must be in the past` |
| Start date before DOB | `Start date must be after the date of birth` |
| Salary blank | `Enter a basic monthly salary` |
| Salary non-numeric | `Enter the salary in dollars and cents, like 8500 or 8500.00` |
| Salary zero/negative | `Basic salary must be more than TT$0.00` |
| NIS number wrong length | `NIS number must be 9 digits, like 123456789` |
| Email typo | `Enter an email address like name@example.com` |
| Phone with letters | `Enter a phone number using digits, spaces or dashes` |

Errors appear inline above the field, plus an error summary at the top with links to each field; focus moves to the summary. Entered values are always preserved.

---

### 5.4 Run Payroll (`/payroll/:yyyymm`) — the core screen

**Goal:** produce the month's figures for everyone in under 90 seconds on desktop, comfortably on a phone. Three layers: **Header → Batch list → Selected employee editor / live preview**.

**Header (sticky on scroll)**

```
← [ January 2027 ▾ ] →     Draft · Saved 14:02
4 Mondays · Mon 4, 11, 18, 25 Jan  ⓘ        Pay date: 29/01/2027 ✎
```

- Month switcher: previous/next arrows, month-name dropdown (list of months; future up to +12, past down to earliest employee start). Switching to a month with a finalized batch routes to History detail; a draft loads; otherwise offers `Start January 2027 payroll from scratch` or `Copy December 2026`.
- **Mondays chip** (button, opens popover):
  > **4 contribution weeks in January 2027**
  > NIBTT counts one contribution week for every Monday in the month: Mon 4, 11, 18 and 25 January.
  > Public holidays do not change this count.
  > [Read the rule]
  > `Number of Mondays charged: 4` (only editable via `Adjust weeks` when the month has a joiner/leaver or pay is held — requires a reason; see below).
- **Pay date**: defaults to last working day of month (or a company default from Settings); date picker with hint `DD/MM/YYYY`; shown on payslips and share messages. Changing it marks the draft dirty.
- On a rate-change month: blue inline strip `NIS rates changed on 4 January 2027. These figures use the 2027 schedule. [See what changed]`.

**Batch list (default view)**

Desktop table columns: `Employee` · `NIS class` · `Basic` · `+ Overtime/Bonus/Allowances` · `Gross` · `NIS` · `Health Surcharge` · `PAYE` · `Other deductions` · `Take-home` · `Why?`. That is too wide at 1024 px, so use two-line rows or column chooser; collapsed summary columns by default (`Basic`, `Gross`, `Deductions`, `Take-home`) with an expand chevron for the statutory breakdown. Mobile = cards:

```
┌────────────────────────────────────────────┐
│ Marcus Joseph            Class XIV  ›      │
│ Basic TT$12,000.00   Overtime —            │
│ Take-home  TT$10,156.07       Why? ⓘ      │
└────────────────────────────────────────────┘
```

- Row ⋯: `Edit pay` · `Skip this month` (excluded from run; reason optional, e.g. unpaid leave) · `Why this number?`.
- **Live recalc:** every input recomputes on change (debounced 120 ms for display, immediately on blur). Never block typing with formatting; format on blur. A changed class or tier flashes a subtle text change (`Class XIV → XV`) with an aria-live polite announcement.
- **Add common extras in bulk:** `Add to everyone ▾` → `Bonus…`, `Allowance…` (dialog with amount, preset, taxable/insurable tags, optional reason). Useful for Christmas bonus or a uniform allowance.
- **Batch summary bar** (sticky bottom on desktop, sticky above tab bar on mobile):

```
Gross TT$71,400.00 · Deductions TT$15,190.00 · Take-home TT$56,210.00 · Employer NIS TT$4,921.60 · Total cost TT$76,321.60
[ Preview a payslip ]                                   [ Finalize & generate payslips → ]
```

**Selected employee editor (`?emp=:id`)** — desktop right pane (~420 px) or replaces the list on mobile with `← All staff` and `Next employee →` at the bottom.

Inputs, in order:

1. **Overtime** — TT$ or hours × rate toggle (hours × rate if employee has an hourly rate; otherwise plain TT$). Helper: `Enter the total overtime pay for January.`
2. **Bonus / Commission** — preset chips `Bonus`, `Commission`, `Acting allowance`, `Other pay` + note (appears on payslip, e.g. `Christmas bonus`).
3. **Allowances** — `+ Add allowance` from presets (Travelling, Meal, Housing, Telephone, Vehicle, Uniform, Shift, Other). Each chip carries its tax/insurable tags from Track 6; `?` explains: `Travelling allowance isn't taxed for PAYE, but it is counted for NIS.` Show the tag as text, not colour only.
4. **Other deductions** — `+ Add deduction` (Salary advance, Staff loan, Credit union, Medical insurance, Union dues, Other); `After tax` label; helper `Taken from take-home pay.`
5. **Paid weeks override** (only under `Adjust weeks`): `Mondays charged: [ 4 ]` with `Reason for fewer weeks` required if < month's Mondays (e.g. joined 19 Jan → 2 weeks; unpaid leave). Default untouched. Warning if > month's Mondays is impossible. Exact joiner/leaver semantics per Track 02 — the UI simply exposes the engine's `chargeableWeeks` input with an audit note on the payslip.
6. **Note on payslip** (optional, 100 chars) — e.g. `Includes overtime for Carnival Monday`.
7. **Live mini-preview** below/beside inputs: Gross, NIS, Health Surcharge, PAYE, Other deductions, **Take-home** in large type, `Why?` links on each, `Open full preview ↗`.

**Guardrails at Finalize (checklist dialog "Before you finalize January 2027")**

| Check | Behaviour |
|---|---|
| No employees selected | Blocking: `Choose at least one employee for this payroll.` |
| Any employee with negative take-home | Blocking: `{Name}'s deductions are more than their pay. Lower the other deductions or edit the payslip.` Link to that employee. |
| Employee missing DOB | Warning with `Review`: `{Name} has no date of birth, so we can't check Health Surcharge age rules.` Options `Add date of birth` / `Continue anyway` |
| Employee missing NIS number | Warning: `{Name} has no NIS number. You can still generate the payslip, but add it before you submit NI 184.` |
| Missing company BIR/PAYE/NIS numbers | Warning: `Some company registration numbers are missing. They won't show on payslips until you add them.` Link to Settings |
| Overtime/bonus unusually large (> 100% of basic) | Soft inline prompt on the input: `That's more than {Name}'s basic pay. Double-check the amount.` Never blocks. |
| Zero gross for selected employee | Blocking for that employee: `{Name}'s gross pay is TT$0.00. Skip this employee or add pay.` |

Dialog primary: **`Finalize 8 payslips`**; secondary `Back to edit`. Copy under button: `Finalizing saves this month to History. You can correct a payslip later — the correction is recorded.`

**After finalize (success state / `/history/:yyyymm?new=1`)** see §5.5.

**Draft persistence:** autosave to IndexedDB (`drafts` table keyed by month) on every change; header shows `Saved 14:02`. If another tab is open, show a blocking banner `This payroll is open in another tab. Close it there before editing here.` via `BroadcastChannel`.

---

### 5.5 Finalize & "Generate all payslips"

One action generates **every selected employee's payslip PDF** as immutable snapshots and saves the finalized batch. The completion screen is the distribution hub:

```
January 2027 is finalized ✓
8 payslips · TT$56,210.00 take-home · Saved to History

[ Download all payslips ]  [ Save all to a folder… ]  [ Share a payslip ▾ ]
   ├ Combined PDF (8 pages, one payslip per page)    ← web + desktop
   ├ Individual PDFs                                  ← Tauri: choose folder
   └ Share to accountant… (combined PDF via Web Share; mobile only)

What to pay over by Mon 15 Feb 2027
  NIBTT (NIS employee + employer)   TT$5,921.20   [Copy totals]
  IRD (PAYE + Health Surcharge)     TT$6,876.20   [Copy totals]
  [Mark as paid]

Delivery checklist
  ☐ Marcus Joseph — email · WhatsApp · print
  ☐ Anika Singh — no email on file → Share via WhatsApp or print
```

- **Individual PDFs:**
  - **Tauri:** `Save all to a folder…` opens native folder picker; writes `Payslips/2027-01/2027-01 Marcus Joseph.pdf` etc. (sanitize names; include employee ID if duplicate names). After saving: `Saved 8 files to Documents/Payslips/2027-01` with `Show in folder`.
  - **Web:** browsers throttle/block multiple automatic downloads. Offer (a) **Combined PDF** (single file, one payslip per page, ideal for printing or the accountant), and (b) individual downloads triggered per user click from the per-employee list ("Save PDF"), plus Web Share on mobile. Do not trigger 8 downloads in a row.
- **Combined PDF** is also the safe way to send the whole batch to the accountant — never via a shared `mailto:` BCC.
- **Payslip filenames:** `Payslip 2027-01 Marcus Joseph.pdf` (spaces OK; no slashes; ASCII-fold accents if needed). No NIS numbers or salary in filename.
- **Remittance totals** are computed from the finalized batch: NIBTT total = Σ(employee NIS + employer NIS); IRD total = Σ(PAYE) + Σ(Health Surcharge). Copy format:

```
Island Supplies Ltd — January 2027 payroll
NIBTT (NIS): TT$5,921.20 — due Mon 15 Feb 2027
IRD (PAYE + Health Surcharge): TT$6,876.20 — due Mon 15 Feb 2027
8 employees · 4 Mondays (4, 11, 18, 25 Jan 2027)
```

- **Skipped employees** are listed in the batch with `Not paid this month` and a reason; they do not appear in remittance totals.

---

### 5.6 Payslip Preview

**Goal:** confidence before sending — the preview must be exactly what the PDF shows, with an accessible text alternative.

**Layout**

- **Desktop ≥ 1024 px:** two panes. Left (420 px, scrollable): **Pay details** — same inputs as the editor (overtime, bonus, allowances, deductions, note) + `Why this number?` rows for Gross, NIS, Health Surcharge, PAYE, Take-home, Employer NIS. Right: paper preview in a grey canvas with zoom (`− 100% +`) and page count `1 of 1`.
- **Tablet/mobile:** segmented tabs `Payslip` · `Edit pay` · `Why?`. The `Payslip` tab shows the **accessible HTML payslip summary** by default (fast, selectable, screen-reader friendly) with `Preview PDF` to render the actual PDF page. Sticky bottom bar: `[Save PDF]  [Share ▾]`.
- **Status ribbon:** `Draft — not saved to History` (amber) until finalized; after finalize `Saved · 28/01/2027`. If corrected: `v2 · Corrected 27/01/2027`.

**Payslip content** must include every field in Track 8. Layout hierarchy on the page *(layout wireframe with illustrative figures from the TT$12,000 example used in §5.7; replace with engine output)*:

```
[Logo]  ISLAND SUPPLIES LTD                          Payslip
        Trading name · Address · Phone · Email
        BIR File No. … · PAYE Acct … · NIS Employer Reg …
──────────────────────────────────────────────────────────────
Employee: Marcus Joseph        Employee ID: EMP-004
Job title: Warehouse Assistant  NIS No: …………  BIR No: …………
Pay period: 01/01/2027 – 31/01/2027     Pay date: 29/01/2027
Contribution weeks: 4 (Mon 4, 11, 18, 25 Jan 2027)

EARNINGS                    TT$        DEDUCTIONS                TT$
Basic pay                12,000.00    NIS (employee)           599.60
Overtime                         —    Health Surcharge          33.00
Bonus                            —    PAYE (income tax)      1,011.33
                                       Staff loan                200.00
GROSS PAY                12,000.00    TOTAL DEDUCTIONS       1,843.93

                    TAKE-HOME PAY  TT$ 10,156.07
──────────────────────────────────────────────────────────────
YEAR TO DATE (01/01/2027 – 31/01/2027)
Gross 12,000.00 · NIS 599.60 · Health Surcharge 33.00 · PAYE 1,011.33 · Take-home 10,156.07

EMPLOYER CONTRIBUTIONS (paid by employer — not deducted from your pay)
NIS (employer)  TT$…
──────────────────────────────────────────────────────────────
Pay over: IRD PAYE + Health Surcharge by the 15th of the next month;
NIBTT NIS by the 15th of the next month.
Questions about this payslip? Speak to Island Supplies Ltd.
```

- `TT$` column headers and `TT$` on the take-home line; amounts right-aligned, `font-variant-numeric: tabular-nums`.
- If a section is disabled in Settings (e.g. hide YTD, hide employer contributions), the preview and PDF both hide it — no mismatch.
- **Accessible HTML preview** mirrors the PDF with headings (`Employee`, `Earnings`, `Deductions`, `Year to date`, `Employer contributions`) and a `<dl>`/`<table>`; the PDF `<iframe>`/`<canvas>` is never the only representation.

**Actions (top right desktop / sticky bar mobile)**

- **Save PDF** — primary. Web: blob download `Payslip 2027-01 Marcus Joseph.pdf`. Tauri: native Save dialog. Toast `Payslip saved`.
- **Share ▾** → Share modal (§5.9) — `Email (prefilled)`, `WhatsApp`, `Copy summary`, `Share PDF…` (if Web Share files supported), `Print`.
- **Why this number?** — opens the drawer (§5.7) anchored to the figure clicked.
- ⋯ menu: `Edit pay` (before finalize) / `Correct payslip` (after finalize, see §6.3).

---

### 5.7 "Why this number?" drawer

**Goal:** make every statutory figure self-explanatory in under 20 seconds, without leaving the screen.

**Trigger anatomy**

- Every statutory figure is rendered as a button-like value: `TT$599.60 ⓘ` with `aria-label="NIS TT$599.60. Why this number?"`. On desktop the ⓘ appears on hover/focus; on touch it is always visible (min 44×44 tap area).
- A `Why?` link at row level opens the drawer on the employee with a section tab strip `NIS · Health Surcharge · PAYE · Employer NIS`.

**Drawer layout** (desktop right drawer 440 px; mobile bottom sheet 92vh, scrollable)

```
┌────────────────────────────────────────────┐
│ Why is NIS TT$599.60?                  ✕   │
│ [NIS] Health Surcharge  PAYE  Employer NIS │
│                                            │
│  TT$599.60                                 │
│  4 Mondays × TT$149.90 a week              │
│                                            │
│  HOW WE GOT IT                             │
│  1  Your insurable pay this month          │
│     Basic + taxable extras        TT$12,000.00 │
│  2  Earnings class for that pay    Class XIV   │
│     (NIBTT table: TT$… – TT$…)     [View table]│
│  3  Employee weekly amount, Class XIV  TT$149.90│
│  4  Mondays in January 2027             4  │
│     Mon 4, 11, 18, 25                      │
│  ────────────────────────────────────────  │
│  TT$149.90 × 4 = TT$599.60                 │
│                                            │
│  RATE USED                                 │
│  NIBTT Earnings Classes & Contributions,   │
│  effective 5 January 2026   [Source ↗]     │
│                                            │
│  GOOD TO KNOW                              │
│  NIS is a fixed weekly amount per class,   │
│  not a percentage. A 5-Monday month costs  │
│  one more week.                            │
│                                            │
│  [ Copy the working ]                      │
└────────────────────────────────────────────┘
```

**Content templates** (data comes from the engine's explanation object — see §8.4; wording below is the copy pattern, with `{…}` tokens)

**NIS (employee)**
- Title: `Why is NIS {amount}?`
- Result subline: `{weeks} Mondays × {weeklyEmployee} a week`
- Steps: (1) `Your insurable pay this month` `{insurableEarnings}`; (2) `Earnings class for that pay` `Class {class}` with band `{bandLower} – {bandUpper}` and `[View table]`; (3) `Employee weekly amount, Class {class}` `{weeklyEmployee}`; (4) `Mondays in {Month Year}` `{weeks}` listing dates; (5) `{weeklyEmployee} × {weeks} = {amount}`.
- Rate source: `NIBTT Earnings Classes & Contributions, effective {effectiveDate}` + source link.
- Good to know: `NIS is a fixed weekly amount for your class, not a percentage. A 5-Monday month costs one more week.`
- If Class Z / exempt: `{Name} is in Class Z (65 or over / pensioner), so no NIS is taken from their pay. The employer still pays Class Z.` (exact eligibility per Track 01).
- If earnings below Class I minimum: `{Name}'s pay is below the lowest NIS class, so no NIS is due this month.`

**Health Surcharge**
- Title: `Why is Health Surcharge {amount}?` (or `Why is there no Health Surcharge?`)
- Result subline: `{weeks} Mondays × {weeklyRate} a week`
- Steps: (1) `Monthly pay for the tier test` `{emoluments}`; (2) `More than TT$469.99 a month, so the higher weekly rate applies` `TT$8.25` (or the lower-rate variant `TT$469.99 or less a month, so the lower rate applies` `TT$4.80`); (3) `Mondays in {Month Year}` `{weeks}` with dates; (4) `TT$8.25 × {weeks} = {amount}`.
- Exempt variants:
  - `Under 16` → `{Name} is under 16, so no Health Surcharge is charged.`
  - `60 or over` → `{Name} is 60 or over (born {dob}), so no Health Surcharge is charged.`
  - `Pension-only income` → `{Name}'s only income is a pension, so no Health Surcharge is charged.`
- Good to know: `Health Surcharge is a flat weekly charge, not a percentage of pay. A 4-Monday month is TT$33.00 and a 5-Monday month is TT$41.25 at the TT$8.25 rate. It is not income tax and cannot be claimed as a deduction.`

**PAYE (income tax)** — annualised, then divided by 12, with YTD adjustment stated
- Title: `Why is PAYE {amount}?`
- Result subline: `{annualTax} a year ÷ 12`
- Steps (example values illustrative):
  1. `Estimate your pay for the year` — `TT$12,000.00 × 12 = TT$144,000.00`
  2. `Less personal allowance` — `− TT$90,000.00` → `TT$54,000.00`
  3. `Less 70% of your yearly NIS` — `TT$149.90 × 52 = TT$7,794.80 × 70% = TT$5,456.36` (Note: `Your NIS relief is capped with pension contributions at TT$60,000.00 a year. You used TT$5,456.36 of TT$60,000.00.`) → `TT$48,543.64`
  4. `Less other TD1 deductions` — `− TT$0.00` (only shown if non-zero)
  5. `= Chargeable income` — `TT$48,543.64`
  6. `Tax: 25% on the first TT$1,000,000.00` — `TT$48,543.64 × 25% = TT$12,135.91` (if chargeable > 1,000,000 add `+ 30% on the amount over TT$1,000,000.00 = …`)
  7. `Monthly PAYE` — `TT$12,135.91 ÷ 12 = TT$1,011.33`
  8. If the engine uses a year-to-date cumulative adjustment (Track 04): `Adjustment for pay and tax already recorded this year` — `{± amount}`, with plain copy: `We check what you've already deducted this year so small changes even out.`
- Good to know: `PAYE is worked out on your yearly pay, then spread across the year. The 70% NIS relief is applied automatically.`
- Low-income variant: `Because your yearly pay is below the personal allowance plus your reliefs, no PAYE is due.` Show chargeable income `TT$0.00`.

**Employer NIS** (not a deduction)
- Title: `Employer NIS {amount}`
- Result subline: `{weeks} Mondays × {weeklyEmployer} a week`
- Callout: `You pay this on top — it is not taken from {Name}'s pay.`
- Steps mirror employee NIS with the employer weekly rate; source line same.
- Good to know: `Total cost to you this month = gross pay {gross} + employer NIS {amount} = {total}.`

**Drawer footer:** `These figures are estimates based on published NIBTT and IRD rates (checked {ratesCheckedDate}). You remain responsible for checking and paying over the correct amounts.` Link `See all rates & sources` → `/help#rates`.

**Implementation & accessibility notes**

- The drawer is rendered from `result.explain[]`, never hard-coded arithmetic in components (see §8.4).
- `role="dialog" aria-modal="true"` with `aria-labelledby` pointing at the title; focus moves to the title or close button; `Esc` closes; focus returns to the trigger. Scroll is locked behind the sheet.
- Numbers animate only if `prefers-reduced-motion: no-preference`; otherwise they swap instantly.
- `Copy the working` copies the title + steps as plain text (useful when explaining to an employee or accountant).
- Changing an input while the drawer is open is not possible (modal); when reopened, content reflects new values.

---

### 5.8 History & Remittance

**History list (`/history`)** — grouped by year, newest first.

- Header: `History`, year selector (`2027`, `2026`, `All years`), search (`Search employee or month`).
- Month card/rows:

| Month | Status | Staff | Take-home | Total cost | Pay over | Actions |
|---|---|---|---|---|---|---|
| January 2027 | Finalized · Paid ✓ | 8 | TT$56,210.00 | TT$… | NIBTT ✓ 14/01 · IRD due 15 Feb | `Open` |
| December 2026 | Finalized | 8 | TT$54,980.00 | TT$… | NIBTT ✓ · IRD ✓ | `Open` |

- Status pills always carry text + icon: `Draft` (only shown in Run Payroll, not History), `Finalized`, `Paid ✓`, `Corrected v2`.
- Empty state: `Nothing here yet. Finalized payrolls are saved here — and kept even if you change rates later.` / `[Run payroll]`.

**Batch detail (`/history/202701`)**

- Summary strip: finalized timestamp, pay date, Mondays chip, totals (gross, employee deductions split, take-home, employer NIS, total cost).
- **Remittance card** ("What to pay over"):
  - `NIBTT — NIS employee TT$X + employer TT$Y = TT$Z` · `Due Mon 15 Feb 2027` · checkbox `Paid` + `Paid on` + `Reference`.
  - `IRD — PAYE TT$A + Health Surcharge TT$B = TT$C` · `Due Mon 15 Feb 2027` · checkbox `Paid` + fields.
  - `[Copy totals]`, `[Download remittance summary (PDF)]` (one-page crib sheet for the owner/accountant).
  - Note: `Marking as paid only records it in this app. It does not file anything with NIBTT or IRD.`
- **Payslips list:** employee, take-home, status (`Sent?` is not tracked — no backend; instead a manual `✓ Given to employee` tick is optional and local), actions `View`, `PDF`, `Share`, ⋯ `Correct payslip`.
- **Batch actions:** `Download all (combined PDF)`, `Save all to folder…` (Tauri), `Copy to next month`, `Correct a payslip`, `Reopen for editing` is **not** offered on finalized batches (use corrections).

---

### 5.9 Share / Email / WhatsApp modal

Opened from a finalized (or draft-preview) payslip. One modal, one employee. See §7 for the full technical rationale.

```
┌────────────────────────────────────────────────────────────┐
│ Send Marcus Joseph's payslip — January 2027            ✕  │
│                                                            │
│ Step 1  Save the PDF                                       │
│   [ Save PDF ]  (Payslip 2027-01 Marcus Joseph.pdf)        │
│                                                            │
│ Step 2  Choose how to send                                 │
│  ┌ Email (opens your mail app) ─────────────────────────┐ │
│  │ To: marcus@example.com                                │ │
│  │ Subject: Your payslip for January 2027 — Island Supplies│ │
│  │ [Preview message ▾]                                   │ │
│  │ [Open email app]   ⓘ Then attach the PDF you saved    │ │
│  └───────────────────────────────────────────────────────┘ │
│  ┌ Share PDF (best on a phone) ──────────────────────────┐ │
│  │ Opens your phone's share sheet with the PDF ready to  │ │
│  │ send to WhatsApp, Gmail, or anywhere else.            │ │
│  │ [Share payslip…]                                      │ │
│  └───────────────────────────────────────────────────────┘ │
│  ┌ WhatsApp ─────────────────────────────────────────────┐ │
│  │ To: +1 868 612-3456                                   │ │
│  │ [Preview message ▾]   [Open WhatsApp]                 │ │
│  │ ⓘ This sends a text summary, not the PDF. Save the    │ │
│  │   PDF first and attach it in WhatsApp if they need it.│ │
│  └───────────────────────────────────────────────────────┘ │
│  [Copy summary]   [Print]                                  │
│                                                            │
│ Content:  (•) Full pay summary   ( ) Take-home pay only   │
│ No password needed — recipients open the PDF on any phone. │
│ Only send this to {Name}. Pay is private.                  │
└────────────────────────────────────────────────────────────┘
```

- **"Content" toggle** changes only the text summary (email body, WhatsApp text, copied summary). Default `Take-home pay only` for WhatsApp, `Full pay summary` for email/copy (owner can change; remembered per channel).
- Buttons are disabled with explanatory text when prerequisite data is missing: no email → `Add Marcus's email in Staff` (link); no phone → input inline `Enter a mobile number for WhatsApp` (saves to employee record); email malformed → inline error at the To field.
- After `Open email app`, inline note: `Nothing opened? Your device may not have a mail app set up. Use "Copy summary" and paste it into Gmail or Outlook.` with a `Copy summary instead` button. No timers/countdowns; the fallback is always visible below.
- `Share PDF` appears only if `navigator.canShare?.({ files: [pdf] })` is true (see §7.4); otherwise hidden entirely (not disabled) to avoid dead ends.
- On **Tauri desktop**, `Open email app` uses the OS `mailto:` handler; additionally offer `Show saved PDF in folder` so attaching is one drag.

---

### 5.10 Company Settings (`/settings/company`)

Sections (vertical on mobile, two-column cards on desktop):

1. **Business identity** — same fields as onboarding (trading name, legal name, address, phone, email, logo with replace/remove).
2. **Registration numbers** — BIR file number, PAYE account number (helper: "Leave blank if it's the same as your BIR file number"; then payslip shows BIR only), NIS employer registration number.
3. **Payslip defaults**
   - Pay date: `Last working day of the month` (default) or `Specific day [ 28 ]`.
   - Show on payslip: `Year-to-date summary` (on), `Employer NIS contributions` (on, clearly labelled "not deducted from employee"), `Employer address & phone` (on), `Footer note` (free text 140 chars, e.g. `Questions? Call 868-555-0100`).
   - Currency display locked: `TT$ 12,000.00`.
4. **Rates in use** (read-only, no edit controls):
   - `NIS: schedule effective 5 January 2026 · next change 4 January 2027 (19.2%)` → `[View tables]`
   - `Health Surcharge: TT$8.25 / TT$4.80 a week`
   - `PAYE: personal allowance TT$90,000.00 · 25% / 30% · 70% NIS relief (cap TT$60,000.00)`
   - `Rates last checked: 23/12/2026` · `Rates are built into this app version and update automatically on their effective date.`
5. **Reminders** — `Show deadlines and reminders` (on); `Backup reminder every [14] days`; `Remind me to run payroll from day [ 25 ]` (shown on Dashboard if current month draft hasn't been started by then).
6. **Appearance & privacy** — `Theme: System / Light / Dark`; `Start with amounts hidden` (off); `Optional app lock` (see §13).
7. **Danger zone** — `Erase all data on this device` (requires typing business name; suggests backing up first). Never placed near Save.

Save behaviour: explicit `Save changes` (not auto-save, except toggles which save instantly with a toast); unsaved-changes warning on navigation; validation errors inline. A note at top: `Changes to company details apply to payslips you generate from now on. Saved payslips don't change.`

---

### 5.11 Backup & Restore (`/backup`)

**Goal:** make the risk of local-only storage visible and recovery trivial.

- **Status card:**
  - `Last backup: 28/12/2026 (26 days ago)` → amber if > 14 days, red if never.
  - `Records on this device: 11 employees · 23 finalized months · 148 payslips`.
  - `Storage used: 4.2 MB of about 1.1 GB available` (from `navigator.storage.estimate()`; Tauri shows data folder size).
  - Plain-language warning: `Your records live only on this device. If you clear your browser data or lose this device without a backup, they're gone.`
  - `[Keep data on this device]` (calls `navigator.storage.persist()`; shows `Protected from automatic cleanup ✓` when granted).
- **Create a backup**
  - `[Save backup file]` → file `tt-payslips-backup-2026-12-23.json` (Tauri: native Save dialog; web: download).
  - Optional `Protect with a password` (encrypts the file; warn `If you lose this password, the backup cannot be opened.`). Recommended but not required for v1 — see Track 11 for format.
  - `[Save to a folder…]` / `Save this backup every time` — keep simple: manual + reminder.
- **Restore a backup**
  - File picker → validated preview before anything changes:
    ```
    This backup was made on 28/12/2026.
    It has 11 employees and 23 months of payslips (Jan 2026 – Dec 2026).
    Your device currently has 8 employees and 12 months.
    (•) Replace everything on this device with this backup
    ( ) Merge — add anything missing; keep newer records on this device
    ```
  - Primary `Restore from backup` (destructive styling for Replace); ask to type `RESTORE` only for Replace when current data is non-empty, or a clear dialog with `Cancel` default. After restore, toast `Backup restored · 11 employees · 23 months` and redirect to Dashboard.
  - Errors: `This file isn't a TT Payslips backup. Choose a file that ends in .json from this app.` / `This backup is damaged and can't be read. Try another backup file.` / `This backup was made by a newer version of the app. Update the app first.`
- **Reminder logic:** after the first finalized payroll, if no backup has ever been made, Dashboard nudges after 3 days; afterwards every N days per Settings. System share/export of the PDF is not a backup — say so: `Payslips you saved as PDF don't include your employee list. Use a backup file to keep everything.`

---

### 5.12 Help & Rates (`/help`)

Four tabs; searchable static content; works fully offline; sources are clickable links (open in browser) with a `Rates last checked 23/12/2026` line.

**Tab 1 — Guide** (accordion, question-style headings)

- `Run your first payroll` (3 steps with mini screenshots/diagrams)
- `How NIS works: 4 and 5 Monday months`
- `Why Health Surcharge changes with the calendar`
- `How PAYE is worked out (and the 70% NIS relief)`
- `What is Class Z?` (plain explanation from Track 01)
- `When do I pay over PAYE, Health Surcharge and NIS?` (15th rule, weekend note, penalties)
- `What must I give my staff at year end?` (TD4 by end of February)
- `Do I need payslips for domestic or casual workers?` (Yes — NIBTT covers domestics, casual agricultural workers, paid apprentices; every employee gets a payslip.)
- `Sending payslips safely` (no batch messages, attach PDFs, check recipient)
- `Backing up and moving to a new phone or computer`
- `This app doesn't file returns` (clear disclaimer)

**Tab 2 — Rates** (`#rates`)

- Three cards, each with effective dates, a "what changed" line, and source link:
  - **NIS earnings classes & contributions** — current schedule (effective 5 Jan 2026, total 16.2%) and next schedule (effective 4 Jan 2027, total 19.2%) in mobile-friendly class cards (Class, weekly earnings band, employee/wk, employer/wk, total/wk) + Class Z note. A schedule switcher (`From 5 Jan 2026` / `From 4 Jan 2027`) with a highlight when today is within 30 days of a change.
  - **Health Surcharge** — TT$8.25/wk above TT$469.99/month (TT$109.00/week); TT$4.80/wk otherwise; exemptions under 16, 60+, pension-only; employee-only; not a tax deduction.
  - **PAYE** — personal allowance TT$90,000/yr; 25% up to TT$1,000,000 chargeable and 30% above; 70% of employee NIS deductible, combined cap TT$60,000/yr with pension/annuity.
- `These tables match the amounts the app uses.` + `What changed and when` timeline (13.2% → 16.2% on 5 Jan 2026 → 19.2% on 4 Jan 2027, per Track 01).

**Tab 3 — Calendar**

- Next 12 months of due dates for the selected payroll months: `January 2027 → due Mon 15 Feb 2027` etc. (weekend roll shown). `TD4 certificates & summary → by 28 Feb 2027` for the prior year.
- Penalty summary table (NIBTT 25% + 15% p.a.; late NI 184 TT$1,000 + TT$20/day; IRD 25% or TT$40 whichever greater + 20% p.a. interest; record-keeping penalties).
- `[Add reminder to my calendar (.ics)]` — generates a local `.ics` file for each month's 15th (no backend needed). Nice low-cost extra; optional.

**Tab 4 — Glossary**

- PAYE, NIS, Health Surcharge, Insurable earnings, Emoluments, Chargeable income, Earnings class, Class Z, Contribution week, Contribution year, Tax year, TD1, TD4, NI 184, NI 187, Gross pay, Net pay, Take-home pay, YTD, BIR file number, PAYE account number.
- One-sentence definition + `why it matters to you` line, e.g.:
  - **Class Z** — "A special NIS class for some workers (for example, workers aged 65 and over). No NIS is taken from their pay; the employer pays a Class Z amount." (final wording from Track 01)
  - **Contribution week** — "A Monday-to-Sunday week. A calendar month has 4 or 5 Mondays, and NIS and Health Surcharge are charged for each Monday."
  - **TD1** — "The form your employee gives you to claim tax deductions such as pension contributions. Keep it on file."

Persistent footer on Help: `TT Payslips helps you work out and record payroll using published NIBTT and IRD rates. It is not tax advice and it does not file anything with NIBTT or IRD. You remain responsible for correct deductions, payments and records.`

---

## 6. The monthly workflow, end to end

### 6.1 Happy path (repeat month, ≤ 8 employees)

| # | User | Screen | Time |
|---|---|---|---|
| 1 | Opens app → taps Home | Dashboard | 2 s |
| 2 | Taps **Continue draft** / **Run payroll** (month preselected) | Run Payroll: January 2027 | 3 s |
| 3 | Checks Monday chip `4 Mondays · 4, 11, 18, 25 Jan`; sees everyone's take-home pre-filled | Run Payroll | 10 s |
| 4 | Taps Marcus → adds overtime, a bonus or an allowance if any; `Next employee →` for anyone else with changes | Run Payroll editor | 30–60 s |
| 5 | Taps **Finalize & generate payslips** → checks warnings → confirms | Finalize dialog | 10 s |
| 6 | On success: `Download all` (or Tauri `Save all to folder`), optionally shares individuals | History detail | 10 s |
| 7 | Later: pays over, taps `Mark as paid` with reference | History / Dashboard | 15 s |

**Fast path for a business with no pay changes** is: open → Run/Continue → Finalize → confirm → download all. Four taps.

**Tweaks:** overtime, bonus/commission, taxable/insurable allowances, post-tax deductions, payslip note, optional weeks override with reason. Every tweak recalculates NIS class, Health Surcharge tier and PAYE in real time and is reflected in the sticky totals bar.

### 6.2 Duplicate batch for next month

Entry points: Dashboard "Copy to February 2027" (after current month finalized, or when next month is empty) and History batch detail `Copy to next month`.

**Rules**

| Copied | Not copied (start at TT$0.00) |
|---|---|
| Employee set: active employees as of next month (leavers excluded; new joiners included automatically) | Overtime |
| Basic salary | Bonus / commission / one-time extras |
| Recurring allowances and recurring deductions (flag set on employee record) | One-time deductions and their notes |
| Pay-date rule (recomputed for next month) | Week overrides (recomputed from calendar) |
| Batch-level "note" is not copied | Payslip notes |

**Confirmation dialog**

> **Copy recurring pay to February 2027?**
> We'll start a draft with 8 employees and their basic pay and recurring allowances. Overtime, bonuses and one-time deductions start at TT$0.00.
> February 2027 has **4 Mondays** (1, 8, 15, 22). *(computed)*
> `[Cancel]` `[Create February draft]`

After creation: toast `February 2027 draft created` → opens `/payroll/202702`. If next month's rates differ: strip `New NIS rates apply from 4 January 2027 — totals use the 2027 schedule.` If the target draft already exists, `Open February draft` instead of overwriting (never silently overwrite a draft).

### 6.3 Corrections after finalizing

- `Correct payslip` (per employee) on a finalized batch opens the editor pre-filled with a warning banner: `This payslip was finalized on 28/01/2027. Saving creates a corrected version (v2). The original stays in History.`
- After saving: `Reason for correction` required (e.g. "Bonus omitted"); recomputes NIS/PAYE using **the same rate schedule as the original batch** (never silently re-rate a past month unless the user explicitly chooses "Recalculate with current rates", which is almost never right; keep hidden/disabled by default).
- Old version kept and viewable as `v1 (superseded)`; PDFs for v2 carry `Corrected 27/01/2027 · v2`; YTD uses only the latest version; remittance totals on the batch update with a delta line: `Corrected 27/01/2027: +TT$… PAYE, +TT$… NIS`.
- The Dashboard deadline card shows the revised totals; if already marked paid, show `Paid ✓ — correction added 27/01/2027 (adjust next payment)`.
- Never delete a finalized payslip. Draft rows can be skipped/removed freely.

### 6.4 Rate-change months (e.g. January 2027)

- Schedule selection is by **contribution week date**, not by "month magic": the engine picks the schedule effective for each Monday charged (per Track 01/02; if a month straddles an effective date the engine must decide per week and explain it — the UI simply displays the engine's schedule labels on each payslip snapshot).
- On the first visit to a month with a new schedule: one-time info banner in Run Payroll + a `What changed` popover (`NIS total rate 16.2% → 19.2% from 4 January 2027. Employee and employer weekly amounts changed for every class.`).
- Help/Rates highlights `In effect now` vs `Starts 4 Jan 2027 (in 8 days)`.
- Copying December 2026 → January 2027 shows the rates banner in the confirmation dialog so the owner is not surprised by the new totals.

---

## 7. Sharing payslips without a backend

### 7.1 Why there is no SMTP — and what we do instead

A local-first app has no server holding credentials, so it cannot send email itself. That is a **privacy feature** (salary data never leaves the device except where the owner sends it) and a **capability limit**. The design compensates with a channel ladder, best first:

| Priority | Channel | Sends PDF automatically? | Works offline? | When to show |
|---|---|---|---|---|
| 1 | **Web Share with file** (`navigator.share({files})`) | **Yes** (opens system share sheet → Gmail, WhatsApp, Drive…) | Yes (sharing to cloud apps needs their own connection) | Mobile + macOS/Windows Chromium where supported (§7.4) |
| 2 | **Save PDF → attach** (desktop mail client via `mailto:` + saved file; Tauri "Show in folder") | No — user attaches | Yes | Desktop web and Tauri |
| 3 | **`mailto:` text summary** (no attachment) | No | Yes | Any device with a mail handler; always offer fallback |
| 4 | **WhatsApp text summary** (`wa.me`) | No | Needs WhatsApp | T&T default for staff without email |
| 5 | **Copy summary** (clipboard) | No | Yes | Universal fallback; webmail-only users (Gmail in browser) |
| 6 | **Print** | Paper | Yes | Cash-paid staff, shared households, owners without smartphones |

Tradeoffs to state plainly in the UI (`Help → Sending payslips safely`):

- **No delivery tracking.** The app cannot know if the message was sent or opened. It never claims "Sent" — only `PDF saved` or `Shared`.
- **No attachments in `mailto:`.** By design, `mailto:` can only prefill headers and body.
- **Mail handler dependency.** If no mail app is configured (common for webmail-only users), `mailto:` may do nothing or open a webmail tab. Always offer Copy summary.
- **Length limits** on `mailto:` URLs (§7.2) — summaries are deliberately short.
- **No password on PDFs.** The brief is password-free: any recipient can open on a phone. Confidentiality comes from sending to the worker's own address/number and keeping payloads minimal. If a worker shares a family email, suggest Take-home-only summary or printing.

### 7.2 `mailto:` deep dive

**Syntax**

```
mailto:<to>?subject=<encoded>&body=<encoded>
```

- `to`: one address (we never batch). Leave `@` unencoded; encode address only if it contains unusual characters.
- Encode `subject` and `body` with `encodeURIComponent` (spaces → `%20`, newline → `%0A`, `TT$` → `TT%24`). Do **not** use `+` for spaces in `mailto:` bodies. Prefer `%0D%0A` (`\r\n`) only if testing shows a client collapsing `%0A`; modern Apple Mail, Gmail, Outlook and Thunderbird handle `%0A`. Pick `%0A` consistently.
- Launch via `window.location.href = href` inside the click handler (not `window.open`, which popup blockers can stop).

**Length limits (there is no single standard maximum)**

RFC 6068 defines the syntax but no hard length cap; practical limits come from browsers, the OS URL handler and mail clients. Reported behaviour:

| Environment | Practical limit (encoded href) | Notes |
|---|---|---|
| Legacy Internet Explorer | ~2,083 chars | Classic URL limit, widely cited |
| Windows shell / some desktop mail handlers (e.g. UWP, older Outlook paths) | ~2,048 chars; failures reported around ~2,009 | StackOverflow reports of `mailto:` not opening past ~2,000 |
| Chrome (desktop) | Historically failed around **~2,000 characters after encoding**; current builds often accept more but behaviour varies by OS/mail handler | Multiple reports; encoding inflates spaces 3× |
| Firefox | Reported working with 4,000–8,000-char bodies | Tolerant, but not a guarantee for the recipient's handler |
| macOS Mail / iOS Mail | Generally tolerant of multi-thousand-character bodies when opened via the system | No documented cap; test on target OS versions |
| Outlook (new/classic, web) | Varies; long bodies can truncate or the link may fail silently | Keep well under 2,000 encoded |

**Design budget (enforced in code)**

| Budget | Value | Rationale |
|---|---|---|
| Full `mailto:` href after encoding | **≤ 1,800 characters** | Leaves headroom under the ~2,000–2,048 failure zone everywhere |
| Raw body before encoding | **≤ 900 characters** | ~15–20% expansion plus newlines keeps encoded body ≈ 1,100–1,400 |
| Subject | **≤ 78 characters** | Fully visible in mobile mail lists; encoded ≤ ~120 |
| Optional lines (drop from the end if over budget) | YTD line → reply-to line → footer | Never drop Gross / Net / Take-home |

If the mandatory lines alone exceed 1,800 encoded chars (e.g. very long names/addresses), **do not launch a truncated draft**; show `Copy summary` with the full text and a note `This message is too long to open in some mail apps — copy it instead.`

```ts
const HREF_MAX = 1800;   // full mailto: href after encoding
const RAW_BODY_MAX = 900; // raw body characters before encoding
const SUBJECT_MAX = 78;

export function buildMailto(input: {
  to: string;
  subject: string;
  requiredLines: string[]; // never dropped (greeting, gross, take-home…)
  optionalLines: string[]; // dropped from the end, cheapest first
}) {
  const subject = input.subject.slice(0, SUBJECT_MAX);
  const base = `mailto:${input.to.trim()}?subject=${encodeURIComponent(subject)}`;
  const build = (optional: string[]) => {
    const body = [...input.requiredLines, ...optional].join('\n');
    return { body, href: `${base}&body=${encodeURIComponent(body)}` };
  };

  let optional = [...input.optionalLines];
  let { body, href } = build(optional);

  // 1) drop optional lines from the end until the encoded href fits
  while (href.length > HREF_MAX && optional.length > 0) {
    optional = optional.slice(0, -1);
    ({ body, href } = build(optional));
  }

  // 2) still too long? Never launch a truncated draft — fail over to Copy summary
  if (href.length > HREF_MAX || body.length > RAW_BODY_MAX) {
    return { ok: false as const, reason: 'too-long' as const };
  }
  return { ok: true as const, href, body };
}
```

**Subject template**

`Your payslip for {Month Year} — {Trading name}` → `Your payslip for January 2027 — Island Supplies Ltd`

**Email body — Full pay summary** (placeholders; figures illustrative; lines marked *(optional)* are dropped first if the budget is tight)

```
Hi {FirstName},

Here is your pay summary for {Month Year} ({payDateLong}).

Basic pay:         TT$ {basic}
{earnings extras lines, e.g. "Overtime:         TT$ 450.00"}
Gross pay:         TT$ {gross}
NIS:              -TT$ {nis}
Health Surcharge: -TT$ {health}
PAYE:             -TT$ {paye}
{other deductions lines}
Take-home pay:     TT$ {net}

Your full payslip (PDF) is attached.        ← only shown when channel is email (owner attaches)
Questions? Reply to this email or call {phone}.   ← optional
{footerNote}                                     ← optional

{Trading name}
```

> **Attachment line caveat:** when the user chooses email, the body says `Your full payslip (PDF) is attached.` only if we also show the `Step 1 Save the PDF` block in the modal and the user has clicked Save (track a boolean `pdfSaved`; if not yet saved, the line reads `I'll send your full payslip (PDF) separately.` or simply omit the line). This keeps the promise honest.

**Email body — Take-home only**

```
Hi {FirstName},

Your take-home pay for {Month Year} ({payDateLong}) is TT$ {net}.

Your full payslip is attached.

{Trading name}
```

**Failure / fallback behaviour**

- There is no reliable way to detect whether a `mailto:` handler opened. After the user clicks **Open email app**, reveal (do not pop up) an inline panel: `Didn't open? [Copy summary] and paste it into Gmail or Outlook.` No timeout dialog, no `window.blur` hacks that steal focus.
- In Tauri, if the OS reports no handler (open error), show the same fallback plus `Save PDF` instruction.
- Never auto-open `mailto:` on page load or from a background action; always a direct click.

### 7.3 Copy summary

- `navigator.clipboard.writeText(text)` inside the click gesture (requires secure context: HTTPS, localhost, PWA, Tauri — all satisfied). On rejection, open a small dialog containing a read-only `<textarea>` with the text selected and `Press Ctrl/⌘+C to copy`.
- Text is plain text with aligned labels, same as email body minus the greeting/attachment line, prefixed by a one-line header: `Island Supplies Ltd — Pay summary — January 2027`.
- Toast: `Pay summary copied — paste it into an email or message.`
- This is the universal fallback for webmail-only users and for desktop owners who email from Gmail in a browser. Give it first-class placement, not a hidden link.

### 7.4 Web Share API with the PDF file (best mobile path)

- Feature-detect `typeof navigator.canShare === 'function' && navigator.canShare({ files: [pdfFile] })` where `pdfFile = new File([pdfBytes], 'Payslip 2027-01 Marcus Joseph.pdf', { type: 'application/pdf' })`. Only render the **Share PDF…** button when true.
- Call `await navigator.share({ files: [pdfFile], title: 'Payslip — January 2027', text: 'Hi Marcus, your January 2027 payslip is attached.' })` directly from the click. `AbortError` = user cancelled → do nothing. Any other error → toast + show the Save PDF / mailto fallback.
- **Support (caniuse / MDN, checked Dec 2026):** Chrome for Android 76+ (share since 61), Chrome/Edge on Windows & ChromeOS 89+, Chrome on macOS 128+, Safari macOS 14+, Safari iOS/iPadOS 14+, Samsung Internet 11+. **Not supported:** Firefox desktop, Firefox Android files, Chrome on Linux, Android WebView. PDF is on Chromium's shareable-file allow-list (`application/pdf`), with limits of 10 files / 50 MiB per share. Requires a secure context and a user gesture.
- This is the **only** one-tap way to get the actual PDF into WhatsApp, Gmail, Drive or Files with no backend. On mobile, put it first: `Share payslip…` (primary on phones), then `Save PDF`, then `WhatsApp`, then `Email (text only)`.
- Never offer multi-file sharing for payslips to workers. A combined PDF share is allowed only behind an explicit `Share all to my accountant` action with a warning: `This file contains every employee's pay. Only send it to yourself or your accountant.`

### 7.5 WhatsApp

- **Link format:** `https://wa.me/<number>?text=<urlencoded text>`; or `https://wa.me/?text=<urlencoded text>` to let the user pick a contact. WhatsApp's FAQ: `<number>` must be full international format with no zeroes, brackets, dashes or plus sign.
- **T&T normalisation** (mobile numbers are 7 digits locally, area code 868, country code 1):

```ts
export function toWhatsAppNumber(raw: string): string | null {
  let d = (raw || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('0') && d.length === 8) d = d.slice(1);      // 0612-3456 → 6123456
  if (d.length === 7) d = '1868' + d;                            // 6123456 → 18686123456
  else if (d.length === 10 && d.startsWith('868')) d = '1' + d;  // 8686123456 → 18686123456
  if (d.length === 11 && d.startsWith('1868')) return d;
  return null; // show: "Enter a T&T mobile number like 868-612-3456"
}
```

- **Length:** WhatsApp messages can be long, but the link is a URL; keep the text ≤ ~700 raw characters (encoded href ≤ ~1,500) for reliable tapping across Android browsers, WhatsApp Desktop and web.whatsapp.com. The summary never includes NIS/BIR numbers, addresses, or other employees' data.
- **No attachment via `wa.me`.** UI must say so: `This opens WhatsApp with a text summary. To send the PDF, use "Share payslip…" on your phone, or save the PDF and attach it in the chat.`
- **Opening:** `window.open(url, '_blank', 'noopener,noreferrer')` inside the click. On desktop, `wa.me` opens WhatsApp Web/Desktop with the text prefilled in a chat with that number (user still presses Send). On mobile it opens the app chat with text in the composer.
- **Default text (Take-home only):**

```
Hi {FirstName}, your {Month Year} payslip from {Trading name} is ready.
Take-home pay: TT$ {net}
I'll send the PDF separately.
```

- **Full version** (owner selects `Full pay summary`): same as email body without greeting/attachment line, compacted to ≤ 700 chars; if over, drop the YTD/footer lines, then fall back to take-home only with a note in the preview (`WhatsApp messages are kept short — showing take-home only`).
- **Why WhatsApp matters in T&T:** DataReportal's Digital 2026 report places WhatsApp among the top platforms in Trinidad & Tobago; market summaries (iuGO Caribbean Digital Report 2026, secondary analysis) estimate WhatsApp reach above 85%. For domestic helpers, security guards and trade workers, WhatsApp is often the only practical digital delivery channel. (Treat these as directional, not audited statistics.)

### 7.6 Print

- `Print` opens the browser print dialog with a print-only stylesheet (`@media print`): A4, 12 mm margins, no app chrome, one payslip per page, black-on-white legible at 9–10 pt, amounts right-aligned, logo grayscale-safe. In Tauri, use the webview print dialog (or save PDF then print). Print is the fallback for workers without smartphones or for owners who hand out paper slips.

### 7.7 Confidentiality rules for sharing (non-negotiable)

1. One recipient per message. **No "email all" action that puts multiple employees in one message.**
2. Shared text excludes NIS numbers, BIR numbers, addresses, bank details and other employees' names.
3. Share modal always states the recipient: `Only send this to Marcus Joseph. Pay is private.` If the employee record has a warning flag `Shared contact — confirm before sending` (owner toggle), show it.
4. `Share PDF…` shares one file only. Batch sharing only via `Share to accountant` on the combined PDF with a warning.
5. No salary data in filenames, notifications, page titles, or URLs. PDF metadata title is `Payslip — January 2027 — Marcus Joseph` (no amounts).
6. Nothing leaves the device unless the owner taps a share/save action; no analytics or crash reports include payslip data.

---

## 8. Inline transparency ("Why this number?")

### 8.1 Interaction pattern

- **Where:** every statutory figure in Run Payroll, Payslip Preview, Employee detail, History batch totals and the deadline card (`How is this total worked out?` opens a batch-level variant listing per-employee contributions summed).
- **How:** click/tap figure or ⓘ → drawer (desktop, right, 440 px) / bottom sheet (mobile, 92vh) → tabs for the four statutory items when opened at row level.
- **Persistence:** none needed; content is computed live from the current draft value or snapshot.
- **Keyboard:** focusables inside the drawer are the tab buttons, `[View table]`, `[Copy the working]`, `[Source ↗]` (Tauri/browser opens external link) and close. `Esc` closes. Focus returns to the ⓘ that opened it.
- **Copy the working** output example:

```
NIS — Marcus Joseph — January 2027
Insurable pay this month: TT$12,000.00 → Class XIV
Class XIV employee weekly amount: TT$149.90
Mondays in January 2027: 4 (Mon 4, 11, 18, 25)
TT$149.90 × 4 = TT$599.60
Rate: NIBTT Earnings Classes & Contributions, effective 5 January 2026
```

### 8.2 Content templates per statutory item

Copy patterns are in §5.7. Rules that apply to all of them:

- **Result first** in large type, then the one-line equation, then numbered steps, then rate source, then "Good to know".
- **Show the inputs** the owner actually entered (insurable pay, taxable pay, TD1 annual amounts) rather than only abstract variables.
- **Never show only a formula.** Every step has a label (`Less personal allowance`) and a result.
- **Zero is still explained:** if PAYE is TT$0.00, show why (`Your chargeable income is below zero because of your personal allowance and 70% NIS relief`); if Health Surcharge is exempt, show the exemption reason.
- **Name the rule and the date:** `effective 5 January 2026`, `2027 schedule (from 4 January 2027)`; link to `#rates`.
- **What-if hints stay factual:** `TT$120.00 more a month would move you into Class XV` (only if the engine exposes the next threshold cleanly; otherwise omit).
- **No legal citations in the drawer body** — keep them in `Source` links and Help.

### 8.3 Employer cost transparency

Owners routinely confuse employer NIS with an employee deduction. Reinforce in three places:

1. **Run Payroll totals bar:** `Employer NIS TT$…` sits after `Take-home` and before `Total cost TT$…`, with `?` explaining `Employer NIS is paid by you on top of gross pay. It is not deducted from your staff.`
2. **Why drawer → Employer NIS tab:** `Total cost to you this month = gross pay + employer NIS`.
3. **Payslip PDF:** employer contributions in their own block, explicitly labelled `Paid by employer — not deducted from your pay`.

Employee detail may also show a small "Cost to employ" line: `Salary TT$12,000.00 + employer NIS TT$… a month = TT$…`. Use the engine output; do not hard-code ratios.

### 8.4 Data contract for the calculation engine (what the UI needs)

The UI never performs statutory arithmetic. The engine returns, per employee per month:

```ts
type ExplanationStep = {
  label: string;            // "Employee weekly amount, Class XIV"
  expression?: string;      // "TT$149.90 × 4"
  value: string;            // formatted "TT$599.60" or "Class XIV"
  kind?: 'input' | 'rate' | 'calc' | 'total' | 'note';
};

type Explanation = {
  id: 'nis' | 'nis-employer' | 'health' | 'paye';
  title: string;            // "Why is NIS TT$599.60?"
  result: string;           // "TT$599.60"
  subline: string;          // "4 Mondays × TT$149.90 a week"
  steps: ExplanationStep[];
  source: { label: string; url: string; effectiveFrom: string };
  goodToKnow: string[];     // plain-language notes
  flags?: ('exempt' | 'class-z' | 'below-minimum' | 'zero-tax' | 'capped')[];
};
```

- `flags` pick the exemption/zero-state copy variants.
- Amounts inside steps are pre-formatted by the same currency formatter (`TT$ 12,000.00`) so drawer, PDF and tests never disagree.
- Every finalized payslip stores the `Explanation[]` snapshot or enough inputs (rates, class, weeks, Monday dates, TD1) to regenerate it later (Track 11). Regenerating "why" for a 2026 payslip in 2028 must still show the 2026 schedule.
- Copy tests can snapshot the `Explanation` strings against Track 09 fixtures.

### 8.5 YTD and year-basis nuance (don't confuse owners)

- **PAYE / TD4 year:** calendar year, 1 January – 31 December. Payslip YTD block label: `YEAR TO DATE (01/01/2027 – 31/01/2027)`.
- **NIS contribution year:** NIBTT defines it as the 52/53 weeks beginning the **first Monday in July** and ending the Sunday before the first Monday in July. Monthly NIS remittances and NI 184 are reported by **calendar month**.
- UX: keep one YTD block (calendar year) for simplicity, and add an ⓘ: `Year to date runs from 1 January. The NIS contribution year works differently (it starts on the first Monday in July) — your monthly NIS totals on this payslip are still correct.` The Employee YTD tab shows a footnote with the current contribution-year label (e.g. `NIS contribution year: Mon 6 Jul 2026 – Sun 4 Jul 2027`) generated from the same helper, so nobody hand-calculates it.

---

## 9. Accessibility (WCAG 2.2 AA target)

### 9.1 Testable commitments

| Area | Requirement | WCAG 2.2 SC |
|---|---|---|
| Contrast | Body text ≥ 4.5:1; large text ≥ 3:1; input borders, focus rings, chart/state indicators ≥ 3:1 against adjacent colours | 1.4.3, 1.4.11 |
| Zoom / reflow | Fully usable at 320 CSS px width and 200% text zoom with no horizontal page scroll (numeric tables become cards or scroll within their own labelled region) | 1.4.4, 1.4.10 |
| Text spacing | No clipping when line-height 1.5×, letter-spacing 0.12em, word-spacing 0.16em, paragraph spacing 2em are applied | 1.4.12 |
| Keyboard | Every flow (onboarding, payroll edit, finalize, drawer, modal, share) operable by keyboard in logical order; no trap; custom shortcuts are modifier-based or absent | 2.1.1, 2.1.2, 2.1.4 |
| Focus | Visible 2 px focus ring + 2 px offset on every interactive element; focus never hidden behind sticky header/footer (`scroll-padding-top/bottom`); dialogs move focus in and return it | 2.4.7, 2.4.11, 2.4.13 |
| Targets | Minimum 24×24 CSS px; we design to **44×44** for touch (including table ⋯ menus, chips, drawer close, amount ⓘ) | 2.5.8 |
| Pointer gestures | No path-based or multi-finger gestures required; drag-to-dismiss bottom sheet always has a close button | 2.5.2 |
| Forms | Visible persistent labels (never placeholder-only), hint text before input, errors inline + summary, values preserved, no redundant re-entry within a flow | 3.3.1–3.3.3, 3.3.7 |
| Financial error prevention | Finalize confirmation, negative-net block, correction reason, destructive-action confirms, review screen before finalizing | 3.3.4 |
| Status messages | Toasts and recalculated totals announced via `aria-live="polite"` (debounced); errors via `role="alert"`/focused summary; not colour alone | 4.1.3, 1.4.1 |
| Motion | Honour `prefers-reduced-motion`; no auto-playing animations; number transitions are ≤ 150 ms and disabled under reduced motion | 2.3.3 (spirit) |
| Help | Help control in a consistent location (top bar `?` + Help nav); glossary available without losing form state | 3.2.6, 3.3.5 |

### 9.2 Keyboard & focus map

- Skip link: `Skip to main content` (first tab stop).
- Mobile drawer/dialog focus trap; `Esc` closes; back button (mobile) closes sheet before navigating.
- Run Payroll table: `Tab` moves through inputs row by row; `Enter` commits a cell and moves down the same column (`Enter` on last row → next employee); `Alt+→`/`Alt+←` move between employees' editors; no roving-tabindex complexity required beyond natural DOM order.
- Do not hijack single keys (typing `5` in a cell must type `5`).
- `⌘/Ctrl + S` on Preview/Draft = `Save PDF` (announced in shortcut help), `⌘/Ctrl + Shift + H` = hide amounts.
- After finalize, focus moves to the success heading (`tabIndex={-1}`).

### 9.3 Screen readers & live regions

- Landmarks: `banner` (top bar), `navigation` (sidebar/tab bar), `main`, `contentinfo`.
- Headings: one `<h1>` per screen (`Run January 2027 payroll`, `Payslip — Marcus Joseph — January 2027`).
- Tables (desktop): `<caption>`, `<th scope="col">`, `<th scope="row">` for employee names; totals row in `<tfoot>`. Cards (mobile): `<dl>` with `dt` labels.
- Recalculation announcements: a single visually hidden `aria-live="polite"` region per editor updated on blur (not every keystroke): `Marcus Joseph take-home pay TT$10,156.07`. In batch view, announce only the totals bar after a 600 ms debounce.
- Amount ⓘ buttons: `aria-label="NIS TT$599.60. Why this number?"`; the currency symbol is read as "TT dollars" via `aria-label` or visually hidden expansion. Amounts in tables are prefixed visually by column header `TT$` — screen readers hear `8,500.00` plus column header "Earnings TT$"; acceptable, but add `<abbr title="Trinidad and Tobago dollars">TT$</abbr>` on first use.
- Modals: `aria-labelledby` title, `aria-describedby` description, `role="dialog" aria-modal="true"`; background inert (`inert` attribute).
- Icons: decorative icons `aria-hidden`; icon-only buttons (eye toggle, gear, ⋯) always have `aria-label` and tooltip. Status chips include text (`Paid ✓`, `Exempt`).
- PDF preview: never the only content. The accessible HTML summary (§5.6) is in the DOM with real text and headings.

### 9.4 Low-literacy & plain-language rules

Adapted from GOV.UK's *Designing good questions* and *Writing for user interfaces* guidance:

1. **One idea per sentence; aim for ~10–14 words.** Reading level target roughly grade 6–8 (WCAG 3.1.5 is AAA, but we design to it).
2. **One question per field**, closed questions over open ones. Offer `I don't know this yet` / `Skip for now` where valid (registration numbers, TD1), and remind later in plain language.
3. **Explain jargon at the point of use** with hint text: `NIS number — 9 digits on their NIS card`; `TD1 — the form your employee gives you to claim tax deductions. Most owners can skip this for now.`
4. **Show the example next to the field**, not only inside an error: `e.g. 612-3456`; errors repeat only what's needed to fix (`Enter a phone number using digits, spaces or dashes`).
5. **Don't make owners calculate.** Salary → class, class → weekly NIS, weekly × Mondays → total are all shown as results with `Why?`. Never ask "enter number of contribution weeks" as the primary path.
6. **Number-first labels:** `Basic monthly salary (TT$)`, `Overtime pay this month (TT$)`; right-align numbers; large tabular figures for Net pay (≥ 28 px on mobile).
7. **Consistent words** across onboarding, forms, payslip and Help (use the §2.2 table).
8. **No "oops", no blame, no "invalid", no "please".** Errors say what happened and how to fix it; keep entered values; never clear a form on error.
9. **Reassure at anxiety points:** before finalize (`You can correct a payslip later`), on share (`No password needed`), on data (`Stays on this device`).
10. **Progressive disclosure:** TD1, advanced allowance tax flags, weeks override and backup encryption live behind clear optional expanders — not on the first screen.
11. **Tolerant input parsing:** accept `$8,500`, `8500`, `8,500.00`, `TT$8500`; strip spaces from NIS numbers and phone numbers; accept `-`, `/`, `.` in dates; always show the parsed result back (`TT$ 8,500.00`, `14/03/1980`) so the user can verify.
12. **User testing script:** ask 5 owners (2 shop, 1 contractor, 1 domestic employer, 1 office) to "run this month's payroll and send Marcus his payslip" on their own phone; watch where they hesitate. Success: no help needed, < 3 min first time, < 90 s second time.

### 9.5 Forms, errors, validation copy

- Validate on blur and on submit; never while a field is still being typed for the first time. Keep errors live until fixed.
- Error summary at top: `<h2>There is a problem</h2>` + linked list; `role="alert"`; focus moves to summary; page `<title>` becomes `Error: …`.
- Inline error sits directly above the input, with a red left border and error icon; input has `aria-invalid="true"` and `aria-describedby` pointing at hint + error ids.
- On error, never clear other fields; keep the user's place; for financial confirmations the primary action stays `Back to edit`.
- Example pairs (label → error):
  - `Basic monthly salary (TT$)` → `Enter a basic monthly salary`
  - `Date of birth` → `Enter date of birth as DD/MM/YYYY, like 14/03/1980`
  - `Email` → `Enter an email address like name@example.com`
  - `Mobile or WhatsApp number` → `Enter a phone number using digits, spaces or dashes`
  - `NIS number` → `NIS number must be 9 digits, like 123456789`

---

## 10. Mobile-first responsiveness

### 10.1 Breakpoints & layout transforms

| Content | Mobile < 640 px | Tablet 640–1023 px | Desktop ≥ 1024 px |
|---|---|---|---|
| Navigation | Bottom tab bar (4) + top-right menu | Icon rail | Full sidebar (248 px) |
| Dashboard | Single stack, primary card first after deadline | 2-column tiles | One-viewport grid (see §5.1) |
| Employees | Card list | Card grid / 2-col | Table with sortable columns |
| Run Payroll | Card list → full-page editor per employee with `Next employee →` | List + slide-over editor | Master-detail split with live preview |
| Payslip Preview | Tabs `Payslip · Edit pay · Why?`; HTML summary default | Tabs + PDF preview toggle | Split pane with PDF page |
| Why drawer | Bottom sheet 92vh, drag handle + close button | Right drawer 420–440 px | Right drawer 440 px |
| Share modal | Full-screen sheet, stacked channel cards | Centred dialog 560 px | Centred dialog 560 px |
| History | Month cards | Month cards | Table + detail |
| Help/Rates | Accordion + rate class cards | 2-column cards | 3-column cards + side nav |

### 10.2 Touch & typing ergonomics

- Primary actions: bottom sticky bar on mobile (within thumb reach), top-right on desktop. One primary button per screen.
- Inputs: ≥ 48 px tall on mobile; `font-size: 16px` minimum to prevent iOS zoom-on-focus; `inputmode="decimal"` for money, `inputmode="tel"` for phone, `enterkeyhint="next"`/`"done"`; `autocomplete="name"`, `"email"`, `"tel"`, `"bday"` where applicable.
- Money input behaviour: select-all on focus; show `TT$` as a fixed prefix inside the field; allow digits, one `.`, and thousands separators; on blur format to `8,500.00`; do not re-format while typing (cursor jumps).
- Numeric keypad and large `+ Add` chips for overtime/bonus/allowances; preset sheets instead of long dropdowns.
- Safe areas: `padding-bottom: max(8px, env(safe-area-inset-bottom))` above the home indicator.
- No hover-only affordances: tooltips are supplementary and always duplicated in the drawer/help text.
- Performance: totals recalc ≤ 16 ms for 50 employees; list virtualisation not needed under 200 employees; keep first load JS small so a mid-range Android phone on 4G loads in < 3 s (and after install, instantly offline).

---

## 11. Install & offline (PWA + Tauri)

### 11.1 PWA installability baseline

- **Manifest:** `id: "/"`, `name: "TT Payslips"`, `short_name: "Payslips"`, `start_url: "/"`, `scope: "/"`, `display: "standalone"`, `theme_color`, `background_color`, icons 192×192 and 512×512 (plus a `maskable` 512 icon and `apple-touch-icon` 180×180 opaque).
- **Service worker:** precache the app shell, fonts (self-hosted, no CDN — critical offline) and icons; navigation fallback to `index.html`; versioned caches with `skipWaiting` + "Update ready — reload" toast; IndexedDB is the source of truth. No runtime network dependency.
- **Persistent storage:** call `navigator.storage.persist()` once after the first finalized payroll (or from Backup), and show whether it was granted. Pair with backup nudges — eviction is mitigated, not impossible.
- **Install UI:**
  - Chromium (Android/desktop): capture `beforeinstallprompt` (prevent default), show a quiet `Install app` button in the sidebar/top bar and one gentle card on the Dashboard after the first finalized payroll: `Install payslips on your phone — works offline, opens from your home screen. [Install] [Not now]`. Never prompt on first page load.
  - iOS/iPadOS: no install prompt API exists. Show `Add to Home Screen` instructions only when the app detects iOS Safari and is not running standalone (`navigator.standalone !== true` / `display-mode`): `Tap the Share button, then "Add to Home Screen". Keep "Open as Web App" switched on.` (iOS 26+ enables "Open as Web App" by default.) Show once per device, dismissible, re-openable from Help.
  - Already installed (`display-mode: standalone` or `navigator.standalone === true`): hide install affordances.
  - Tauri desktop: never show install UI; update handling is the app updater, not the browser.
- **Offline behaviour:** all features work offline (payroll, PDF, history, backup). External source links in Help simply open when online; show a tooltip `Opens in your browser when you're online`. No blocking spinners for network anywhere.

### 11.2 Platform differences to respect

| Concern | PWA (mobile browser) | Tauri desktop |
|---|---|---|
| Storage eviction risk | Real; mitigate with persist + backups | Data folder on disk; user should still back up |
| Save PDF | Blob download (`a[download]`) or Web Share | Native Save dialog + multi-file folder save |
| Share | Web Share API (files) where supported | OS `mailto:`; open folder to attach; clipboard |
| Install | Chromium prompt; iOS Share → Add to Home Screen | Installer (.dmg/.exe/.msi/.AppImage/.deb) |
| Printing | `window.print()` with print CSS | Webview print dialog |
| Update | Service worker update → toast → reload | Tauri updater / new installer |
| Multiple tabs/windows | `BroadcastChannel` lock for payroll drafts | Single main window recommended |

---

## 12. Visual system: light/dark tokens, type, data display

### 12.1 Colour tokens (starting point; verify contrast with a checker before shipping)

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#F6F5F1` | `#0E1116` | App background (warm off-white / near-black navy) |
| `--surface` | `#FFFFFF` | `#161B22` | Cards, sheets |
| `--surface-2` | `#F0EFEA` | `#1E2530` | Table headers, inset panels |
| `--border` | `#E1DED6` | `#2D3644` | Dividers, input borders (≥ 3:1 against surface) |
| `--text` | `#17191C` | `#F3F4F6` | Primary text |
| `--text-muted` | `#5B5F66` | `#9CA3AF` | Hints, secondary labels |
| `--primary` | `#0B6B5B` | `#5ED3BD` | Primary buttons, active nav (deep teal / bright mint) |
| `--primary-fg` | `#FFFFFF` | `#04221B` | Text on primary |
| `--primary-soft` | `#E3F2EE` | `#12312B` | Selected rows, info backgrounds |
| `--accent` | `#E8A33D` | `#F5B95B` | Reminders, deadline chips (always with dark text) |
| `--success` | `#15803D` | `#4ADE80` | Finalized, paid |
| `--warning` | `#B45309` | `#FBBF24` | Backup overdue, soft warnings |
| `--danger` | `#B91C1C` | `#F87171` | Errors, destructive, blocking |
| `--focus` | `#1D4ED8` | `#93C5FD` | Focus ring (distinct from primary) |

- Deep teal reads "trustworthy/accounting" without copying national flag colours or a political party palette; amber is reserved for "needs attention"; red is **only** errors/destructive/blocking (never deadlines in normal state).
- Chips combine **text + icon + tinted background**: e.g. `⚠ Exempt`, `✓ Paid`, `Class XIV`.
- No pure black/white extremes in dark mode; cards lift via surface + border, not heavy shadows.

### 12.2 Typography & density

- **Font:** system UI stack for body (`ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`) — zero font download, crisp on Android/iOS/Windows/macOS; optionally bundle one humanist sans (e.g. Inter or Source Sans 3) self-hosted for the PWA/Tauri PDF consistency (PDF fonts per Track 10). No CDN fonts ever.
- **Scale (rem):** 0.75 (captions) · 0.875 (table meta) · 1 (body, inputs) · 1.125 (h3) · 1.375 (h2) · 1.75–2 (h1 / net pay) · 2.25 (hero amounts on mobile preview). Minimum rendered text 12 px for non-essential captions, 14 px for essential hints, 16 px inputs.
- **Weights:** 400 body, 500 labels, 600 headings/buttons, 700 amounts only for Net pay.
- **Amounts:** `font-variant-numeric: tabular-nums`; right-aligned in tables; negative deductions prefixed `−` or shown in a Deductions column without minus signs (choose one: payslip shows deductions in their own column as positive amounts; editor inputs are always positive).
- **Spacing:** 4-px base; card padding 16 (mobile) / 24 (desktop); max content width 1200 px; forms max 640 px wide for readability.
- **Radius & elevation:** 10 px radius on cards/inputs, 999 px pills; single soft shadow level in light mode, none in dark.

---

## 13. Confidentiality & local-data trust UX

**Threats a T&T small-business owner actually faces:** staff or customers walking behind the counter; a shared office PC; a shared family phone/email; sending the wrong payslip to the wrong person; losing records with a lost phone or cleared browser.

| Risk | UX mitigation |
|---|---|
| Shoulder-surfing | `Hide amounts` eye toggle always visible in the top bar; `Start with amounts hidden` setting; mobile amounts masked until tapped when that setting is on (`Tap to show TT$ ••••••`) |
| Shared office computer | Optional **App lock**: 4–6 digit PIN or device passkey gate on launch/resume, implemented locally (PBKDF2/Argon2-derived key wrapping app data or at minimum app-level gate; WebCrypto + IndexedDB; no account, no recovery without backup — warn clearly). Keep optional and never required for onboarding. |
| Wrong recipient | Share modal shows recipient name + masked address/number (`m••••@example.com`, `+1 868 •••-3456`); confirmation line `Only send this to Marcus Joseph.`; no batch messages |
| Shared family email/phone | Modal hint: `If this is a shared email or phone, choose "Take-home pay only" or print the payslip.` |
| Data in URLs/history | No salary in URL, page title, filename, PDF title metadata or browser history; mailto body contains only the selected summary (never NIS/BIR numbers) |
| Device loss / browser data cleared | Backup nudges + `Keep data on this device` persist request + Backup screen warnings; never call it "sync" |
| Trust in the app | Quiet footer `Saved on this device only`, no sign-up, no network calls for payroll, clear `What stays on this device` statement in onboarding, Settings and Help |
| Draft peeking | Drafts are not shown in History; opening app with `Start with amounts hidden` masks dashboard estimates too |

**App lock copy (if built):**
- Setup: `Lock the app when you're not using it. You'll enter a 4–6 digit PIN to open it. If you forget the PIN, your data can't be opened — keep a backup. [Set PIN] [Not now]`
- Unlock: `Enter your PIN` / `Forgot PIN? Restore from a backup instead.`

---

## 14. Copy deck (ready to paste)

### 14.1 Buttons & links

`Get started` · `Set up my business` · `Run payroll` · `Continue draft` · `Finalize & generate payslips` · `Finalize 8 payslips` · `Save PDF` · `Save all to a folder…` · `Download all (combined PDF)` · `Share payslip…` · `Open email app` · `Open WhatsApp` · `Copy summary` · `Copy totals` · `Print` · `Why this number?` · `View table` · `See what changed` · `Mark as paid` · `Copy to February 2027` · `Correct payslip` · `Save changes` · `Back` · `Continue` · `Skip for now` · `Not now`

### 14.2 Key headings & helper text

- Dashboard primary (fresh): `Run January 2027 payroll` · sub: `4 Mondays: Mon 4, 11, 18 and 25 January · 8 employees`
- Dashboard primary (done): `January 2027 is done ✓` · sub: `Finalized 29/01/2027 · 8 payslips · Take-home TT$56,210.00`
- Mondays popover title: `4 Mondays in January 2027`
- Mondays popover body: `NIBTT counts one contribution week for every Monday in the month: Mon 4, 11, 18 and 25 January. Public holidays don't change this count.`
- Finalize dialog title: `Before you finalize January 2027`
- Finalize dialog body: `You're about to save 8 payslips for January 2027. Once finalized, they go into History. If something is wrong later, you can correct a payslip — the correction is recorded.`
- Empty employees: `No staff yet` / `Add the people you pay. Full-time, part-time, casual and domestic help all count.`
- Empty history: `Nothing here yet` / `Finalized payrolls are saved here — and kept even when rates change later.`
- Empty draft month card: `Start January 2027` / `No draft yet. We'll use each employee's basic pay and recurring items.`
- No email on file (share modal): `No email address for Marcus. [Add one in Staff] or share by WhatsApp, save the PDF, or print.`
- No phone on file (share modal): `Enter Marcus's mobile number for WhatsApp` + inline field `e.g. 868-612-3456`
- Backup nudge: `Back up your records` / `Your last backup was 23 days ago. It takes less than a minute.`
- Offline pill: `Offline · everything still works`
- Install card: `Install on this phone` / `Open payslips from your home screen, even without internet.`
- Rate change strip: `New NIS rates start Monday 4 January 2027. January's payslips will use them automatically. [See what changed]`
- Correction banner: `This payslip was finalized on 28/01/2027. Saving creates a corrected version (v2). The original stays in History.`

### 14.3 Disclaimers (exact placement)

- **Help footer, Backup, PDF page footer (small), About:**
  > TT Payslips works out estimates using rates published by NIBTT and the Inland Revenue Division. It does not file returns or pay NIBTT or IRD for you. You remain responsible for checking the figures, paying over on time and keeping your records. Not tax advice.
- **Rates card footnote:** `Rates last checked 23/12/2026. Source: NIBTT / IRD (links).`
- **Remittance card:** `Marking as paid only records it in this app. It does not send anything to NIBTT or IRD.`

### 14.4 Empty, loading, error states

| State | Copy |
|---|---|
| Loading (first paint) | Skeleton cards on Dashboard; no spinner > 300 ms |
| Storage write failed | `We couldn't save to this device. Your storage may be full or blocked (private browsing?). Save a backup before closing this page. [Try again]` |
| Backup invalid | `That file isn't a TT Payslips backup. Choose a file that ends in .json from this app.` |
| Backup newer version | `This backup was made by a newer version of the app. Update the app, then try again.` |
| PDF generation failed | `We couldn't make the PDF. Try again. If it still fails, use Print instead.` |
| Share unsupported | Hide the Share PDF button; if invoked anyway: `Sharing files isn't available on this device or browser. Save the PDF and attach it instead.` |
| Clipboard blocked | Open fallback dialog: `Copy your pay summary` + selected textarea |
| Negative net pay | `{Name}'s deductions are more than their pay. Lower the other deductions or edit the payslip. [Edit {Name}'s pay]` |
| Draft open in another tab | `This payroll is open in another tab. Close it there before editing here.` |

---

## 15. Component inventory & implementation notes

| Component | Notes |
|---|---|
| `AppShell` | Responsive sidebar / tab bar / top bar; slots for month switcher, offline pill, privacy toggle, install button |
| `MonthSwitcher` | `← [Month Year ▾] →`; listbox of months; keyboard arrows; announces selected month |
| `MondaysChip` + `MondaysPopover` | Shows count + short dates; popover lists all Monday dates + rule text + maybe override summary |
| `Money` / `MoneyInput` | Single formatter (`TT$ 12,345.67`, `en-TT`); `MoneyInput` tolerant parsing + format on blur + select-all; aria-describedby hint; 16 px min |
| `TTDate` / `DateInput` | `DD/MM/YYYY` display + validation; long form helper; never native-only without visible format |
| `StatFigure` | Clickable amount with ⓘ; opens `WhyDrawer` at given section; min 44×44 hit area |
| `WhyDrawer` | Radix/shadcn Dialog or Vaul drawer; tabs NIS / Health Surcharge / PAYE / Employer NIS; renders `Explanation`; `Copy the working` |
| `EmployeePicker`/`EmployeeCard` | Run Payroll rows; live class/tier chips; `Why?` |
| `PayEditor` | Per-employee inputs + collapsible `Adjust weeks` + note; debounce recalc; `Next employee →` |
| `TotalsBar` | Sticky; gross, deductions, take-home, employer NIS, total cost; privacy-masked |
| `FinalizeDialog` | Checklist (blocking vs warnings), confirm button label with count |
| `PayslipPreview` | HTML summary (accessible) + PDF page preview; zoom; draft/finalized/corrected ribbon |
| `ShareModal` | Recipient header, content toggle, channel cards, budget-aware builders, fallback copy |
| `RemittanceCard` | NIBTT + IRD totals, due dates, paid flags + reference, copy totals |
| `BackupCard` / `RestoreDialog` | Last backup, storage estimate, persist, preview-then-confirm restore |
| `RateTable` | Mobile class cards / desktop table, schedule switcher, effective-date badge |
| `Toast`, `Banner`, `Chip`, `EmptyState`, `ErrorSummary` | Shared primitives; all announcements wired for a11y |

**Engineering notes**

- Keep all share-link construction in one tested module (`share/links.ts`: `buildMailto`, `buildWhatsAppUrl`, `buildEmailText`, `buildWhatsAppText`) with unit tests at the 1,800-char boundary, names with accents/apostrophes, very long trading names, and TT$ encoding (`TT%24`).
- Keep all statutory text/derivation out of components: `calc/explain.ts` builds `Explanation[]`; components only render.
- Month and date math uses a single `calendar.ts` (`mondaysInMonth(year, month): string[]` returning ISO dates; `remittanceDueDate(year, month)` applying weekend roll) — no ad-hoc `new Date()` in components; tests from Track 09.
- Route state: draft keyed by `yyyymm`; finalized snapshots immutable; Version column for corrections; YTD selectors pick latest version per employee-month.
- Offline/PWA: Vite PWA plugin (or hand-written service worker) precaches build + fonts; `navigator.storage.persist()` prompt at Backup; `BroadcastChannel('payroll-draft')` for multi-tab lock.
- Analytics: none on salary data. If product analytics are added later, event names only (`payroll_finalized`, `share_method_selected`) with no amounts, names, emails or phone numbers.
- Error boundaries show a recoverable card and link to Backup; never blank-screen.

---

## 16. Acceptance criteria / QA script

**Golden path (desktop web, 5 employees)**

1. Fresh profile → `/onboarding` → complete in ≤ 4 minutes with 1 employee; lands on either final onboarding step or Dashboard.
2. Dashboard shows the current month Run card with correct Monday count and dates; previous-month deadline card only when applicable.
3. Finalize → payslips appear in History; YTD updates; draft disappears from Dashboard; success screen offers combined PDF + remittance totals.
4. Change month (e.g. Jan 2027 → Feb 2027): Monday chip updates (4 → 4 in this case) and NIS/Health Surcharge totals recalc; changing Dec 2026 → Mar 2027 shows 5 Mondays and higher Health Surcharge for non-exempt employees.
5. Copy batch to next month copies basic + recurring allowances only; overtime/bonus reset to TT$0.00; leavers excluded; new joiners included.
6. Correct a finalized payslip → v2 created, v1 retained, reason required, YTD & remittance totals reflect v2 only.

**Statutory guardrails**

7. Employee turning 60 in the current month: Health Surcharge becomes exempt per Track 03 boundary rule; Employees list shows the birthday chip beforehand; Why drawer explains exemption.
8. Employee with DOB age < 16: Health Surcharge TT$0.00, explained.
9. Salary edit that crosses an NIS class boundary updates class chip and totals live; Why drawer shows new band.
10. Employee with TD1 pension + high NIS hits the TT$60,000 combined cap: Why drawer shows relief used = TT$60,000.00 and notes the cap.
11. Low earner (< class I minimum): NIS TT$0.00 / Health Surcharge TT$4.80 × Mondays (unless exempt) / PAYE TT$0.00, each with explanation; test from Track 09 fixtures.
12. Negative take-home blocks finalize with a specific message and link.

**Sharing**

13. `mailto:` href never exceeds 1,800 chars for worst-case fixture (long name, long business name, max deductions); optional lines drop first; if still over, Copy summary fallback shown.
14. No email body, WhatsApp text or copied summary contains NIS number, BIR number, address or another employee's name.
15. WhatsApp number normalisation: `612-3456`, `868-612-3456`, `+1 868 612 3456`, `18686123456` all yield `18686123456`; invalid gives inline error.
16. `Share PDF…` hidden when `navigator.canShare({files})` is false; `AbortError` shows no error toast.
17. Share modal blocks/redirects when email is missing and offers add-email link.
18. Copy summary works with clipboard API and falls back to selectable textarea when rejected.

**Accessibility & responsive**

19. Keyboard-only: complete onboarding, edit pay, open Why drawer, finalize, save PDF, close modals; focus always visible and returns correctly.
20. axe-core: zero critical/serious issues on Dashboard, Employees, Run Payroll, Preview, Why drawer, Share modal, Help.
21. 320 px width and 200% zoom: no horizontal page scrolling on any screen; tables become cards; CTAs reachable.
22. Contrast: all text ≥ 4.5:1, UI boundaries ≥ 3:1 in both themes (automated token test).
23. Screen reader (VoiceOver iOS + TalkBack Android spot check): amount ⓘ labels announce item + amount + "Why this number?"; recalculation announced once on blur; error summary receives focus.
24. `prefers-reduced-motion`: no number animations, drawer opens without slide.
25. Hide amounts: all TT$ values masked across Dashboard, Run Payroll, Preview, History and Share preview text; toggling back restores; not persisted across reload unless setting enabled.

**PWA / local-first**

26. Airplane mode after first load: all screens and PDF generation work; only external source links unavailable.
27. Install prompt appears only after `beforeinstallprompt`; not shown in standalone; iOS shows Share → Add to Home Screen instructions once (dismissible).
28. Backup → erase data → restore reproduces employees, finalized history, YTD and settings; invalid file shows friendly error and changes nothing.
29. Reload mid-draft restores the draft exactly (inputs, pay date, selected employees).
30. Second tab shows the "open in another tab" banner and does not overwrite.

---

## 17. Open questions / caveats

1. **NIS 2027 schedule and mid-month effective-date handling** — all 2027 figures and the "rates changed" copy must come from Track 01/02 and `SUMMARY.md`; if the engine prorates across a schedule change within a month, the Why drawer needs a per-Monday rate line.
2. **Joiner/leaver/unpaid leave week rules** — UI exposes a `Mondays charged` override with a reason; the default calculation and exact boundary rules (e.g. joined on a Monday vs mid-week) must match Track 02 before finalizing copy such as "joined 19 Jan → 2 weeks".
3. **Health Surcharge age boundary** — whether exemption starts in the birthday month or on the birthday itself is Track 03's call; the copy in §5.3/§5.7 uses "turns 60 on {date}" as an indicator and must be aligned.
4. **PAYE method** — annualised vs cumulative YTD. Step 8 of the PAYE drawer only renders if the engine returns a YTD adjustment; confirm with Track 04 and the Track 09 fixtures.
5. **Class Z wording and eligibility** — finalize with Track 01 (age <16, ≥65, pensioners; employer-only payment).
6. **Weekend/holiday due-date rollover** — Tolley says next working day when the 15th falls on a weekend; IRD wording is "on or before the 15th". We display the rollover with a tooltip; confirm with the final SUMMARY whether public holidays also roll.
7. **TD4 export** — Help/reminders are in scope; a generated TD4/TD4 Summary pack is recommended for v1.1. Confirm with Track 08/product owner.
8. **Mailto limits are empirical, not specified** — budgets (1,800 encoded href / 900 raw body) are deliberately conservative; verify against Outlook classic/new, Gmail app (via OS handler), Apple Mail (macOS/iOS), and Chrome/Edge/Android before release.
9. **WhatsApp reach statistics** — DataReportal's 2026 report lists WhatsApp among top platforms; the "85%+" figure comes from a secondary market analysis (iuGO) and should be treated as directional only.
10. **App lock & encrypted backups** — worth doing, but scope decision needed (Track 11/12). If not in v1, the Backup screen must warn clearly that backup files are readable JSON.
11. **NIS contribution year YTD** — the payslip YTD block uses the calendar year; if the product owner wants an NIS-year view, add it to the Employee YTD tab (not the payslip) to avoid confusing workers.
12. **Rate schedule updates offline** — bundled schedules work for known effective dates. A schedule announced after a user installs an old version will not appear until the app updates; the Help "Rates last checked" date must be honest, and the PWA should surface "Update available" promptly.

---

## 18. Sources

**T&T statutory & official**
- NIBTT — Employers' Obligations: https://nibtt.net/Registration_09/Obligations.html
- NIBTT — Contributions (when due, Mondays rule, payment, submission, statutory trust): https://nibtt.net/Registration_09/emp_contribution_2.html
- NIBTT — Penalties and Interest on Arrears: https://nibtt.net/Registration_09/emp_penalties_interest.html
- NIBTT — Employer Guide (Completing the NI 184 and NI 187, PDF): https://nibtt.net/Downloads/Employer_Guide_184_187.pdf
- NIBTT — NI 184 form: https://www.nibtt.net/NI_Forms/NI184.pdf · NI 187 form: https://www.nibtt.net/NI_Forms/ni187.pdf
- NIBTT — Registration definitions (contribution year): https://nibtt.net/Registration_09/registrationdefinitions.html
- IRD — Pay-As-You-Earn (PAYE): employer responsibilities, 15th deadline, penalties, payslips, TD4: https://ird.gov.tt/PAYE
- IRD — Health Surcharge: rates and exemptions: http://www.ird.gov.tt/health-surcharge (also https://www.ird.gov.tt/health-surcharge)
- IRD — Responsibilities of Corporations (Health Surcharge + PAYE): https://www.ird.gov.tt/corporations
- IRD — Small Business Person: https://www.ird.gov.tt/small-business-person
- Ministry of Finance — Paying Your Taxes: https://www.finance.gov.tt/services/income-tax/paying-your-taxes/
- Health Surcharge Act, Chap. 75:05 (via laws.gov.tt revision PDF): https://laws.gov.tt/ttdll-web/revision/download/117262?type=amendment
- LexisNexis Tolley — PAYE (T&T): https://www.lexisnexis.co.uk/tolley/tax/commentary/global-mobility-worldwide-employment-taxes/trinidad-tobago/1-3-1-paye-income-tax-trinidad-tobago ; NIBTT return (weekend rollover, drop-box note): https://www.lexisnexis.co.uk/tolley/tax/commentary/global-mobility-worldwide-employment-taxes/trinidad-tobago/1-3-3-nibtt-return-trinidad-tobago ; National Insurance filings: https://www.lexisnexis.co.uk/tolley/tax/commentary/global-mobility-worldwide-employment-taxes/trinidad-tobago/1-2-3-national-insurance-filings-trinidad-tobago

**Secondary T&T payroll context (cross-checked against official pages above)**
- TT Paysheet — How to run payroll in Trinidad and Tobago (worked TT$12,000 example): https://ttpaysheet.com/guides/how-to-run-payroll-in-trinidad-and-tobago
- TT Paysheet — Why is NIS different every month in Trinidad? (four and five Mondays): https://ttpaysheet.com/articles/why-nis-changes-every-month-trinidad
- CallServTT — Common mistakes to avoid when doing small business payroll: https://www.callservtt.net/post/common-mistakes-to-avoid-when-doing-small-business-payroll
- WorkZoom — HR software Trinidad and Tobago: Three ways to get fined (classes, overtime, spreadsheet errors): https://www.workzoom.com/blog/hr-software-trinidad-and-tobago/
- TriBlock HR — Spreadsheets vs a Caribbean payroll system (effective dates, audit trail, validation, permissions): https://triblockhr.com/triblockhr-vs-excel/
- Helm Financial — Health surcharge rates & exemptions: https://helmfinancialadvisory.com/insights/health-surcharge-trinidad-tobago
- TriBlock HR — Trinidad Health Surcharge: two rates, three exemptions: https://triblockhr.com/trinidad-tobago-health-surcharge
- PaySuiteTT guides — Run payroll (UX reference for "Why this amount?", finalize flow): https://paysuitett.com/guides/run-payroll
- Vikisystems — NIS goes up to 19.2% on 4 January 2027 (Jan 2027 Mondays: 4, 11, 18, 25): https://vikisystems.live/nis-2027

**Mobile, WhatsApp, PWA, sharing**
- DataReportal — Digital 2026: Trinidad and Tobago: https://datareportal.com/reports/digital-2026-trinidad-and-tobago (and Digital 2025: https://datareportal.com/reports/digital-2025-trinidad-and-tobago)
- ConnectivePros — Trinidad & Tobago Digital Report 2025 (Android/iOS share): https://www.connectivepros.co/post/trinidad-and-tobago-digital-report-2025
- iuGO — Caribbean Digital Report 2026 (WhatsApp market analysis): https://iugodigital.com/caribbeandigitalreport/
- WhatsApp FAQ — How to use click to chat: https://faq.whatsapp.com/5913398998672934 ; https://faq.whatsapp.com/general/chats/how-to-use-click-to-chat
- MDN — Navigator.share(): https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share ; Navigator.canShare(): https://developer.mozilla.org/en-US/docs/Web/API/Navigator/canShare
- Can I use — `navigator.share` files parameter: https://caniuse.com/mdn-api_navigator_share_data_files_parameter
- Progressive Web Apps — Web Share constraints (allow-list, 10 files / 50 MiB, platform support): https://progressivewebapps.com/capabilities/web-share/
- W3C — Web Share API: https://www.w3.org/TR/web-share/
- MailSlurp — When to use mailto links: UX limits and fallback patterns: https://www.mailslurp.com/blog/how-to-use-mailto-links/
- StackOverflow — Effective maximum mailto: body lengths: https://stackoverflow.com/questions/4473959/effective-maximum-mailto-body-lengths ; Chrome mailto maxlength: https://stackoverflow.com/questions/24952848/how-to-get-around-chrome-mailto-maxlength-limit ; 2,009/2,048-char failures: https://stackoverflow.com/questions/56859382/mailto-links-not-opening-mail-app-on-uwp-ionic-app-when-the-body-length-is-more ; IE 2,083 limit discussion: https://stackoverflow.com/questions/7459327/mailto-guideline-and-character-limitation
- MDN — Making PWAs installable: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable
- web.dev — Installation: https://web.dev/learn/pwa/installation ; Installation prompt: https://web.dev/learn/pwa/installation-prompt ; Install criteria: https://web.dev/articles/install-criteria
- Progressive Web Apps — PWAs on iOS & iPadOS: https://progressivewebapps.com/platforms/ios-safari/ ; Installability 2026: https://progressivewebapps.com/fundamentals/installability/

**Accessibility, plain language, localisation**
- W3C WAI — WCAG 2.2 Understanding Documents: https://www.w3.org/WAI/WCAG22/Understanding/ (SC 1.4.3, 1.4.4, 1.4.10–1.4.13, 2.4.7, 2.4.11, 2.4.13, 2.5.2, 2.5.7–2.5.8, 3.3.1–3.3.7, 4.1.3)
- GOV.UK Design System — Text input: https://design-system.service.gov.uk/components/text-input/ ; Error message: https://design-system.service.gov.uk/components/error-message/ ; Validation pattern: https://design-system.service.gov.uk/patterns/validation/
- GOV.UK Service Manual — Designing good questions: https://www.gov.uk/service-manual/design/designing-good-questions ; Writing for user interfaces: https://www.gov.uk/service-manual/design/writing-for-user-interfaces
- Home Office — Error messages (user-centred design manual): https://design.homeoffice.gov.uk/accessibility/interactivity/error-messages
- ICU Locale `en_TT` — https://www.localeplanet.com/icu/en-TT/index.html ; GlobalRules — Date & Number Format in Trinidad and Tobago: https://globalrules.org/tt/date-format

> **Verification note:** official T&T pages were retrieved on 23 December 2026; figures and rules have been kept consistent with the briefs for Tracks 01–09 and must be reconciled with `research/SUMMARY.md` before implementation. All TT$ examples in this report are illustrative and not authoritative rate values.

# Dingo

Local-first **Trinidad & Tobago** payslip tool for small businesses — NIS, Health Surcharge, PAYE income tax, and offline PDF export. Runs as a stateless web one-time generator and as a Tauri v2 desktop app (local SQLite) for macOS, Windows, and Linux.

- SvelteKit 2 + Svelte 5 (`@sveltejs/adapter-static`) + TypeScript (strict) + Vite 7 + Tailwind CSS v4
- Local SQLite (`tt-payslip.sqlite`, WAL mode) via Rust `rusqlite` on desktop; stateless in-memory mode on web (zero IndexedDB writes)
- Zod 4 validation at persistence, issue and backup boundaries
- `pdf-lib` pure-TS vector PDF renderer (lazy-loaded on first export)
- Tauri v2 desktop wrapper (`src-tauri/`) with native Save/Open dialogs

> **Disclaimer:** Estimates based on published NIBTT/IRD rates. This is not legal or tax advice. The employer is responsible for verifying rates and filing and remitting statutory returns. Downloaded/exported JSON and device storage contain **unencrypted payroll data** — store backups privately.

## Quick start (web app)

Prerequisites: Node 24 LTS (or ≥22.12), pnpm (v11 used here).

```bash
pnpm install
pnpm dev          # http://localhost:1420 (strict port)
pnpm typecheck    # svelte-kit sync && svelte-check
pnpm test         # vitest — includes all 35 Track 09 worked cases T01–T35 and PDF tests
pnpm build        # static SvelteKit build in build/
pnpm preview      # preview the production build
```

First launch of the **desktop app** opens a two-step setup (company details & logo, or restore a backup) and saves locally in SQLite (`tt-payslip.sqlite`). The **web app** opens directly into a stateless one-time payslip generator with zero onboarding and zero browser database writes.

All money is integer cents (`TT$ 12,500.00`, `-TT$ 1,234.50`). Monthly payroll is supported for January 2026 – December 2027 with the bundled immutable rate revisions `nis-hs-paye-2026-r1` (16.2%) and `nis-hs-paye-2027-r1` (19.2%).

## Desktop app (Tauri v2)

### Prerequisites

- **Rust ≥ 1.94** via rustup:

  ```bash
  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
  rustup default stable
  rustup update stable
  ```

- **macOS:** Xcode Command Line Tools, plus universal targets:

  ```bash
  rustup target add aarch64-apple-darwin x86_64-apple-darwin
  ```

- **Linux (Ubuntu/Debian):**

  ```bash
  sudo apt-get install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf xdg-utils build-essential curl wget file
  ```

- **Windows:** Microsoft C++ Build Tools and WebView2 (the Windows installer uses the small WebView2 bootstrapper by default).
- **Node 24 LTS** and **pnpm** as above.

### Develop / build

```bash
pnpm tauri:dev      # starts Vite on 1420 and the desktop shell
pnpm tauri:build    # production installer for the current OS
# optional macOS universal build:
pnpm tauri build -- --target universal-apple-darwin
```

Outputs land in `src-tauri/target/release/bundle/` (`dmg`/`.app`, `*-setup.exe`/`.msi`, `.AppImage`/`.deb`/`.rpm`). Unsigned builds show Gatekeeper/SmartScreen warnings — right-click → Open on macOS or More info → Run anyway on Windows. The GitHub Actions workflow `.github/workflows/tauri-release.yml` uses `tauri-apps/tauri-action@v1` to build and draft a release for a `v*` tag (or manual dispatch).

Desktop notes:

- CSP includes `'wasm-unsafe-eval'` (Yoga WASM layout for React-PDF) and excludes `style-src` from asset CSP modification so React inline styles work.
- Capabilities are minimal: `core:default`, `dialog:allow-save`, `dialog:allow-open`, `fs:allow-write-file`, `fs:allow-read-text-file`. Native dialogs add the user-selected path to the runtime scope; no broad home-directory access is granted.
- Older Tauri/WebView data is origin-scoped; keep the app `identifier` stable across releases. Export JSON backups regularly because WebView storage is not a portable file.
- Icons were generated from the bundled 1024×1024 branded placeholder `src-tauri/icons/app-icon.png` with `pnpm tauri icon src-tauri/icons/app-icon.png`.

## What is implemented

### Payroll engine (`src/domain/`)

- Pure, deterministic integer-cent calculations with half-away-from-zero rounding; no Node/browser dependencies.
- NIBTT 2026 Table A10 and 2027 Table A11 earnings classes verbatim (Monthly Earnings lookup; never weekly conversion), per-Monday Class Z / age tests, Monday calendar (UTC, public holidays still count, partial-month week overlap).
- Health Surcharge strict `> TT$469.99` → TT$8.25/week else TT$4.80/week, per-Monday under-16/60+ exemptions, employee-only, never PAYE-deductible, configurable below-floor policy.
- PAYE: resident TT$90,000 personal allowance, 70% employee NIS inside the single TT$60,000 s.28(15) aggregate pool with approved pension/annuity/W&O contributions, other TD1 reliefs (tertiary 72k, first-time home 30k, alimony), 25%/30% brackets, TD1 return-only items excluded, proposed 2027 pensioner allowance excluded.
- Method A annualized check (fixture T01–T35) and Method B cumulative YTD default (prior actuals + current regular + future recurring projection + marginal one-off withholding, final-period residual).
- Typed plain-English explanation builder for NIS, employer NIS, Health Surcharge, PAYE and calendar Peeks.
- Benefit/allowance presets with three flags (`payeTaxable`, `nisInsurable`, `hscEmolument`, plus `isCash`) and travel/vehicle dispensation splitting up to TT$1,500/month; pre-tax approved pool deductions vs post-tax voluntary deductions.

### Persistence (`src/data/`)

- Dexie tables: `companyProfile`, `brandAssets`, `employees`, `rateTables`, `payslips`, `settings`, `auditLog`, `drafts`, `voidedPayslips`, `remittances`.
- Immutable payslip snapshots with deterministic ID `ps_<employeeId>_<year>_<MM>` and Dexie `updating` hook blocking in-place edits; atomic issue/void transactions.
- Debounced draft persistence (300 ms) with restoring on reload; immutable logo assets compressed once (≤512 px, ≤160 KiB; SVG sanitized + rasterized) and referenced by ID.
- Versioned JSON backup (`tt-payslip-backup`, `schemaVersion: 1`) with Zod strict validation, 50 MiB limit, unique keys, asset bytes, references, rate-table provenance and YTD consistency checks; additive Merge (keeps current profile/settings, reports conflicts) and confirmed Replace with safety backup.
- Local remittance payment marks with total-change invalidation.

### UI (`src/shell`, `src/studio`, `src/peeks`, `src/employees`, `src/history`, `src/company`)

- Arc-inspired tinted outer frame, floating rounded white canvas, collapsible sidebar (⌘S / Ctrl+S), Space switcher (Warm Linen, Coastal Teal, Dusk Indigo, Soft Terracotta), 2×2 Favorites, period pill with automatic Monday count, vertical employee tabs, footer dock.
- ⌘K / Ctrl+K command bar with full keyboard navigation and guarded actions.
- Studio split view (Editor + live paper preview; responsive single-pane Edit/Preview below 880 px inner width), sticky net summary, floating Action Pill (`Save`, `Export PDF`, `Print`, `Email`), paper size toggle (A4 / Letter), Fit/100% zoom.
- Little Arc Peeks: Calendar/Mondays, Calculation breakdown (“Why this number?”), NIBTT/IRD rates reference.
- Employees roster & sheet, History & YTD with filters/void archive/duplicate to next month/remittance tracker, Company/Logo/Paper & Backup views, first-visit Setup sheet.
- Privacy eye (“Hide amounts”) replaces financial values across UI/preview/Peeks and locks amount editing, export, print, share and copy until revealed.
- Email popover with budget-safe `mailto:` link, subject/body preview, gross/net opt-in, Copy summary and clear “attach the saved PDF yourself” note (the app never sends email).

### PDF (`src/pdf/`, `src/paper/`)

- Pure `<PayslipDocument />` built from the frozen print projection; A4/Letter, embedded offline Inter WOFF subsets (`?inline`), selectable text, tabular figures, logo, employee/period metadata, earnings/deductions ledger, net pay band, separate employer contributions panel, YTD strip, remittance reminder and disclaimer, page numbers.
- Lazy-loaded on first export (`await import('@/pdf/render')`); browser Blob download fallback, Tauri native Save dialog + `writeFile` when inside the desktop shell.
- Dedicated print-only document via `@media print` with `@page` size and hidden app chrome.

## Tests

```bash
pnpm test
```

Includes:

- All **35 worked cases T01–T35** from `research/09-calculation-test-matrix.md` against Method A (byte-exact expected cents)
- Method B cumulative equivalence for steady full-year employees in 2026 and 2027, final-period cent residual, July joiner at $10,000 (zero PAYE), $15,000 + $10,000 bonus ($2,500 one-off tax, $4,246.46 total)
- Monday calendar, ages, rounding, money parsing/formatting, validation, dispensation splitting, YTD, projections, sharing budgets
- Dexie persistence with `fake-indexeddb`: idempotent seeding, immutability hook, duplicate/later-month ordering, void/reissue, backup round-trip, merge/replace, malformed/tampered/inconsistent backup rejection

## Project layout

```
src/
  domain/      rates, money, calendar, earnings, nis, health, paye, payroll, explanations, ytd, schemas, validate
  data/        db (Dexie), seed, issue, repo, backup, logo, constants
  app/         state provider, draft keys, StorageGate
  shell/       ArcShell, Sidebar, CommandBar, OverlayHost
  studio/      Studio, Editor, PreviewDesk/ActionDock, SavedStudio, EmailPopover
  peeks/       CalendarPeek, CalculationPeek, RatesPeek
  employees/   Employees, EmployeeSheet
  history/     History (YTD, remittance, void archive)
  company/     Company, SetupSheet, LogoUploader
  paper/       projection, PaperPreview, PrintPortal
  pdf/         fonts, PayslipDocument, render (lazy boundary)
  platform/    runtime (Tauri detection), files, sharing, print
  styles/      tokens, shell, controls, paper, print
  tests/       fixture (T01–T35), payroll, calendar, domain, persistence
src-tauri/     Cargo.toml, build.rs, src, tauri.conf.json, capabilities, icons
.github/workflows/tauri-release.yml
```

## Statutory verification & open assumptions

Rates were verified on **23 December 2026** against NIBTT 2026/2027 PDFs, Finance Act 2025 s.8 (Tables A10/A11), the NIBTT Employer's Guide, Health Surcharge Act Chap. 75:05, Income Tax Act Chap. 75:01 and IRD TD-1 (2023). See `research/SUMMARY.md` §12 for the full register of open questions (below-floor HS practice, partial-month conventions, birthday splits, 53-Monday years, 2027 pensioner-only proposal). Re-verify current publications before filing or relying on results in production.

## Third-party notices

Inter font files are bundled locally from `@fontsource/inter` 5.3.2 under the SIL Open Font License 1.1 — see `THIRD_PARTY_NOTICES.md`.

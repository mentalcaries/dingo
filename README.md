<p align="left">
  <img src="docs/assets/dingo-logo.svg" alt="Dingo logo" width="44" />
</p>

# Dingo

Local-first payroll and tax tools for small businesses in Trinidad & Tobago.

![Dingo Overview](docs/assets/overview.png)

## What it does

- **Payslips** — Generate monthly payslips with automatic NIS, Health Surcharge, optional PAYE, benefits, deductions, partial-month proration, and matching Print / PDF export.
- **NIS Payments** — Monthly NIBTT remittance worksheet synced live from Payslips, with exact 11-column `NI184` CSV export for online upload.
- **Health Surcharge & PAYE** — Monthly BIR remittance totals synced live with Payslips, including a two-way `Include PAYE` toggle.
- **Quarterly Taxes** — Green Fund Levy (`0.3%`), Business Levy (`0.6%` with 3-year and TT$ 360,000 exemptions), and Corporation Tax (`30%` credit rule).
- **Income Tax** — Annual personal income tax estimate with 70% NIS relief and tax bracket breakdown.

Company details and monthly payroll stay in your browser (`localStorage` + `IndexedDB` for logo) and are never sent to a server.

## Screenshots

| Payslips | NIS Payments |
| --- | --- |
| ![Dingo Payslips](docs/assets/payslips.png) | ![Dingo NIS Payments](docs/assets/nis-payments.png) |

| Quarterly Taxes |
| --- |
| ![Dingo Quarterly Taxes](docs/assets/quarterly-taxes.png) |

## Stack

- **UI**: SvelteKit 2 + Svelte 5 (`@sveltejs/adapter-static`)
- **Language & tooling**: TypeScript (strict), Vite 7, Tailwind CSS v4, Vitest
- **PDFs**: Client-side vector generation with `pdf-lib`
- **Desktop (optional)**: Tauri v2 wrapper in `src-tauri/` (Rust + SQLite)

## Getting started

Requires **Node 22+** and **pnpm**.

```bash
pnpm install
pnpm dev          # http://localhost:1420
pnpm typecheck    # Svelte & TypeScript checks
pnpm test         # Unit & PDF tests
pnpm build        # Static output in build/
```

For the optional Tauri desktop app (requires Rust and platform build tools):

```bash
pnpm tauri:dev
pnpm tauri:build
```

---

> Calculations are estimates based on published NIBTT and IRD rates. Employers are responsible for verifying figures and filing returns.

# Dingo Project Rules

- **Only change what was requested.** Keep diffs tightly scoped. Do not add unrequested labels, status badges (`PREVIEW`, `ESTIMATE`, `ONE-TIME`), page numbers on single-page documents (`Page 1 of 1`), helper blurbs, accordions, color pickers, or extra disclaimers.
- **Ask before adding extras.** Default to minimal, clean UI and document layouts. If an optional safeguard, note, or extra control seems useful, ask in one line instead of silently adding it.
- **Use plain, user-facing copy.** Keep internal payroll, statutory jargon, and filler qualifiers out of the UI and PDFs (no "grace period", no Monday-counting explanations, no "Age exemption or partial month" labels, no redundant sub-captions like "Paid by employer, not deducted from employee pay"). Use short, direct labels: `NIS payments`, `Health Surcharge & PAYE`, `Quarterly Taxes`, and `NIS employer contribution`.
- **Hide zero-value noise.** Omit zero-amount statutory and deduction rows from summaries, previews, and PDFs rather than showing rows of `$0.00`.
- **Keep Print and PDF identical.** Printing must render the exact same PDF document generated for download (`printPayslipPdf` / `src/pdf/render.ts`).
- **Use custom-designed icons, not generic SaaS kits.** Prefer bespoke SVG icons matching Dingo's geometric folded-slip brand language; avoid generic Lucide, React Icons, or shadcn-style default chrome.
- **Never swarm UI across multiple subagents.** Use swarms only for pure domain/test modules (`src/domain/`, `src/tests/`). Keep UI layout and styling in one single cohesive pass.
- **Keep coding in Antigravity.** Use OpenCode agents only for research (DeepSeek) and Pencil UI design (Astra); perform all code edits directly in Antigravity.
- **No per-view input, font, button, or summary CSS overrides.** Reuse canonical Payslips/suite classes from `src/styles/app.css` and `src/styles/v22-suite.css` so every tool shares identical input heights, placeholder sizes, labels, summary bands, and action bars. Do not rearrange an already-approved screen's form layout without explicit approval.
- **Mandatory side-by-side Chrome screenshot gate.** Never report UI work done based on code/test reviews alone — visually inspect rendered `1440×900` (empty + populated) and `390×844` Chrome PNGs across all screens before replying.
- **Visually verify UI and PDF changes.** After editing UI or PDF layout, render and inspect a screenshot against the user's feedback before reporting done.
- **Web-first.** Do not rebuild the Tauri desktop app (`pnpm tauri:build`) or commit changes unless explicitly asked.

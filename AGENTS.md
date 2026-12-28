# Dingo Project Rules

- **Only change what was requested.** Keep diffs tightly scoped. Do not add unrequested labels, status badges (`PREVIEW`, `ESTIMATE`, `ONE-TIME`), page numbers on single-page documents (`Page 1 of 1`), helper blurbs, accordions, color pickers, or extra disclaimers.
- **Ask before adding extras.** Default to minimal, clean UI and document layouts. If an optional safeguard, note, or extra control seems useful, ask in one line instead of silently adding it.
- **Use plain, user-facing copy.** Keep internal payroll or implementation jargon out of the UI and PDFs (no Monday-counting explanations, no "Age exemption or partial month" labels, no redundant sub-captions like "Paid by employer, not deducted from employee pay"). Use established labels such as `NIS employer contribution`.
- **Hide zero-value noise.** Omit zero-amount statutory and deduction rows from summaries, previews, and PDFs rather than showing rows of `$0.00`.
- **Keep Print and PDF identical.** Printing must render the exact same PDF document generated for download (`printPayslipPdf` / `src/pdf/render.ts`).
- **Visually verify UI and PDF changes.** After editing UI or PDF layout, render and inspect a screenshot against the user's feedback before reporting done.
- **Web-first.** Do not rebuild the Tauri desktop app (`pnpm tauri:build`) or commit changes unless explicitly asked.

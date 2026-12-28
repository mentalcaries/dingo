# TT Payslip v2.1 · UX review

## Verdict

Keep the four desktop tabs and the separate web generator. Reject the proposed correction flow. Voiding a saved payslip before the owner has even fixed the typo turns Cancel into a payroll incident. The other big risk is false certainty: a calculated amount, a saved payslip and a payment to NIBTT or IRD are three different facts. Every screen must make clear which one it shows.

## Issues & concrete recommendations

### Fix Before Building

1. **Give each tab one job.** People, periods, totals and settings are distinct. Share one read-only slip viewer. Only Payslips edits a period. Opening an employee profile must never change the payroll selection.

2. **Define what Save commits.** Opening a row calculates from defaults without creating a record. Store edits locally per employee and month as `Pending`. Only `Saved` contributes to YTD, remittance totals and the saved count.
   - Mark a Pending preview `Not saved`. On desktop, offer `Save & export PDF` for Pending and `Export PDF` for Saved. Never send or print an apparently final slip that the summary excludes.
   - If local persistence fails, keep the edits visible, show `Changes couldn’t be stored` with `Retry`, and guard navigation. Never flash success before the write completes.

3. **Protect edited pay.** Date salary changes with `Effective from`. Default to this month, or next month if already saved. Earlier periods retain their defaults.
   - Update untouched Pending periods automatically. Preserve edited figures and one-off lines. Offer `Keep my edits` or `Review changes`. Apply only selected changes.
   - Saved slips retain their original identity, company details, logo and figures. A change to DOB or employment dates that affects saved periods must flag those months for review. Never silently recalculate them.

4. **Make correction reversible until confirmation.** `Correct payslip` opens a working copy of the saved values. Cancel leaves the original intact. Show old versus new net pay, require a reason, then `Void original & save replacement` in one transaction. Preserve both references and the reason. A failed replacement leaves the original valid.
   - Check dependencies **before** editing. The current issue and void rules apply per employee, within the same tax year. If June follows April, explain the block and offer `Review June`. Show the full order: void June → May, correct April, reissue May → June. Preserve each month's inputs for reissue. Never cascade silently.
   - Reserve `Void without replacement` for a slip issued in error. Keep it under `More`, show the effect on totals and require confirmation. Retain a void record outside the two roster statuses. Flag previously reported months for reconciliation.

5. **Cap at the current Trinidad and Tobago month.** Use `America/Port_of_Spain` on both platforms. On 28 December, owners can schedule January defaults. Keep January projections out of the ledger. Explain disabled Next, offer `This month` in the past and flag unsupported periods.

6. **Define the denominator.** Count employment dates overlapping the month, including partial months. Archiving hides a profile behind a filter; it neither ends employment nor erases pay. Check for duplicates before creating a one-off worker. Count them only in their assigned month and retain their slip in reports.
   - Keep `4 of 6 saved` even when search returns one person. Flag incomplete months. `No saved payslips` never implies zero liability.

7. **Protect existing desktop users.** Detect IndexedDB records before onboarding. Offer backup, migrate once to SQLite, verify counts and totals, and retain a recoverable original. On file errors show `Retry` and `Restore backup`. Never substitute a blank database.
   - Restore previews company, date, counts and replacement scope. Validate before replacing anything. Separate `Clear all data` from routine actions, offer `Export backup`, then require the company name. Tell owners exported files remain. Clearing must not trigger re-import on restart.

8. **Web cannot invent payroll history.** Show `One-time estimate · No previous payroll included` beside the total. Explain the PAYE assumption on the PDF too. Require the dates needed for age and partial-month calculations; never assume an adult employed all month. If the calculation cannot be supported, withhold the total and explain what is missing.

### Should Simplify

- **Shorten setup.** Require only legal name on step 1. Put `Restore backup` first for returning owners. Defer logo, contact details and IDs to Company. On step 2 require name, salary, DOB and start date; generate an editable employee number. Job title is optional. DOB affects NIS and Health Surcharge, so explain it at the field. Let owners skip the whole step.
- **Keep company IDs optional for PDF export.** Identify missing fields once at review, offer `Complete company details` or `Continue without IDs`, and omit empty rows on paper. Never imply filing readiness. Missing prior pay is different: require explicit confirmation before treating a gap as unpaid.
- **Remove** the help icon, sample loader, duplicate-to-next-month action and parallel History list. Defaults already supply next month. Never delete existing records by guessing which names look like samples.
- **Keep web in memory.** No stored profiles, browser database, restore workflow or fake Save. Warn on close only after meaningful edits since the last successful download; use the browser’s native prompt where available. Preview, print and opening an email composer do not prove a copy was saved.

### Nice Polish

- Use the blue register for selection and the green panel for totals. Pair each status icon with text. Reserve `Reset to defaults` for edited Pending slips; confirm which lines it will replace.
- Remember the selected month and employee when returning to Payslips. Preserve employee search, report year, expanded month and scroll position when closing a viewer.
- On narrow screens, put `December 2026 · 4 of 6 saved` on the register drawer trigger. Keep the employee, period and status visible above the ledger.

## Final recommended screen-by-screen flow

| Screen | Primary action and next state | Empty or exceptional state |
| --- | --- | --- |
| Desktop · 1 of 2 · Company | `Continue` after legal name. `Restore backup` bypasses setup on success. | Failed restore leaves the current file intact. Resume interrupted setup at the last completed step. |
| Desktop · 2 of 2 · First employee | `Add employee & open payslips`; also `Back` and `Skip for now`. | Skip opens Payslips with `Add your first employee`. Hide the empty register, totals and export controls. |
| Payslips | Select period → employee → review Pending amounts → `Save payslip` → `Export PDF`. Stay on the employee; offer `Next pending`. | No eligible staff: `No employees for this month` and `This month`. All saved: `View payroll summary` opens that month. No search matches: `Clear search`. |
| Employees | Select a row → employee detail → `Save changes`. Show recurring defaults, personal YTD through the selected month and saved slips. `All employees` returns to the list. | `Add employee` on empty. No slips: `No saved payslips for 2026`. Preview, print and export in place. Only an explicit `Correct in Payslips` changes tabs; offer a return link. |
| Payroll Summary | Select year → annual totals → expand a month → inspect saved slips. Show employee NIS + employer NIS = NIBTT total; show PAYE and Health Surcharge separately under IRD. | Display coverage beside totals. Exclude voided records and future months. `Finish December payroll` opens the first Pending employee. Never label calculated totals `Paid`. |
| Company | `Save changes` for business details, logo and paper size. `Data & storage` shows `tt-payslip.sqlite`, path, size, `Reveal in Finder`, `Export backup` and `Restore backup`. | Show `No backup exported yet` or the last export date. Confirmed clear returns to step 1. Reveal locates the file; it is not a backup. |
| Web · One-time payslip | One centered ledger. Use a single disclosure row above the employee heading: `Company details & logo`, collapsing to the name and thumbnail. Then employee, dates, pay, adjustments, summary and `Export PDF`. | No roster or tabs. Keep incomplete totals blank. Preview opens on demand. `Print`, `Email summary` and `Reset` are secondary. Confirm Reset only when populated. |

## Exact copy & rename suggestions

| Replace or clarify | Use |
| --- | --- |
| Draft / Not started | **Pending** · “Only saved payslips count toward payroll totals.” |
| Save | **Save payslip** · “Your edits are stored on this device. Save to include them in payroll.” |
| Future month arrow | “You can prepare payslips through December 2026.” |
| Void & edit | **Correct payslip** · “The original stays valid until you save its replacement.” |
| Older month blocked | “June is already saved for Asha. Start with June so year-to-date deductions stay accurate.” |
| Ambiguous Email | **Email summary** · “Attach the downloaded PDF yourself.” |
| Web persistence note | “This tab won’t save your work. Download the PDF before leaving.” |
| Desktop invitation | “Need employee records and year-to-date totals? Download TT Payslip for desktop.” |

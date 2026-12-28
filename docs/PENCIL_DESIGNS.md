# TT Payslip · Pencil directions

File: `design/tt-payslip.pen`
Each row pairs a 520 × 860 system strip with a 1280 × 860 payslip.
Both show Kestrel Studio Ltd · Asha Mohammed · Mar 2026.

## A1 / A2 — Crisp Monochrome

The 56px top bar leaves the full window width available for a centered 740px sheet.
Employee and month sit above the sheet beside the title and Saved status.
One right edge connects salary, allowances, deductions and the final total.
Choose A for checking figures line by line before export.

- Sheet: 10px radius; shadow `0 1px 2px #0D111709`.
- Controls: 7px radius; active navigation uses a 2px underline.
- Summary: full-width cool background, 27px rows, horizontal divider.
- Section labels: Inter 11px/600, uppercase, 1.05px tracking.
- Net Pay: 18px/600 label and 28px/600 amount in ink.

## B1 / B2 — Warm Accounting Studio

The 212px sidebar keeps navigation separate from the centered 740px card.
The title, employee and month share the first row inside the card.
A vertical rule separates the breakdown from the pine total and employer note.
Choose B when the final payment needs to stand out during review.

- Card: 14px radius; shadows `0 1px 2px rgba(28,25,23,0.04)` and `0 8px 24px rgba(28,25,23,0.05)`.
- Controls and active navigation: 9px radius.
- Summary: 10px radius, 24px inset, 32px rows.
- Section labels: Inter 15px/600, sentence or title case, −0.25px tracking.
- Net Pay: 15px/600 label and 32px/600 amount in pine.

## Colour tokens

| Role | A | B |
| --- | --- | --- |
| Canvas / surface | `#F7F8FA` / `#FFFFFF` | `#F6F4F0` / `#FFFFFF` |
| Hairline | `#E6E8EC` | `#E7E3DC` |
| Ink | `#0D1117` | `#1C1917` |
| Secondary / muted | `#57606A` / `#6E7781` | `#57534E` / `#78716C` |
| Primary / hover | `#111315` / `#24292F` | `#14532D` / `#0F3F22` |
| Saved / tint | `#0E7A4D` / `#ECFDF3` | `#14532D` / `#ECFDF3` |
| Switch off | `#B8BFC8` | `#BDB8B0` |

## Shared specifications

- Inter: title 26px/600; salary 15px/600; row labels 14px/400; amounts 14px/500.
- Summary 13px/400–500; actions 13px/500–600; captions 12px/400.
- Currency: right-align `TT$` values to two decimals; use `tabular-nums` in code.
- Ledger: 32px side insets, 42px rows, 1px rules; hover uses the canvas colour.
- Selectors: 36px tall. Switches: 32 × 18px, 9px radius. Saved: 12px radius.
- Actions: 38px tall; Preview and Print left, Save and Export PDF right.

# Dingo Suite

Open [tt-payslip.pen](../design/tt-payslip.pen) and select **Suite**.
The eight screens measure 1440 × 900 px. The icon strip measures 1440 × 330 px.
Frames are spaced 120 px apart. Each row reads from left to right.

| Frame | Pencil node ID |
| --- | --- |
| Option A — Payslips Active | `J93O2` |
| Option A — Company Drawer Open | `CnoQb` |
| Custom Icon Set | `UfBAD` |
| Overview 1 — Calendar Ledger | `G9quHM` |
| Overview 2 — Editorial Index | `aUQXZ` |
| NIS Payments | `Huf7l` |
| BIR Monthly | `iGyko` |
| Quarterly Levies | `aNVNM` |
| Income Tax Estimator | `xvQft` |

## Overview and navigation

**Chosen overview: Overview 1 — Calendar Ledger (`G9quHM`).**
It puts all three deadlines above a two-column tool index.
Editorial Index remains on the Suite page for comparison.
The static mockups record destinations in each navigation layer’s `metadata.target`.

| Deadline | Destination |
| --- | --- |
| 31 Dec 2026 · Q4 Business & Green Fund Levy | Quarterly Levies |
| 15 Jan 2027 · BIR PAYE & Health Surcharge | BIR Monthly |
| 15 Jan 2027 · NIBTT NIS grace period | NIS Payments |

## Suite icons

- **NIS Payments** uses a monochrome monogram inspired by NIBTT’s `nib` logo, with a rounded arch, a dotted centre stem and an open loop.
- **PAYE & Health Surcharge** uses a clipped-corner slip with a medical cross cutout above two deduction bars.

The icon strip shows both marks at 20 px and 32 px in active green and inactive slate.

## Sample totals

The two staff rows total TT$ 2,636.40 for NIBTT and TT$ 1,098.48 for BIR.
The quarterly levies total TT$ 2,160.00 on TT$ 240,000.00 in receipts.
Chargeable income of TT$ 72,144.00 yields TT$ 18,036.00 in annual tax,
equivalent to TT$ 1,503.00 per month. Only the 25% bracket applies.

## Shared company setup

**Company details** stays at the bottom of the sidebar across tools.
The 420 px drawer keeps the current payslip in place while the user edits
the company logo, contact information and registration numbers.

## Intended browser behaviour

**Save** stores the shared company fields in `localStorage` and the logo in IndexedDB.
**Clear** removes both from this browser. These mockups illustrate the controls only.

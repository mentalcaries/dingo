# Trinidad & Tobago Payslip Application — Master Research Summary (Stage 1)

**Status:** authoritative synthesis of the 14 parallel research tracks  
**Research date:** 23 December 2026  
**Target product:** T&T small-business payslip app — React 19 + Vite + Tailwind v4 + TypeScript, local-first IndexedDB, client-side PDF, Web + Tauri v2 desktop installers.  
**Companion reports:** `research/01-…` through `research/14-…` (each linked in the sections below).

> **Legal disclaimer for the product (and this document):** this research is an engineering specification based on published NIBTT, IRD and Finance Act materials retrieved on 23 Dec 2026. It is not legal or tax advice. Employers remain responsible for verifying current rates and for filing/remitting NIBTT and IRD returns. See §12 for the recommended in-app disclaimer copy and open items.

---

## 1. Executive summary & statutory changes discovered

### 1.1 Headline findings (read first)

| # | Finding | Impact |
|---|---|---|
| 1 | **2026 NIS schedule is 16.2% total**, effective **Monday 5 January 2026** to Sunday 3 January 2027. It is **legislated**, not a proposal: Finance Act 2025 (Act No. 14 of 2025), s. 8, inserted **Table A10** into the Second Schedule of the National Insurance Act, Chap. 32:01. NIBTT publishes the matching 2026 PDF. | All 2026 NIS/PAYE/net calculations use Table A10. |
| 2 | **2027 NIS schedule is 19.2% total**, effective **Monday 4 January 2027**. It is **already enacted and published**: Finance Act 2025 inserted **Table A11**; NIBTT hosts `NISContributions20270104.pdf`; Legal Notice 487 of 2025 reproduces the same rates for voluntary contributions. | Ship both tables; auto-select by effective date. |
| 3 | **Correction to common assumption:** the prior 13.2% schedule (5 Sep 2016 – 4 Jan 2026) was **one-third employee (~4.4%) / two-thirds employer (~8.8%)**, **not 6% / 7%**. The one-third/two-thirds split and the rule `employerWeekly = 2 × employeeWeekly`, `totalWeekly = 3 × employeeWeekly` hold in every row of the 2016, 2026 and 2027 tables. | Historical payslips and any explanatory copy must use the correct split. |
| 4 | **Earnings bands and cap are unchanged** across 2016/2026/2027: Classes I–XVI, floor TT$200/wk or TT$867/mo, top Class XVI TT$3,138/wk or TT$13,600/mo and over. Only the contribution dollars changed. | One band table; three contribution schedules. |
| 5 | **PAYE parameters unchanged for 2025, 2026 and ordinary employees in 2027:** personal allowance **TT$90,000/yr**; **25%** on first TT$1,000,000 chargeable and **30%** above; **70% of employee NIS** deductible inside a single **TT$60,000/yr** pension/annuity/NIS aggregate cap. | No PAYE bracket changes in 2026 or 2027. |
| 6 | **Health Surcharge unchanged and never employer-matched:** **TT$8.25/week** if monthly emoluments **> TT$469.99** (or weekly > TT$109.00), else **TT$4.80/week**; charged per Monday in the month; exempt under 16 and 60+; employee-only; **not deductible** for PAYE; remit by the 15th of the following month. | No 2025–2027 Finance Act changes to Chap. 75:05. |
| 7 | **One announced 2027 change — pensioners only:** Budget 2027 / Finance (No. 2) Bill 2026 (passed Parliament 15/18 Dec 2026, **not yet assented** at 23 Dec 2026) would give a **TT$102,000** personal allowance from 1 Jan 2027 to **specified retired public-sector pensioners only**. Ordinary salaried employees stay at TT$90,000. | Do not apply to general payroll in v1; note as 2027 watch item. |
| 8 | **New return-only deductions from 2026:** registered animal shelters (s.18C, lower of 20% of total income or TT$20,000, from 1 Jan 2026) and s.43 Exchequer & Audit Act Funds (s.18D, same limits, Finance Act 2026). Covenanted donations (15% cap) are also return-only. **None belong on the TD1/payroll PAYE calculation.** | Present at most as an informational "claim on annual return" card. |
| 9 | **Class Z is employer-only** (employment injury coverage) for under-16s; age 65+; and age 60–64 in receipt of a NIBTT Retirement Benefit/Pension who has returned to work. Employee pays TT$0.00, no 70% NIS deduction. Class Z weekly amounts changed for 2026/2027. | Implement per-Monday age/eligibility test; never deduct from employee pay. |
| 10 | **Payslips are legally required where PAYE is deducted** — Income Tax (Employment) Regulations reg. 16(a) requires particulars of each payment including gross emoluments and PAYE deducted. IRD lists "Issue Pay slips" as an employer obligation. No prescribed template. PAYE Account Number (`PYE-…`) is distinct from the BIR File Number; NIS employer registration is a separate number. | Include the compliance field set in §9. |

### 1.2 Statutory quick-reference (2026 vs 2027)

| Parameter | 2026 (from 5 Jan 2026) | 2027 (from 4 Jan 2027) | Source |
|---|---|---|---|
| NIS total rate | **16.2%** | **19.2%** | Finance Act 2025 s.8, Tables A10/A11; NIBTT PDFs |
| NIS split | 1/3 employee, 2/3 employer | same split | NIBTT table rows (`employer = 2 × employee`) |
| NIS table | Table A10 | Table A11 | Finance Act 2025; NIBTT |
| NIS effective range | 5 Jan 2026 – 3 Jan 2027 | 4 Jan 2027 – until amended | s.41(2) as amended |
| Class I weekly (emp / er / total / Z) | 14.60 / 29.20 / 43.80 / 2.20 | 17.30 / 34.60 / 51.90 / 2.60 | NIBTT PDFs |
| Class XVI weekly (emp / er / total / Z) | 169.50 / 339.00 / 508.50 / 25.43 | 200.80 / 401.60 / 602.40 / 30.13 | NIBTT PDFs |
| NIS bands / ceiling | I–XVI, Class XVI ≥ TT$13,600/mo | identical | NIBTT PDFs |
| Health Surcharge | 4.80 / 8.25 per week, cutoff 469.99 / 109.00 | unchanged | Chap. 75:05 s.3(4)(a); IRD |
| Personal allowance | 90,000/yr (7,500/mo) | 90,000 (pensioner proposal 102,000, pending, not general) | ITA s.18; TD1 (2023) |
| PAYE rates | 25% ≤ 1,000,000 chargeable; 30% above | unchanged | ITA Third Schedule Part I para 1 |
| 70% NIS deduction | 70% of employee NIS inside 60,000 cap | same; dollar amount rises with 19.2% table | ITA s.31(1)(c); s.28(15) |
| 60,000 cap scope | W&O + 70% NIS + approved pension/superannuation/fund + approved pension plan + deferred annuity | unchanged | ITA s.28(15); TD1 line 4 |
| Max 70% NIS deduction alone | 6,169.80 (0.70 × 169.50 × 52) | 7,309.12 (0.70 × 200.80 × 52) | derived; far below 60,000 |
| PAYE / Health Surcharge remittance | 15th of following month | same | ITR reg. 9; HSA s.4(4) |
| NIS remittance | legally last day of contribution month; grace to 15th of following month (25% penalty from 16th) | same | NIBTT Employer's Guide |
| TD4 / annual certificates | by last day of February | same | IRD |

### 1.3 Reports index

| # | Report | Scope |
|---|---|---|
| 01 | `01-nibtt-nis-rates-2026-2027.md` | NIS schedules 2016/2026/2027, Class Z, TS tables |
| 02 | `02-nis-monthly-contribution-weeks.md` | Monday counting, monthly class lookup, edge cases |
| 03 | `03-health-surcharge-rules.md` | Health Surcharge statute, boundaries, age rules |
| 04 | `04-paye-income-tax-rules.md` | Personal allowance, brackets, annualized vs cumulative PAYE |
| 05 | `05-nis-tax-deductibility-and-pension-cap.md` | 70% NIS deduction, TT$60k pool |
| 06 | `06-taxable-vs-nontaxable-benefits.md` | PAYE/NIS/HSC matrix & presets |
| 07 | `07-td1-allowances-and-deductions.md` | TD1 reliefs, post-tax deductions, UX |
| 08 | `08-tt-payslip-compliance-fields.md` | Payslip legal fields, retention, deadlines |
| 09 | `09-calculation-test-matrix.md` | 35 worked cases + TypeScript fixture |
| 10 | `10-pdf-generation-libraries.md` | PDF library evaluation & recommendation |
| 11 | `11-local-first-indexeddb-architecture.md` | Dexie schema, snapshots, backup, quota |
| 12 | `12-tauri-v2-desktop-packaging.md` | Tauri v2 config, capabilities, CI workflow |
| 13 | `13-tt-small-business-ux-patterns.md` | Workflows, screens, sharing, explanations |
| 14 | `14-currency-rounding-and-validation.md` | Money, dates, validation, disclaimers |

---

## 2. NIBTT 2026 & 2027 Earnings Classes — copy-ready TypeScript

Source of every value: NIBTT 2026 PDF (`https://www.nibtt.net/Contribution_Rates/NISContributions20260105.pdf`) and 2027 PDF (`https://www.nibtt.net/Contribution_Rates/NISContributions20270104.pdf`); Finance Act 2025 Tables A10/A11; cross-checked against Legal Notice 487 of 2025 and professional reproductions (Grant Thornton, 26 Nov 2026). No PwC monthly-band typo values are used here.

```ts
export type NisClassId =
  | "I" | "II" | "III" | "IV" | "V" | "VI" | "VII" | "VIII"
  | "IX" | "X" | "XI" | "XII" | "XIII" | "XIV" | "XV" | "XVI";

export interface NisClassRow {
  readonly classId: NisClassId;
  /** Weekly earnings band, inclusive. */
  readonly weeklyEarningsMin: number;
  /** Weekly earnings band, inclusive; null = "and over" open-ended top band. */
  readonly weeklyEarningsMax: number | null;
  /** Monthly earnings band, inclusive. */
  readonly monthlyEarningsMin: number;
  /** Monthly earnings band, inclusive; null = "and over" open-ended top band. */
  readonly monthlyEarningsMax: number | null;
  readonly assumedAverageWeeklyEarnings: number;
  readonly employeeWeekly: number;
  /** Always exactly 2 * employeeWeekly in the official tables. */
  readonly employerWeekly: number;
  /** Always exactly employeeWeekly + employerWeekly = 3 * employeeWeekly. */
  readonly totalWeekly: number;
  /** Employer-only employment-injury contribution; not an employee deduction. */
  readonly classZWeekly: number;
}

export const NIS_CLASSES_2026 = [
  { classId: "I",    weeklyEarningsMin: 200,  weeklyEarningsMax: 339.99,  monthlyEarningsMin: 867,   monthlyEarningsMax: 1472.99,  assumedAverageWeeklyEarnings: 270.00,  employeeWeekly: 14.60,  employerWeekly: 29.20,  totalWeekly: 43.80,  classZWeekly: 2.20  },
  { classId: "II",   weeklyEarningsMin: 340,  weeklyEarningsMax: 449.99,  monthlyEarningsMin: 1473,  monthlyEarningsMax: 1949.99,  assumedAverageWeeklyEarnings: 395.00,  employeeWeekly: 21.30,  employerWeekly: 42.60,  totalWeekly: 63.90,  classZWeekly: 3.20  },
  { classId: "III",  weeklyEarningsMin: 450,  weeklyEarningsMax: 609.99,  monthlyEarningsMin: 1950,  monthlyEarningsMax: 2642.99,  assumedAverageWeeklyEarnings: 530.00,  employeeWeekly: 28.60,  employerWeekly: 57.20,  totalWeekly: 85.80,  classZWeekly: 4.30  },
  { classId: "IV",   weeklyEarningsMin: 610,  weeklyEarningsMax: 759.99,  monthlyEarningsMin: 2643,  monthlyEarningsMax: 3292.99,  assumedAverageWeeklyEarnings: 685.00,  employeeWeekly: 37.00,  employerWeekly: 74.00,  totalWeekly: 111.00, classZWeekly: 5.56  },
  { classId: "V",    weeklyEarningsMin: 760,  weeklyEarningsMax: 929.99,  monthlyEarningsMin: 3293,  monthlyEarningsMax: 4029.99,  assumedAverageWeeklyEarnings: 845.00,  employeeWeekly: 45.60,  employerWeekly: 91.20,  totalWeekly: 136.80, classZWeekly: 6.84  },
  { classId: "VI",   weeklyEarningsMin: 930,  weeklyEarningsMax: 1119.99, monthlyEarningsMin: 4030,  monthlyEarningsMax: 4852.99,  assumedAverageWeeklyEarnings: 1025.00, employeeWeekly: 55.40,  employerWeekly: 110.80, totalWeekly: 166.20, classZWeekly: 8.32  },
  { classId: "VII",  weeklyEarningsMin: 1120, weeklyEarningsMax: 1299.99, monthlyEarningsMin: 4853,  monthlyEarningsMax: 5632.99,  assumedAverageWeeklyEarnings: 1210.00, employeeWeekly: 65.30,  employerWeekly: 130.60, totalWeekly: 195.90, classZWeekly: 9.80  },
  { classId: "VIII", weeklyEarningsMin: 1300, weeklyEarningsMax: 1489.99, monthlyEarningsMin: 5633,  monthlyEarningsMax: 6456.99,  assumedAverageWeeklyEarnings: 1395.00, employeeWeekly: 75.30,  employerWeekly: 150.60, totalWeekly: 225.90, classZWeekly: 11.30 },
  { classId: "IX",   weeklyEarningsMin: 1490, weeklyEarningsMax: 1709.99, monthlyEarningsMin: 6457,  monthlyEarningsMax: 7409.99,  assumedAverageWeeklyEarnings: 1600.00, employeeWeekly: 86.40,  employerWeekly: 172.80, totalWeekly: 259.20, classZWeekly: 12.96 },
  { classId: "X",    weeklyEarningsMin: 1710, weeklyEarningsMax: 1909.99, monthlyEarningsMin: 7410,  monthlyEarningsMax: 8276.99,  assumedAverageWeeklyEarnings: 1810.00, employeeWeekly: 97.70,  employerWeekly: 195.40, totalWeekly: 293.10, classZWeekly: 14.66 },
  { classId: "XI",   weeklyEarningsMin: 1910, weeklyEarningsMax: 2139.99, monthlyEarningsMin: 8277,  monthlyEarningsMax: 9272.99,  assumedAverageWeeklyEarnings: 2025.00, employeeWeekly: 109.40, employerWeekly: 218.80, totalWeekly: 328.20, classZWeekly: 16.42 },
  { classId: "XII",  weeklyEarningsMin: 2140, weeklyEarningsMax: 2379.99, monthlyEarningsMin: 9273,  monthlyEarningsMax: 10312.99, assumedAverageWeeklyEarnings: 2260.00, employeeWeekly: 122.00, employerWeekly: 244.00, totalWeekly: 366.00, classZWeekly: 18.30 },
  { classId: "XIII", weeklyEarningsMin: 2380, weeklyEarningsMax: 2629.99, monthlyEarningsMin: 10313, monthlyEarningsMax: 11396.99, assumedAverageWeeklyEarnings: 2505.00, employeeWeekly: 135.30, employerWeekly: 270.60, totalWeekly: 405.90, classZWeekly: 20.30 },
  { classId: "XIV",  weeklyEarningsMin: 2630, weeklyEarningsMax: 2919.99, monthlyEarningsMin: 11397, monthlyEarningsMax: 12652.99, assumedAverageWeeklyEarnings: 2775.00, employeeWeekly: 149.90, employerWeekly: 299.80, totalWeekly: 449.70, classZWeekly: 22.49 },
  { classId: "XV",   weeklyEarningsMin: 2920, weeklyEarningsMax: 3137.99, monthlyEarningsMin: 12653, monthlyEarningsMax: 13599.99, assumedAverageWeeklyEarnings: 3029.00, employeeWeekly: 163.60, employerWeekly: 327.20, totalWeekly: 490.80, classZWeekly: 24.55 },
  { classId: "XVI",  weeklyEarningsMin: 3138, weeklyEarningsMax: null,   monthlyEarningsMin: 13600, monthlyEarningsMax: null,     assumedAverageWeeklyEarnings: 3138.00, employeeWeekly: 169.50, employerWeekly: 339.00, totalWeekly: 508.50, classZWeekly: 25.43 },
] as const satisfies readonly NisClassRow[];

export const NIS_CLASSES_2027 = [
  { classId: "I",    weeklyEarningsMin: 200,  weeklyEarningsMax: 339.99,  monthlyEarningsMin: 867,   monthlyEarningsMax: 1472.99,  assumedAverageWeeklyEarnings: 270.00,  employeeWeekly: 17.30,  employerWeekly: 34.60,  totalWeekly: 51.90,  classZWeekly: 2.60  },
  { classId: "II",   weeklyEarningsMin: 340,  weeklyEarningsMax: 449.99,  monthlyEarningsMin: 1473,  monthlyEarningsMax: 1949.99,  assumedAverageWeeklyEarnings: 395.00,  employeeWeekly: 25.30,  employerWeekly: 50.60,  totalWeekly: 75.90,  classZWeekly: 3.80  },
  { classId: "III",  weeklyEarningsMin: 450,  weeklyEarningsMax: 609.99,  monthlyEarningsMin: 1950,  monthlyEarningsMax: 2642.99,  assumedAverageWeeklyEarnings: 530.00,  employeeWeekly: 33.90,  employerWeekly: 67.80,  totalWeekly: 101.70, classZWeekly: 5.09  },
  { classId: "IV",   weeklyEarningsMin: 610,  weeklyEarningsMax: 759.99,  monthlyEarningsMin: 2643,  monthlyEarningsMax: 3292.99,  assumedAverageWeeklyEarnings: 685.00,  employeeWeekly: 43.80,  employerWeekly: 87.60,  totalWeekly: 131.40, classZWeekly: 6.58  },
  { classId: "V",    weeklyEarningsMin: 760,  weeklyEarningsMax: 929.99,  monthlyEarningsMin: 3293,  monthlyEarningsMax: 4029.99,  assumedAverageWeeklyEarnings: 845.00,  employeeWeekly: 54.10,  employerWeekly: 108.20, totalWeekly: 162.30, classZWeekly: 8.12  },
  { classId: "VI",   weeklyEarningsMin: 930,  weeklyEarningsMax: 1119.99, monthlyEarningsMin: 4030,  monthlyEarningsMax: 4852.99,  assumedAverageWeeklyEarnings: 1025.00, employeeWeekly: 65.60,  employerWeekly: 131.20, totalWeekly: 196.80, classZWeekly: 9.85  },
  { classId: "VII",  weeklyEarningsMin: 1120, weeklyEarningsMax: 1299.99, monthlyEarningsMin: 4853,  monthlyEarningsMax: 5632.99,  assumedAverageWeeklyEarnings: 1210.00, employeeWeekly: 77.40,  employerWeekly: 154.80, totalWeekly: 232.20, classZWeekly: 11.61 },
  { classId: "VIII", weeklyEarningsMin: 1300, weeklyEarningsMax: 1489.99, monthlyEarningsMin: 5633,  monthlyEarningsMax: 6456.99,  assumedAverageWeeklyEarnings: 1395.00, employeeWeekly: 89.30,  employerWeekly: 178.60, totalWeekly: 267.90, classZWeekly: 13.40 },
  { classId: "IX",   weeklyEarningsMin: 1490, weeklyEarningsMax: 1709.99, monthlyEarningsMin: 6457,  monthlyEarningsMax: 7409.99,  assumedAverageWeeklyEarnings: 1600.00, employeeWeekly: 102.40, employerWeekly: 204.80, totalWeekly: 307.20, classZWeekly: 15.36 },
  { classId: "X",    weeklyEarningsMin: 1710, weeklyEarningsMax: 1909.99, monthlyEarningsMin: 7410,  monthlyEarningsMax: 8276.99,  assumedAverageWeeklyEarnings: 1810.00, employeeWeekly: 115.80, employerWeekly: 231.60, totalWeekly: 347.40, classZWeekly: 17.37 },
  { classId: "XI",   weeklyEarningsMin: 1910, weeklyEarningsMax: 2139.99, monthlyEarningsMin: 8277,  monthlyEarningsMax: 9272.99,  assumedAverageWeeklyEarnings: 2025.00, employeeWeekly: 129.60, employerWeekly: 259.20, totalWeekly: 388.80, classZWeekly: 19.45 },
  { classId: "XII",  weeklyEarningsMin: 2140, weeklyEarningsMax: 2379.99, monthlyEarningsMin: 9273,  monthlyEarningsMax: 10312.99, assumedAverageWeeklyEarnings: 2260.00, employeeWeekly: 144.60, employerWeekly: 289.20, totalWeekly: 433.80, classZWeekly: 21.69 },
  { classId: "XIII", weeklyEarningsMin: 2380, weeklyEarningsMax: 2629.99, monthlyEarningsMin: 10313, monthlyEarningsMax: 11396.99, assumedAverageWeeklyEarnings: 2505.00, employeeWeekly: 160.30, employerWeekly: 320.60, totalWeekly: 480.90, classZWeekly: 24.05 },
  { classId: "XIV",  weeklyEarningsMin: 2630, weeklyEarningsMax: 2919.99, monthlyEarningsMin: 11397, monthlyEarningsMax: 12652.99, assumedAverageWeeklyEarnings: 2775.00, employeeWeekly: 177.60, employerWeekly: 355.20, totalWeekly: 532.80, classZWeekly: 26.65 },
  { classId: "XV",   weeklyEarningsMin: 2920, weeklyEarningsMax: 3137.99, monthlyEarningsMin: 12653, monthlyEarningsMax: 13599.99, assumedAverageWeeklyEarnings: 3029.00, employeeWeekly: 193.90, employerWeekly: 387.80, totalWeekly: 581.70, classZWeekly: 29.09 },
  { classId: "XVI",  weeklyEarningsMin: 3138, weeklyEarningsMax: null,   monthlyEarningsMin: 13600, monthlyEarningsMax: null,     assumedAverageWeeklyEarnings: 3138.00, employeeWeekly: 200.80, employerWeekly: 401.60, totalWeekly: 602.40, classZWeekly: 30.13 },
] as const satisfies readonly NisClassRow[];

export const NIS_SCHEDULE_2026 = {
  effectiveFrom: "2026-01-05", // inclusive, Monday
  effectiveTo: "2027-01-03",   // inclusive, Sunday
  totalRatePct: 16.2,
  statutorySource:
    "Finance Act 2025 (Act No. 14 of 2025), s. 8; National Insurance Act Chap. 32:01, Second Schedule, Table A10",
  nibttSource: "https://www.nibtt.net/Contribution_Rates/NISContributions20260105.pdf",
  classes: NIS_CLASSES_2026,
} as const;

export const NIS_SCHEDULE_2027 = {
  effectiveFrom: "2027-01-04", // inclusive, Monday
  effectiveTo: null,           // until amended
  totalRatePct: 19.2,
  statutorySource:
    "Finance Act 2025 (Act No. 14 of 2025), s. 8; National Insurance Act Chap. 32:01, Second Schedule, Table A11",
  nibttSource: "https://www.nibtt.net/Contribution_Rates/NISContributions20270104.pdf",
  classes: NIS_CLASSES_2027,
} as const;

/** Match earnings against the band for the SAME pay frequency. Never convert monthly→weekly. */
export function findNisClassRow(
  classes: readonly NisClassRow[],
  earnings: number,
  basis: "weekly" | "monthly",
): NisClassRow | null {
  const cents = Math.round(earnings * 100);
  return classes.find((row) => {
    const min = Math.round((basis === "weekly" ? row.weeklyEarningsMin : row.monthlyEarningsMin) * 100);
    const maxRaw = basis === "weekly" ? row.weeklyEarningsMax : row.monthlyEarningsMax;
    const max = maxRaw === null ? null : Math.round(maxRaw * 100);
    return cents >= min && (max === null || cents <= max);
  }) ?? null;
}
```

**Historical schedule:** 5 Sep 2016 – 4 Jan 2026 was 13.2% total (employee ~4.4%, employer ~8.8%; one-third/two-thirds), same 16 bands. Full 2016 table is in `01-nibtt-nis-rates-2026-2027.md` §6. No payslip should be generated for pre-2026 periods unless that table is seeded; 2026 and 2027 are the product's primary future ranges.

### 2.1 Class Z eligibility and mechanics

- **Eligible:** (a) under 16; (b) attained age 65; (c) aged 60 to under 65 **and** in receipt of a NIBTT Retirement Benefit/Pension who has returned to work (on/after 1 Mar 2004). Source: NIBTT Employer's Guide; rates page.
- **Who pays:** employer only, **employee TT$0.00**. Provides **employment injury coverage only** (not sickness/maternity/retirement).
- **Amount:** Class Z weekly amount for the employee's earnings class (2026 TT$2.20–TT$25.43; 2027 TT$2.60–TT$30.13) × number of Mondays (or eligible Mondays in a split month). It is tiered by class, not a flat percentage of total contributions.
- **Monthly total:** `classZWeekly × countedMondays`.
- **No 70% NIS deduction:** employee contribution is $0, so the NIS relief is $0.
- **Under-16s are not "no NIS at all":** employer still pays Class Z per Monday (Track 9 T18: age 15 at $5,000/mo → employer TT$39.20 in Feb 2026, employee $0, HS $0).
- **Unpaid apprentice** remains a flat TT$1.00/week per NIBTT table note/registration page — not a Class Z row; out of v1 scope.
- **Age-60–64 ambiguity:** NIBTT rates page footnote omits the "returned to work" condition; Employer's Guide is narrower and is the implementation rule. Use `inReceiptOfRetirementBenefit` flag for ages 60–64; automatically Class Z at 65+.
- **Birthday transitions:** test eligibility on each counted Monday (age in whole years on that date). See §3 age convention.

---

## 3. NIS monthly contribution mechanics (Track 02)

### 3.1 Locked rules

1. **Contribution weeks = Mondays in the calendar month.** NIS (Contribution) Regulations reg. 3(1)–(2); NIBTT Employer's Guide ("contains any part of a week"; monthly salaries "based on the number of Mondays in the said month"). NIS week runs midnight Sunday → midnight following Sunday.
2. **Monthly employee NIS = `weekly employee amount × number of counted Mondays`.** **Monthly employer NIS = `weekly employer amount × number of counted Mondays`.** Class Z: employee = $0, employer = `classZWeekly × counted Mondays`.
3. **Class lookup uses the published Monthly Earnings column verbatim** — do not convert `monthly × 12 / 52`. Track 1 identified **12 documented boundary salaries** where conversion flips class (e.g., TT$1,473.00 is Class II monthly but converts to Class I weekly). 569 cent-level monthly salaries classify differently (per Track 02).
4. **Boundaries:** lower bound **inclusive**, upper bound **inclusive at `.99`**. `867.00–1,472.99` → I; `1,473.00–1,949.99` → II; …; `13,599.99` → XV; `13,600.00+` → XVI. Below TT$867.00/mo (TT$200/wk): **no class, no contribution** (legacy pre-Mar-2014 exception out of scope).
5. **Ignore the "Monthly Contribution" column in NIBTT PDFs** — it is for **voluntary** contributions (`weekly × 52/12`), not monthly-paid employees.
6. **Variable pay (bonus, commission, overtime, insurable allowances)** is included in the month's insurable earnings and can raise the class **for that month only**. Retroactive increases apply in the month paid.
7. **Public holidays do not reduce the count.** Every Monday counts, including Carnival Monday, Labour Day, etc.
8. **Below-floor employees:** no NIS. (Health Surcharge treatment is a separate ambiguity — see §4.6.)
9. **Contribution calendar:** both 2026 and 2027 have 52 Mondays; Jan 2026 starts Mon 5 Jan and Jan 2027 starts Mon 4 Jan, so January payrolls need no split between old/new schedules.

### 3.2 Inputs and deterministic algorithm (monthly-paid)

```ts
// Inputs per employee for a pay period { year, month }
// monthlySalaryCents, taxableInsurableAdditionsCents (allowances, overtime, bonus, commission)
// dateOfBirth, startDate?, endDate?, unpaidDays?, inReceiptOfRetirementBenefit

// 1) Prorate salary for joiner/leaver/unpaid leave (calendar-day basis, Track 9 convention)
paidDays = daysInMonth - unpaidDays - daysBeforeStart - daysAfterEnd;
proratedSalary = roundHalfUpCents(monthlySalaryCents * paidDays / daysInMonth);

// 2) Insurable earnings for the month
insurableEarnings = proratedSalary + taxableInsurableAdditionsCents; // excludes non-taxable reimbursements
if (insurableEarnings === 0) return noContributions;

// 3) Monday calendar (UTC arithmetic)
mondays = allDatesInMonth(year, month).filter(d => dayOfWeekUTC(d) === 1);
countedMondays = mondays.filter(m =>
  (!startDate || weekOverlapsEmployment(m, startDate, endDate))
);
// Full-month employee: all Mondays. Joiner starting Mon 16 Feb 2026: 16 & 23 Feb (2).
// Week-overlap rule: a Sun–Sun contribution week counts if employment overlaps the week at all.

// 4) Class lookup from monthly insurable earnings
row = findNisClassRow(schedule.classes, insurableEarnings, "monthly");
// insurableEarnings < 867.00 => row = null => zero NIS.

// 5) Per-Monday age/Class Z test
for each m in countedMondays:
  age = wholeYearsBetween(dateOfBirth, m);
  isClassZ = age < 16 || age >= 65 || (age >= 60 && inReceiptOfRetirementBenefit);
  if (!row) { emp += 0; er += 0; }
  else if (isClassZ) { emp += 0; er += row.classZWeekly; }
  else { emp += row.employeeWeekly; er += row.employerWeekly; }
// All table amounts are exact cents; integer week counts mean no further rounding.
```

### 3.3 Edge-case policy register

| Case | Policy (deterministic default) | Notes / alternatives |
|---|---|---|
| Full-month employee | Count every Monday; class from month's insurable earnings | Confirmed by NIBTT guidance |
| Public holiday Monday | Still counts | Confirmed |
| Mid-month joiner | Prorate salary by calendar days; count Mondays whose Sun–Sat week overlaps employment; class from prorated insurable earnings | **Not published by NIBTT.** Alternatives: full-month salary for class; count all Mondays. Document in UI. T31 uses prorated salary + Mondays on/after start date. |
| Mid-month leaver | Same week-overlap logic; prorate salary | Not published; configurable |
| Unpaid leave (full month / zero pay) | No NIS, no HS, no PAYE | T34 |
| Partial unpaid leave | Prorate salary; class from reduced earnings; all Mondays still counted | NIBTT silent; Track 9 T35 |
| Turning 16 mid-month | Per-Monday: under-16 Mondays = Class Z (employer-only), 16+ Mondays = regular class; employee NIS only on 16+ Mondays | T19 (split 2 Z + 2 regular) |
| Turning 65 mid-month | Per-Monday: Class Z from 65th birthday; regular before | Same convention |
| Age 60–64 with NIBTT retirement benefit | Class Z employer-only | Require explicit employee flag |
| Bonus/commission month | Include in month's insurable earnings; may change class for that month | T32/T33 |
| Disabled/legacy below-floor | No class | Out of scope |

NIBTT does not publish rules for partial-month week counting, partial-month class basis, or birthday-week transitions. The assumptions above are configurable; raise them for NIBTT written confirmation before go-live (Track 02 assumption register).

---

## 4. Health Surcharge rules & formulas (Track 03)

### 4.1 Statute and rates

- **Health Surcharge Act, Chap. 75:05, s.3(4)(a):** employed persons whose **monthly emoluments are more than TT$469.99** or whose **weekly emoluments are more than TT$109.00** → **TT$8.25 per week**. All other employed persons → **TT$4.80 per week**.
- **Boundary is strict `>`:** at exactly TT$469.99/mo or TT$109.00/wk, the **lower** TT$4.80 rate applies. TT$470.00/mo → higher TT$8.25. IRD Form 400 Schedule D labels the lower bracket "equal to or less than $469.99 per month or $109.00 per week".
- **Frequency matching:** monthly-paid employees are tested on monthly emoluments; weekly-paid on weekly emoluments. (The two thresholds are not exact conversions; pay frequency can flip the rate mid-band.)
- **Emoluments base:** HSC Act s.3(8) adopts the Income Tax Act s.100 "emoluments" definition → taxable cash allowances/perquisites count, including non-taxable reimbursements if they are cash emoluments. Not limited to NIS-insurable earnings.
- **Unchanged since 1987 Act**; Finance Acts 2024, 2025, 2026 do not amend Chap. 75:05; 2027 Budget keeps $4.80/$8.25.

### 4.2 Monday rule

The Act says "per week" and does **not** say "Mondays". The **administrative practice** (IRD returns, TD4/PAYE return weekly fields, NIS Contribution Regulations reg. 3(2)) is to count **Mondays in the month**:

| Mondays in month | Higher rate TT$8.25 | Lower rate TT$4.80 |
|---:|---:|---:|
| 4 | **TT$33.00** | **TT$19.20** |
| 5 | **TT$41.25** | **TT$24.00** |

- **No holiday adjustment.** All Mondays count, including public holidays.
- **Absence/paid leave:** full-month employees still count all Mondays. Full-month unpaid leave / zero emoluments → no deduction (T34). Partial unpaid leave is not addressed by the Act → follow prorated Monday convention and surface an override note; Track 9 T35 charges HS on all 4 Mondays for a 10-day unpaid-leave month while NIS uses reduced earnings.

### 4.3 Age exemptions — exact rule

- **Statute s.3(2):** exempt **under 16** and **60 years and over**.
- **IRD operational interpretation (day-based):** 16-year-olds pay **with effect from their 16th birthday**; 60-year-olds pay **only up to the day before their 60th birthday**. It is **not** a whole-birthday-month rule. (IRD Instructions for Forms 400 ITR / 440 EMO, instruction 19.)
- **Recommended deterministic convention:** test age on **each counted Monday** (same weekly rhythm as NIS). Mondays before the 16th birthday are exempt, on/after are charged; Mondays on/after the 60th birthday are exempt.
  - T19: turns 16 Sun 15 Feb 2026 → Mondays 2 & 9 exempt, 16 & 23 charged → HS = 2 × 8.25 = **16.50**.
  - T21: turns 60 Tue 10 Feb 2026 → Mondays 2 & 9 charged, 16 & 23 exempt → HS = **16.50**.
- **Additional IRD-listed exemptions** (not express in s.3(2)): **pension-only income** and **NIBTT benefit recipients**. Apply only as explicit employee flags where facts fit.
- **Age 65+ Class Z employee** is also HS-exempt (60+) → employee pays $0 NIS, $0 HS.

### 4.4 Employee-only, not tax-deductible

- **No employer match / no employer share.** HSC is imposed on the employee (ss.3(1), 4(3), 4(4), 5) and merely withheld and remitted by the employer.
- **Not deductible for PAYE.** It is not an allowable deduction in computing chargeable income and is not part of emoluments; it neither reduces nor increases PAYE. It is not included in the 70% NIS relief.

### 4.5 Remittance

Due **on or before the 15th of the month following deduction** (s.4(4)), remitted with PAYE. IRD e-Tax moves a weekend/public-holiday deadline to the next business day.

### 4.6 Algorithm and ambiguities

```ts
// monthly-paid employee
const rate = healthEmoluments > 46999n /* cents */ ? 825n : 480n; // strict >
let hsCents = 0n;
for (const m of countedMondays) {
  const age = wholeYearsBetween(dateOfBirth, m);
  if (age < 16 || age >= 60) continue; // exempt that week
  hsCents += rate;
}
// Employee-only; no employer HS; never enters PAYE chargeable income.
```

**Open ambiguities to surface (with $ sensitivities):**
1. **Sub-Class-I earners (HS-1):** s.3(1)(a) charges HS on persons liable to pay NIS contributions, but IRD's operational page says HS "MUST be deducted and remitted for all employees except" under-16 / 60+ / pension-only. Track 9 follows IRD: T01 (TT$866.99) pays TT$33.00 HS; T15–T17 (TT$400–470) pay TT$19.20 / TT$33.00. Strict statutory reading gives TT$0. Get IRD written confirmation; expose a setting.
2. **53-Monday years (2024, 2029):** every-Monday counting yields 53 weekly charges, but IRD e-Tax annual return fields allow 0–52 weeks. Do not silently cap; warn and allow explicit override/cap.
3. **Mid-month joiners/leavers and birthday-month splits:** not prescribed by the Act; per-Monday convention documented above.
4. **Partial unpaid leave:** Act silent; convention above.

---

## 5. PAYE income tax formula (Tracks 04, 05)

### 5.1 Statutory parameters (2025, 2026, ordinary employees 2027)

- **Personal allowance (resident):** **TT$90,000/yr** (TT$7,500/mo equivalent) — Income Tax Act s.18, effective 1 Jan 2023; unchanged by Finance Acts 2024/2025/2026.
- **Non-resident:** generally **no** personal allowance (only if in receipt of T&T pension income, s.18(b)). v1 scope: **resident individuals only**; optional gated non-resident flag with warnings (§5.6).
- **Tax rates (chargeable income):** **25%** on first **TT$1,000,000**; **30%** on the excess — Third Schedule Part I para 1. Unchanged since 2017.
- **70% NIS deduction:** **70% of the employee's own annual NIS contribution actually paid** — s.27(1)(d), s.31(1)(c). Employer's 2/3 is not deductible to the employee. Class Z / under-16 / 65+ / retired beneficiaries with $0 employee NIS get **$0** deduction. No change in 2025/2026.
- **TT$60,000 aggregate cap (s.28(15)):** one shared annual pool containing:
  - Government Widows' and Orphans' Fund,
  - **70% of employee NIS**,
  - approved provident/superannuation fund/fund or scheme,
  - approved pension fund plan,
  - approved deferred annuity plan.
  **The 70% NIS is inside the TT$60,000 cap — never deduct 70% NIS plus a full TT$60k pension.** Raised from 50k to 60k effective 1 Jan 2022 (Finance (No. 2) Act 2021); unchanged 2024–2026; Budget 2027 proposes retaining it.
- **Monthly PAYE (IRD published method):** annualise expected emoluments → subtract annual TD1 deductions (including capped pool) → apply 25%/30% → subtract credits → **divide by number of pay periods (12 monthly)**. There is **no separate monthly $5,000 cap**; $5,000/mo effective is just 60,000 ÷ 12.

### 5.2 Canonical formula

```text
# Step 1 — s.28(15) pool (includes 70% NIS)
nis_component   = round2(0.70 * annual_employee_nis)            # employee share only
pool_raw        = nis_component + annual_approved_pension_annuity_wando + other_s28_pool_items
pool_allowed    = min(60_000, pool_raw)
pool_disallowed = max(0, pool_raw - 60_000)

# Step 2 — chargeable income (floor at zero)
chargeable_annual = max(0,
  taxable_gross_annual
    - personal_allowance           # 90,000 resident, general
    - pool_allowed
    - other_td1_deductions         # tertiary 72,000; first home 30,000; alimony; excludes NIS/pension
)

# Step 3 — tax on chargeable income
tax_before_credits = 0.25 * min(chargeable_annual, 1_000_000)
                   + 0.30 * max(0, chargeable_annual - 1_000_000)

# Step 4 — annual liability and monthly withholding
annual_tax_liability = max(0, tax_before_credits - tax_credits)
paye_per_month       = round2(annual_tax_liability / 12)
```

Equivalent brief formula (clarified):
`chargeable_annual = max(0, taxable_gross_annual − personal_allowance − min(60000, 0.70 × annual_employee_nis + annual_approved_pension_annuity [+ other s.28(15) items]) − other_td1_allowances)`.

**Ordering notes:** the `min(60000, …)` applies only to the s.28(15) pool; `other_td1_deductions` must exclude NIS/pension/annuity; tax credits apply after rates. Subtraction order among allowance/pool/other does not change the result.

### 5.3 What `annual_employee_nis` is for the 70% deduction

- **Steady full-year employee:** `employeeWeekly × 52`. Do **not** use `thisMonthNIS × 12` for a 5-Monday month: that would spike the deduction every 5-Monday month and create a spurious PAYE refund (T14: 610 × 12 would lower PAYE to 518.25 instead of 532.48). 2026 and 2027 both have 52 Mondays.
- **Class Z / no class:** 0.
- **Mixed month (turning 16):** Track 9 uses `nisEmployee × 12`.
- **Partial month (joiner / unpaid leave):** Track 9 uses `employeeWeekly × 52` assuming full-year employment at that class; cumulative method should project actual NIS from start date.
- **Cumulative engine:** use projected/actual YTD NIS including expected remaining periods, not a single month × 12.

### 5.4 Monthly method: annualized static vs cumulative YTD (locked decision)

- **Method A — IRD static annualized (canonical published formula):** `annualizedTaxable = current month taxable × 12`; compute formula above; PAYE = annual tax / 12. Matches IRD's 4-step employer guidance and published 2026 calculators; **T01–T35 fixture in Track 9 is computed with this method**.
- **Method B — cumulative YTD true-up (recommended v1 engine):** compute YTD actual taxable + projected remaining months to year end, YTD TD1 deductions, annual tax, subtract PAYE already withheld YTD; withhold difference (clamped ≥ 0 with year-end true-up). Matches Method A for steady employees; avoids over-withholding for mid-year joiners, bonuses, commissions, overtime and TD1 changes.
- **Locked recommendation:** implement **Method B as primary**, with **Method A shown as an informational "annualized check"** in the "Why this number?" drawer. Keep `payeMethod: 'cumulative' | 'annualized'` in settings for testing and for users who want the IRD static table behavior. Test suite: assert T01–T35 (Method A baseline) **and** assert Method B equals Method A for every steady full-year case; for bonus/joiner cases (T31–T33) document Method B's lower, correct withholding (e.g., $15k/mo + $10k bonus under reg. 5(1): bonus tax $2,500, total $4,246.46 that month; see Track 04 §7.1).
- **Reg. 5(1) one-off rule:** bonus/retroactive/overtime tax = difference between tax with and without the payment (marginal-rate approach). Method B naturally approximates/realizes this; implement explicit one-off top-up if staying on Method A.
- **Rounding:** compute in integer cents, half-up at each documented step; round monthly PAYE once at the end; carry YTD cents; final pay period true-up residual. Optional `strictTableRounding` (whole-dollar chargeable income per reg. 4(4)(a)) must not be mixed with cents-exact mode.

### 5.5 Canonical 2026 PAYE values (steady salary, resident, no other TD1 items)

| Monthly taxable pay | NIS class / employee weekly | Annual employee NIS | 70% NIS deduction | Annual chargeable | Annual tax | **Monthly PAYE** |
|---:|---|---:|---:|---:|---:|---:|
| 7,000 | IX / 86.40 | 4,492.80 | 3,144.96 | 0.00 | 0.00 | **0.00** |
| 8,000 | X / 97.70 | 5,080.40 | 3,556.28 | 2,443.72 | 610.93 | **50.91** |
| 8,500 | XI / 109.40 | 5,688.80 | 3,982.16 | 8,017.84 | 2,004.46 | **167.04** |
| 15,000 | XVI / 169.50 | 8,814.00 | 6,169.80 | 83,830.20 | 20,957.55 | **1,746.46** |
| 100,000 | XVI / 169.50 | 8,814.00 | 6,169.80 | 1,103,830.20 | 281,149.06 | **23,429.09** |

- **70% NIS effect at $8,500:** without it, chargeable 12,000 → tax 3,000/yr = $250.00/mo. With it: **$167.04/mo** (saves $82.96/mo; $995.52/yr).
- **Effective nil-PAYE threshold:** PAYE is $0 at $7,000/mo; with 70% NIS relief, chargeable income first becomes positive just above **$7,796.36/mo** (derived, not statutory). Without NIS relief the break-even is exactly $7,500/mo.
- **2027 comparison at $15,000/mo:** NIS Class XVI employee weekly $200.80; annual employee NIS $10,441.60; 70% $7,309.12; chargeable $82,690.88; tax $20,672.72; PAYE **$1,722.73/mo** (PAYE falls slightly because NIS relief rises, while net pay falls due to the higher NIS deduction).

### 5.6 Non-resident / scope notes

- v1: **resident individuals, single employer, no other income**. Show warning if user marks employee non-resident or has multiple concurrent employers (Board approval/direction may be required — ITR regs 4(2)(e), 8).
- Optional gated `taxResidency: 'non-resident'` flag: no personal allowance / TD1 deductions (unless T&T pension income), different rules not modelled; disable calculation and show clear explanation rather than guessing. Track 04 §8 has implementation sketch.

---

## 6. TD1 reliefs, deductions & post-tax items (Tracks 05, 07)

### 6.1 Verified TD1 lines (current 2023 form, valid 2025–2027)

| TD1 line | Relief | 2025/2026/2027 amount & rules | Approval |
|---|---|---|---|
| 1 | Personal Allowance | **TT$90,000/yr** resident | none |
| 2 | Tertiary Education Expenses | **TT$72,000/yr per household**; foreign institutions only (St. George's University allowed); **not** local tertiary | BIR approval required |
| 3 | First-Time Acquisition of House | **TT$30,000/yr for 5 years**; flat allowance (not mortgage interest); acquired on/after 1 Jan 2011; joint aggregate capped at $30,000 | BIR approval required |
| 4(a) | Govt Widows' & Orphans' Fund | inside **TT$60,000 aggregate cap** | no |
| 4(b) | **NIS — 70% of employee contribution** | inside **TT$60,000 aggregate cap** | no |
| 4(c) | Approved Provident/Superannuation Fund/Fund or Scheme | inside cap | group plan no approval; others may require |
| 4(d) | Approved Pension Fund Plan | inside cap | as per plan |
| 4(e) | Approved Deferred Annuity Plan | inside cap | BIR approval required for private annuity |
| 5 | Alimony / Maintenance | 100% under court order / registered deed; recipient taxable | BIR approval required |
| 6 | Tax credits (Venture Capital; CNG kit; solar water heating; NTFS Bonds) | after-tax credits — out of v1 scope | — |

**Return-only (NOT on TD1; exclude from PAYE):**
- Covenanted donations to approved charities/sporting bodies — up to **15% of total income** (s.27A; claimed on annual return).
- Registered animal shelters — lower of **20% of total income or TT$20,000** from 1 Jan 2026 (s.18C, Finance Act 2025).
- Funds established under s.43 Exchequer & Audit Act — lower of **20% or TT$20,000** (s.18D, Finance Act 2026).

**Myths — these do NOT exist in T&T:** spouse allowance, child/dependent allowance, disability allowance, mortgage-interest deduction, life-insurance-premium deduction, medical-expense deduction, union-dues deduction. Do not implement them.

**Form warning:** The live undated `F-TD1--.pdf` page 2 is stale ($84k / $25k / $50k). Use the **2023 TD1** (`F-TD1--2023.pdf`: $90k / $30k / $60k) and never hard-code from the older page.

### 6.2 Post-tax voluntary deductions (never reduce PAYE/NIS/HS)

Confirmed post-tax: credit union savings/shares, credit union loan repayments, medical/health insurance co-pay, union dues, staff loan repayments, salary advance recovery, garnishee (subject to court order rules). Deduct only after statutory deductions; require employee agreement/contract or court order (Truck Act Chap. 88:07). Custom deductions: require explicit `preTax` flag only for BIR-approved pension/annuity items counted in the s.28(15) pool; everything else post-tax.

### 6.3 UX recommendation

Clean primary form; optional **collapsed, off-by-default "TD1 / Annual Relief"** section with four fields: Tertiary Education (annual, cap 72k), First-Time Home (annual, cap 30k, ≤5 years), Approved pension/deferred annuity/W&O contributions (annual, inside 60k cap with 70% NIS), Alimony (court order, annual), plus a read-only informational "Return-only deductions" card. Auto-include personal allowance and 70% NIS — never ask the user to type them. Store TD1 approval reference/date per employee per tax year for record-keeping.

---

## 7. Taxable / insurable / Health Surcharge matrix (Track 06)

**Legal key:** PAYE and Health Surcharge share the same base — HSC Act s.3(8) adopts ITA s.100 "emoluments". NIS uses a narrower "earnings" definition. Store **three flags** per line (`payeTaxable`, `nisInsurable`, `hscEmolument`) plus `isCash` and `treatment`; in the UI show one "Taxable for PAYE & Health Surcharge" toggle (warn if split) and a separate "NIS insurable" toggle.

| Item | PAYE taxable? | NIS insurable? | HSC emolument? | App preset / notes |
|---|---|---|---|---|
| Travelling allowance | **Cond.** taxable unless BIR travelling dispensation (max **TT$1,500/mo**, from approval date); excess taxable | **Yes\*** cash; **No** for genuine documented business-travel reimbursement | Yes if taxable | `TI` default; `TRAVEL_DISP` modifier with dispensation fields |
| Meal allowance | **Yes** cash; exception: employer-provided staff canteen meals for staff generally (s.134(5)) | **Yes\*** cash | Yes | `TI`; staff canteen `NN` |
| Housing / rent allowance | **Yes** cash; employer-provided accommodation taxable at fair rental value/cost | **Yes** explicit ("Housing Allowance") for cash; non-cash BIK default not insurable (confirm) | Yes | `TI` cash; `TN` for accommodation BIK |
| Utilities / telephone allowance | **Yes** cash; genuine documented business reimbursement may be non-taxable | **Yes\*** cash; **No** for documented pure business reimbursement | Yes | `TI`; business reimbursement `NN` |
| Vehicle / motor allowance | **Cond.** same dispensation regime (max $1,500/mo) | **Yes\*** cash | Yes if taxable | `TI` / `TRAVEL_DISP` |
| Acting allowance | **Yes** | **Yes** explicit | Yes | `TI` |
| Overtime | **Yes** (s.100) | **Yes** explicit | Yes | `TI` |
| Shift allowance | **Yes** | **Yes\*** | Yes | `TI` |
| Commission | **Yes** (s.100; TD4 box 4) | **Yes** explicit | Yes | `TI` |
| Productivity / performance bonus | **Yes** | **Yes** explicit | Yes | `TI` |
| Gratuity / severance | **Special termination regime:** statutory severance exempt up to TT$500k; excess at prior-year average rate; contract gratuity 25%/30%; never a normal monthly allowance | **No** (severance/pensions for past services excluded) | Default **No** (IRD administers separately; confirm if run through payroll) | `TERMINATION` separate module |
| Christmas bonus | **Yes** | **Yes** (bonus is earnings; may change class for month) | Yes | `TI` |
| Uniform / protective clothing allowance | **Yes** cash; employer-supplied required uniform (work use only) may be non-taxable (s.134(3) principles, confirm) | **Yes\*** cash; **No** for employer-supplied required uniform | Yes cash; No for required work clothing | `TI`; non-cash `NN`; **do not import Jamaica limits** |
| Entertainment allowance | **Yes** cash; IT76 item 2 | **Yes\*** cash | Yes | `TI` |
| Laundry allowance | **Yes** cash; no T&T statutory exemption | **Yes\*** cash | Yes | `TI`; **do not import Jamaica limits** |
| Company-provided vehicle (BIK) | **Yes** BIK: for vehicles acquired on/after 1 Jan 2006, **50% of wear-and-tear allowance or 50% of rental value per month** (pre-2006: 1% of cost or 33⅓% of monthly rent) | **No\*** (non-cash BIK not in NIBTT list; confirm) | **Yes** (perquisite in s.100 emoluments) | `TN`, `isCash=false`, monthly BIK value input |
| Death benefit | **No** (approved fund/deferred annuity lump sum exempt s.8(1)(x); NIBTT exempt s.8(1)(g)) | **No** | No | `NN` |
| Sick leave pay (employer-paid) | **Yes** employer pay/top-up; NIBTT Sickness Benefit exempt | **Cond.** insurable unless receiving NIBTT Sickness Benefit (those weeks NIBTT credits) | Yes employer pay | `TI`; toggle "NIBTT sickness benefit in payment" → NIS off for that week |
| Maternity leave pay (employer-paid) | **Yes** employer pay/top-up; NIBTT Maternity Benefit exempt | **Cond.** no NIS while receiving NIBTT Maternity Benefit | Yes employer pay | `TI`; toggle "NIBTT maternity benefit in payment" → NIS off |

**Presets:** `TI` = taxable, insurable, HSC (default most cash items); `TN` = taxable BIK, not NIS, HSC yes; `NN` = non-taxable reimbursement/exempt (requires documented reason); `TRAVEL_DISP` = split dispensed portion; `TERMINATION` = separate flow. Snapshot flags on each payslip line.

---

## 8. Payslip compliance fields & legal basis (Track 08)

### 8.1 Legal findings

- **Payslips are required where PAYE is deducted:** Income Tax (Employment) Regulations reg. 16(a) — particulars of each payment including **gross emoluments for the pay period** and **PAYE deducted**; IRD lists "Issue Pay slips" as an employer obligation. **No prescribed template**; no general Employment Act payslip mandate found.
- **Three separate identifiers:** BIR File Number; **PAYE Account Number** (starts `PYE-`, distinct from BIR file number); **NIS Employer Registration Number**.
- **Retention (build for 7 years):** NIS 7 years or until audit, whichever later (NIS (Contribution) Regs 5(1A)); Income Tax/PAYE at least 6 years from year of income or 3 years from filing, whichever later (ITA s.116(3)); Health Surcharge same 6-year rule (HSA s.6 employer-held record); Minimum Wages 3 years.
- **Deadlines:** PAYE + Health Surcharge by **15th of following month** (ITR reg. 9; HSA s.4(4)); NIS legally by **last day of month**, grace to **15th of following month**, 25% penalty from 16th; TD4/annual certificates by **last day of February**; NIBTT Termination Certificate within 30 days.
- **Health Surcharge employee-only;** employer NIS is the only employer statutory contribution.

### 8.2 Field specification (recommended data model)

**Employer:** legal name (required), trading name, address, phone, email, logo (`logoAssetId`), BIR File Number, PAYE Account Number, NIS Employer Registration Number.  
**Employee:** full name, employee ID/number, job title, department, NIS Number, BIR Number/TIN, pay frequency, bank name/last-4 (optional), start date, date of birth (needed for age exemptions — keep private/secure), tax residency, status.  
**Pay period:** month/year, period start–end dates, pay date, number of contribution weeks (Mondays) **and the Monday dates list**, rate schedule ID/effective date.  
**Financial sections (in order):**
1. Earnings — itemised basic salary, allowances, overtime, bonus, commission, etc., with gross pay total.
2. Statutory deductions (employee) — NIS Employee, **Health Surcharge**, PAYE; total statutory.
3. Voluntary/other deductions — itemised post-tax (credit union, medical co-pay, union dues, loans, advance).
4. **Net pay** — prominent TT$ figure.
5. **Employer statutory contributions — separate panel** — NIS Employer (or Class Z, clearly labelled employment-injury only); not part of employee net pay. State "Employer-paid — not deducted from your pay".
6. **YTD summary** (tax-year/calendar-year): Gross, taxable gross, NIS Employee, NIS Employer, Health Surcharge, PAYE, Net Pay; frozen at issue.
7. Optional remittance note / footer: NIBTT & IRD by 15th; disclaimer; rate-set version; payslip ID.

**Layout:** A4 portrait, single page target; employer header with logo + IDs; employee + pay period block; earnings table; deductions table; net pay band; separate employer contribution panel; YTD; footer notes. Wireframe in Track 08 §7.2.

---

## 9. Worked calculation test matrix (Track 09)

### 9.1 Inputs, formulas, rounding

- **Verified statutory inputs:** 2026 Table A10 16.2%; 2027 Table A11 19.2%; HS $8.25/$4.80 strict `>`; PA $90,000; rates 25%/30% above $1M chargeable; 70% NIS inside 60,000 cap.
- **Order of operations (Method A baseline):**
  1. `proratedSalary = round2(monthlySalary × paidDays / daysInMonth)` (if partial month)
  2. `gross = proratedSalary + taxableAllowances + nonTaxableAllowances + bonus + commission`
  3. `taxableGross = proratedSalary + taxableAllowances + bonus + commission`; default `nisInsurable = taxableGross`; `healthEmoluments = gross`
  4. `countedMondays` = all Mondays except partial month/zero pay; no holiday adjustment
  5. NIS class from monthly band; below $867 → NONE; per-Monday age/Class Z; `nisEmployee = Σ weeklyEmp(m)`, `nisEmployer = Σ weeklyEr(m)`
  6. `hsRate = healthEmoluments > 469.99 ? 8.25 : 4.80`; per-Monday exemption under 16 / 60+; sum
  7. `annualizedTaxable = round2(taxableGross × 12)`; `annualEmployeeNisBase` = `weeklyEmp × 52` for steady full-month; `deduction70 = round2(0.70 × base)`; `combined = round2(deduction70 + pensionAnnual etc.)`; `allowed = min(60000, combined)`; `chargeable = max(0, round2(annualizedTaxable − 90000 − allowed − otherTd1))`; `payeAnnual = round2(0.25×min(chargeable,1e6) + 0.30×max(0,chargeable−1e6))`; `payeMonthly = round2(payeAnnual / 12)`
  8. `net = round2(gross − nisEmployee − hs − payeMonthly − preTaxDeductions − postTaxDeductions)`
  9. `employerTotalCost = round2(gross + nisEmployer)`
- **Rounding:** integer cents; **ROUND_HALF_UP**; round only at the listed steps; totals are sums of rounded lines; never compare raw floats; normalise `-0.00`.
- **Method caveat:** the 35 cases below use **Method A (current-month annualization)**. Method B (recommended engine) matches Method A for steady full-year cases; T31–T33 (joiner/bonus/commission) differ under Method B as documented in Track 04.
- **Full TypeScript fixture (35 cases):** `09-calculation-test-matrix.md` §6 (validated with `tsc --noEmit --strict` and independent Decimal generator).

### 9.2 Summary table — 35 cases (all amounts TT$)

| # | Scenario | Month (Mondays) | Gross | Class | NIS emp | NIS employer | HS | Annual chargeable | PAYE / mo | Net pay | Employer cost |
|---|---|---|---:|---|---:|---:|---:|---:|---:|---:|---:|
| T01 | One cent below NIS floor | Feb 2026 (4) | 866.99 | NONE | 0.00 | 0.00 | 33.00 | 0.00 | 0.00 | 833.99 | 866.99 |
| T02 | Class I lower edge | Feb 2026 (4) | 867.00 | I | 58.40 | 116.80 | 33.00 | 0.00 | 0.00 | 775.60 | 983.80 |
| T03 | Class I upper edge | Feb 2026 (4) | 1,472.99 | I | 58.40 | 116.80 | 33.00 | 0.00 | 0.00 | 1,381.59 | 1,589.79 |
| T04 | Class II lower edge | Feb 2026 (4) | 1,473.00 | II | 85.20 | 170.40 | 33.00 | 0.00 | 0.00 | 1,354.80 | 1,643.40 |
| T05 | Class VI lower edge | Feb 2026 (4) | 4,030.00 | VI | 221.60 | 443.20 | 33.00 | 0.00 | 0.00 | 3,775.40 | 4,473.20 |
| T06 | Class VI upper edge | Mar 2026 (5) | 4,852.99 | VI | 277.00 | 554.00 | 41.25 | 0.00 | 0.00 | 4,534.74 | 5,406.99 |
| T07 | Class VIII lower edge | Mar 2026 (5) | 5,633.00 | VIII | 376.50 | 753.00 | 41.25 | 0.00 | 0.00 | 5,215.25 | 6,386.00 |
| T08 | Class VIII upper edge | Feb 2026 (4) | 6,456.99 | VIII | 301.20 | 602.40 | 33.00 | 0.00 | 0.00 | 6,122.79 | 7,059.39 |
| T09 | Class XII lower edge; first PAYE > 0 | Mar 2026 (5) | 9,273.00 | XII | 610.00 | 1,220.00 | 41.25 | 16,835.20 | 350.73 | 8,271.02 | 10,493.00 |
| T10 | Class XV upper edge | Feb 2026 (4) | 13,599.99 | XV | 654.40 | 1,308.80 | 33.00 | 67,244.84 | 1,400.93 | 11,511.66 | 14,908.79 |
| T11 | Class XVI lower edge | Mar 2026 (5) | 13,600.00 | XVI | 847.50 | 1,695.00 | 41.25 | 67,030.20 | 1,396.46 | 11,314.79 | 15,295.00 |
| T12 | Class XVI ceiling at $25,000 | Feb 2026 (4) | 25,000.00 | XVI | 678.00 | 1,356.00 | 33.00 | 203,830.20 | 4,246.46 | 20,042.54 | 26,356.00 |
| T13 | 4-Monday reference | Feb 2026 (4) | 10,000.00 | XII | 488.00 | 976.00 | 33.00 | 25,559.20 | 532.48 | 8,946.52 | 10,976.00 |
| T14 | 5-Monday reference | Mar 2026 (5) | 10,000.00 | XII | 610.00 | 1,220.00 | 41.25 | 25,559.20 | 532.48 | 8,816.27 | 11,220.00 |
| T15 | HS lower tier at $400 | Feb 2026 (4) | 400.00 | NONE | 0.00 | 0.00 | 19.20 | 0.00 | 0.00 | 380.80 | 400.00 |
| T16 | HS boundary $469.99 → lower tier | Feb 2026 (4) | 469.99 | NONE | 0.00 | 0.00 | 19.20 | 0.00 | 0.00 | 450.79 | 469.99 |
| T17 | HS boundary $470.00 → higher tier | Feb 2026 (4) | 470.00 | NONE | 0.00 | 0.00 | 33.00 | 0.00 | 0.00 | 437.00 | 470.00 |
| T18 | Age 15: HS exempt; NIS Class Z | Feb 2026 (4) | 5,000.00 | VII (Z) | 0.00 | 39.20 | 0.00 | 0.00 | 0.00 | 5,000.00 | 5,039.20 |
| T19 | Turns 16 mid-month | Feb 2026 (4) | 5,000.00 | VII / Z | 130.60 | 280.80 | 16.50 | 0.00 | 0.00 | 4,852.90 | 5,280.80 |
| T20 | Age 62: HS exempt; regular NIS | Feb 2026 (4) | 8,000.00 | X | 390.80 | 781.60 | 0.00 | 2,443.72 | 50.91 | 7,558.29 | 8,781.60 |
| T21 | Turns 60 mid-month | Feb 2026 (4) | 8,000.00 | X | 390.80 | 781.60 | 16.50 | 2,443.72 | 50.91 | 7,541.79 | 8,781.60 |
| T22 | Age 66: Class Z only | Feb 2026 (4) | 9,500.00 | XII (Z) | 0.00 | 73.20 | 0.00 | 24,000.00 | 500.00 | 9,000.00 | 9,573.20 |
| T23 | PAYE nil at $7,000 | Feb 2026 (4) | 7,000.00 | IX | 345.60 | 691.20 | 33.00 | 0.00 | 0.00 | 6,621.40 | 7,691.20 |
| T24 | PAYE just above threshold $8,500 | Feb 2026 (4) | 8,500.00 | XI | 437.60 | 875.20 | 33.00 | 8,017.84 | 167.04 | 7,862.36 | 9,375.20 |
| T25 | Mid earner: $12,000 salary + $1,500 taxable + $1,500 non-taxable allowance | Feb 2026 (4) | 15,000.00 | XV | 654.40 | 1,308.80 | 33.00 | 66,044.96 | 1,375.94 | 12,936.66 | 16,308.80 |
| T26 | High earner $110,000 → 30% bracket | Feb 2026 (4) | 110,000.00 | XVI | 678.00 | 1,356.00 | 33.00 | 1,223,830.20 | 26,429.09 | 82,859.91 | 111,356.00 |
| T27 | Combined 70% NIS + pension hits $60k cap | Feb 2026 (4) | 20,000.00 | XVI | 678.00 | 1,356.00 | 33.00 | 90,000.00 | 1,875.00 | 12,414.00 | 21,356.00 |
| T28 | 2026 schedule (16.2%) at $11,000 | Feb 2026 (4) | 11,000.00 | XIII | 541.20 | 1,082.40 | 33.00 | 37,075.08 | 772.40 | 9,653.40 | 12,082.40 |
| T29 | 2027 schedule (19.2%) at $11,000 | Feb 2027 (4) | 11,000.00 | XIII | 641.20 | 1,282.40 | 33.00 | 36,165.08 | 753.44 | 9,572.36 | 12,282.40 |
| T30 | Pre-tax pension $1,500 vs post-tax $800 | Feb 2026 (4) | 12,000.00 | XIV | 599.60 | 1,199.20 | 33.00 | 30,543.64 | 636.33 | 8,431.07 | 13,199.20 |
| T31 | Mid-month joiner starting Mon 16 Feb 2026 | Feb 2026 (4) | 13,928.57 | XVI | 339.00 | 678.00 | 16.50 | 70,973.04 | 1,478.61 | 12,094.46 | 14,606.57 |
| T32 | Bonus month: $9,000 salary + $9,000 bonus | Feb 2026 (4) | 18,000.00 | XVI | 678.00 | 1,356.00 | 33.00 | 119,830.20 | 2,496.46 | 14,792.54 | 19,356.00 |
| T33 | Commission month: $8,000 + $3,500 | Feb 2026 (4) | 11,500.00 | XIV | 599.60 | 1,199.20 | 33.00 | 42,543.64 | 886.33 | 9,981.07 | 12,699.20 |
| T34 | Zero salary / full-month unpaid leave | Feb 2026 (4) | 0.00 | NONE | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| T35 | Partial unpaid leave (10 of 28 days) | Feb 2026 (4) | 3,857.14 | V | 182.40 | 364.80 | 33.00 | 0.00 | 0.00 | 3,641.74 | 4,221.94 |

**Key checks/deltas:**
- **4 vs 5 Mondays at $10,000 (T13 vs T14):** NIS employee 488.00 vs 610.00 (+122.00); employer 976.00 vs 1,220.00 (+244.00); HS 33.00 vs 41.25 (+8.25); PAYE unchanged 532.48; net 8,946.52 vs 8,816.27 (−130.25).
- **2026 vs 2027 at $11,000 (T28 vs T29):** employee NIS +100.00; employer +200.00; PAYE −18.96; net −81.04; employer cost +200.00.
- **Cap hit (T27):** raw pool 66,169.80 (70% NIS 6,169.80 + pension 60,000.00) → allowed 60,000.00; PAYE 1,875.00 vs 1,746.46 without cap (+128.54/mo; +1,542.48/yr).
- **PAYE at $8,500 (T24):** 70% NIS = 0.70 × (109.40 × 52) = 3,982.16; chargeable 8,017.84; annual tax 2,004.46; monthly 167.04 (without relief would be 250.00).
- **High earner T26:** chargeable 1,223,830.20; tax 25% × 1,000,000 + 30% × 223,830.20 = 317,149.06; monthly 26,429.09.
- **T25 note:** $15,000 gross is not pure salary — it is $12,000 salary + $1,500 taxable allowance + $1,500 non-taxable allowance; taxable gross 13,500 (Class XV), PAYE 1,375.94. A pure $15,000 salary is Class XVI → PAYE **1,746.46** (Track 04 canonical).
- **T31–T33 under Method B:** see Track 04 §7.1/§7.3 — e.g., $15,000/mo + $10,000 bonus → $2,500.00 bonus tax that month; July-start $10,000/mo joiner → $0 PAYE for the year. These are expected to differ from the Method A fixture values in T32/T33; encode as separate Method B tests.

---

## 10. Locked-in library & architecture recommendations

### 10.1 PDF generation (Track 10)

**Single recommendation: `@react-pdf/renderer@4.9.2` (MIT) + React 19.3.x + bundle Inter static WOFF locally via `@fontsource/inter@5.3.2` `?inline` imports (OFL-1.1).**

- Render from the immutable payslip snapshot as a pure component `<PayslipDocument snapshot={...} />`; `pdf(...).toBlob()` → `Uint8Array` → Tauri `dialog.save()` + `fs.writeFile()`; browser fallback Blob download. Lazy-load the renderer/document chunk on first export.
- Verified in a scratch Vite app with React 19.3.1, **Vite 6.4.6 and 7.3.8**: zero-config production build, **no Node polyfills**, valid PDFs; PNG/SVG data-URL logos render; 90-row table paginates to 3 pages with repeating `fixed` headers/footers and `Page X of Y`; Inter subsets embedded; `tnum` for aligned figures.
- **Tauri CSP needs `'wasm-unsafe-eval'`** for the yoga WASM layout engine; Tauri nonce/hash injection conflicts with inline styles — use `dangerousDisableAssetCspModification: ["style-src"]` (see Track 12).
- Runner-up: `pdfmake@0.3.16` (best native tables, but imperative API, `@types/pdfmake`, 855 KB default Roboto VFS).
- Rejected as primary: jsPDF + jspdf-autotable (manual absolute layout, TTF-only embedded fonts, default Helvetica not embedded); Print CSS/`window.print()` (no programmatic bytes, Tauri print permission/OS dialog, no silent cross-platform PDF save).
- Risk notes: ~646 KB gzip lazy chunk; React reconciler coupling (pin `@react-pdf/renderer` 4.9.x with React 19.3.x; React 19.2 had breakage fixed in 4.9.x); no built-in `<Table>` — use flex rows; `fixed` header + trailing content needs `wrap={false}` layout care.
- Optional secondary "Print" button via CSS print is acceptable.

### 10.2 Local-first persistence (Track 11)

**Use Dexie 4.4.x + `dexie-react-hooks` 4.x** (not `idb`): declarative schema/upgrades, compound indexes, ACID transactions, `useLiveQuery`, update hooks, ~31 KB gzip acceptable.

- **Tables:** `companyProfile` (singleton id `'default'`), `brandAssets` (compressed logo, immutable), `employees`, `rateTables` (immutable bundled schedules), `payslips` (immutable snapshots), `settings` (singleton), `auditLog` (operational).
- **Dexie v1 stores:**
  ```ts
  companyProfile: 'id'
  brandAssets: 'id'
  employees: 'id, &employeeNumber, status, fullName'
  rateTables: 'id, [taxYear+effectiveFrom+revision]'
  payslips: 'id, employeeId, [employeeId+taxYear], &[employeeId+taxYear+month], [taxYear+month], batchId, generatedAt'
  settings: 'id'
  auditLog: '++id, at, batchId, [entity+entityId]'
  ```
- **Money = integer cents** everywhere; dates as `YYYY-MM-DD`; instants UTC ISO.
- **Immutable payslips:** embed employer/employee snapshot, full rate-table snapshot, Monday dates, line items + treatment flags, calculated figures, YTD-at-issue, rate-set ID/effective date. Deterministic ID `ps_<employeeId>_<taxYear>_<MM>`; unique `[employeeId+taxYear+month]`; `payslips.hook('updating', () => { throw … })` blocks in-place edits; delete/re-issue only.
- **Tax year = calendar year (1 Jan–31 Dec).** `taxYear` explicit on each payslip; YTD resets 1 Jan; lifetime totals are a separate sum across tax years. Live YTD derived by summing existing payslips; `payslip.ytd` is as-issued snapshot.
- **Rate tables:** seeded idempotently at startup; bundled 2026 `nis-hs-paye-2026-r1` and 2027 `nis-hs-paye-2027-r1`; corrections create a new revision (`r2`), never update existing rows; no fallback to prior year if table missing — fail with actionable message.
- **Backup = domain JSON**, not raw IndexedDB dump: `{ format: 'tt-payslip-backup', schemaVersion: 1, appVersion, exportedAt, data: { companyProfile, brandAssets, employees, rateTables, payslips, settings } }`; Zod 4 `strictObject` validation; migration chain by `schemaVersion` separate from Dexie DB version; **Replace** (single transaction, safety backup first) vs **Merge** (additive, conflict report); 50 MB ceiling; `auditLog` excluded.
- **Logo:** separate immutable `brandAssets` row (WebP/PNG DataURL) referenced by ID; never duplicated in every payslip (would add ~120 MB/yr per 100 employees); never index DataURL. Compress: max input 2 MB, max dimension 512 px, WebP quality ladder 0.90→0.40, downscale 75%/50%, budget ≤160 KB binary / ≤250,000 DataURL chars; magic-byte sniff; SVG sanitize with DOMPurify + rasterize to PNG before storing.
- **Migrations:** never edit a released Dexie version block; add `this.version(n+1).stores(...)` with `.upgrade(tx => ...)` for data backfills only (no async external calls); test every migration from checked-in fixture DBs with `fake-indexeddb/auto`; backup `schemaVersion` migrates independently. See Track 11 §10–§11 for the 20-item acceptance test plan.
- **Storage:** `navigator.storage.estimate()` meter; `persist()` on user gesture; catch `QuotaExceededError` (including `AbortError.inner`); Tauri IndexedDB is WebView-owned (WebView2/WKWebView/WebKitGTK), origin/data-dir scoped; **never change `identifier`, `useHttpsScheme`, `dataDirectory`, `profileIdentifier` after release**; backups are the only durable copy.

### 10.3 Tauri v2 desktop packaging (Track 12)

- **Versions (23 Dec 2026):** `@tauri-apps/api` 2.13.0, CLI 2.13.1, `plugin-dialog` 2.9.0, `plugin-fs` 2.8.0; crates `tauri` 2.13.1, `tauri-build` 2.8.1, `tauri-plugin-dialog` 2.9.0, `tauri-plugin-fs` 2.8.0. Requires **Rust ≥ 1.94**; Node 24 LTS (Vite 8 needs ^20.19 || >=22.12). Use **`tauri-apps/tauri-action@v1`** (v1.0.1; `@v0` is old).
- **Layout:** `src-tauri/{Cargo.toml, build.rs, src/main.rs, src/lib.rs, tauri.conf.json, capabilities/default.json, icons/}`; frontend Vite on port 1420 with `strictPort: true`.
- **Capabilities minimum (`capabilities/default.json`):**
  ```json
  {
    "$schema": "../gen/schemas/desktop-schema.json",
    "identifier": "default",
    "description": "Main window: native save/open dialogs and read/write of user-selected files only",
    "windows": ["main"],
    "platforms": ["macOS", "windows", "linux"],
    "permissions": [
      "core:default",
      "dialog:allow-save",
      "dialog:allow-open",
      "fs:allow-write-file",
      "fs:allow-read-text-file"
    ]
  }
  ```
  `plugin-fs` is required (dialog only returns path); dialog `save()`/`open()` runtime-add the chosen path to fs scope, so no static `$HOME` scope is needed. Never add `fs:write-all` or `$HOME` recursive permissions. Optional `dialog:allow-message` only if called.
- **Runtime detection:** `isTauri()` from `@tauri-apps/api/core` (2.13 checks `globalThis.isTauri`) plus `__TAURI_INTERNALS__` fallback; lazy-import plugins only in the Tauri branch; browser Blob-download fallback. Complete `saveBinaryFile`/`saveTextFile`/`openTextFileDesktop` helpers in Track 12 §6.2.
- **IndexedDB caveat:** `tauri dev` origin data is separate from installed app; changing identifier/scheme relocates storage. Keep JSON export/import as portable backup.
- **GitHub Actions:** matrix builds macOS universal `.dmg`, Windows `.exe` + `.msi`, Linux `.AppImage` + `.deb` (+ `.rpm`); Linux deps `libwebkit2gtk-4.1-dev`, etc.; optional macOS signing/notarization env vars, Windows signing optional; unsigned builds trigger Gatekeeper/SmartScreen warnings (document for users).
- **Local macOS prerequisites:** Xcode Command Line Tools, `rustup` stable + `rustup target add aarch64-apple-darwin x86_64-apple-darwin`, Node 24 LTS, `npm run tauri dev` / `npm run tauri build`.

### 10.4 Money, dates, validation, copy (Track 14)

- **Money model:** integer cents (`Cents = number` safe integer) + BigInt rational helpers; **no decimal.js** in data model. **Half away from zero** rounding; round once per computed line/statutory step; totals = sums of rounded lines; `net = gross − Σ deductions` derived, never re-rounded; guard `-0.00`.
- **Formatting:** custom `formatTTD(cents)` → `TT$ 12,500.00`, `-TT$ 1,234.50`, `TT$ 0.00`; **do not** rely on `Intl.NumberFormat('en-TT', {style:'currency', currency:'TTD'})` (returned `$12,500.00` in Node 26/ICU 78.3, not `TT$`). Optional accounting parentheses.
- **Dates/timezone:** pay period `{year, month}`; date-only `YYYY-MM-DD`; UTC arithmetic (`Date.UTC` + `getUTCDay()`) for Monday counting; "today" via `Intl.DateTimeFormat(..., {timeZone:'America/Port_of_Spain'})` (AST, UTC−4, no DST).
- **Identifiers:** NIS = 9 digits, first and third digits ≤ 1 (NIBTT NI 184 guide), no check letter; allow blank with warning. BIR/TIN = 10 digits canonical, 7-digit left-padded with 3 zeros (`1234567` → `0001234567`), reject all-same-digit; no check digit. PAYE = 12 chars starting `PYE-`. Employer NIS registration kept permissive (no published format).
- **Validation (Zod 4):** parse money strings directly to cents; block negative net pay (no clamping); warn on zero net or >50% deductions; validate period dates/month, employee DOB/start date, logo magic bytes, max sizes; SVG optional via DOMPurify 3.5.x + canvas rasterization to PNG; PDF sees only stored PNG.
- **Disclaimers:** include rate-set ID, effective date, last-verified date on every snapshot; copy stating "estimates based on published NIBTT/IRD rates; not legal or tax advice; employer responsible for verifying rates and filing/remitting statutory returns."

### 10.5 UX & workflow decisions (Track 13)

- **Core flow:** Dashboard → Run Payroll (`/payroll/:yyyymm`) → per-employee editor → live payslip preview → Finalize & generate all → History/Remittance; onboarding wizard for company + first employee; Backup & Help/Rates screens.
- **Monday chip** on every month (`4 Mondays · Mon 4, 11, 18, 25 Jan`), tappable explanation; statutory rates never editable; automatic guardrails for age exemptions, Class Z, Monday count, rate effective dates, negative net pay.
- **"Why this number?" drawer:** every statutory figure explains plain-English steps (NIS = Class X weekly × 5 Mondays; HS = $8.25 × 5; PAYE with 70% NIS and 60k cap; employer NIS); typed `Explanation` contract.
- **Sharing without backend SMTP:** channel ladder — Web Share API with PDF where supported → **Save PDF + attach in mail client** via `mailto:` pre-filled (safe budget ≤1,800 encoded chars, body ≤900 raw; drop optional lines, fall back to copy) → WhatsApp text (`wa.me`) → copy summary → print. **Never batch BCC.** Explain clearly that local-first app cannot send email itself and PDF must be attached.
- **"Copy to next month"** copies recurring items only; shows rate-change banner for Jan 2027. Immutable history + backup nudges; local "paid/not paid" remittance tracker and February TD4 reminder.
- **Privacy/local-first:** no account/cloud/analytics on salary data; "Hide amounts" eye toggle; phone-first responsive (bottom tabs <768px; sidebar/split pane ≥1024px); TT$ and `DD/MM/YYYY`; touch targets ≥44px; light/dark tokens.
- **Copy suggestions:** "Take-home pay (net pay)", "NIS (National Insurance)", "What to pay by the 15th"; full copy deck and wireframes in Track 13 §5.

---

## 11. Implementation sequence (suggested)

1. **Domain & rate tables:** `src/domain/rates/{nis2026,nis2027}.ts` (copy §2), HS/PAYE constants, versioned `RateTable` snapshots.
2. **Calc engine:** integer-cent helpers, Monday calendar, per-Monday age/Class Z/HS logic, NIS class lookup, PAYE Method B + Method A check, explanation builder; import Track 9 fixture and add Method B equivalence tests.
3. **Validation/schemas:** Zod 4 company/employee/settings/payslip/backup schemas (Tracks 11, 14); logo pipeline.
4. **Persistence:** Dexie schema/migrations/seed/transactions/YTD queries/backup merge-replace.
5. **UI:** onboarding, employees, run payroll, preview, "Why this number?", history/remittance, settings, backup, help/rates; email/WhatsApp/copy share.
6. **PDF:** `@react-pdf/renderer` payslip document + offline Inter + Tauri save helper.
7. **Desktop/CI:** Tauri v2 config/capabilities/icons, `tauri-action@v1` workflow for dmg/exe/msi/AppImage/deb; manual smoke tests on each OS.
8. **Launch checklist:** seed both NIS schedules; test T01–T35; test 4/5 Monday months; verify HS/PAYE remittance totals; disclaimer/version visible; backup/restore round-trip; release notes for 2027 rate switch.

---

## 12. Open questions, caveats & source URLs

### 12.1 Open questions / ambiguities to verify before or at launch

| ID | Issue | Current rule in spec | Action / sensitivity |
|---|---|---|---|
| HS-1 | Health Surcharge for employees below the NIS floor (<$867/mo) | Follow IRD operational "all employees" → HS still charged ($4.80 or $8.25 × Mondays). T01, T15–T17 include HS. | Act s.3(1)(a) arguably ties HS to NIS liability (would give $0 HS for these cases). Get IRD written confirmation; expose setting. |
| HS-2 | 53-Monday calendar years (2024, 2029) | Count every Monday; warn if annual return field max 52 exceeded | IRD e-Tax 0–52 week fields conflict; allow explicit cap/override. |
| AGE-1 | Birthday-month split (16 / 60) and mid-month joiners | Per-Monday age/employment-week convention | Act/IRD guidance day-based but no monthly payroll rule; sensitivity in Track 9 §5. |
| JS-1 | Mid-month joiner/leaver class basis, proration, 70% NIS base | Calendar-day proration; class from month's insurable earnings; `weekly × 52` for 70% base | NIBTT silent; confirm with NIBTT; make configurable. |
| PAYE-1 | Static annualization vs cumulative YTD | **Method B cumulative recommended**; Method A fixture baseline | Ensure Method B tests and year-end true-up residual; bonus/joiner outputs differ from T31–T33 Method A values. |
| PAYE-2 | Annual NIS figure for 70% deduction in 5-Monday months | `weekly employee × 52` for steady full-year | Do not use month NIS × 12 (spurious PAYE swing). |
| NIS-1 | NIBTT 2026 PDF footer "Subject to all legislative approvals" | Resolved by Finance Act 2025 Tables A10/A11; still re-verify before filing | If NIBTT altered any class before negative resolution, all NIS/PAYE/net change. |
| NIS-2 | Class Z ages 60–64 wording differs between NIBTT rates page and Employer's Guide | Employer's Guide narrower rule: `inReceiptOfRetirementBenefit` required | Confirm with NIBTT. |
| RATE-1 | 2027 pensioner allowance TT$102,000 | Pending Finance (No. 2) Bill 2026; specified retired public-sector pensioners only; not ordinary employees | Do not implement for general payroll until assented/gazetted; track for 2027. |
| RATE-2 | IRD current PAYE tax deduction tables not published online | Use formula + cents-exact; optional strict-table whole-dollar mode | Confirm IRD table rounding if strict mode desired. |
| TD1-1 | Live undated IRD TD1 PDF page 2 stale ($84k/$25k/$50k) | Use 2023 TD1 values ($90k/$30k/$60k) | Do not source values from undated PDF. |
| DOC-1 | PAYE Account Number vs BIR File Number | Separate fields; PAYE prefixed `PYE-` | Show both distinctly on payslip/settings. |
| RET-1 | IRD e-Tax FAQ says "four years" vs ITA s.116(3) six years | Recommend 7-year retention (NIS stricter) | Do not auto-delete before 7 years. |
| HS-2b | Pension-only / NIBTT-benefit HS exemptions not in s.3(2) | Apply only as explicit employee flags | Keep flags hidden/advanced. |
| PERSIST-1 | Partial-month payroll (joiner/leaver/unpaid leave, mid-month birthdays) in the immutable payslip schema | Track 11 v1 schema stores one payslip per employee-month with all Mondays; partial months may need a snapshot-version extension (per-Monday detail or exception flags) and should not be crammed into current `mondayDates`/`contributionWeeks` invariants | Decide before implementation: either add per-Monday detail to `PayslipSchema` in v1 or gate partial-month features to a v1.1 snapshot version. |
| PERSIST-2 | Encryption at rest | IndexedDB and JSON backups are not encrypted by design; rely on OS/browser profile security | If PII protection requires encryption, add a separate WebCrypto + passphrase encrypted-backup track (bumps `schemaVersion`). |

### 12.2 Key source URLs (retrieved 23 Dec 2026 unless noted)

**NIBTT / NIS**
- Rates page: https://www.nibtt.net/Contribution_Rates/rates.html
- 2026 table PDF: https://www.nibtt.net/Contribution_Rates/NISContributions20260105.pdf (also underscored variant)
- 2027 table PDF: https://www.nibtt.net/Contribution_Rates/NISContributions20270104.pdf
- 2016 table: https://www.nibtt.net/Contribution_Rates/cont_Sept05_2016.htm
- Employer's Guide: https://www.nibtt.net/Downloads/emp-guide-rev.pdf ; https://www.nibtt.net/Downloads/employer_guide.pdf
- Contributions page: https://www.nibtt.net/Registration_09/emp_contribution_2.html
- NI 184 / 187 forms: https://nibtt.net/NI_Forms/NI184.pdf ; https://nibtt.net/NI_Forms/NI%20187.pdf
- Registration/qualifying: https://www.nibtt.net/Registration_09/registration(2).html
- Penalties: https://www.nibtt.net/Registration_09/emp_penalties_interest.html
- NIS Act Chap. 32:01: https://rgd.legalaffairs.gov.tt/laws2/alphabetical_list/lawspdfs/32.01.pdf

**Finance Acts / Legal Notices**
- Finance Act 2025 (Act 14 of 2025): https://www.ttparliament.org/wp-content/uploads/2025/12/a2025-14g.pdf
- Legal Notice 487 of 2025: https://printery.gov.tt/e-gazette/2025/Legal%20Notices/Legal_Notice_No._487_of_2025.pdf
- Budget 2026: https://www.finance.gov.tt/wp-content/uploads/2025/10/Budget-Statement-2026-for-web.pdf
- Budget 2027: https://www.finance.gov.tt/wp-content/uploads/2026/10/2027-Budget-Statement-14-10-26.pdf
- Finance (No. 2) Bill 2026 statement: https://www.finance.gov.tt/wp-content/uploads/2026/12/Statement-by-the-Minister-of-Finance-in-the-HOR-on-the-Finance-No.-2-Bill-2026.pdf

**IRD / PAYE / Health Surcharge / TD1**
- Health Surcharge: https://www.ird.gov.tt/health-surcharge
- PAYE: https://www.ird.gov.tt/PAYE
- PAYE annual return: https://www.ird.gov.tt/PAYE/AnnualReturn
- First-time employee: https://www.ird.gov.tt/first-time-employee
- BIR number: https://www.ird.gov.tt/BIR_number
- Deductions & supporting docs: https://www.ird.gov.tt/individual/deductions-and-required-supporting-documents
- Finance/IRD "reducing taxes": https://finance.gov.tt/services/income-tax/reducing-taxes
- TD1 2023: https://www.ird.gov.tt/Media/Default/IRDForms/F-TD1--2023.pdf
- TD1 undated (stale page 2 — do not use values): https://www.ird.gov.tt/Media/Default/IRDForms/F-TD1--.pdf
- Individual income tax deductions/allowances guide 2023: https://www.ird.gov.tt/Media/Default/IRDForms/I-Individual_Income_Tax_Deductions_and_Allowances--2023.pdf
- TD4 supplementary: https://www.ird.gov.tt/Media/Default/IRDForms/PAYE/F-TD4_Supplementary--2020.pdf
- Income Tax Act 2024 consolidation: https://www.ird.gov.tt/Media/Default/IRDLegislation/Ch2024_75.01-Income-Tax-Act--2024.pdf
- Income Tax Act Chap. 75:01: https://rgd.legalaffairs.gov.tt/laws2/alphabetical_list/lawspdfs/75.01.pdf
- Health Surcharge Act Chap. 75:05: https://rgd.legalaffairs.gov.tt/laws2/alphabetical_list/lawspdfs/75.05.pdf
- IRD e-Tax FAQs: https://www.ird.gov.tt/etax/faqs ; https://www.ird.gov.tt/etax/non-logged_in_returns/faqs
- Form 400 ITR 2017 instructions: https://www.ird.gov.tt/Media/Default/IRDForms/2017/I-400ITR_440EMO--2017.pdf
- Approval of TD1: https://www.ird.gov.tt/approval-of-tax-declaration-form-td1
- Deductions/annuities approval: https://www.ird.gov.tt/approvals-annuities-approval-surrender
- Deeds of covenant: https://www.ird.gov.tt/approvals-deeds-of-covenants
- Pension plans approval: https://www.ird.gov.tt/approvals-pension-plans-approval-surrender

**Technical sources**
- Tauri v2 docs/config/permissions: https://v2.tauri.app/ ; Tauri action: https://github.com/tauri-apps/tauri-action/releases
- `@react-pdf/renderer`: https://www.npmjs.com/package/@react-pdf/renderer ; `@fontsource/inter`: https://www.npmjs.com/package/@fontsource/inter
- Dexie: https://dexie.org/docs/ ; `dexie-react-hooks`; `zod`; `@tauri-apps/plugin-dialog`; `@tauri-apps/plugin-fs`

### 12.3 Confidence summary

- **High confidence:** 2026/2027 NIS schedules and effective dates; 16-band structure and Class XVI ceiling; HS rates/boundaries/employee-only/non-deductibility; PAYE personal allowance, rates, 70% NIS and 60k cap; TD1 current amounts; payslip legal trigger and retention; library versions/build behavior (verified in scratch Vite app); Dexie/Tauri configs (validated snippets).
- **Medium confidence / assumptions:** partial-month NIS/HS conventions; mid-month birthday split; HS for sub-Class-I earners; IRD exact tax-table rounding; cumulative PAYE implementation details vs Method A fixture values; 2027 pensioner-only allowance timing/assent.
- **Do not rely on:** PwC Finance Act 2025 PDF monthly-band typo values (Class IV/XI); undated TD1 page 2; any source claiming 2026 split 6%/7%; Jamaica uniform/laundry allowances; mythical T&T spouse/child/mortgage-interest deductions; online calculators applying 70% NIS plus full 60k pension.

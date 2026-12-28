# Track 9 — Calculation Test Matrix (Trinidad & Tobago Payslip)

**Deliverable:** `research/09-calculation-test-matrix.md` · **Prepared:** 23 December 2026
**Scope:** monthly-paid resident employees; tax years 2026 and 2027; 35 worked cases with exact dollar-and-cent outputs; copy-ready TypeScript (vitest) fixture.

> **What was independently verified for this report (on 23 Dec 2026):**
> - **NIBTT 2026 table** (effective Mon 5 Jan 2026, 16.2% total): all 16 classes I–XVI plus Class Z, weekly employee / employer / total / Class Z amounts, parsed directly from NIBTT's PDF.
> - **NIBTT 2027 table** (effective Mon 4 Jan 2027, 19.2% total): all 16 classes plus Class Z, parsed directly from NIBTT's PDF.
> - **Legal status**: Legal Notice No. 487 of 2025 (gazetted 31 Dec 2025) writes 16.2% (5 Jan 2026 → 3 Jan 2027) and 19.2% (from 4 Jan 2027) into the National Insurance (Contribution) Regulations. The NIBTT 2026 employee table carries the legend “Subject to all legislative approvals” — see caveat **NIS-1** in §5.
> - **Health Surcharge**: TT$8.25/week if monthly emoluments are **more than TT$469.99** (or weekly more than TT$109.00), otherwise TT$4.80/week; exempt under 16, 60+, pension-only; charged per Monday; unchanged in the 2027 Budget.
> - **PAYE**: TT$90,000 personal allowance; 25% on first TT$1,000,000 of chargeable income and 30% above; **70% of the employee's NIS contribution** deductible within a TT$60,000 annual cap shared with approved pension/annuity/W&O contributions; monthly PAYE = annual tax ÷ 12.
> - **No rates were taken from memory.** Sources are listed in §7; uncertainties and sensitivities are explicit in §5.

**Headline result:** 35 cases (T01–T35) covering every item in the research brief. Selected outputs: TT$866.99 earns no NIS (T01); TT$867.00 is Class I (T02); TT$13,599.99 is Class XV and TT$13,600.00 is Class XVI (T10/T11); a 5-Monday month costs one extra week of NIS and Health Surcharge with no change in monthly PAYE (T13 vs T14, net moves −130.25 at TT$10,000/month); TT$469.99 pays HS at 4.80/week but TT$470.00 at 8.25/week (T16/T17); TT$8,500/month pays 167.04 PAYE instead of 250.00 because of the 70% NIS deduction (T24); TT$110,000/month hits the 30% bracket with 26,429.09 monthly PAYE (T26); the TT$60,000 combined cap binds at TT$20,000 salary + TT$5,000 pension (T27); 2027's 19.2% schedule adds 100.00 employee / 200.00 employer NIS on TT$11,000/month (T28 vs T29).

---

## 0. Verified statutory inputs at a glance

| Input | 2026 | 2027 | Verified source |
|---|---|---|---|
| NIS effective date | Mon **5 Jan 2026** | Mon **4 Jan 2027** | NIBTT rates page; NIBTT PDFs; Legal Notice 487/2025 |
| NIS total rate | **16.2%** (employee 1/3, employer 2/3) | **19.2%** (employee 1/3, employer 2/3) | NIBTT PDFs; Legal Notice 487/2025; PwC |
| Prior NIS rate (history only) | 13.2% until 4 Jan 2026 (from 5 Sep 2016) | — | NIBTT rates page; NIBTT 2016 table |
| NIS classes | 16 classes I–XVI; bottom band monthly **867.00–1,472.99**, top **13,600 and over** | Same bands | NIBTT 2026 & 2027 PDFs |
| Class I weekly (emp / er / total / Class Z) | 14.60 / 29.20 / 43.80 / **2.20** | 17.30 / 34.60 / 51.90 / **2.60** | NIBTT PDFs |
| Class XVI weekly (emp / er / total / Class Z) | 169.50 / 339.00 / 508.50 / **25.43** | 200.80 / 401.60 / 602.40 / **30.13** | NIBTT PDFs |
| Class Z eligibility | under 16; age 60–64 in receipt of Retirement Benefit and returned to work; age 65+ | same | NIBTT Employer's Guide; rates page |
| NIS monthly contribution | weekly table amount × **number of Mondays in the month** (contribution week = Sun midnight → Sun midnight, includes any part of a week) | same | NIBTT Employer's Guide |
| Health Surcharge rate | **8.25/week** if monthly emoluments > **469.99** (or weekly > 109.00); else **4.80/week** | unchanged | Health Surcharge Act s.3(4); IRD Health Surcharge page; PwC Budget 2027 review |
| Health Surcharge exemptions | under 16; 60+; pension-only income | same | Health Surcharge Act s.3(2); IRD page |
| Personal allowance | **90,000/yr** (since 1 Jan 2023); 2027 Budget raises it to 102,000 for pensioners from 1 Jan 2027 | 90,000 for salaried employees | Income Tax Act s.18; TD-1 (2023); IRD deductions page; Budget Statement 2027 Measure 11 |
| PAYE rates (chargeable income) | **25%** first 1,000,000; **30%** above | same | Income Tax Act Chap. 75:01 Third Schedule Part I para 1 |
| NIS tax deduction | **70%** of employee's annual NIS contribution, inside the **60,000** cap | same | Income Tax Act s.31(1)(c); TD-1 line 4(b); IRD deductions page |
| 60,000 cap scope | aggregate of TD-1 lines 4(a)–(e): W&O fund, 70% NIS, approved provident/superannuation, approved pension plan, approved deferred annuity | same | TD-1 (2023) line 4; IRD deductions page |
| PAYE remittance / HS remittance | by the **15th** of the following month (with PAYE/Health Surcharge monthly return) | same | IRD PAYE page; Health Surcharge Act s.4(4) |

> **No change to standard employee PAYE rates/allowances for 2026 or 2027** was found. The only 2027 Budget tax-allowance change affecting individuals is the pensioner personal allowance (90,000 → 102,000 from 1 Jan 2027, Measure 11); it does not affect the salary cases in this matrix. The Health Surcharge rates and the 60,000/72,000/30,000 deduction limits are unchanged (PwC, Budget Insights 2027).

---

## 1. Statutory tables and rules used by the calculator

### 1.1 NIBTT earnings classes and contributions — 2026 (effective Monday 5 January 2026, 16.2%)

Source: NIBTT, *Earnings Classes and Contributions from 05 January 2026 (Based on a contribution rate of 16.2%) — Subject to all legislative approvals*, <https://nibtt.net/Contribution_Rates/NISContributions20260105.pdf> (linked from <https://www.nibtt.net/Contribution_Rates/rates.html>). All amounts TT$.

| Class | Weekly earnings | Monthly earnings | Assumed avg weekly | Employee weekly | Employer weekly | Total weekly | Class Z weekly |
|---|---|---|---:|---:|---:|---:|---:|
| I | 200 – 339.99 | 867 – 1,472.99 | 270.00 | 14.60 | 29.20 | 43.80 | 2.20 |
| II | 340 – 449.99 | 1,473 – 1,949.99 | 395.00 | 21.30 | 42.60 | 63.90 | 3.20 |
| III | 450 – 609.99 | 1,950 – 2,642.99 | 530.00 | 28.60 | 57.20 | 85.80 | 4.30 |
| IV | 610 – 759.99 | 2,643 – 3,292.99 | 685.00 | 37.00 | 74.00 | 111.00 | 5.56 |
| V | 760 – 929.99 | 3,293 – 4,029.99 | 845.00 | 45.60 | 91.20 | 136.80 | 6.84 |
| VI | 930 – 1,119.99 | 4,030 – 4,852.99 | 1,025.00 | 55.40 | 110.80 | 166.20 | 8.32 |
| VII | 1,120 – 1,299.99 | 4,853 – 5,632.99 | 1,210.00 | 65.30 | 130.60 | 195.90 | 9.80 |
| VIII | 1,300 – 1,489.99 | 5,633 – 6,456.99 | 1,395.00 | 75.30 | 150.60 | 225.90 | 11.30 |
| IX | 1,490 – 1,709.99 | 6,457 – 7,409.99 | 1,600.00 | 86.40 | 172.80 | 259.20 | 12.96 |
| X | 1,710 – 1,909.99 | 7,410 – 8,276.99 | 1,810.00 | 97.70 | 195.40 | 293.10 | 14.66 |
| XI | 1,910 – 2,139.99 | 8,277 – 9,272.99 | 2,025.00 | 109.40 | 218.80 | 328.20 | 16.42 |
| XII | 2,140 – 2,379.99 | 9,273 – 10,312.99 | 2,260.00 | 122.00 | 244.00 | 366.00 | 18.30 |
| XIII | 2,380 – 2,629.99 | 10,313 – 11,396.99 | 2,505.00 | 135.30 | 270.60 | 405.90 | 20.30 |
| XIV | 2,630 – 2,919.99 | 11,397 – 12,652.99 | 2,775.00 | 149.90 | 299.80 | 449.70 | 22.49 |
| XV | 2,920 – 3,137.99 | 12,653 – 13,599.99 | 3,029.00 | 163.60 | 327.20 | 490.80 | 24.55 |
| XVI | 3,138 and over | 13,600 and over | 3,138.00 | 169.50 | 339.00 | 508.50 | 25.43 |

*Checks:* employee weekly = 1/3 of total and employer weekly = 2/3 (verified for every row: employer = 2 × employee); Class Z amounts are as printed by NIBTT (they are not a constant percentage of total — e.g. Class I 43.80 × 5% = 2.19 but the table prints 2.20; use the printed table values).

### 1.2 NIBTT earnings classes and contributions — 2027 (effective Monday 4 January 2027, 19.2%)

Source: NIBTT, *Earnings Classes and Contributions from 4th January 2027 (Based on a contribution rate of 19.2%)*, <https://nibtt.net/Contribution_Rates/NISContributions20270104.pdf>. Bands are unchanged; only dollar amounts change.

| Class | Weekly earnings | Monthly earnings | Assumed avg weekly | Employee weekly | Employer weekly | Total weekly | Class Z weekly |
|---|---|---|---:|---:|---:|---:|---:|
| I | 200 – 339.99 | 867 – 1,472.99 | 270.00 | 17.30 | 34.60 | 51.90 | 2.60 |
| II | 340 – 449.99 | 1,473 – 1,949.99 | 395.00 | 25.30 | 50.60 | 75.90 | 3.80 |
| III | 450 – 609.99 | 1,950 – 2,642.99 | 530.00 | 33.90 | 67.80 | 101.70 | 5.09 |
| IV | 610 – 759.99 | 2,643 – 3,292.99 | 685.00 | 43.80 | 87.60 | 131.40 | 6.58 |
| V | 760 – 929.99 | 3,293 – 4,029.99 | 845.00 | 54.10 | 108.20 | 162.30 | 8.12 |
| VI | 930 – 1,119.99 | 4,030 – 4,852.99 | 1,025.00 | 65.60 | 131.20 | 196.80 | 9.85 |
| VII | 1,120 – 1,299.99 | 4,853 – 5,632.99 | 1,210.00 | 77.40 | 154.80 | 232.20 | 11.61 |
| VIII | 1,300 – 1,489.99 | 5,633 – 6,456.99 | 1,395.00 | 89.30 | 178.60 | 267.90 | 13.40 |
| IX | 1,490 – 1,709.99 | 6,457 – 7,409.99 | 1,600.00 | 102.40 | 204.80 | 307.20 | 15.36 |
| X | 1,710 – 1,909.99 | 7,410 – 8,276.99 | 1,810.00 | 115.80 | 231.60 | 347.40 | 17.37 |
| XI | 1,910 – 2,139.99 | 8,277 – 9,272.99 | 2,025.00 | 129.60 | 259.20 | 388.80 | 19.45 |
| XII | 2,140 – 2,379.99 | 9,273 – 10,312.99 | 2,260.00 | 144.60 | 289.20 | 433.80 | 21.69 |
| XIII | 2,380 – 2,629.99 | 10,313 – 11,396.99 | 2,505.00 | 160.30 | 320.60 | 480.90 | 24.05 |
| XIV | 2,630 – 2,919.99 | 11,397 – 12,652.99 | 2,775.00 | 177.60 | 355.20 | 532.80 | 26.65 |
| XV | 2,920 – 3,137.99 | 12,653 – 13,599.99 | 3,029.00 | 193.90 | 387.80 | 581.70 | 29.09 |
| XVI | 3,138 and over | 13,600 and over | 3,138.00 | 200.80 | 401.60 | 602.40 | 30.13 |

### 1.3 NIS operating rules

- **Earnings class lookup:** by monthly earnings for monthly-paid employees (and weekly earnings for weekly-paid). Bands are inclusive at the lower bound and inclusive at the `.99` upper bound: 867.00–1,472.99 = Class I, 1,473.00–1,949.99 = Class II, …, 13,600.00+ = Class XVI. Below 867.00/month (200.00/week) **no class and no contribution** — there is no Class 0.
- **Monthly contribution:** `weekly table amount × number of Mondays in the calendar month`. NIBTT Employer's Guide: “A week for National Insurance purposes is a period from midnight on Sunday of one week to midnight of the following Sunday and includes any part of a week. Where salaries are paid in respect of a calendar month, the number of contributions due are based on the number of Mondays in the said month.”
- **Holidays:** no adjustment. Every Monday counts, including public holidays (e.g. Carnival Monday 16 Feb 2026; Labour Day 15 Jun 2026; Independence Day 31 Aug 2026 all count).
- **Employee share = 1/3 of total; employer share = 2/3.** Class Z is **employer-only** (employment injury coverage only), employee pays **0.00**.
- **Class Z eligibility** (Employer's Guide): “an employed person who has not yet attained the age of sixteen years, or age 60 years to under 65 years and in receipt of Retirement Benefit and has subsequently returned to work, or who has attained the age of sixty-five years”. See §5 **NIS-2** for a wording difference on the NIBTT site.
- **Annual employee NIS for the 70% PAYE deduction:** `weekly employee amount × 52` for a steady full-year employee (2026 and 2027 both have 52 Mondays). This keeps monthly PAYE stable between 4- and 5-Monday months. See **PAYE-2** in §5 for the alternative.
- **Remittance:** NIS to NIBTT on or before the last day of the month (Employer's Guide); PAYE and Health Surcharge to IRD by the 15th of the following month.

### 1.4 Health Surcharge rules

- **Statute:** Health Surcharge Act, Chap. 75:05, s.3(1) (charged on employed persons liable to pay NIS contributions, and on other individuals liable to file a return), s.3(2) (exempt: under 16; 60 and over), s.3(4)(a): “employed persons whose monthly emoluments are more than $469.99 or whose weekly emoluments are more than $109.00—$8.25 per week. All other employed persons—$4.80 per week.”
- **IRD operational statement** (ird.gov.tt/health-surcharge): “Health Surcharge MUST be deducted and remitted for all employees except those Under the age of sixteen (16) years; Sixty (60) years and over; Whose only source of income is pension. Employees whose monthly emoluments are more than $469.99 or whose weekly emoluments are more than $109.00 — the rate is $8.25 per week. All other employed persons — the rate is $4.80 per week.”
- **Boundary is strict “more than”:** 469.99 → **4.80/week**; 470.00 → **8.25/week** (T16/T17).
- **Monthly charge:** `weekly rate × number of Mondays in the month` → 4-Monday month: 33.00 (higher) / 19.20 (lower); 5-Monday month: 41.25 / 24.00. Same Monday-counting rule as NIS; no holiday adjustment.
- **Employee-only:** no employer share, no employer cost. **Not deductible** for PAYE (it is not part of the 70% NIS deduction or any TD-1 line).
- **Remittance:** with PAYE by the 15th of the following month (Act s.4(4); IRD PAYE page).
- **Age exemptions:** if an employee turns 16 during the month, HS is charged from the 16th birthday onward; if an employee turns 60 during the month, HS stops from the 60th birthday onward (this report applies the exemption per Monday — see **AGE-1** in §5).
- **Caveat HS-1:** the Act's s.3(1)(a) ties HS to NIS liability, while IRD's operational page says “all employees” apart from the three exemptions. This report follows the IRD operational rule; cases T01 and T15–T17 show the alternative.

### 1.5 PAYE rules

- **Tax base:** resident individual's chargeable income. `Annual tax = 25% × min(chargeable, 1,000,000) + 30% × max(0, chargeable − 1,000,000)` (Income Tax Act Chap. 75:01, Third Schedule, Part I, para 1: “twenty-five cents for every dollar up to $1,000,000 of chargeable income; and thirty cents for every dollar that exceeds $1,000,000”).
- **Personal allowance:** **90,000/yr** for resident individuals (Income Tax Act s.18; TD-1 (2023) line 1: “Personal Allowance ($90,000)”). `90,000 / 12 = 7,500/month`.
- **Annual deductions (TD-1):**
  - Line 4(b): **70% of the employee's NIS contributions** (Income Tax Act s.31(1)(c): “shall be allowed a deduction of seventy per cent of the annual amount of the contribution so paid”). Only the **employee's** share; the employer's 2/3 is not deductible to the employee.
  - Lines 4(a)–(e) total **limited to $60,000** (w.e.f. 01-01-2022 per TD-1): Government W&O Fund, 70% NIS, approved provident/superannuation, approved pension fund plan, approved deferred annuity. The 60,000 cap is an **aggregate** cap; NIS alone can never reach it (maximum 70% × 8,814.00 = 6,169.80 in 2026; 70% × 10,441.60 = 7,309.12 in 2027).
  - Other deductions and reliefs sit outside the 60,000 cap: TD-1 lines 2 (tertiary education up to 72,000), 3 (first-time home up to 30,000 for 5 years) and 5 (alimony/maintenance per court order), plus covenanted donations to approved charities up to 15% of total income (claimed on the annual return). In the model only `otherTd1DeductionsAnnual` is provided, and it is 0.00 in all 35 cases.
- **Monthly PAYE:** `annual PAYE ÷ 12`, rounded to cents (IRD: annual tax liability ÷ number of pay periods).
- **Order of operations:** from annual taxable emoluments, deduct the TD-1 deductions (including 70% NIS and the capped pension amount) and the 90,000 personal allowance to reach chargeable income, then apply 25%/30%. Subtraction order does not matter, but applying the rates before these deductions does.
- **2027 change watch:** Budget Statement 2027 (12 Oct 2026), Measure 11, proposes increasing the **pensioner** personal allowance from 90,000 to 102,000 from 1 Jan 2027. It does not apply to the salaried employees modelled here and was not in force as an Act at the time of writing (PwC/Ey/Yellow Guide describe it as proposed). See **RATE-2**.

### 1.6 Monday calendar (verified against Python's calendar and cross-checked with published calendars)

Both 2026 and 2027 contain exactly **52 Mondays**.

| Month | 2026 Mondays | # | 2027 Mondays | # |
|---|---|---:|---|---:|
| Jan | 5, 12, 19, 26 | 4 | 4, 11, 18, 25 | 4 |
| Feb | **2, 9, 16, 23** | 4 | **1, 8, 15, 22** | 4 |
| Mar | **2, 9, 16, 23, 30** | **5** | **1, 8, 15, 22, 29** | **5** |
| Apr | 6, 13, 20, 27 | 4 | 5, 12, 19, 26 | 4 |
| May | 4, 11, 18, 25 | 4 | **3, 10, 17, 24, 31** | **5** |
| Jun | **1, 8, 15, 22, 29** | **5** | 7, 14, 21, 28 | 4 |
| Jul | 6, 13, 20, 27 | 4 | 5, 12, 19, 26 | 4 |
| Aug | **3, 10, 17, 24, 31** | **5** | **2, 9, 16, 23, 30** | **5** |
| Sep | 7, 14, 21, 28 | 4 | 6, 13, 20, 27 | 4 |
| Oct | 5, 12, 19, 26 | 4 | 4, 11, 18, 25 | 4 |
| Nov | **2, 9, 16, 23, 30** | **5** | **1, 8, 15, 22, 29** | **5** |
| Dec | 7, 14, 21, 28 | 4 | 6, 13, 20, 27 | 4 |

- **2026 five-Monday months:** March, June, August, November.
- **2027 five-Monday months:** March, May, August, November.
- Mondays used in this report: **Feb 2026** = 2, 9, 16, 23 (4); **Mar 2026** = 2, 9, 16, 23, 30 (5); **Feb 2027** = 1, 8, 15, 22 (4).

---

## 2. Reference algorithm, formulas and rounding rules

This is the exact model asserted by the fixture in §6. It is intentionally simple and deterministic so that the same inputs always produce the same cents.

### 2.1 Inputs

| Field | Meaning | Default |
|---|---|---:|
| `year`, `month` | Pay period (2026 or 2027; month 1–12) | — |
| `dateOfBirth` | ISO `yyyy-mm-dd`; age on each Monday drives HS exemptions and Class Z | — |
| `monthlySalary` | Contractual monthly base salary | — |
| `taxableAllowances` | Allowances that are both taxable and NIS-insurable (e.g. acting allowance) | 0 |
| `nonTaxableAllowances` | Reimbursement-type allowances excluded from taxable pay and NIS-insurable earnings (e.g. business travel reimbursement) | 0 |
| `bonus`, `commission` | One-off taxable, NIS-insurable payments in this period | 0 |
| `unpaidDays` | Unpaid leave days in the month (calendar-day proration) | 0 |
| `startDate` | First day of employment for a mid-month joiner (calendar-day proration; Mondays on/after start date) | null |
| `preTaxDeductionsMonthly` | IRD-approved pension/retirement contribution (TD-1 line 4; reduces taxable pay; counts toward the 60,000 cap; still deducted from net pay) | 0 |
| `postTaxDeductionsMonthly` | Post-tax deductions (credit union, loan, etc.; reduce net pay only) | 0 |
| `otherTd1DeductionsAnnual` | Other TD-1 annual deductions outside the 60,000 cap (e.g. first-time home, tertiary) | 0 |
| `inReceiptOfRetirementBenefit` | For ages 60–64: true if in receipt of an NIS retirement benefit and returned to work → Class Z | false |

### 2.2 Step-by-step formulas

All amounts are TT dollars to 2 decimal places. `round2(x)` = round half-up to the cent (see §2.3).

1. **Paid days**
   - Full month: `paidDays = daysInMonth − unpaidDays`
   - Joiner: `paidDays = daysInMonth − startDay + 1 − unpaidDays`
   - Example Feb 2026: `daysInMonth = 28`; joiner starting 16 Feb: `28 − 16 + 1 = 13`.
2. **Gross emoluments**
   - `proratedSalary = round2(monthlySalary × paidDays / daysInMonth)`
   - `gross = proratedSalary + taxableAllowances + nonTaxableAllowances + bonus + commission`
   - `taxableGross = proratedSalary + taxableAllowances + bonus + commission`
   - `nisInsurableEarnings = taxableGross` (default; non-taxable reimbursement excluded)
   - `healthEmoluments = gross` (default; cash emoluments including non-taxable allowance)
3. **Contribution Mondays**
   - `mondaysInMonth` = every Monday in the calendar month (no holiday adjustment).
   - `countedMondays` = `mondaysInMonth` for a full-month employee; for a joiner, Mondays on/after `startDate` (NIBTT: a week includes any part of a week; the fixture only uses Monday start dates so this is simply `monday >= startDate`).
   - `gross = 0` → `countedMondays = []` (no contributions).
4. **NIS earnings class**
   - `if nisInsurableEarnings < 867 → NONE` (no contribution)
   - else the class with the largest `monthlyLowerBound ≤ nisInsurableEarnings` (bands in §1.1/1.2).
   - Class is determined once per month from the month's insurable earnings (using the actual prorated amount for a partial month). T31 uses a salary that is Class XVI on either the contractual or the prorated amount, so the mid-month joiner result does not depend on this choice (see **JS-1** in §5).
5. **NIS per Monday (age-tested)**
   - For each counted Monday `m`, compute `age(m)` in whole years.
   - `isClassZ = age(m) < 16 || age(m) ≥ 65 || (age(m) ≥ 60 && inReceiptOfRetirementBenefit)`.
   - If `NONE`: `employeeWeekly = employerWeekly = 0`.
   - If `isClassZ`: `employeeWeekly = 0`; `employerWeekly = classZWeekly`.
   - Else: `employeeWeekly = employeeWeeklyForClass`; `employerWeekly = employerWeeklyForClass`.
   - `nisEmployee = Σ employeeWeekly(m)`; `nisEmployer = Σ employerWeekly(m)` (exact cents; no further rounding because table amounts × integer week count).
6. **Health Surcharge per Monday (age-tested)**
   - Rate for the month: `rate = healthEmoluments > 469.99 ? 8.25 : 4.80` (monthly-paid test).
   - For each counted Monday `m`: `hs(m) = (age(m) < 16 || age(m) ≥ 60) ? 0 : rate`.
   - `healthSurcharge = Σ hs(m)`; `healthSurchargeWeeks = count of Mondays charged`.
   - No employer Health Surcharge.
7. **PAYE**
   - `annualizedTaxable = round2(taxableGross × 12)`
   - `annualEmployeeNisBase`:
     - standard full-month employee: `employeeWeekly × 52`
     - all Class Z or no class: `0`
     - month mixed between Class Z and standard (turning 16): `nisEmployee × 12` (T19)
     - partial month (joiner / unpaid leave) in a standard class: `employeeWeekly × 52` (assumes full-year employment at that class — see JS-1 in §5)
   - `deduction70PctNis = round2(0.70 × annualEmployeeNisBase)`
   - `approvedPensionAnnual = preTaxDeductionsMonthly × 12`
   - `combinedDeductionBeforeCap = round2(deduction70PctNis + approvedPensionAnnual + otherLine4RetirementContributionsAnnual)` (the last term is 0.00 in all cases; if you add approved deferred annuity / W&O contributions, include them here before applying the cap)
   - `combinedDeductionAllowed = min(60000, combinedDeductionBeforeCap)`
   - `personalAllowance = 90000`
   - `chargeableIncome = max(0, round2(annualizedTaxable − personalAllowance − combinedDeductionAllowed − otherTd1DeductionsAnnual))`
   - `payeAnnual = round2(0.25 × min(chargeableIncome, 1000000) + 0.30 × max(0, chargeableIncome − 1000000))`
   - `payeMonthly = round2(payeAnnual / 12)`
8. **Net pay**
   - `netPay = round2(gross − nisEmployee − healthSurcharge − payeMonthly − preTaxDeductionsMonthly − postTaxDeductionsMonthly)`
9. **Employer total cost**
   - `employerTotalCost = round2(gross + nisEmployer)`
   - Excludes employer pension contributions (not modelled) and Health Surcharge (employee-only).

### 2.3 Rounding rules (exact)

- **Storage:** store money as integer cents (or `Decimal`), never as binary floating point for the arithmetic. Convert inputs entered as strings/dollars to cents once, then compute in cents; format at the end.
- **Rounding mode:** **ROUND_HALF_UP to 2 decimal places** (0.005 rounds up). The same results with `Math.round((n + Number.EPSILON) * 100) / 100` only if `n` is already a clean decimal; safer to use integer/decimal arithmetic.
- **Where rounding happens (and nowhere else):**
  1. `proratedSalary` when `paidDays < daysInMonth` (e.g. 30,000 × 13/28 = 13,928.5714… → **13,928.57**).
  2. `annualizedTaxable = round2(taxableGross × 12)` (already exact if input has 2 dp).
  3. `deduction70PctNis = round2(0.70 × annualEmployeeNisBase)` (e.g. 0.70 × 759.20 = 531.44; 0.70 × 6,344.00 = 4,440.80; all 2026 table amounts are multiples of 0.10 so 70% is exact to the cent in 2026; 2027 amounts are multiples of 0.10 except some Class Z, and employee weekly amounts × 52 → 70% also exact to the cent in these cases).
  4. `combinedDeduction*` additions (exact to cents).
  5. `chargeableIncome` (subtraction; clamp at 0.00).
  6. `payeAnnual` (25%/30% of a 2-dp base can produce a sub-cent: e.g. 25% × 16,835.20 = 4,208.80 exact; round half-up at the annual tax where needed — see T10, where 25% × 67,244.84 = 16,811.21 exact, and T26, where 30% × 223,830.20 = 67,149.06 exact).
  7. `payeMonthly = round2(payeAnnual / 12)` — **round once, at the end** (e.g. 4,208.80 / 12 = 350.7333… → **350.73**; 29,957.55 / 12 = 2,496.4625 → **2,496.46**).
  8. `netPay` subtraction (exact to cents).
- **No rounding** of NIS weekly table amounts; monthly NIS and HS are exact integer multiples of 2-dp weekly amounts.
- **Avoid `-0.00`:** normalise any negative zero to `0.00`.
- **Terminal rounding example (T09):** annual PAYE 4,208.80 ÷ 12 = 350.733333… → 350.73, not 350.74; net = 9,273.00 − 610.00 − 41.25 − 350.73 = 8,271.02.

### 2.4 Cross-check against published calculators

The PAYE method above reproduces the PAYE figures published independently by TT Paysheet's 2026 payroll calculator: salary 8,000.00 → PAYE **50.91** (the same 8,000 salary as T20; Health Surcharge does not affect PAYE), 9,000.00 → **292.04**, 10,000.00 → **532.48** (matches T13/T14). It also reproduces NIS for 10,000.00 in 2026: 488.00 in a 4-Monday month and 610.00 in a 5-Monday month (matches T13/T14 and their article “Why is NIS different every month in Trinidad”).

---

## 3. Summary table — all 35 cases

All amounts are TT dollars. `Class` = NIS earnings class; `(Z)` = Class Z applies for the whole month; `VII / Z` = split month (T19). “Annual chargeable” is after the 90,000 personal allowance and allowed deductions. “PAYE / mo” is monthly withholding; “Employer cost” = gross + employer NIS.

| # | Scenario | Month (Mondays) | Gross | Class | NIS emp | NIS employer | HS | Annual chargeable | PAYE / mo | Net pay | Employer cost |
|---|---|---|---:|---|---:|---:|---:|---:|---:|---:|---:|
| T01 | One cent below the NIS floor. | Feb 2026 (4) | 866.99 | NONE | 0.00 | 0.00 | 33.00 | 0.00 | 0.00 | 833.99 | 866.99 |
| T02 | Inclusive lower edge of Class I. | Feb 2026 (4) | 867.00 | I | 58.40 | 116.80 | 33.00 | 0.00 | 0.00 | 775.60 | 983.80 |
| T03 | Inclusive upper edge of Class I. | Feb 2026 (4) | 1,472.99 | I | 58.40 | 116.80 | 33.00 | 0.00 | 0.00 | 1,381.59 | 1,589.79 |
| T04 | Exclusive edge: one cent into Class II. | Feb 2026 (4) | 1,473.00 | II | 85.20 | 170.40 | 33.00 | 0.00 | 0.00 | 1,354.80 | 1,643.40 |
| T05 | Lower edge of Class VI. | Feb 2026 (4) | 4,030.00 | VI | 221.60 | 443.20 | 33.00 | 0.00 | 0.00 | 3,775.40 | 4,473.20 |
| T06 | Upper edge of Class VI in a 5-Monday month. | Mar 2026 (5) | 4,852.99 | VI | 277.00 | 554.00 | 41.25 | 0.00 | 0.00 | 4,534.74 | 5,406.99 |
| T07 | Lower edge of Class VIII in a 5-Monday month. | Mar 2026 (5) | 5,633.00 | VIII | 376.50 | 753.00 | 41.25 | 0.00 | 0.00 | 5,215.25 | 6,386.00 |
| T08 | Upper edge of Class VIII in a 4-Monday month. | Feb 2026 (4) | 6,456.99 | VIII | 301.20 | 602.40 | 33.00 | 0.00 | 0.00 | 6,122.79 | 7,059.39 |
| T09 | Lower edge of Class XII in a 5-Monday month; first case with PAYE > 0. | Mar 2026 (5) | 9,273.00 | XII | 610.00 | 1,220.00 | 41.25 | 16,835.20 | 350.73 | 8,271.02 | 10,493.00 |
| T10 | Upper edge of Class XV, one cent below Class XVI. | Feb 2026 (4) | 13,599.99 | XV | 654.40 | 1,308.80 | 33.00 | 67,244.84 | 1,400.93 | 11,511.66 | 14,908.79 |
| T11 | Lower edge of Class XVI (top class) in a 5-Monday month. | Mar 2026 (5) | 13,600.00 | XVI | 847.50 | 1,695.00 | 41.25 | 67,030.20 | 1,396.46 | 11,314.79 | 15,295.00 |
| T12 | Class XVI ceiling: extra salary above TT$13,600 attracts no extra NIS. | Feb 2026 (4) | 25,000.00 | XVI | 678.00 | 1,356.00 | 33.00 | 203,830.20 | 4,246.46 | 20,042.54 | 26,356.00 |
| T13 | 4-Monday month reference: February 2026. | Feb 2026 (4) | 10,000.00 | XII | 488.00 | 976.00 | 33.00 | 25,559.20 | 532.48 | 8,946.52 | 10,976.00 |
| T14 | 5-Monday month reference: March 2026. | Mar 2026 (5) | 10,000.00 | XII | 610.00 | 1,220.00 | 41.25 | 25,559.20 | 532.48 | 8,816.27 | 11,220.00 |
| T15 | Health Surcharge lower tier at TT$400.00/month. | Feb 2026 (4) | 400.00 | NONE | 0.00 | 0.00 | 19.20 | 0.00 | 0.00 | 380.80 | 400.00 |
| T16 | Health Surcharge boundary at TT$469.99 — lower tier applies. | Feb 2026 (4) | 469.99 | NONE | 0.00 | 0.00 | 19.20 | 0.00 | 0.00 | 450.79 | 469.99 |
| T17 | Health Surcharge boundary at TT$470.00 — higher tier applies. | Feb 2026 (4) | 470.00 | NONE | 0.00 | 0.00 | 33.00 | 0.00 | 0.00 | 437.00 | 470.00 |
| T18 | Age 15: Health Surcharge exempt; NIS Class Z (employer-only). | Feb 2026 (4) | 5,000.00 | VII (Z) | 0.00 | 39.20 | 0.00 | 0.00 | 0.00 | 5,000.00 | 5,039.20 |
| T19 | Turns 16 on 15 February 2026 (Sunday): contribution weeks split around the birthday. | Feb 2026 (4) | 5,000.00 | VII / Z | 130.60 | 280.80 | 16.50 | 0.00 | 0.00 | 4,852.90 | 5,280.80 |
| T20 | Age 62: Health Surcharge exempt; NIS still regular (under 65, not on NIS retirement benefit). | Feb 2026 (4) | 8,000.00 | X | 390.80 | 781.60 | 0.00 | 2,443.72 | 50.91 | 7,558.29 | 8,781.60 |
| T21 | Turns 60 on 10 February 2026 (Tuesday): Health Surcharge only for Mondays before the birthday. | Feb 2026 (4) | 8,000.00 | X | 390.80 | 781.60 | 16.50 | 2,443.72 | 50.91 | 7,541.79 | 8,781.60 |
| T22 | Age 66: Class Z only; employee NIS 0.00 and Health Surcharge 0.00. | Feb 2026 (4) | 9,500.00 | XII (Z) | 0.00 | 73.20 | 0.00 | 24,000.00 | 500.00 | 9,000.00 | 9,573.20 |
| T23 | PAYE nil below the effective threshold ($7,000.00/month). | Feb 2026 (4) | 7,000.00 | IX | 345.60 | 691.20 | 33.00 | 0.00 | 0.00 | 6,621.40 | 7,691.20 |
| T24 | PAYE just above threshold ($8,500.00/month): the 70% NIS deduction at work. | Feb 2026 (4) | 8,500.00 | XI | 437.60 | 875.20 | 33.00 | 8,017.84 | 167.04 | 7,862.36 | 9,375.20 |
| T25 | Mid earner with taxable and non-taxable allowances. | Feb 2026 (4) | 15,000.00 | XV | 654.40 | 1,308.80 | 33.00 | 66,044.96 | 1,375.94 | 12,936.66 | 16,308.80 |
| T26 | High earner: 30% top bracket on chargeable income over TT$1,000,000. | Feb 2026 (4) | 110,000.00 | XVI | 678.00 | 1,356.00 | 33.00 | 1,223,830.20 | 26,429.09 | 82,859.91 | 111,356.00 |
| T27 | Combined approved pension + 70% NIS exceeds the TT$60,000 annual cap. | Feb 2026 (4) | 20,000.00 | XVI | 678.00 | 1,356.00 | 33.00 | 90,000.00 | 1,875.00 | 12,414.00 | 21,356.00 |
| T28 | 2026 NIS schedule (16.2% total): TT$11,000.00 in February 2026. | Feb 2026 (4) | 11,000.00 | XIII | 541.20 | 1,082.40 | 33.00 | 37,075.08 | 772.40 | 9,653.40 | 12,082.40 |
| T29 | 2027 NIS schedule (19.2% total): same TT$11,000.00 in February 2027. | Feb 2027 (4) | 11,000.00 | XIII | 641.20 | 1,282.40 | 33.00 | 36,165.08 | 753.44 | 9,572.36 | 12,282.40 |
| T30 | Pre-tax approved pension vs post-tax credit-union deduction. | Feb 2026 (4) | 12,000.00 | XIV | 599.60 | 1,199.20 | 33.00 | 30,543.64 | 636.33 | 8,431.07 | 13,199.20 |
| T31 | Mid-month joiner starting Monday 16 February 2026. | Feb 2026 (4) | 13,928.57 | XVI | 339.00 | 678.00 | 16.50 | 70,973.04 | 1,478.61 | 12,094.46 | 14,606.57 |
| T32 | Bonus month: TT$9,000.00 salary + TT$9,000.00 one-off bonus. | Feb 2026 (4) | 18,000.00 | XVI | 678.00 | 1,356.00 | 33.00 | 119,830.20 | 2,496.46 | 14,792.54 | 19,356.00 |
| T33 | Commission month: TT$8,000.00 salary + TT$3,500.00 commission. | Feb 2026 (4) | 11,500.00 | XIV | 599.60 | 1,199.20 | 33.00 | 42,543.64 | 886.33 | 9,981.07 | 12,699.20 |
| T34 | Zero salary / full-month unpaid leave. | Feb 2026 (4) | 0.00 | NONE | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| T35 | Partial unpaid leave (10 unpaid days of 28) changes pay and earnings class. | Feb 2026 (4) | 3,857.14 | V | 182.40 | 364.80 | 33.00 | 0.00 | 0.00 | 3,641.74 | 4,221.94 |

---

## 4. Worked case breakdowns (T01–T35)

Every block shows each step in the order of §2.2. All amounts are TT dollars. “HS emoluments” = cash emoluments used for the 469.99 threshold; “annual NIS base” = the annual employee NIS figure fed into the 70% deduction. Each block ends with the focus/sensitivity notes; the same values are asserted in the §6 fixture.

### 4.1 NIS boundaries, Monday counts and low-pay cases (T01–T14)

### T01 — Below NIS Class I (just below floor)
*Focus: One cent below the NIS floor.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 866.99

1. **Gross pay** = 866.99 salary = **866.99**. Taxable gross = **866.99**; NIS-insurable earnings = **866.99**; HS emoluments = **866.99**.
2. **NIS:** 866.99 is below the Class I floor (monthly 867.00 / weekly 200.00) → no earnings class, NIS employee **0.00**, NIS employer **0.00**.
3. **Health Surcharge:** emoluments 866.99 > 469.99 → 8.25 × 4 Mondays = **33.00**.
4. **PAYE:** annualized taxable = 866.99 × 12 = **10,403.88**; 70% NIS = 0.70 × 0.00 = 0.00; approved pension annual 0.00; combined before cap 0.00 → allowed 0.00. Chargeable = max(0, 10,403.88 − 90,000.00 − 0.00) = **0.00**. Annual tax = 25% × 0.00 = 0.00; monthly = 0.00 ÷ 12 = **0.00**.
5. **Net pay** = 866.99 − 0.00 (NIS) − 33.00 (HS) − 0.00 (PAYE) = **833.99**.
6. **Employer total cost** = 866.99 gross + 0.00 employer NIS = **866.99**.

- Class I begins at monthly earnings of **TT$867.00** (weekly TT$200.00). Below it there is no NIS contribution; there is no Class 0.
- Health Surcharge still applies under the IRD operational rule because TT$866.99 > TT$469.99 (see **HS-1** in §5 for the contrary reading of Health Surcharge Act s.3(1)(a), under which HS would be 0.00 and net 866.99).

### T02 — NIS Class I lower boundary ($867.00)
*Focus: Inclusive lower edge of Class I.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 867.00

1. **Gross pay** = 867.00 salary = **867.00**. Taxable gross = **867.00**; NIS-insurable earnings = **867.00**; HS emoluments = **867.00**.
2. **NIS:** monthly earnings 867.00 → **Class I** (weekly: employee 14.60, employer 29.20, Class Z 2.20). Employee 14.60 × 4 = **58.40**; employer 29.20 × 4 = **116.80**.
3. **Health Surcharge:** emoluments 867.00 > 469.99 → 8.25 × 4 Mondays = **33.00**.
4. **PAYE:** annualized taxable = 867.00 × 12 = **10,404.00**; annual NIS base 759.20 → 70% NIS = 531.44; approved pension annual 0.00; combined before cap 531.44 → allowed 531.44. Chargeable = max(0, 10,404.00 − 90,000.00 − 531.44) = **0.00**. Annual tax = 25% × 0.00 = 0.00; monthly = 0.00 ÷ 12 = **0.00**.
5. **Net pay** = 867.00 − 58.40 (NIS) − 33.00 (HS) − 0.00 (PAYE) = **775.60**.
6. **Employer total cost** = 867.00 gross + 116.80 employer NIS = **983.80**.

- Inclusive lower edge: 14.60 × 4 = 58.40 employee; 29.20 × 4 = 116.80 employer.
- PAYE is nil because annualized taxable income (10,404.00) is far below the 90,000.00 personal allowance.

### T03 — NIS Class I upper boundary ($1,472.99)
*Focus: Inclusive upper edge of Class I.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 1,472.99

1. **Gross pay** = 1,472.99 salary = **1,472.99**. Taxable gross = **1,472.99**; NIS-insurable earnings = **1,472.99**; HS emoluments = **1,472.99**.
2. **NIS:** monthly earnings 1,472.99 → **Class I** (weekly: employee 14.60, employer 29.20, Class Z 2.20). Employee 14.60 × 4 = **58.40**; employer 29.20 × 4 = **116.80**.
3. **Health Surcharge:** emoluments 1,472.99 > 469.99 → 8.25 × 4 Mondays = **33.00**.
4. **PAYE:** annualized taxable = 1,472.99 × 12 = **17,675.88**; annual NIS base 759.20 → 70% NIS = 531.44; approved pension annual 0.00; combined before cap 531.44 → allowed 531.44. Chargeable = max(0, 17,675.88 − 90,000.00 − 531.44) = **0.00**. Annual tax = 25% × 0.00 = 0.00; monthly = 0.00 ÷ 12 = **0.00**.
5. **Net pay** = 1,472.99 − 58.40 (NIS) − 33.00 (HS) − 0.00 (PAYE) = **1,381.59**.
6. **Employer total cost** = 1,472.99 gross + 116.80 employer NIS = **1,589.79**.

- TT$1,472.99 stays in Class I. The next cent moves to Class II (T04).

### T04 — NIS Class II lower boundary ($1,473.00) — exclusive edge
*Focus: Exclusive edge: one cent into Class II.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 1,473.00

1. **Gross pay** = 1,473.00 salary = **1,473.00**. Taxable gross = **1,473.00**; NIS-insurable earnings = **1,473.00**; HS emoluments = **1,473.00**.
2. **NIS:** monthly earnings 1,473.00 → **Class II** (weekly: employee 21.30, employer 42.60, Class Z 3.20). Employee 21.30 × 4 = **85.20**; employer 42.60 × 4 = **170.40**.
3. **Health Surcharge:** emoluments 1,473.00 > 469.99 → 8.25 × 4 Mondays = **33.00**.
4. **PAYE:** annualized taxable = 1,473.00 × 12 = **17,676.00**; annual NIS base 1,107.60 → 70% NIS = 775.32; approved pension annual 0.00; combined before cap 775.32 → allowed 775.32. Chargeable = max(0, 17,676.00 − 90,000.00 − 775.32) = **0.00**. Annual tax = 25% × 0.00 = 0.00; monthly = 0.00 ÷ 12 = **0.00**.
5. **Net pay** = 1,473.00 − 85.20 (NIS) − 33.00 (HS) − 0.00 (PAYE) = **1,354.80**.
6. **Employer total cost** = 1,473.00 gross + 170.40 employer NIS = **1,643.40**.

- Exclusive edge: TT$1,473.00 is Class II. Weekly employee 21.30 vs 14.60 in Class I (+26.80 per 4-Monday month); employer 42.60 vs 29.20 (+53.60).

### T05 — NIS Class VI lower boundary ($4,030.00)
*Focus: Lower edge of Class VI.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 4,030.00

1. **Gross pay** = 4,030.00 salary = **4,030.00**. Taxable gross = **4,030.00**; NIS-insurable earnings = **4,030.00**; HS emoluments = **4,030.00**.
2. **NIS:** monthly earnings 4,030.00 → **Class VI** (weekly: employee 55.40, employer 110.80, Class Z 8.32). Employee 55.40 × 4 = **221.60**; employer 110.80 × 4 = **443.20**.
3. **Health Surcharge:** emoluments 4,030.00 > 469.99 → 8.25 × 4 Mondays = **33.00**.
4. **PAYE:** annualized taxable = 4,030.00 × 12 = **48,360.00**; annual NIS base 2,880.80 → 70% NIS = 2,016.56; approved pension annual 0.00; combined before cap 2,016.56 → allowed 2,016.56. Chargeable = max(0, 48,360.00 − 90,000.00 − 2,016.56) = **0.00**. Annual tax = 25% × 0.00 = 0.00; monthly = 0.00 ÷ 12 = **0.00**.
5. **Net pay** = 4,030.00 − 221.60 (NIS) − 33.00 (HS) − 0.00 (PAYE) = **3,775.40**.
6. **Employer total cost** = 4,030.00 gross + 443.20 employer NIS = **4,473.20**.

- Class VI weekly: employee 55.40, employer 110.80, Class Z 8.32.

### T06 — NIS Class VI upper boundary ($4,852.99) in a 5-Monday month
*Focus: Upper edge of Class VI in a 5-Monday month.*

**Period:** March 2026 · 5 Mondays: 2, 9, 16, 23, 30 · **DOB:** 1994-06-15 (age 31) · **Salary:** 4,852.99

1. **Gross pay** = 4,852.99 salary = **4,852.99**. Taxable gross = **4,852.99**; NIS-insurable earnings = **4,852.99**; HS emoluments = **4,852.99**.
2. **NIS:** monthly earnings 4,852.99 → **Class VI** (weekly: employee 55.40, employer 110.80, Class Z 8.32). Employee 55.40 × 5 = **277.00**; employer 110.80 × 5 = **554.00**.
3. **Health Surcharge:** emoluments 4,852.99 > 469.99 → 8.25 × 5 Mondays = **41.25**.
4. **PAYE:** annualized taxable = 4,852.99 × 12 = **58,235.88**; annual NIS base 2,880.80 → 70% NIS = 2,016.56; approved pension annual 0.00; combined before cap 2,016.56 → allowed 2,016.56. Chargeable = max(0, 58,235.88 − 90,000.00 − 2,016.56) = **0.00**. Annual tax = 25% × 0.00 = 0.00; monthly = 0.00 ÷ 12 = **0.00**.
5. **Net pay** = 4,852.99 − 277.00 (NIS) − 41.25 (HS) − 0.00 (PAYE) = **4,534.74**.
6. **Employer total cost** = 4,852.99 gross + 554.00 employer NIS = **5,406.99**.

- TT$4,852.99 remains Class VI. Five Mondays multiply the weekly amounts by 5: NIS 277.00 / 554.00 and HS 41.25.

### T07 — NIS Class VIII lower boundary ($5,633.00) in a 5-Monday month
*Focus: Lower edge of Class VIII in a 5-Monday month.*

**Period:** March 2026 · 5 Mondays: 2, 9, 16, 23, 30 · **DOB:** 1994-06-15 (age 31) · **Salary:** 5,633.00

1. **Gross pay** = 5,633.00 salary = **5,633.00**. Taxable gross = **5,633.00**; NIS-insurable earnings = **5,633.00**; HS emoluments = **5,633.00**.
2. **NIS:** monthly earnings 5,633.00 → **Class VIII** (weekly: employee 75.30, employer 150.60, Class Z 11.30). Employee 75.30 × 5 = **376.50**; employer 150.60 × 5 = **753.00**.
3. **Health Surcharge:** emoluments 5,633.00 > 469.99 → 8.25 × 5 Mondays = **41.25**.
4. **PAYE:** annualized taxable = 5,633.00 × 12 = **67,596.00**; annual NIS base 3,915.60 → 70% NIS = 2,740.92; approved pension annual 0.00; combined before cap 2,740.92 → allowed 2,740.92. Chargeable = max(0, 67,596.00 − 90,000.00 − 2,740.92) = **0.00**. Annual tax = 25% × 0.00 = 0.00; monthly = 0.00 ÷ 12 = **0.00**.
5. **Net pay** = 5,633.00 − 376.50 (NIS) − 41.25 (HS) − 0.00 (PAYE) = **5,215.25**.
6. **Employer total cost** = 5,633.00 gross + 753.00 employer NIS = **6,386.00**.

- Class VIII (5,633–6,456.99): 75.30 / 150.60 weekly → over 5 Mondays 376.50 / 753.00.
- T08 is the same class in a 4-Monday month at the upper edge.

### T08 — NIS Class VIII upper boundary ($6,456.99)
*Focus: Upper edge of Class VIII in a 4-Monday month.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 6,456.99

1. **Gross pay** = 6,456.99 salary = **6,456.99**. Taxable gross = **6,456.99**; NIS-insurable earnings = **6,456.99**; HS emoluments = **6,456.99**.
2. **NIS:** monthly earnings 6,456.99 → **Class VIII** (weekly: employee 75.30, employer 150.60, Class Z 11.30). Employee 75.30 × 4 = **301.20**; employer 150.60 × 4 = **602.40**.
3. **Health Surcharge:** emoluments 6,456.99 > 469.99 → 8.25 × 4 Mondays = **33.00**.
4. **PAYE:** annualized taxable = 6,456.99 × 12 = **77,483.88**; annual NIS base 3,915.60 → 70% NIS = 2,740.92; approved pension annual 0.00; combined before cap 2,740.92 → allowed 2,740.92. Chargeable = max(0, 77,483.88 − 90,000.00 − 2,740.92) = **0.00**. Annual tax = 25% × 0.00 = 0.00; monthly = 0.00 ÷ 12 = **0.00**.
5. **Net pay** = 6,456.99 − 301.20 (NIS) − 33.00 (HS) − 0.00 (PAYE) = **6,122.79**.
6. **Employer total cost** = 6,456.99 gross + 602.40 employer NIS = **7,059.39**.

- Same weekly amounts as T07 but 4 Mondays: NIS 301.20 / 602.40 and HS 33.00. One cent more (6,457.00) would move to Class IX (86.40 / 172.80 weekly).

### T09 — NIS Class XII lower boundary ($9,273.00) in a 5-Monday month
*Focus: Lower edge of Class XII in a 5-Monday month; first case with PAYE > 0.*

**Period:** March 2026 · 5 Mondays: 2, 9, 16, 23, 30 · **DOB:** 1994-06-15 (age 31) · **Salary:** 9,273.00

1. **Gross pay** = 9,273.00 salary = **9,273.00**. Taxable gross = **9,273.00**; NIS-insurable earnings = **9,273.00**; HS emoluments = **9,273.00**.
2. **NIS:** monthly earnings 9,273.00 → **Class XII** (weekly: employee 122.00, employer 244.00, Class Z 18.30). Employee 122.00 × 5 = **610.00**; employer 244.00 × 5 = **1,220.00**.
3. **Health Surcharge:** emoluments 9,273.00 > 469.99 → 8.25 × 5 Mondays = **41.25**.
4. **PAYE:** annualized taxable = 9,273.00 × 12 = **111,276.00**; annual NIS base 6,344.00 → 70% NIS = 4,440.80; approved pension annual 0.00; combined before cap 4,440.80 → allowed 4,440.80. Chargeable = max(0, 111,276.00 − 90,000.00 − 4,440.80) = **16,835.20**. Annual tax = 25% × 16,835.20 = 4,208.80; monthly = 4,208.80 ÷ 12 = **350.73**.
5. **Net pay** = 9,273.00 − 610.00 (NIS) − 41.25 (HS) − 350.73 (PAYE) = **8,271.02**.
6. **Employer total cost** = 9,273.00 gross + 1,220.00 employer NIS = **10,493.00**.

- 5 Mondays (2, 9, 16, 23, 30 March): NIS 610.00 / 1,220.00, HS 41.25.
- Annualized taxable 111,276.00; 70% NIS 4,440.80; chargeable 16,835.20; annual tax 4,208.80 → monthly 350.7333… → **350.73** (half-up).

### T10 — NIS Class XV upper boundary ($13,599.99)
*Focus: Upper edge of Class XV, one cent below Class XVI.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 13,599.99

1. **Gross pay** = 13,599.99 salary = **13,599.99**. Taxable gross = **13,599.99**; NIS-insurable earnings = **13,599.99**; HS emoluments = **13,599.99**.
2. **NIS:** monthly earnings 13,599.99 → **Class XV** (weekly: employee 163.60, employer 327.20, Class Z 24.55). Employee 163.60 × 4 = **654.40**; employer 327.20 × 4 = **1,308.80**.
3. **Health Surcharge:** emoluments 13,599.99 > 469.99 → 8.25 × 4 Mondays = **33.00**.
4. **PAYE:** annualized taxable = 13,599.99 × 12 = **163,199.88**; annual NIS base 8,507.20 → 70% NIS = 5,955.04; approved pension annual 0.00; combined before cap 5,955.04 → allowed 5,955.04. Chargeable = max(0, 163,199.88 − 90,000.00 − 5,955.04) = **67,244.84**. Annual tax = 25% × 67,244.84 = 16,811.21; monthly = 16,811.21 ÷ 12 = **1,400.93**.
5. **Net pay** = 13,599.99 − 654.40 (NIS) − 33.00 (HS) − 1,400.93 (PAYE) = **11,511.66**.
6. **Employer total cost** = 13,599.99 gross + 1,308.80 employer NIS = **14,908.79**.

- Upper edge of Class XV. Annualized taxable 163,199.88; 70% NIS 5,955.04; chargeable 67,244.84; PAYE annual 16,811.21 → monthly 1,400.9342… → **1,400.93**.
- The next cent (13,600.00) is Class XVI (T11).

### T11 — NIS Class XVI lower boundary ($13,600.00) in a 5-Monday month
*Focus: Lower edge of Class XVI (top class) in a 5-Monday month.*

**Period:** March 2026 · 5 Mondays: 2, 9, 16, 23, 30 · **DOB:** 1994-06-15 (age 31) · **Salary:** 13,600.00

1. **Gross pay** = 13,600.00 salary = **13,600.00**. Taxable gross = **13,600.00**; NIS-insurable earnings = **13,600.00**; HS emoluments = **13,600.00**.
2. **NIS:** monthly earnings 13,600.00 → **Class XVI** (weekly: employee 169.50, employer 339.00, Class Z 25.43). Employee 169.50 × 5 = **847.50**; employer 339.00 × 5 = **1,695.00**.
3. **Health Surcharge:** emoluments 13,600.00 > 469.99 → 8.25 × 5 Mondays = **41.25**.
4. **PAYE:** annualized taxable = 13,600.00 × 12 = **163,200.00**; annual NIS base 8,814.00 → 70% NIS = 6,169.80; approved pension annual 0.00; combined before cap 6,169.80 → allowed 6,169.80. Chargeable = max(0, 163,200.00 − 90,000.00 − 6,169.80) = **67,030.20**. Annual tax = 25% × 67,030.20 = 16,757.55; monthly = 16,757.55 ÷ 12 = **1,396.46**.
5. **Net pay** = 13,600.00 − 847.50 (NIS) − 41.25 (HS) − 1,396.46 (PAYE) = **11,314.79**.
6. **Employer total cost** = 13,600.00 gross + 1,695.00 employer NIS = **15,295.00**.

- Weekly amounts jump from Class XV (163.60 / 327.20) to Class XVI (169.50 / 339.00). Over 5 Mondays: 847.50 / 1,695.00; HS 41.25.
- Above the Class XVI floor, extra earnings attract no extra NIS.

### T12 — Class XVI ceiling — earnings above cap ($25,000.00)
*Focus: Class XVI ceiling: extra salary above TT$13,600 attracts no extra NIS.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 25,000.00

1. **Gross pay** = 25,000.00 salary = **25,000.00**. Taxable gross = **25,000.00**; NIS-insurable earnings = **25,000.00**; HS emoluments = **25,000.00**.
2. **NIS:** monthly earnings 25,000.00 → **Class XVI** (weekly: employee 169.50, employer 339.00, Class Z 25.43). Employee 169.50 × 4 = **678.00**; employer 339.00 × 4 = **1,356.00**.
3. **Health Surcharge:** emoluments 25,000.00 > 469.99 → 8.25 × 4 Mondays = **33.00**.
4. **PAYE:** annualized taxable = 25,000.00 × 12 = **300,000.00**; annual NIS base 8,814.00 → 70% NIS = 6,169.80; approved pension annual 0.00; combined before cap 6,169.80 → allowed 6,169.80. Chargeable = max(0, 300,000.00 − 90,000.00 − 6,169.80) = **203,830.20**. Annual tax = 25% × 203,830.20 = 50,957.55; monthly = 50,957.55 ÷ 12 = **4,246.46**.
5. **Net pay** = 25,000.00 − 678.00 (NIS) − 33.00 (HS) − 4,246.46 (PAYE) = **20,042.54**.
6. **Employer total cost** = 25,000.00 gross + 1,356.00 employer NIS = **26,356.00**.

- Salary 25,000.00 produces the same NIS as 13,600.00 (678.00 / 1,356.00 in a 4-Monday month).
- Only PAYE keeps rising: annualized taxable 300,000.00; 70% NIS 6,169.80; chargeable 203,830.20; PAYE 4,246.46/month.

### T13 — 4-Monday month — February 2026 ($10,000.00)
*Focus: 4-Monday month reference: February 2026.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 10,000.00

1. **Gross pay** = 10,000.00 salary = **10,000.00**. Taxable gross = **10,000.00**; NIS-insurable earnings = **10,000.00**; HS emoluments = **10,000.00**.
2. **NIS:** monthly earnings 10,000.00 → **Class XII** (weekly: employee 122.00, employer 244.00, Class Z 18.30). Employee 122.00 × 4 = **488.00**; employer 244.00 × 4 = **976.00**.
3. **Health Surcharge:** emoluments 10,000.00 > 469.99 → 8.25 × 4 Mondays = **33.00**.
4. **PAYE:** annualized taxable = 10,000.00 × 12 = **120,000.00**; annual NIS base 6,344.00 → 70% NIS = 4,440.80; approved pension annual 0.00; combined before cap 4,440.80 → allowed 4,440.80. Chargeable = max(0, 120,000.00 − 90,000.00 − 4,440.80) = **25,559.20**. Annual tax = 25% × 25,559.20 = 6,389.80; monthly = 6,389.80 ÷ 12 = **532.48**.
5. **Net pay** = 10,000.00 − 488.00 (NIS) − 33.00 (HS) − 532.48 (PAYE) = **8,946.52**.
6. **Employer total cost** = 10,000.00 gross + 976.00 employer NIS = **10,976.00**.

- February 2026 Mondays: **2, 9, 16, 23**. Monday 16 February is Carnival Monday (public holiday) and is **not** skipped — a contribution week is counted for every Monday.
- NIS 488.00 / 976.00; HS 33.00; net 8,946.52; employer cost 10,976.00.

### T14 — 5-Monday month — March 2026 ($10,000.00)
*Focus: 5-Monday month reference: March 2026.*

**Period:** March 2026 · 5 Mondays: 2, 9, 16, 23, 30 · **DOB:** 1994-06-15 (age 31) · **Salary:** 10,000.00

1. **Gross pay** = 10,000.00 salary = **10,000.00**. Taxable gross = **10,000.00**; NIS-insurable earnings = **10,000.00**; HS emoluments = **10,000.00**.
2. **NIS:** monthly earnings 10,000.00 → **Class XII** (weekly: employee 122.00, employer 244.00, Class Z 18.30). Employee 122.00 × 5 = **610.00**; employer 244.00 × 5 = **1,220.00**.
3. **Health Surcharge:** emoluments 10,000.00 > 469.99 → 8.25 × 5 Mondays = **41.25**.
4. **PAYE:** annualized taxable = 10,000.00 × 12 = **120,000.00**; annual NIS base 6,344.00 → 70% NIS = 4,440.80; approved pension annual 0.00; combined before cap 4,440.80 → allowed 4,440.80. Chargeable = max(0, 120,000.00 − 90,000.00 − 4,440.80) = **25,559.20**. Annual tax = 25% × 25,559.20 = 6,389.80; monthly = 6,389.80 ÷ 12 = **532.48**.
5. **Net pay** = 10,000.00 − 610.00 (NIS) − 41.25 (HS) − 532.48 (PAYE) = **8,816.27**.
6. **Employer total cost** = 10,000.00 gross + 1,220.00 employer NIS = **11,220.00**.

- March 2026 Mondays: **2, 9, 16, 23, 30**. Same salary and the **same** monthly PAYE (532.48 — PAYE is annualized and does not change with the Monday count) but NIS +122.00 employee / +244.00 employer and HS +8.25.
- Net is 130.25 lower than T13; employer cost is 244.00 higher.

### 4.2 Health Surcharge tiers, age exemptions and Class Z (T15–T22)

### T15 — Health Surcharge lower tier ($400.00/mo)
*Focus: Health Surcharge lower tier at TT$400.00/month.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 400.00

1. **Gross pay** = 400.00 salary = **400.00**. Taxable gross = **400.00**; NIS-insurable earnings = **400.00**; HS emoluments = **400.00**.
2. **NIS:** 400.00 is below the Class I floor (monthly 867.00 / weekly 200.00) → no earnings class, NIS employee **0.00**, NIS employer **0.00**.
3. **Health Surcharge:** emoluments 400.00 ≤ 469.99 → 4.80 × 4 Mondays = **19.20**.
4. **PAYE:** annualized taxable = 400.00 × 12 = **4,800.00**; 70% NIS = 0.70 × 0.00 = 0.00; approved pension annual 0.00; combined before cap 0.00 → allowed 0.00. Chargeable = max(0, 4,800.00 − 90,000.00 − 0.00) = **0.00**. Annual tax = 25% × 0.00 = 0.00; monthly = 0.00 ÷ 12 = **0.00**.
5. **Net pay** = 400.00 − 0.00 (NIS) − 19.20 (HS) − 0.00 (PAYE) = **380.80**.
6. **Employer total cost** = 400.00 gross + 0.00 employer NIS = **400.00**.

- TT$400.00 is below the NIS Class I floor (no NIS) and at or below TT$469.99, so HS = 4.80 × 4 = 19.20.
- Sensitivity: if HS were held to require NIS liability under the Act (§5 **HS-1**), HS would be 0.00 and net 400.00.

### T16 — Health Surcharge boundary $469.99 (does not exceed → lower tier)
*Focus: Health Surcharge boundary at TT$469.99 — lower tier applies.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 469.99

1. **Gross pay** = 469.99 salary = **469.99**. Taxable gross = **469.99**; NIS-insurable earnings = **469.99**; HS emoluments = **469.99**.
2. **NIS:** 469.99 is below the Class I floor (monthly 867.00 / weekly 200.00) → no earnings class, NIS employee **0.00**, NIS employer **0.00**.
3. **Health Surcharge:** emoluments 469.99 ≤ 469.99 → 4.80 × 4 Mondays = **19.20**.
4. **PAYE:** annualized taxable = 469.99 × 12 = **5,639.88**; 70% NIS = 0.70 × 0.00 = 0.00; approved pension annual 0.00; combined before cap 0.00 → allowed 0.00. Chargeable = max(0, 5,639.88 − 90,000.00 − 0.00) = **0.00**. Annual tax = 25% × 0.00 = 0.00; monthly = 0.00 ÷ 12 = **0.00**.
5. **Net pay** = 469.99 − 0.00 (NIS) − 19.20 (HS) − 0.00 (PAYE) = **450.79**.
6. **Employer total cost** = 469.99 gross + 0.00 employer NIS = **469.99**.

- The Act says “more than $469.99”. Exactly 469.99 does not exceed it → lower rate 4.80 × 4 = 19.20. NIS is nil.

### T17 — Health Surcharge boundary $470.00 (exceeds → higher tier)
*Focus: Health Surcharge boundary at TT$470.00 — higher tier applies.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 470.00

1. **Gross pay** = 470.00 salary = **470.00**. Taxable gross = **470.00**; NIS-insurable earnings = **470.00**; HS emoluments = **470.00**.
2. **NIS:** 470.00 is below the Class I floor (monthly 867.00 / weekly 200.00) → no earnings class, NIS employee **0.00**, NIS employer **0.00**.
3. **Health Surcharge:** emoluments 470.00 > 469.99 → 8.25 × 4 Mondays = **33.00**.
4. **PAYE:** annualized taxable = 470.00 × 12 = **5,640.00**; 70% NIS = 0.70 × 0.00 = 0.00; approved pension annual 0.00; combined before cap 0.00 → allowed 0.00. Chargeable = max(0, 5,640.00 − 90,000.00 − 0.00) = **0.00**. Annual tax = 25% × 0.00 = 0.00; monthly = 0.00 ÷ 12 = **0.00**.
5. **Net pay** = 470.00 − 0.00 (NIS) − 33.00 (HS) − 0.00 (PAYE) = **437.00**.
6. **Employer total cost** = 470.00 gross + 0.00 employer NIS = **470.00**.

- TT$470.00 exceeds 469.99 by one cent → higher rate 8.25 × 4 = 33.00. NIS is nil.
- One extra cent of salary costs 13.80 more in a 4-Monday month (3.45/week × 52 = 179.40/year).

### T18 — Age 15 — Health Surcharge exempt; NIS Class Z
*Focus: Age 15: Health Surcharge exempt; NIS Class Z (employer-only).*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 2010-08-10 (age 15) · **Salary:** 5,000.00

1. **Gross pay** = 5,000.00 salary = **5,000.00**. Taxable gross = **5,000.00**; NIS-insurable earnings = **5,000.00**; HS emoluments = **5,000.00**.
2. **NIS (Class Z):** monthly earnings 5,000.00 → earnings band Class VII; Class Z applies for every Monday. Employee weekly 0.00 × 4 = **0.00**; employer Class Z weekly 9.80 × 4 = **39.20**.
3. **Health Surcharge:** exempt for all Mondays (age under 16 or 60+) → **0.00** (threshold rate would be 8.25/week).
4. **PAYE:** annualized taxable = 5,000.00 × 12 = **60,000.00**; 70% NIS = 0.70 × 0.00 = 0.00; approved pension annual 0.00; combined before cap 0.00 → allowed 0.00. Chargeable = max(0, 60,000.00 − 90,000.00 − 0.00) = **0.00**. Annual tax = 25% × 0.00 = 0.00; monthly = 0.00 ÷ 12 = **0.00**.
5. **Net pay** = 5,000.00 − 0.00 (NIS) − 0.00 (HS) − 0.00 (PAYE) = **5,000.00**.
6. **Employer total cost** = 5,000.00 gross + 39.20 employer NIS = **5,039.20**.

- Under 16: HS is 0.00. NIBTT Class Z (employment injury coverage only) applies: employer pays Class Z weekly 9.80 × 4 = 39.20 (Class VII band), employee pays 0.00.
- PAYE is 0.00 (annualized 60,000.00 < 90,000.00 personal allowance).

### T19 — Turns 16 mid-month (15 Feb 2026) — HS/NIS split by Monday
*Focus: Turns 16 on 15 February 2026 (Sunday): contribution weeks split around the birthday.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 2010-02-15 (age 15 on 2 Feb → 16 on 23 Feb) · **Salary:** 5,000.00

1. **Gross pay** = 5,000.00 salary = **5,000.00**. Taxable gross = **5,000.00**; NIS-insurable earnings = **5,000.00**; HS emoluments = **5,000.00**.
2. **NIS (mixed Class Z + standard):** earnings band Class VII (weekly 65.30 employee / 130.60 employer; Class Z 9.80). 2 Class Z Monday(s) + 2 standard Monday(s). Employee = 2 × 65.30 = **130.60**; employer = 2 × 9.80 + 2 × 130.60 = 19.60 + 261.20 = **280.80**.
3. **Health Surcharge:** emoluments 5,000.00 > 469.99 → 8.25/week, but charged only for 2 Monday(s) → **16.50**.
4. **PAYE:** annualized taxable = 5,000.00 × 12 = **60,000.00**; annual NIS base 1,567.20 → 70% NIS = 1,097.04; approved pension annual 0.00; combined before cap 1,097.04 → allowed 1,097.04. Chargeable = max(0, 60,000.00 − 90,000.00 − 1,097.04) = **0.00**. Annual tax = 25% × 0.00 = 0.00; monthly = 0.00 ÷ 12 = **0.00**.
5. **Net pay** = 5,000.00 − 130.60 (NIS) − 16.50 (HS) − 0.00 (PAYE) = **4,852.90**.
6. **Employer total cost** = 5,000.00 gross + 280.80 employer NIS = **5,280.80**.

- Per-Monday age rule: Mondays 2 & 9 (age 15) → Class Z and HS exempt; Mondays 16 & 23 (age 16) → regular Class VII (65.30 / 130.60 weekly) and HS 8.25 each.
- NIS employee 2 × 65.30 = 130.60. NIS employer 2 × 9.80 + 2 × 130.60 = 19.60 + 261.20 = 280.80. HS 2 × 8.25 = 16.50. PAYE 0.00 (annualized taxable 60,000.00 < 90,000.00).
- Sensitivities — **age at month start** (whole month Class Z/exempt): NIS employee 0.00, employer 39.20, HS 0.00, net 5,000.00, employer cost 5,039.20. **Age at month end** (whole month regular): NIS employee 261.20, employer 522.40, HS 33.00, net 4,705.80, employer cost 5,522.40.

### T20 — Age 62 — Health Surcharge exempt; regular NIS
*Focus: Age 62: Health Surcharge exempt; NIS still regular (under 65, not on NIS retirement benefit).*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1963-07-20 (age 62) · **Salary:** 8,000.00

1. **Gross pay** = 8,000.00 salary = **8,000.00**. Taxable gross = **8,000.00**; NIS-insurable earnings = **8,000.00**; HS emoluments = **8,000.00**.
2. **NIS:** monthly earnings 8,000.00 → **Class X** (weekly: employee 97.70, employer 195.40, Class Z 14.66). Employee 97.70 × 4 = **390.80**; employer 195.40 × 4 = **781.60**.
3. **Health Surcharge:** exempt for all Mondays (age under 16 or 60+) → **0.00** (threshold rate would be 8.25/week).
4. **PAYE:** annualized taxable = 8,000.00 × 12 = **96,000.00**; annual NIS base 5,080.40 → 70% NIS = 3,556.28; approved pension annual 0.00; combined before cap 3,556.28 → allowed 3,556.28. Chargeable = max(0, 96,000.00 − 90,000.00 − 3,556.28) = **2,443.72**. Annual tax = 25% × 2,443.72 = 610.93; monthly = 610.93 ÷ 12 = **50.91**.
5. **Net pay** = 8,000.00 − 390.80 (NIS) − 0.00 (HS) − 50.91 (PAYE) = **7,558.29**.
6. **Employer total cost** = 8,000.00 gross + 781.60 employer NIS = **8,781.60**.

- Age 60+ → HS 0.00. NIS is still regular Class X (97.70 / 195.40 weekly) because Class Z at ages 60–64 applies only to a person in receipt of a retirement benefit who has returned to work; this employee is 62 and not on an NIS retirement benefit.
- PAYE 50.91/month (96,000.00 − 90,000.00 − 3,556.28 = 2,443.72 chargeable; 610.93/year).

### T21 — Turns 60 mid-month (10 Feb 2026) — HS charged only for earlier Mondays
*Focus: Turns 60 on 10 February 2026 (Tuesday): Health Surcharge only for Mondays before the birthday.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1966-02-10 (age 59 on 2 Feb → 60 on 23 Feb) · **Salary:** 8,000.00

1. **Gross pay** = 8,000.00 salary = **8,000.00**. Taxable gross = **8,000.00**; NIS-insurable earnings = **8,000.00**; HS emoluments = **8,000.00**.
2. **NIS:** monthly earnings 8,000.00 → **Class X** (weekly: employee 97.70, employer 195.40, Class Z 14.66). Employee 97.70 × 4 = **390.80**; employer 195.40 × 4 = **781.60**.
3. **Health Surcharge:** emoluments 8,000.00 > 469.99 → 8.25/week, but charged only for 2 Monday(s) → **16.50**.
4. **PAYE:** annualized taxable = 8,000.00 × 12 = **96,000.00**; annual NIS base 5,080.40 → 70% NIS = 3,556.28; approved pension annual 0.00; combined before cap 3,556.28 → allowed 3,556.28. Chargeable = max(0, 96,000.00 − 90,000.00 − 3,556.28) = **2,443.72**. Annual tax = 25% × 2,443.72 = 610.93; monthly = 610.93 ÷ 12 = **50.91**.
5. **Net pay** = 8,000.00 − 390.80 (NIS) − 16.50 (HS) − 50.91 (PAYE) = **7,541.79**.
6. **Employer total cost** = 8,000.00 gross + 781.60 employer NIS = **8,781.60**.

- Mondays 2 & 9 (age 59) → HS 8.25 each; Mondays 16 & 23 (age 60) → exempt. HS = 16.50.
- NIS is unaffected (still under 65). Net 7,541.79 vs 7,558.29 in T20 for the same salary with full HS exemption — the difference is exactly 16.50.

### T22 — Class Z age 66 — employer pays Class Z only, employee $0
*Focus: Age 66: Class Z only; employee NIS 0.00 and Health Surcharge 0.00.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1959-11-05 (age 66) · **Salary:** 9,500.00

1. **Gross pay** = 9,500.00 salary = **9,500.00**. Taxable gross = **9,500.00**; NIS-insurable earnings = **9,500.00**; HS emoluments = **9,500.00**.
2. **NIS (Class Z):** monthly earnings 9,500.00 → earnings band Class XII; Class Z applies for every Monday. Employee weekly 0.00 × 4 = **0.00**; employer Class Z weekly 18.30 × 4 = **73.20**.
3. **Health Surcharge:** exempt for all Mondays (age under 16 or 60+) → **0.00** (threshold rate would be 8.25/week).
4. **PAYE:** annualized taxable = 9,500.00 × 12 = **114,000.00**; 70% NIS = 0.70 × 0.00 = 0.00; approved pension annual 0.00; combined before cap 0.00 → allowed 0.00. Chargeable = max(0, 114,000.00 − 90,000.00 − 0.00) = **24,000.00**. Annual tax = 25% × 24,000.00 = 6,000.00; monthly = 6,000.00 ÷ 12 = **500.00**.
5. **Net pay** = 9,500.00 − 0.00 (NIS) − 0.00 (HS) − 500.00 (PAYE) = **9,000.00**.
6. **Employer total cost** = 9,500.00 gross + 73.20 employer NIS = **9,573.20**.

- Class XII band (9,500.00) → Class Z weekly 18.30 × 4 = 73.20 employer; employee 0.00. HS 0.00 (60+).
- PAYE: annualized 114,000.00 − 90,000.00 = 24,000.00 chargeable (employee NIS is 0.00, so the 70% deduction is 0.00) → 6,000.00/year → 500.00/month.
- For comparison, regular Class XII would be 488.00 employee + 976.00 employer in a 4-Monday month.

### 4.3 PAYE, allowances, cap and 2026 vs 2027 schedule (T23–T30)

### T23 — PAYE below threshold ($7,000.00/mo)
*Focus: PAYE nil below the effective threshold ($7,000.00/month).*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 7,000.00

1. **Gross pay** = 7,000.00 salary = **7,000.00**. Taxable gross = **7,000.00**; NIS-insurable earnings = **7,000.00**; HS emoluments = **7,000.00**.
2. **NIS:** monthly earnings 7,000.00 → **Class IX** (weekly: employee 86.40, employer 172.80, Class Z 12.96). Employee 86.40 × 4 = **345.60**; employer 172.80 × 4 = **691.20**.
3. **Health Surcharge:** emoluments 7,000.00 > 469.99 → 8.25 × 4 Mondays = **33.00**.
4. **PAYE:** annualized taxable = 7,000.00 × 12 = **84,000.00**; annual NIS base 4,492.80 → 70% NIS = 3,144.96; approved pension annual 0.00; combined before cap 3,144.96 → allowed 3,144.96. Chargeable = max(0, 84,000.00 − 90,000.00 − 3,144.96) = **0.00**. Annual tax = 25% × 0.00 = 0.00; monthly = 0.00 ÷ 12 = **0.00**.
5. **Net pay** = 7,000.00 − 345.60 (NIS) − 33.00 (HS) − 0.00 (PAYE) = **6,621.40**.
6. **Employer total cost** = 7,000.00 gross + 691.20 employer NIS = **7,691.20**.

- Annualized 84,000.00; 70% NIS 3,144.96; chargeable = max(0, 84,000.00 − 90,000.00 − 3,144.96) = 0.00 → PAYE 0.00.
- For this Class IX employee the effective PAYE threshold is 93,144.96 annualized, i.e. 7,762.08/month — not 7,500.00.

### T24 — PAYE just above threshold ($8,500.00/mo) — 70% NIS effect
*Focus: PAYE just above threshold ($8,500.00/month): the 70% NIS deduction at work.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 8,500.00

1. **Gross pay** = 8,500.00 salary = **8,500.00**. Taxable gross = **8,500.00**; NIS-insurable earnings = **8,500.00**; HS emoluments = **8,500.00**.
2. **NIS:** monthly earnings 8,500.00 → **Class XI** (weekly: employee 109.40, employer 218.80, Class Z 16.42). Employee 109.40 × 4 = **437.60**; employer 218.80 × 4 = **875.20**.
3. **Health Surcharge:** emoluments 8,500.00 > 469.99 → 8.25 × 4 Mondays = **33.00**.
4. **PAYE:** annualized taxable = 8,500.00 × 12 = **102,000.00**; annual NIS base 5,688.80 → 70% NIS = 3,982.16; approved pension annual 0.00; combined before cap 3,982.16 → allowed 3,982.16. Chargeable = max(0, 102,000.00 − 90,000.00 − 3,982.16) = **8,017.84**. Annual tax = 25% × 8,017.84 = 2,004.46; monthly = 2,004.46 ÷ 12 = **167.04**.
5. **Net pay** = 8,500.00 − 437.60 (NIS) − 33.00 (HS) − 167.04 (PAYE) = **7,862.36**.
6. **Employer total cost** = 8,500.00 gross + 875.20 employer NIS = **9,375.20**.

- Annualized 102,000.00; 70% NIS = 0.70 × (109.40 × 52 = 5,688.80) = 3,982.16; chargeable = 102,000.00 − 90,000.00 − 3,982.16 = 8,017.84; tax = 2,004.46/year → 167.0383… → **167.04/month**.
- Without the 70% NIS deduction: chargeable 12,000.00, tax 3,000.00/year = 250.00/month. Omitting it over-deducts **82.96/month** (995.52/year).

### T25 — PAYE mid earner — taxable + non-taxable allowances
*Focus: Mid earner with taxable and non-taxable allowances.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 12,000.00 · **taxable allowances:** 1,500.00 · **non-taxable allowances:** 1,500.00

1. **Gross pay** = 12,000.00 salary + 1,500.00 taxable allowances + 1,500.00 non-taxable allowances = **15,000.00**. Taxable gross = **13,500.00**; NIS-insurable earnings = **13,500.00**; HS emoluments = **15,000.00**.
2. **NIS:** monthly earnings 13,500.00 → **Class XV** (weekly: employee 163.60, employer 327.20, Class Z 24.55). Employee 163.60 × 4 = **654.40**; employer 327.20 × 4 = **1,308.80**.
3. **Health Surcharge:** emoluments 15,000.00 > 469.99 → 8.25 × 4 Mondays = **33.00**.
4. **PAYE:** annualized taxable = 13,500.00 × 12 = **162,000.00**; annual NIS base 8,507.20 → 70% NIS = 5,955.04; approved pension annual 0.00; combined before cap 5,955.04 → allowed 5,955.04. Chargeable = max(0, 162,000.00 − 90,000.00 − 5,955.04) = **66,044.96**. Annual tax = 25% × 66,044.96 = 16,511.24; monthly = 16,511.24 ÷ 12 = **1,375.94**.
5. **Net pay** = 15,000.00 − 654.40 (NIS) − 33.00 (HS) − 1,375.94 (PAYE) = **12,936.66**.
6. **Employer total cost** = 15,000.00 gross + 1,308.80 employer NIS = **16,308.80**.

- Base 12,000.00 + taxable acting allowance 1,500.00 + non-taxable travelling reimbursement 1,500.00 → cash gross 15,000.00.
- Assumptions: taxable allowance is NIS-insurable and in HS emoluments; the non-taxable reimbursement is excluded from NIS-insurable earnings but is included in cash emoluments for the HS threshold (higher tier either way). NIS-insurable 13,500.00 → **Class XV** (weekly 163.60 / 327.20), not Class XVI. PAYE base = taxable 13,500.00 × 12 = 162,000.00.
- Sensitivity: if the non-taxable allowance were also NIS-insurable, insurable earnings would be 15,000.00 and the class would be XVI: NIS 678.00 / 1,356.00; 70% NIS 6,169.80; chargeable 65,830.20; PAYE 1,371.46; net 12,917.54; employer cost 16,356.00.

### T26 — PAYE high earner ($110,000.00/mo) — 30% top bracket
*Focus: High earner: 30% top bracket on chargeable income over TT$1,000,000.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 110,000.00

1. **Gross pay** = 110,000.00 salary = **110,000.00**. Taxable gross = **110,000.00**; NIS-insurable earnings = **110,000.00**; HS emoluments = **110,000.00**.
2. **NIS:** monthly earnings 110,000.00 → **Class XVI** (weekly: employee 169.50, employer 339.00, Class Z 25.43). Employee 169.50 × 4 = **678.00**; employer 339.00 × 4 = **1,356.00**.
3. **Health Surcharge:** emoluments 110,000.00 > 469.99 → 8.25 × 4 Mondays = **33.00**.
4. **PAYE:** annualized taxable = 110,000.00 × 12 = **1,320,000.00**; annual NIS base 8,814.00 → 70% NIS = 6,169.80; approved pension annual 0.00; combined before cap 6,169.80 → allowed 6,169.80. Chargeable = max(0, 1,320,000.00 − 90,000.00 − 6,169.80) = **1,223,830.20**. Annual tax = 25% × 1,000,000.00 + 30% × 223,830.20 = 317,149.06; monthly = 317,149.06 ÷ 12 = **26,429.09**.
5. **Net pay** = 110,000.00 − 678.00 (NIS) − 33.00 (HS) − 26,429.09 (PAYE) = **82,859.91**.
6. **Employer total cost** = 110,000.00 gross + 1,356.00 employer NIS = **111,356.00**.

- Annualized 1,320,000.00; 70% NIS 6,169.80; chargeable 1,223,830.20.
- Tax = 25% × 1,000,000.00 + 30% × 223,830.20 = 250,000.00 + 67,149.06 = 317,149.06/year → 26,429.0883… → **26,429.09/month**.
- Without the 70% NIS deduction: chargeable 1,230,000.00, annual tax 319,000.00, 26,583.33/month (+154.24).

### T27 — Combined NIS 70% + pension hits $60,000 cap
*Focus: Combined approved pension + 70% NIS exceeds the TT$60,000 annual cap.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 20,000.00 · **pre-tax approved pension:** 5,000.00

1. **Gross pay** = 20,000.00 salary = **20,000.00**. Taxable gross = **20,000.00**; NIS-insurable earnings = **20,000.00**; HS emoluments = **20,000.00**.
2. **NIS:** monthly earnings 20,000.00 → **Class XVI** (weekly: employee 169.50, employer 339.00, Class Z 25.43). Employee 169.50 × 4 = **678.00**; employer 339.00 × 4 = **1,356.00**.
3. **Health Surcharge:** emoluments 20,000.00 > 469.99 → 8.25 × 4 Mondays = **33.00**.
4. **PAYE:** annualized taxable = 20,000.00 × 12 = **240,000.00**; annual NIS base 8,814.00 → 70% NIS = 6,169.80; approved pension annual 60,000.00; combined before cap 66,169.80 → allowed 60,000.00. Chargeable = max(0, 240,000.00 − 90,000.00 − 60,000.00) = **90,000.00**. Annual tax = 25% × 90,000.00 = 22,500.00; monthly = 22,500.00 ÷ 12 = **1,875.00**.
5. **Net pay** = 20,000.00 − 678.00 (NIS) − 33.00 (HS) − 1,875.00 (PAYE) − 5,000.00 (pre-tax pension) = **12,414.00**.
6. **Employer total cost** = 20,000.00 gross + 1,356.00 employer NIS = **21,356.00**.

- 70% of annual NIS = 0.70 × (169.50 × 52 = 8,814.00) = 6,169.80. Approved pension = 5,000.00 × 12 = 60,000.00. Raw combined = 66,169.80 → allowed = min(60,000.00, 66,169.80) = **60,000.00**.
- Chargeable = 240,000.00 − 90,000.00 − 60,000.00 = 90,000.00; PAYE = 22,500.00/year = **1,875.00/month**.
- Without the cap: deduction 66,169.80 → chargeable 83,830.20 → PAYE 1,746.46/month. The cap adds 128.54/month (1,542.48/year) of tax.

### T28 — 2026 NIS schedule (16.2%) — $11,000.00 in Feb 2026
*Focus: 2026 NIS schedule (16.2% total): TT$11,000.00 in February 2026.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 11,000.00

1. **Gross pay** = 11,000.00 salary = **11,000.00**. Taxable gross = **11,000.00**; NIS-insurable earnings = **11,000.00**; HS emoluments = **11,000.00**.
2. **NIS:** monthly earnings 11,000.00 → **Class XIII** (weekly: employee 135.30, employer 270.60, Class Z 20.30). Employee 135.30 × 4 = **541.20**; employer 270.60 × 4 = **1,082.40**.
3. **Health Surcharge:** emoluments 11,000.00 > 469.99 → 8.25 × 4 Mondays = **33.00**.
4. **PAYE:** annualized taxable = 11,000.00 × 12 = **132,000.00**; annual NIS base 7,035.60 → 70% NIS = 4,924.92; approved pension annual 0.00; combined before cap 4,924.92 → allowed 4,924.92. Chargeable = max(0, 132,000.00 − 90,000.00 − 4,924.92) = **37,075.08**. Annual tax = 25% × 37,075.08 = 9,268.77; monthly = 9,268.77 ÷ 12 = **772.40**.
5. **Net pay** = 11,000.00 − 541.20 (NIS) − 33.00 (HS) − 772.40 (PAYE) = **9,653.40**.
6. **Employer total cost** = 11,000.00 gross + 1,082.40 employer NIS = **12,082.40**.

- February 2026 (4 Mondays). Class XIII weekly 135.30 / 270.60 → 541.20 / 1,082.40.
- HS 33.00. 70% NIS = 0.70 × 7,035.60 = 4,924.92; chargeable 37,075.08; PAYE 772.40; net 9,653.40; employer cost 12,082.40.

### T29 — 2027 NIS schedule (19.2%) — same $11,000.00 in Feb 2027
*Focus: 2027 NIS schedule (19.2% total): same TT$11,000.00 in February 2027.*

**Period:** February 2027 · 4 Mondays: 1, 8, 15, 22 · **DOB:** 1994-06-15 (age 32) · **Salary:** 11,000.00

1. **Gross pay** = 11,000.00 salary = **11,000.00**. Taxable gross = **11,000.00**; NIS-insurable earnings = **11,000.00**; HS emoluments = **11,000.00**.
2. **NIS:** monthly earnings 11,000.00 → **Class XIII** (weekly: employee 160.30, employer 320.60, Class Z 24.05). Employee 160.30 × 4 = **641.20**; employer 320.60 × 4 = **1,282.40**.
3. **Health Surcharge:** emoluments 11,000.00 > 469.99 → 8.25 × 4 Mondays = **33.00**.
4. **PAYE:** annualized taxable = 11,000.00 × 12 = **132,000.00**; annual NIS base 8,335.60 → 70% NIS = 5,834.92; approved pension annual 0.00; combined before cap 5,834.92 → allowed 5,834.92. Chargeable = max(0, 132,000.00 − 90,000.00 − 5,834.92) = **36,165.08**. Annual tax = 25% × 36,165.08 = 9,041.27; monthly = 9,041.27 ÷ 12 = **753.44**.
5. **Net pay** = 11,000.00 − 641.20 (NIS) − 33.00 (HS) − 753.44 (PAYE) = **9,572.36**.
6. **Employer total cost** = 11,000.00 gross + 1,282.40 employer NIS = **12,282.40**.

- February 2027 Mondays: **1, 8, 15, 22** (4). Class XIII weekly 160.30 / 320.60 → 641.20 / 1,282.40. HS unchanged at 33.00.
- 70% NIS = 0.70 × 8,335.60 = 5,834.92; chargeable 36,165.08; PAYE 753.44; net 9,572.36; employer cost 12,282.40.
- Deltas vs T28: employee NIS +100.00, employer NIS +200.00, PAYE −18.96, net −81.04, employer cost +200.00. PAYE falls only because the larger NIS raises the 70% deduction.

### T30 — Custom pre-tax vs post-tax deductions
*Focus: Pre-tax approved pension vs post-tax credit-union deduction.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 12,000.00 · **pre-tax approved pension:** 1,500.00 · **post-tax deductions:** 800.00

1. **Gross pay** = 12,000.00 salary = **12,000.00**. Taxable gross = **12,000.00**; NIS-insurable earnings = **12,000.00**; HS emoluments = **12,000.00**.
2. **NIS:** monthly earnings 12,000.00 → **Class XIV** (weekly: employee 149.90, employer 299.80, Class Z 22.49). Employee 149.90 × 4 = **599.60**; employer 299.80 × 4 = **1,199.20**.
3. **Health Surcharge:** emoluments 12,000.00 > 469.99 → 8.25 × 4 Mondays = **33.00**.
4. **PAYE:** annualized taxable = 12,000.00 × 12 = **144,000.00**; annual NIS base 7,794.80 → 70% NIS = 5,456.36; approved pension annual 18,000.00; combined before cap 23,456.36 → allowed 23,456.36. Chargeable = max(0, 144,000.00 − 90,000.00 − 23,456.36) = **30,543.64**. Annual tax = 25% × 30,543.64 = 7,635.91; monthly = 7,635.91 ÷ 12 = **636.33**.
5. **Net pay** = 12,000.00 − 599.60 (NIS) − 33.00 (HS) − 636.33 (PAYE) − 1,500.00 (pre-tax pension) − 800.00 (post-tax) = **8,431.07**.
6. **Employer total cost** = 12,000.00 gross + 1,199.20 employer NIS = **13,199.20**.

- Approved pension 1,500.00/month → annual 18,000.00, inside the cap: 70% NIS 5,456.36 + 18,000.00 = 23,456.36 allowed.
- Chargeable = 144,000.00 − 90,000.00 − 23,456.36 = 30,543.64; PAYE = 636.3258… → 636.33/month. Post-tax credit union 800.00 affects only net, not taxable income.
- Net = 12,000.00 − 599.60 − 33.00 − 636.33 − 1,500.00 − 800.00 = **8,431.07**.
- If the 1,500.00 were wrongly treated as post-tax: chargeable 48,543.64, PAYE 1,011.33/month, net 8,056.07 (+375.00 tax).

### 4.4 Joiner, bonus/commission and unpaid leave (T31–T35)

### T31 — Mid-month joiner — starts Monday 16 Feb 2026
*Focus: Mid-month joiner starting Monday 16 February 2026.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 30,000.00 · **Start date:** 2026-02-16

1. **Gross pay** = 13,928.57 salary = **13,928.57**. Taxable gross = **13,928.57**; NIS-insurable earnings = **13,928.57**; HS emoluments = **13,928.57**.
2. **NIS:** monthly earnings 13,928.57 → **Class XVI** (weekly: employee 169.50, employer 339.00, Class Z 25.43). Employee 169.50 × 2 = **339.00**; employer 339.00 × 2 = **678.00**.
3. **Health Surcharge:** emoluments 13,928.57 > 469.99 → 8.25 × 2 Mondays = **16.50**.
4. **PAYE:** annualized taxable = 13,928.57 × 12 = **167,142.84**; annual NIS base 8,814.00 → 70% NIS = 6,169.80; approved pension annual 0.00; combined before cap 6,169.80 → allowed 6,169.80. Chargeable = max(0, 167,142.84 − 90,000.00 − 6,169.80) = **70,973.04**. Annual tax = 25% × 70,973.04 = 17,743.26; monthly = 17,743.26 ÷ 12 = **1,478.61**.
5. **Net pay** = 13,928.57 − 339.00 (NIS) − 16.50 (HS) − 1,478.61 (PAYE) = **12,094.46**.
6. **Employer total cost** = 13,928.57 gross + 678.00 employer NIS = **14,606.57**.

- Calendar-day proration: 13 paid days of 28 → salary = 30,000.00 × 13/28 = 13,928.5714… → **13,928.57**. Contribution Mondays on/after the start date: 16 & 23 February → **2 weeks**.
- NIS class: both the prorated 13,928.57 and the full salary 30,000.00 map to Class XVI, so the class is unambiguous. NIS employee 169.50 × 2 = 339.00; employer 339.00 × 2 = 678.00; HS 8.25 × 2 = 16.50.
- PAYE uses current-month annualization: 13,928.57 × 12 = 167,142.84; 70% NIS 6,169.80; chargeable 70,973.04; annual tax 17,743.26 → 1,478.61. Net = 13,928.57 − 339.00 − 16.50 − 1,478.61 = **12,094.46**; employer cost 14,606.57.
- Sensitivities — counting all 4 Mondays: NIS 678.00 / 1,356.00, HS 33.00, net 11,738.96, employer cost 15,284.57. Working-day proration (10 of 20 weekdays): gross 15,000.00, annualized 180,000.00, chargeable 83,830.20, PAYE 1,746.46, NIS 339.00 / 678.00, HS 16.50, net 12,898.04, employer cost 15,678.00. The 52-week NIS base (6,169.80) assumes full-year employment; a joiner's actual annual NIS is lower, which would raise PAYE.

### T32 — Bonus month — $9,000.00 salary + $9,000.00 bonus
*Focus: Bonus month: TT$9,000.00 salary + TT$9,000.00 one-off bonus.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 9,000.00 · **bonus:** 9,000.00

1. **Gross pay** = 9,000.00 salary + 9,000.00 bonus = **18,000.00**. Taxable gross = **18,000.00**; NIS-insurable earnings = **18,000.00**; HS emoluments = **18,000.00**.
2. **NIS:** monthly earnings 18,000.00 → **Class XVI** (weekly: employee 169.50, employer 339.00, Class Z 25.43). Employee 169.50 × 4 = **678.00**; employer 339.00 × 4 = **1,356.00**.
3. **Health Surcharge:** emoluments 18,000.00 > 469.99 → 8.25 × 4 Mondays = **33.00**.
4. **PAYE:** annualized taxable = 18,000.00 × 12 = **216,000.00**; annual NIS base 8,814.00 → 70% NIS = 6,169.80; approved pension annual 0.00; combined before cap 6,169.80 → allowed 6,169.80. Chargeable = max(0, 216,000.00 − 90,000.00 − 6,169.80) = **119,830.20**. Annual tax = 25% × 119,830.20 = 29,957.55; monthly = 29,957.55 ÷ 12 = **2,496.46**.
5. **Net pay** = 18,000.00 − 678.00 (NIS) − 33.00 (HS) − 2,496.46 (PAYE) = **14,792.54**.
6. **Employer total cost** = 18,000.00 gross + 1,356.00 employer NIS = **19,356.00**.

- Insurable earnings for the month = 9,000.00 + 9,000.00 = 18,000.00 → Class XVI (678.00 / 1,356.00); HS 33.00.
- Current-month annualization: 18,000.00 × 12 = 216,000.00; 70% NIS 6,169.80; chargeable 119,830.20; PAYE annual 29,957.55 → **2,496.46** withheld in the bonus month.
- Caution: if the bonus is genuinely one-off, true annual taxable pay is 117,000.00, not 216,000.00. Assuming 48 weeks at Class XI (109.40) and 4 weeks at Class XVI (169.50): annual NIS 5,929.20 → 70% 4,150.44 → chargeable 22,849.56 → annual tax 5,712.39 (≈476.03/month average). The simple method over-withholds by ≈2,020.43 in the bonus month; use a cumulative/YTD method for one-off bonuses. The fixture asserts the simple current-month method only.

### T33 — Commission month — $8,000.00 salary + $3,500.00 commission
*Focus: Commission month: TT$8,000.00 salary + TT$3,500.00 commission.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 8,000.00 · **commission:** 3,500.00

1. **Gross pay** = 8,000.00 salary + 3,500.00 commission = **11,500.00**. Taxable gross = **11,500.00**; NIS-insurable earnings = **11,500.00**; HS emoluments = **11,500.00**.
2. **NIS:** monthly earnings 11,500.00 → **Class XIV** (weekly: employee 149.90, employer 299.80, Class Z 22.49). Employee 149.90 × 4 = **599.60**; employer 299.80 × 4 = **1,199.20**.
3. **Health Surcharge:** emoluments 11,500.00 > 469.99 → 8.25 × 4 Mondays = **33.00**.
4. **PAYE:** annualized taxable = 11,500.00 × 12 = **138,000.00**; annual NIS base 7,794.80 → 70% NIS = 5,456.36; approved pension annual 0.00; combined before cap 5,456.36 → allowed 5,456.36. Chargeable = max(0, 138,000.00 − 90,000.00 − 5,456.36) = **42,543.64**. Annual tax = 25% × 42,543.64 = 10,635.91; monthly = 10,635.91 ÷ 12 = **886.33**.
5. **Net pay** = 11,500.00 − 599.60 (NIS) − 33.00 (HS) − 886.33 (PAYE) = **9,981.07**.
6. **Employer total cost** = 11,500.00 gross + 1,199.20 employer NIS = **12,699.20**.

- Gross/taxable/insurable 11,500.00 → Class XIV (weekly 149.90 / 299.80) → NIS 599.60 / 1,199.20; HS 33.00.
- Annualized 138,000.00; 70% NIS 5,456.36; chargeable 42,543.64; PAYE 886.33; net 9,981.07; employer cost 12,699.20.
- Same caveat as T32: if the commission is one-off, annualizing one month overstates annual pay. True annual pay 99,500.00; with 48 weeks Class X and 4 weeks Class XIV, annual NIS 5,289.20 → 70% 3,702.44 → chargeable 5,797.56 → annual tax 1,449.39 (≈120.78/month).

### T34 — Zero salary / full month unpaid leave
*Focus: Zero salary / full-month unpaid leave.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 0.00

1. **Gross pay** = 0.00 salary = **0.00**. Taxable gross = **0.00**; NIS-insurable earnings = **0.00**; HS emoluments = **0.00**.
2. **NIS:** 0.00 is below the Class I floor (monthly 867.00 / weekly 200.00) → no earnings class, NIS employee **0.00**, NIS employer **0.00**.
3. **Health Surcharge:** no emoluments → **0.00**.
4. **PAYE:** annualized taxable = 0.00 × 12 = **0.00**; 70% NIS = 0.70 × 0.00 = 0.00; approved pension annual 0.00; combined before cap 0.00 → allowed 0.00. Chargeable = max(0, 0.00 − 90,000.00 − 0.00) = **0.00**. Annual tax = 25% × 0.00 = 0.00; monthly = 0.00 ÷ 12 = **0.00**.
5. **Net pay** = 0.00 − 0.00 (NIS) − 0.00 (HS) − 0.00 (PAYE) = **0.00**.
6. **Employer total cost** = 0.00 gross + 0.00 employer NIS = **0.00**.

- No gross pay → no NIS, no Health Surcharge, no PAYE; net 0.00; employer cost 0.00; class NONE.
- `countedMondays` is empty because there are no emoluments. The app should still display the 4 calendar Mondays (2, 9, 16, 23) but 0 contribution weeks. Confirm treatment with NIBTT if zero-pay months recur (no earnings generally means no contribution credits).

### T35 — Partial unpaid leave — 10 unpaid days out of 28
*Focus: Partial unpaid leave (10 unpaid days of 28) changes pay and earnings class.*

**Period:** February 2026 · 4 Mondays: 2, 9, 16, 23 · **DOB:** 1994-06-15 (age 31) · **Salary:** 6,000.00 · **Unpaid days:** 10 of 28

1. **Gross pay** = 3,857.14 salary = **3,857.14**. Taxable gross = **3,857.14**; NIS-insurable earnings = **3,857.14**; HS emoluments = **3,857.14**.
2. **NIS:** monthly earnings 3,857.14 → **Class V** (weekly: employee 45.60, employer 91.20, Class Z 6.84). Employee 45.60 × 4 = **182.40**; employer 91.20 × 4 = **364.80**.
3. **Health Surcharge:** emoluments 3,857.14 > 469.99 → 8.25 × 4 Mondays = **33.00**.
4. **PAYE:** annualized taxable = 3,857.14 × 12 = **46,285.68**; annual NIS base 2,371.20 → 70% NIS = 1,659.84; approved pension annual 0.00; combined before cap 1,659.84 → allowed 1,659.84. Chargeable = max(0, 46,285.68 − 90,000.00 − 1,659.84) = **0.00**. Annual tax = 25% × 0.00 = 0.00; monthly = 0.00 ÷ 12 = **0.00**.
5. **Net pay** = 3,857.14 − 182.40 (NIS) − 33.00 (HS) − 0.00 (PAYE) = **3,641.74**.
6. **Employer total cost** = 3,857.14 gross + 364.80 employer NIS = **4,221.94**.

- Salary = 6,000.00 × 18/28 paid days = 3,857.142857… → **3,857.14**.
- Reduced monthly earnings 3,857.14 fall in **Class V** (3,293–4,029.99): 45.60 / 91.20 weekly × 4 = 182.40 / 364.80; HS 33.00 (still > 469.99).
- Annualized 46,285.68; 70% NIS 1,659.84; chargeable 0.00 → PAYE 0.00. Net 3,641.74; employer cost 4,221.94.
- Assumption: class is set from actual monthly insurable earnings and all 4 Mondays remain contribution weeks. If class is based on full contractual salary 6,000.00 (Class VIII): NIS 301.20 / 602.40, net 3,522.94, employer cost 4,459.54.

---

## 5. Sensitivity and ambiguity register

Everything below was found during verification. Where the law or IRD/NIBTT guidance does not prescribe a single monthly-payroll convention, the chosen rule is stated and a dollar sensitivity is given so the implementer can change policy knowingly.

| ID | Issue | Sources / finding | Rule used in this report | Alternative and dollar effect |
|---|---|---|---|---|
| **NIS-1** | Legal status of the 2026 and 2027 tables | NIBTT's 2026 PDF is headed “**Subject to all legislative approvals**”; its 2027 PDF is headed “Based on a contribution rate of 19.2%”. Legal Notice No. 487 of 2025 (31 Dec 2025) inserts 16.2% for 5 Jan 2026 → 3 Jan 2027 and 19.2% from 4 Jan 2027 into the voluntary-contribution table (reg. 10(12), (13)). NIBTT publishes both employed-person tables on its rates page; PwC (reviewed 2 Jun 2026) states 16.2% effective Jan 2026 and 19.2% from Jan 2027. | Use the published NIBTT tables exactly as printed. | If any class amount were altered before negative resolution, every NIS, PAYE and net figure changes. Re-verify against NIBTT before filing. Do **not** compute class amounts as a flat % of salary — the table is fixed per class. |
| **NIS-2** | Class Z at ages 60–64 | NIBTT rates page footnote: employer Class Z applies to a person “who has not yet attained the age of 16 years or who is in receipt of retirement pension or who has attained the age of 65 years”. The Employer's Guide is narrower: under 16; “age 60 to under 65 years and in receipt of Retirement Benefit and has subsequently returned to work”; 65+. | Class Z for under 16; for age 60–64 only when `inReceiptOfRetirementBenefit` is true; automatically at 65+. T20 (age 62) is not in receipt → regular Class X. | If the age-62 employee in T20 were a returned NIS pensioner: employer Class Z 14.66 × 4 = 58.64 (instead of 781.60), employee 0.00, HS 0.00, 70% NIS 0.00 → chargeable 6,000.00 → PAYE 125.00/month, net 7,875.00, employer cost 8,058.64. |
| **HS-1** | Health Surcharge for employees below the NIS floor | Health Surcharge Act s.3(1)(a) charges HS on employed persons “who pay or [are] liable to pay contribution under the National Insurance Act”; s.3(4)(a) sets 8.25 / 4.80 by the 469.99 monthly threshold. IRD's operational page says HS “MUST be deducted and remitted for all employees except” under 16, 60+, and pension-only. | Follow IRD's operational statement: HS applies to every employee unless exempt by age/pension, at 4.80 or 8.25 by threshold. Hence T01 (866.99) pays 33.00 HS despite no NIS. | If HS requires NIS liability, HS is 0.00 for T01, T15, T16, T17 (nets become 866.99, 400.00, 469.99, 470.00). Confirm in writing with IRD before relying on either reading for sub-867 payrolls. |
| **HS-2** | HS threshold boundary and pay frequency | Act s.3(4)(a): “more than $469.99” monthly or “more than $109.00” weekly. Strictly greater. Weekly vs monthly thresholds are not exact conversions (109 × 52 / 12 = 472.33), so pay frequency can flip the rate for annual pay between about 5,640 and 5,668. | Monthly-paid employees tested on monthly emoluments; exactly 469.99 → 4.80 (T16), 470.00 → 8.25 (T17). | One cent of salary at 469.99→470.00 costs 13.80 more in a 4-Monday month (179.40/year). Weekly-paid staff need the weekly threshold (out of scope of these fixtures). |
| **HS-3** | Which emoluments feed the HS threshold | “Emoluments” has the Income Tax Act s.100 meaning, so it is not limited to NIS-insurable earnings. | `healthEmoluments = gross cash emoluments` (including non-taxable cash allowances). T25: 15,000.00. | In T25 the result is the higher tier either way (13,500 > 469.99). Only matters at the 469.99 boundary. |
| **AGE-1** | Age exemption in a birthday month | Act s.3(2) exempts under 16 and 60+; IRD guidance says pay from the 16th birthday and stop at 60. No monthly payroll convention is prescribed. | Test age on **each Monday** (consistent with weekly contribution weeks). T19 split 2 Class Z + 2 regular Mondays, HS on 2 Mondays; T21 HS on 2 Mondays. | T19 whole-month under-16 (age at month start): NIS emp 0.00 / er 39.20, HS 0.00, net 5,000.00, employer cost 5,039.20. Whole-month 16 (age at month end): NIS 261.20 / 522.40, HS 33.00, net 4,705.80, employer cost 5,522.40. T21 full-month HS 33.00 → net 7,525.29; no HS → net 7,558.29. |
| **AGE-2** | Under-16 employee is not exempt from NIS | NIBTT Employer's Guide: Class Z applies “for employment injury coverage” to an employed person who has not attained 16. | Employer still pays Class Z for each Monday (T18: 9.80 × 4 = 39.20); employee pays 0. | Treating under-16 as “no NIS at all” understates employer cost by 39.20 in T18 (and similarly at other classes). |
| **JS-1** | Mid-month joiner: Mondays, class, proration, 70% NIS base | Employer's Guide: contributions are due “in respect of each week or part of a week that an employee works”; week runs Sunday midnight to Sunday midnight and “includes any part of a week”; monthly count uses Mondays. No rule found on which month's earnings set the class for a joiner. | Count Mondays on/after start date (T31 starts on a Monday: 16 & 23 Feb = 2). Class from the month's insurable earnings; T31 is Class XVI on either prorated (13,928.57) or contractual (30,000.00) basis. Prorate by calendar days (13/28). 70% NIS base = weekly × 52 (6,169.80). | (a) Start mid-week (e.g. Wed 18 Feb): count the Monday of that Sunday–Saturday week (16 Feb) even though it precedes the start date, because the week includes part of employment. (b) Contractual-salary class could differ below the cap: e.g. a TT$10,000 joiner starting 16 Feb has prorated 4,642.86 (Class VI) vs contractual 10,000 (Class XII) — decide policy. (c) Working-day proration for T31: gross 15,000.00, annualized 180,000.00, chargeable 83,830.20, PAYE 1,746.46, NIS 339.00 / 678.00, HS 16.50, net 12,898.04, employer cost 15,678.00. (d) Counting all 4 Mondays in T31: NIS 678.00 / 1,356.00, HS 33.00, net 11,738.96. (e) Actual first-year NIS for the joiner is lower than 52 weeks; using it would raise PAYE. |
| **PAYE-1** | Annualization basis for PAYE | IRD: annual tax liability ÷ number of pay periods; TD-1 supplies annual deductions. IRD does not prescribe a current-month × 12 method for irregular pay. | `annualizedTaxable = current month's taxable gross × 12`; this matches published 2026 calculators for steady salaries. | Current-month annualization over-withholds on one-off bonus/commission and understates a joiner's true annual pay. T32: 2,496.46 withheld vs ≈476.03/month average on true annual pay of 117,000.00 (≈2,020.43 over-withheld in the bonus month). T33: 886.33 vs ≈120.78/month (true annual pay 99,500.00). T31 annualizes a 13-day month (167,142.84) as if it repeated all year. **Recommendation:** keep current-month annualization for steady pay, add a cumulative YTD method (YTD actual + projected remaining months) for bonuses/commission/joiners/leavers before production use. |
| **PAYE-2** | Annual NIS figure for the 70% deduction | IRD TD-1 line 4(b) uses the employee's annual NIS contribution; Act s.31(1)(c): 70% of the annual contribution paid. | For steady full-month employees: weekly employee amount × 52. This keeps PAYE stable between 4- and 5-Monday months and equals the NIBTT annual total (2026/2027 both 52 Mondays). | If instead `month NIS × 12` were used, a 5-Monday month would raise the deduction and lower PAYE: T14 would have 610.00 × 12 = 7,320.00 → 70% = 5,124.00 → chargeable 24,876.00 → annual tax 6,219.00 → PAYE 518.25 (not 532.48). That creates a spurious PAYE “refund” every 5-Monday month; avoid. |
| **PAYE-3** | 60,000 cap scope | TD-1 (2023) line 4: total of lines 4(a)–(e) “Limited to $60,000” w.e.f. 01-01-2022. Only the employee's 70% NIS is deductible, not the employer's 2/3. | `combinedAllowed = min(60,000, 70% NIS + approved pension/annuity + other line-4 items)`; other TD-1 deductions (first home, tertiary, alimony) sit outside the cap. T27 raw 66,169.80 → allowed 60,000.00. | Without the cap T27 PAYE would be 1,746.46 instead of 1,875.00/month (−128.54; −1,542.48/year). At the 2026 ceiling NIS alone gives 6,169.80 (70% of 8,814.00) — never near 60,000; at 2027 ceiling 7,309.12 (70% of 10,441.60). |
| **PAYE-4** | Other TD-1 deductions and approval | TD-1 notes: claims for tertiary education, first home, alimony, approved deferred annuity/pension plans and tax credits require BIR approval; personal allowance + NIS + company group pension need no prior approval. | `otherTd1DeductionsAnnual` is an input but is 0.00 in all 35 cases; no tax credits modelled. | Adding e.g. a 30,000 first-time-home deduction lowers annual tax by 7,500 at the 25% margin (625.00/month); model as annual input, not monthly. |
| **RATE-1** | 2027 changes | Budget Statement 2027, Measure 11: pensioner personal allowance 90,000 → 102,000 from 1 Jan 2027 (proposed; Finance Act not yet passed at time of writing). PwC Budget Insights 2027: HS rates, 70% NIS, 60,000 cap, 72,000 tertiary, 30,000 first home unchanged. | T29 uses 2027 NIS table only; PAYE assumptions stay at 90,000 PA, 25%/30%, 70% NIS, 60,000 cap. HS unchanged at 33.00. | If the pensioner allowance is enacted, a pensioner aged 65+ with 102,000 of taxable income and 7,309.12 of 70% NIS deduction would have chargeable 0.00 instead of 2,690.88; do not apply to ordinary employees. |
| **MISC-1** | Non-residents, multiple employments, other income | TD-1A applies where an employee has two or more sources; non-resident rules differ. | Out of scope: resident individual, single employer, no other income. | Do not use this fixture for non-resident or second-job payrolls without separate rules. |
| **ROUND-1** | Rounding drift | Binary floating point cannot represent 0.10 exactly; repeated arithmetic can produce 350.72999999999996 vs 350.73. | Integer cents / Decimal, ROUND_HALF_UP; round at the explicitly listed steps in §2.3. | Assert exact cents in tests; never compare raw floats with `===` in the calculator. |

---

## 6. TypeScript test fixture (copy into vitest)

The fixture below is the single source of truth for the 35 cases. Input fields annotated “optional” default to `0` (or `null` for `startDate`, `false` for `inReceiptOfRetirementBenefit`). Every expected number is in TT dollars to two decimal places. The fixture asserts the **simple current-month annualization** method of §2; see PAYE-1 before switching to a cumulative method.

```ts
// research/09-calculation-test-matrix.fixture.ts
// Trinidad & Tobago payslip — 2026/2027 worked test cases (35).
// Rates verified 23 Dec 2026 against NIBTT 2026/2027 tables, IRD TD-1 (2023),
// Health Surcharge Act Chap. 75:05 and Income Tax Act Chap. 75:01.

export type NisBasis = 'NONE' | 'STANDARD' | 'CLASS_Z' | 'MIXED';

export type EarningsClass =
  | 'NONE' | 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI' | 'VII' | 'VIII'
  | 'IX' | 'X' | 'XI' | 'XII' | 'XIII' | 'XIV' | 'XV' | 'XVI';

export interface PayrollCaseInput {
  year: 2026 | 2027;
  month: number;                      // 1–12
  dateOfBirth: string;                // ISO yyyy-mm-dd; age tested on each Monday
  monthlySalary: number;
  taxableAllowances?: number;         // default 0 (taxable AND NIS-insurable)
  nonTaxableAllowances?: number;      // default 0 (excluded from taxable & NIS-insurable; in HS cash emoluments)
  bonus?: number;                     // default 0
  commission?: number;                // default 0
  unpaidDays?: number;                // default 0 (calendar-day proration)
  startDate?: string;                 // ISO yyyy-mm-dd; mid-month joiner
  preTaxDeductionsMonthly?: number;   // default 0; approved pension/retirement (TD-1 line 4), inside $60,000 cap
  postTaxDeductionsMonthly?: number;  // default 0; reduces net pay only
  otherTd1DeductionsAnnual?: number;  // default 0; TD-1 deductions outside the $60,000 cap
  inReceiptOfRetirementBenefit?: boolean; // default false; Class Z for ages 60–64 when true
}

export interface PayrollCaseExpected {
  mondays: string[];                  // every Monday in the calendar month
  countedMondays: string[];           // Mondays used for NIS / HS (joiner: on/after start; zero pay: [])
  paidDays: number;
  gross: number;
  taxableGross: number;
  nisInsurableEarnings: number;
  healthEmoluments: number;
  earningsClass: EarningsClass;       // band from insurable earnings ('NONE' below $867 or zero pay)
  nisBasis: NisBasis;                 // NONE | STANDARD | CLASS_Z | MIXED (turning 16)
  standardWeeks: number;
  classZWeeks: number;
  nisEmployeeWeekly: number;          // standard-class weekly rates (0 if NONE); with classZWeeks
  nisEmployerWeekly: number;
  classZWeekly: number;
  nisEmployee: number;                // sum over Mondays
  nisEmployer: number;                // sum over Mondays
  healthSurchargeWeeklyRate: number;  // 8.25 if healthEmoluments > 469.99 else 4.80
  healthSurchargeWeeks: number;       // Mondays actually charged (after age exemption)
  healthSurcharge: number;
  annualizedTaxable: number;          // taxableGross * 12
  annualEmployeeNisBase: number;      // input to 70% deduction (weekly * 52; mixed month: month NIS * 12)
  deduction70PctNis: number;
  approvedPensionAnnual: number;
  combinedDeductionBeforeCap: number;
  combinedDeductionAllowed: number;   // min(60000, combinedDeductionBeforeCap)
  otherTd1Deductions: number;
  personalAllowance: number;          // 90000.00
  chargeableIncome: number;
  payeAnnual: number;
  payeMonthly: number;                // round2(payeAnnual / 12)
  preTaxDeductions: number;           // taken from gross pay
  postTaxDeductions: number;
  netPay: number;
  employerNis: number;
  employerTotalCost: number;          // gross + employerNis
}

export interface PayrollCase {
  id: string;
  title: string;
  input: PayrollCaseInput;
  expected: PayrollCaseExpected;
}

export const PAYROLL_CASES: PayrollCase[] = [
  {
    id: 'T01', title: "Below NIS Class I (just below floor)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 866.99 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 866.99, taxableGross: 866.99, nisInsurableEarnings: 866.99, healthEmoluments: 866.99,
      earningsClass: 'NONE', nisBasis: 'NONE',
      standardWeeks: 0, classZWeeks: 0, nisEmployeeWeekly: 0.00, nisEmployerWeekly: 0.00, classZWeekly: 0.00,
      nisEmployee: 0.00, nisEmployer: 0.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 10403.88, annualEmployeeNisBase: 0.00, deduction70PctNis: 0.00,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 0.00, combinedDeductionAllowed: 0.00,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 833.99, employerNis: 0.00, employerTotalCost: 866.99,
    },
  },
  {
    id: 'T02', title: "NIS Class I lower boundary ($867.00)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 867.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 867.00, taxableGross: 867.00, nisInsurableEarnings: 867.00, healthEmoluments: 867.00,
      earningsClass: 'I', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 14.60, nisEmployerWeekly: 29.20, classZWeekly: 2.20,
      nisEmployee: 58.40, nisEmployer: 116.80,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 10404.00, annualEmployeeNisBase: 759.20, deduction70PctNis: 531.44,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 531.44, combinedDeductionAllowed: 531.44,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 775.60, employerNis: 116.80, employerTotalCost: 983.80,
    },
  },
  {
    id: 'T03', title: "NIS Class I upper boundary ($1,472.99)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 1472.99 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 1472.99, taxableGross: 1472.99, nisInsurableEarnings: 1472.99, healthEmoluments: 1472.99,
      earningsClass: 'I', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 14.60, nisEmployerWeekly: 29.20, classZWeekly: 2.20,
      nisEmployee: 58.40, nisEmployer: 116.80,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 17675.88, annualEmployeeNisBase: 759.20, deduction70PctNis: 531.44,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 531.44, combinedDeductionAllowed: 531.44,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 1381.59, employerNis: 116.80, employerTotalCost: 1589.79,
    },
  },
  {
    id: 'T04', title: "NIS Class II lower boundary ($1,473.00) — exclusive edge",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 1473.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 1473.00, taxableGross: 1473.00, nisInsurableEarnings: 1473.00, healthEmoluments: 1473.00,
      earningsClass: 'II', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 21.30, nisEmployerWeekly: 42.60, classZWeekly: 3.20,
      nisEmployee: 85.20, nisEmployer: 170.40,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 17676.00, annualEmployeeNisBase: 1107.60, deduction70PctNis: 775.32,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 775.32, combinedDeductionAllowed: 775.32,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 1354.80, employerNis: 170.40, employerTotalCost: 1643.40,
    },
  },
  {
    id: 'T05', title: "NIS Class VI lower boundary ($4,030.00)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 4030.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 4030.00, taxableGross: 4030.00, nisInsurableEarnings: 4030.00, healthEmoluments: 4030.00,
      earningsClass: 'VI', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 55.40, nisEmployerWeekly: 110.80, classZWeekly: 8.32,
      nisEmployee: 221.60, nisEmployer: 443.20,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 48360.00, annualEmployeeNisBase: 2880.80, deduction70PctNis: 2016.56,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 2016.56, combinedDeductionAllowed: 2016.56,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 3775.40, employerNis: 443.20, employerTotalCost: 4473.20,
    },
  },
  {
    id: 'T06', title: "NIS Class VI upper boundary ($4,852.99) in a 5-Monday month",
    input: { year: 2026, month: 3, dateOfBirth: '1994-06-15', monthlySalary: 4852.99 },
    expected: {
      mondays: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30'], countedMondays: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30'], paidDays: 31,
      gross: 4852.99, taxableGross: 4852.99, nisInsurableEarnings: 4852.99, healthEmoluments: 4852.99,
      earningsClass: 'VI', nisBasis: 'STANDARD',
      standardWeeks: 5, classZWeeks: 0, nisEmployeeWeekly: 55.40, nisEmployerWeekly: 110.80, classZWeekly: 8.32,
      nisEmployee: 277.00, nisEmployer: 554.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 5, healthSurcharge: 41.25,
      annualizedTaxable: 58235.88, annualEmployeeNisBase: 2880.80, deduction70PctNis: 2016.56,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 2016.56, combinedDeductionAllowed: 2016.56,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 4534.74, employerNis: 554.00, employerTotalCost: 5406.99,
    },
  },
  {
    id: 'T07', title: "NIS Class VIII lower boundary ($5,633.00) in a 5-Monday month",
    input: { year: 2026, month: 3, dateOfBirth: '1994-06-15', monthlySalary: 5633.00 },
    expected: {
      mondays: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30'], countedMondays: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30'], paidDays: 31,
      gross: 5633.00, taxableGross: 5633.00, nisInsurableEarnings: 5633.00, healthEmoluments: 5633.00,
      earningsClass: 'VIII', nisBasis: 'STANDARD',
      standardWeeks: 5, classZWeeks: 0, nisEmployeeWeekly: 75.30, nisEmployerWeekly: 150.60, classZWeekly: 11.30,
      nisEmployee: 376.50, nisEmployer: 753.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 5, healthSurcharge: 41.25,
      annualizedTaxable: 67596.00, annualEmployeeNisBase: 3915.60, deduction70PctNis: 2740.92,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 2740.92, combinedDeductionAllowed: 2740.92,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 5215.25, employerNis: 753.00, employerTotalCost: 6386.00,
    },
  },
  {
    id: 'T08', title: "NIS Class VIII upper boundary ($6,456.99)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 6456.99 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 6456.99, taxableGross: 6456.99, nisInsurableEarnings: 6456.99, healthEmoluments: 6456.99,
      earningsClass: 'VIII', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 75.30, nisEmployerWeekly: 150.60, classZWeekly: 11.30,
      nisEmployee: 301.20, nisEmployer: 602.40,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 77483.88, annualEmployeeNisBase: 3915.60, deduction70PctNis: 2740.92,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 2740.92, combinedDeductionAllowed: 2740.92,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 6122.79, employerNis: 602.40, employerTotalCost: 7059.39,
    },
  },
  {
    id: 'T09', title: "NIS Class XII lower boundary ($9,273.00) in a 5-Monday month",
    input: { year: 2026, month: 3, dateOfBirth: '1994-06-15', monthlySalary: 9273.00 },
    expected: {
      mondays: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30'], countedMondays: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30'], paidDays: 31,
      gross: 9273.00, taxableGross: 9273.00, nisInsurableEarnings: 9273.00, healthEmoluments: 9273.00,
      earningsClass: 'XII', nisBasis: 'STANDARD',
      standardWeeks: 5, classZWeeks: 0, nisEmployeeWeekly: 122.00, nisEmployerWeekly: 244.00, classZWeekly: 18.30,
      nisEmployee: 610.00, nisEmployer: 1220.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 5, healthSurcharge: 41.25,
      annualizedTaxable: 111276.00, annualEmployeeNisBase: 6344.00, deduction70PctNis: 4440.80,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 4440.80, combinedDeductionAllowed: 4440.80,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 16835.20,
      payeAnnual: 4208.80, payeMonthly: 350.73, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 8271.02, employerNis: 1220.00, employerTotalCost: 10493.00,
    },
  },
  {
    id: 'T10', title: "NIS Class XV upper boundary ($13,599.99)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 13599.99 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 13599.99, taxableGross: 13599.99, nisInsurableEarnings: 13599.99, healthEmoluments: 13599.99,
      earningsClass: 'XV', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 163.60, nisEmployerWeekly: 327.20, classZWeekly: 24.55,
      nisEmployee: 654.40, nisEmployer: 1308.80,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 163199.88, annualEmployeeNisBase: 8507.20, deduction70PctNis: 5955.04,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 5955.04, combinedDeductionAllowed: 5955.04,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 67244.84,
      payeAnnual: 16811.21, payeMonthly: 1400.93, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 11511.66, employerNis: 1308.80, employerTotalCost: 14908.79,
    },
  },
  {
    id: 'T11', title: "NIS Class XVI lower boundary ($13,600.00) in a 5-Monday month",
    input: { year: 2026, month: 3, dateOfBirth: '1994-06-15', monthlySalary: 13600.00 },
    expected: {
      mondays: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30'], countedMondays: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30'], paidDays: 31,
      gross: 13600.00, taxableGross: 13600.00, nisInsurableEarnings: 13600.00, healthEmoluments: 13600.00,
      earningsClass: 'XVI', nisBasis: 'STANDARD',
      standardWeeks: 5, classZWeeks: 0, nisEmployeeWeekly: 169.50, nisEmployerWeekly: 339.00, classZWeekly: 25.43,
      nisEmployee: 847.50, nisEmployer: 1695.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 5, healthSurcharge: 41.25,
      annualizedTaxable: 163200.00, annualEmployeeNisBase: 8814.00, deduction70PctNis: 6169.80,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 6169.80, combinedDeductionAllowed: 6169.80,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 67030.20,
      payeAnnual: 16757.55, payeMonthly: 1396.46, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 11314.79, employerNis: 1695.00, employerTotalCost: 15295.00,
    },
  },
  {
    id: 'T12', title: "Class XVI ceiling — earnings above cap ($25,000.00)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 25000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 25000.00, taxableGross: 25000.00, nisInsurableEarnings: 25000.00, healthEmoluments: 25000.00,
      earningsClass: 'XVI', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 169.50, nisEmployerWeekly: 339.00, classZWeekly: 25.43,
      nisEmployee: 678.00, nisEmployer: 1356.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 300000.00, annualEmployeeNisBase: 8814.00, deduction70PctNis: 6169.80,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 6169.80, combinedDeductionAllowed: 6169.80,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 203830.20,
      payeAnnual: 50957.55, payeMonthly: 4246.46, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 20042.54, employerNis: 1356.00, employerTotalCost: 26356.00,
    },
  },
  {
    id: 'T13', title: "4-Monday month — February 2026 ($10,000.00)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 10000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 10000.00, taxableGross: 10000.00, nisInsurableEarnings: 10000.00, healthEmoluments: 10000.00,
      earningsClass: 'XII', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 122.00, nisEmployerWeekly: 244.00, classZWeekly: 18.30,
      nisEmployee: 488.00, nisEmployer: 976.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 120000.00, annualEmployeeNisBase: 6344.00, deduction70PctNis: 4440.80,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 4440.80, combinedDeductionAllowed: 4440.80,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 25559.20,
      payeAnnual: 6389.80, payeMonthly: 532.48, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 8946.52, employerNis: 976.00, employerTotalCost: 10976.00,
    },
  },
  {
    id: 'T14', title: "5-Monday month — March 2026 ($10,000.00)",
    input: { year: 2026, month: 3, dateOfBirth: '1994-06-15', monthlySalary: 10000.00 },
    expected: {
      mondays: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30'], countedMondays: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30'], paidDays: 31,
      gross: 10000.00, taxableGross: 10000.00, nisInsurableEarnings: 10000.00, healthEmoluments: 10000.00,
      earningsClass: 'XII', nisBasis: 'STANDARD',
      standardWeeks: 5, classZWeeks: 0, nisEmployeeWeekly: 122.00, nisEmployerWeekly: 244.00, classZWeekly: 18.30,
      nisEmployee: 610.00, nisEmployer: 1220.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 5, healthSurcharge: 41.25,
      annualizedTaxable: 120000.00, annualEmployeeNisBase: 6344.00, deduction70PctNis: 4440.80,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 4440.80, combinedDeductionAllowed: 4440.80,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 25559.20,
      payeAnnual: 6389.80, payeMonthly: 532.48, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 8816.27, employerNis: 1220.00, employerTotalCost: 11220.00,
    },
  },
  {
    id: 'T15', title: "Health Surcharge lower tier ($400.00/mo)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 400.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 400.00, taxableGross: 400.00, nisInsurableEarnings: 400.00, healthEmoluments: 400.00,
      earningsClass: 'NONE', nisBasis: 'NONE',
      standardWeeks: 0, classZWeeks: 0, nisEmployeeWeekly: 0.00, nisEmployerWeekly: 0.00, classZWeekly: 0.00,
      nisEmployee: 0.00, nisEmployer: 0.00,
      healthSurchargeWeeklyRate: 4.80, healthSurchargeWeeks: 4, healthSurcharge: 19.20,
      annualizedTaxable: 4800.00, annualEmployeeNisBase: 0.00, deduction70PctNis: 0.00,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 0.00, combinedDeductionAllowed: 0.00,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 380.80, employerNis: 0.00, employerTotalCost: 400.00,
    },
  },
  {
    id: 'T16', title: "Health Surcharge boundary $469.99 (does not exceed → lower tier)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 469.99 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 469.99, taxableGross: 469.99, nisInsurableEarnings: 469.99, healthEmoluments: 469.99,
      earningsClass: 'NONE', nisBasis: 'NONE',
      standardWeeks: 0, classZWeeks: 0, nisEmployeeWeekly: 0.00, nisEmployerWeekly: 0.00, classZWeekly: 0.00,
      nisEmployee: 0.00, nisEmployer: 0.00,
      healthSurchargeWeeklyRate: 4.80, healthSurchargeWeeks: 4, healthSurcharge: 19.20,
      annualizedTaxable: 5639.88, annualEmployeeNisBase: 0.00, deduction70PctNis: 0.00,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 0.00, combinedDeductionAllowed: 0.00,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 450.79, employerNis: 0.00, employerTotalCost: 469.99,
    },
  },
  {
    id: 'T17', title: "Health Surcharge boundary $470.00 (exceeds → higher tier)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 470.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 470.00, taxableGross: 470.00, nisInsurableEarnings: 470.00, healthEmoluments: 470.00,
      earningsClass: 'NONE', nisBasis: 'NONE',
      standardWeeks: 0, classZWeeks: 0, nisEmployeeWeekly: 0.00, nisEmployerWeekly: 0.00, classZWeekly: 0.00,
      nisEmployee: 0.00, nisEmployer: 0.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 5640.00, annualEmployeeNisBase: 0.00, deduction70PctNis: 0.00,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 0.00, combinedDeductionAllowed: 0.00,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 437.00, employerNis: 0.00, employerTotalCost: 470.00,
    },
  },
  {
    id: 'T18', title: "Age 15 — Health Surcharge exempt; NIS Class Z",
    input: { year: 2026, month: 2, dateOfBirth: '2010-08-10', monthlySalary: 5000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 5000.00, taxableGross: 5000.00, nisInsurableEarnings: 5000.00, healthEmoluments: 5000.00,
      earningsClass: 'VII', nisBasis: 'CLASS_Z',
      standardWeeks: 0, classZWeeks: 4, nisEmployeeWeekly: 65.30, nisEmployerWeekly: 130.60, classZWeekly: 9.80,
      nisEmployee: 0.00, nisEmployer: 39.20,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 0, healthSurcharge: 0.00,
      annualizedTaxable: 60000.00, annualEmployeeNisBase: 0.00, deduction70PctNis: 0.00,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 0.00, combinedDeductionAllowed: 0.00,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 5000.00, employerNis: 39.20, employerTotalCost: 5039.20,
    },
  },
  {
    id: 'T19', title: "Turns 16 mid-month (15 Feb 2026) — HS/NIS split by Monday",
    input: { year: 2026, month: 2, dateOfBirth: '2010-02-15', monthlySalary: 5000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 5000.00, taxableGross: 5000.00, nisInsurableEarnings: 5000.00, healthEmoluments: 5000.00,
      earningsClass: 'VII', nisBasis: 'MIXED',
      standardWeeks: 2, classZWeeks: 2, nisEmployeeWeekly: 65.30, nisEmployerWeekly: 130.60, classZWeekly: 9.80,
      nisEmployee: 130.60, nisEmployer: 280.80,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 2, healthSurcharge: 16.50,
      annualizedTaxable: 60000.00, annualEmployeeNisBase: 1567.20, deduction70PctNis: 1097.04,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 1097.04, combinedDeductionAllowed: 1097.04,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 4852.90, employerNis: 280.80, employerTotalCost: 5280.80,
    },
  },
  {
    id: 'T20', title: "Age 62 — Health Surcharge exempt; regular NIS",
    input: { year: 2026, month: 2, dateOfBirth: '1963-07-20', monthlySalary: 8000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 8000.00, taxableGross: 8000.00, nisInsurableEarnings: 8000.00, healthEmoluments: 8000.00,
      earningsClass: 'X', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 97.70, nisEmployerWeekly: 195.40, classZWeekly: 14.66,
      nisEmployee: 390.80, nisEmployer: 781.60,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 0, healthSurcharge: 0.00,
      annualizedTaxable: 96000.00, annualEmployeeNisBase: 5080.40, deduction70PctNis: 3556.28,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 3556.28, combinedDeductionAllowed: 3556.28,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 2443.72,
      payeAnnual: 610.93, payeMonthly: 50.91, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 7558.29, employerNis: 781.60, employerTotalCost: 8781.60,
    },
  },
  {
    id: 'T21', title: "Turns 60 mid-month (10 Feb 2026) — HS charged only for earlier Mondays",
    input: { year: 2026, month: 2, dateOfBirth: '1966-02-10', monthlySalary: 8000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 8000.00, taxableGross: 8000.00, nisInsurableEarnings: 8000.00, healthEmoluments: 8000.00,
      earningsClass: 'X', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 97.70, nisEmployerWeekly: 195.40, classZWeekly: 14.66,
      nisEmployee: 390.80, nisEmployer: 781.60,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 2, healthSurcharge: 16.50,
      annualizedTaxable: 96000.00, annualEmployeeNisBase: 5080.40, deduction70PctNis: 3556.28,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 3556.28, combinedDeductionAllowed: 3556.28,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 2443.72,
      payeAnnual: 610.93, payeMonthly: 50.91, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 7541.79, employerNis: 781.60, employerTotalCost: 8781.60,
    },
  },
  {
    id: 'T22', title: "Class Z age 66 — employer pays Class Z only, employee $0",
    input: { year: 2026, month: 2, dateOfBirth: '1959-11-05', monthlySalary: 9500.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 9500.00, taxableGross: 9500.00, nisInsurableEarnings: 9500.00, healthEmoluments: 9500.00,
      earningsClass: 'XII', nisBasis: 'CLASS_Z',
      standardWeeks: 0, classZWeeks: 4, nisEmployeeWeekly: 122.00, nisEmployerWeekly: 244.00, classZWeekly: 18.30,
      nisEmployee: 0.00, nisEmployer: 73.20,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 0, healthSurcharge: 0.00,
      annualizedTaxable: 114000.00, annualEmployeeNisBase: 0.00, deduction70PctNis: 0.00,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 0.00, combinedDeductionAllowed: 0.00,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 24000.00,
      payeAnnual: 6000.00, payeMonthly: 500.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 9000.00, employerNis: 73.20, employerTotalCost: 9573.20,
    },
  },
  {
    id: 'T23', title: "PAYE below threshold ($7,000.00/mo)",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 7000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 7000.00, taxableGross: 7000.00, nisInsurableEarnings: 7000.00, healthEmoluments: 7000.00,
      earningsClass: 'IX', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 86.40, nisEmployerWeekly: 172.80, classZWeekly: 12.96,
      nisEmployee: 345.60, nisEmployer: 691.20,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 84000.00, annualEmployeeNisBase: 4492.80, deduction70PctNis: 3144.96,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 3144.96, combinedDeductionAllowed: 3144.96,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 6621.40, employerNis: 691.20, employerTotalCost: 7691.20,
    },
  },
  {
    id: 'T24', title: "PAYE just above threshold ($8,500.00/mo) — 70% NIS effect",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 8500.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 8500.00, taxableGross: 8500.00, nisInsurableEarnings: 8500.00, healthEmoluments: 8500.00,
      earningsClass: 'XI', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 109.40, nisEmployerWeekly: 218.80, classZWeekly: 16.42,
      nisEmployee: 437.60, nisEmployer: 875.20,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 102000.00, annualEmployeeNisBase: 5688.80, deduction70PctNis: 3982.16,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 3982.16, combinedDeductionAllowed: 3982.16,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 8017.84,
      payeAnnual: 2004.46, payeMonthly: 167.04, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 7862.36, employerNis: 875.20, employerTotalCost: 9375.20,
    },
  },
  {
    id: 'T25', title: "PAYE mid earner — taxable + non-taxable allowances",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 12000.00, taxableAllowances: 1500.00, nonTaxableAllowances: 1500.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 15000.00, taxableGross: 13500.00, nisInsurableEarnings: 13500.00, healthEmoluments: 15000.00,
      earningsClass: 'XV', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 163.60, nisEmployerWeekly: 327.20, classZWeekly: 24.55,
      nisEmployee: 654.40, nisEmployer: 1308.80,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 162000.00, annualEmployeeNisBase: 8507.20, deduction70PctNis: 5955.04,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 5955.04, combinedDeductionAllowed: 5955.04,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 66044.96,
      payeAnnual: 16511.24, payeMonthly: 1375.94, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 12936.66, employerNis: 1308.80, employerTotalCost: 16308.80,
    },
  },
  {
    id: 'T26', title: "PAYE high earner ($110,000.00/mo) — 30% top bracket",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 110000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 110000.00, taxableGross: 110000.00, nisInsurableEarnings: 110000.00, healthEmoluments: 110000.00,
      earningsClass: 'XVI', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 169.50, nisEmployerWeekly: 339.00, classZWeekly: 25.43,
      nisEmployee: 678.00, nisEmployer: 1356.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 1320000.00, annualEmployeeNisBase: 8814.00, deduction70PctNis: 6169.80,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 6169.80, combinedDeductionAllowed: 6169.80,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 1223830.20,
      payeAnnual: 317149.06, payeMonthly: 26429.09, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 82859.91, employerNis: 1356.00, employerTotalCost: 111356.00,
    },
  },
  {
    id: 'T27', title: "Combined NIS 70% + pension hits $60,000 cap",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 20000.00, preTaxDeductionsMonthly: 5000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 20000.00, taxableGross: 20000.00, nisInsurableEarnings: 20000.00, healthEmoluments: 20000.00,
      earningsClass: 'XVI', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 169.50, nisEmployerWeekly: 339.00, classZWeekly: 25.43,
      nisEmployee: 678.00, nisEmployer: 1356.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 240000.00, annualEmployeeNisBase: 8814.00, deduction70PctNis: 6169.80,
      approvedPensionAnnual: 60000.00, combinedDeductionBeforeCap: 66169.80, combinedDeductionAllowed: 60000.00,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 90000.00,
      payeAnnual: 22500.00, payeMonthly: 1875.00, preTaxDeductions: 5000.00, postTaxDeductions: 0.00,
      netPay: 12414.00, employerNis: 1356.00, employerTotalCost: 21356.00,
    },
  },
  {
    id: 'T28', title: "2026 NIS schedule (16.2%) — $11,000.00 in Feb 2026",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 11000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 11000.00, taxableGross: 11000.00, nisInsurableEarnings: 11000.00, healthEmoluments: 11000.00,
      earningsClass: 'XIII', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 135.30, nisEmployerWeekly: 270.60, classZWeekly: 20.30,
      nisEmployee: 541.20, nisEmployer: 1082.40,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 132000.00, annualEmployeeNisBase: 7035.60, deduction70PctNis: 4924.92,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 4924.92, combinedDeductionAllowed: 4924.92,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 37075.08,
      payeAnnual: 9268.77, payeMonthly: 772.40, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 9653.40, employerNis: 1082.40, employerTotalCost: 12082.40,
    },
  },
  {
    id: 'T29', title: "2027 NIS schedule (19.2%) — same $11,000.00 in Feb 2027",
    input: { year: 2027, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 11000.00 },
    expected: {
      mondays: ['2027-02-01', '2027-02-08', '2027-02-15', '2027-02-22'], countedMondays: ['2027-02-01', '2027-02-08', '2027-02-15', '2027-02-22'], paidDays: 28,
      gross: 11000.00, taxableGross: 11000.00, nisInsurableEarnings: 11000.00, healthEmoluments: 11000.00,
      earningsClass: 'XIII', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 160.30, nisEmployerWeekly: 320.60, classZWeekly: 24.05,
      nisEmployee: 641.20, nisEmployer: 1282.40,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 132000.00, annualEmployeeNisBase: 8335.60, deduction70PctNis: 5834.92,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 5834.92, combinedDeductionAllowed: 5834.92,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 36165.08,
      payeAnnual: 9041.27, payeMonthly: 753.44, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 9572.36, employerNis: 1282.40, employerTotalCost: 12282.40,
    },
  },
  {
    id: 'T30', title: "Custom pre-tax vs post-tax deductions",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 12000.00, preTaxDeductionsMonthly: 1500.00, postTaxDeductionsMonthly: 800.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 12000.00, taxableGross: 12000.00, nisInsurableEarnings: 12000.00, healthEmoluments: 12000.00,
      earningsClass: 'XIV', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 149.90, nisEmployerWeekly: 299.80, classZWeekly: 22.49,
      nisEmployee: 599.60, nisEmployer: 1199.20,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 144000.00, annualEmployeeNisBase: 7794.80, deduction70PctNis: 5456.36,
      approvedPensionAnnual: 18000.00, combinedDeductionBeforeCap: 23456.36, combinedDeductionAllowed: 23456.36,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 30543.64,
      payeAnnual: 7635.91, payeMonthly: 636.33, preTaxDeductions: 1500.00, postTaxDeductions: 800.00,
      netPay: 8431.07, employerNis: 1199.20, employerTotalCost: 13199.20,
    },
  },
  {
    id: 'T31', title: "Mid-month joiner — starts Monday 16 Feb 2026",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 30000.00, startDate: '2026-02-16' },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-16', '2026-02-23'], paidDays: 13,
      gross: 13928.57, taxableGross: 13928.57, nisInsurableEarnings: 13928.57, healthEmoluments: 13928.57,
      earningsClass: 'XVI', nisBasis: 'STANDARD',
      standardWeeks: 2, classZWeeks: 0, nisEmployeeWeekly: 169.50, nisEmployerWeekly: 339.00, classZWeekly: 25.43,
      nisEmployee: 339.00, nisEmployer: 678.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 2, healthSurcharge: 16.50,
      annualizedTaxable: 167142.84, annualEmployeeNisBase: 8814.00, deduction70PctNis: 6169.80,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 6169.80, combinedDeductionAllowed: 6169.80,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 70973.04,
      payeAnnual: 17743.26, payeMonthly: 1478.61, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 12094.46, employerNis: 678.00, employerTotalCost: 14606.57,
    },
  },
  {
    id: 'T32', title: "Bonus month — $9,000.00 salary + $9,000.00 bonus",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 9000.00, bonus: 9000.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 18000.00, taxableGross: 18000.00, nisInsurableEarnings: 18000.00, healthEmoluments: 18000.00,
      earningsClass: 'XVI', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 169.50, nisEmployerWeekly: 339.00, classZWeekly: 25.43,
      nisEmployee: 678.00, nisEmployer: 1356.00,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 216000.00, annualEmployeeNisBase: 8814.00, deduction70PctNis: 6169.80,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 6169.80, combinedDeductionAllowed: 6169.80,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 119830.20,
      payeAnnual: 29957.55, payeMonthly: 2496.46, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 14792.54, employerNis: 1356.00, employerTotalCost: 19356.00,
    },
  },
  {
    id: 'T33', title: "Commission month — $8,000.00 salary + $3,500.00 commission",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 8000.00, commission: 3500.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 28,
      gross: 11500.00, taxableGross: 11500.00, nisInsurableEarnings: 11500.00, healthEmoluments: 11500.00,
      earningsClass: 'XIV', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 149.90, nisEmployerWeekly: 299.80, classZWeekly: 22.49,
      nisEmployee: 599.60, nisEmployer: 1199.20,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 138000.00, annualEmployeeNisBase: 7794.80, deduction70PctNis: 5456.36,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 5456.36, combinedDeductionAllowed: 5456.36,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 42543.64,
      payeAnnual: 10635.91, payeMonthly: 886.33, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 9981.07, employerNis: 1199.20, employerTotalCost: 12699.20,
    },
  },
  {
    id: 'T34', title: "Zero salary / full month unpaid leave",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 0.00 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: [], paidDays: 28,
      gross: 0.00, taxableGross: 0.00, nisInsurableEarnings: 0.00, healthEmoluments: 0.00,
      earningsClass: 'NONE', nisBasis: 'NONE',
      standardWeeks: 0, classZWeeks: 0, nisEmployeeWeekly: 0.00, nisEmployerWeekly: 0.00, classZWeekly: 0.00,
      nisEmployee: 0.00, nisEmployer: 0.00,
      healthSurchargeWeeklyRate: 4.80, healthSurchargeWeeks: 0, healthSurcharge: 0.00,
      annualizedTaxable: 0.00, annualEmployeeNisBase: 0.00, deduction70PctNis: 0.00,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 0.00, combinedDeductionAllowed: 0.00,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 0.00, employerNis: 0.00, employerTotalCost: 0.00,
    },
  },
  {
    id: 'T35', title: "Partial unpaid leave — 10 unpaid days out of 28",
    input: { year: 2026, month: 2, dateOfBirth: '1994-06-15', monthlySalary: 6000.00, unpaidDays: 10 },
    expected: {
      mondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], countedMondays: ['2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23'], paidDays: 18,
      gross: 3857.14, taxableGross: 3857.14, nisInsurableEarnings: 3857.14, healthEmoluments: 3857.14,
      earningsClass: 'V', nisBasis: 'STANDARD',
      standardWeeks: 4, classZWeeks: 0, nisEmployeeWeekly: 45.60, nisEmployerWeekly: 91.20, classZWeekly: 6.84,
      nisEmployee: 182.40, nisEmployer: 364.80,
      healthSurchargeWeeklyRate: 8.25, healthSurchargeWeeks: 4, healthSurcharge: 33.00,
      annualizedTaxable: 46285.68, annualEmployeeNisBase: 2371.20, deduction70PctNis: 1659.84,
      approvedPensionAnnual: 0.00, combinedDeductionBeforeCap: 1659.84, combinedDeductionAllowed: 1659.84,
      otherTd1Deductions: 0.00, personalAllowance: 90000.00, chargeableIncome: 0.00,
      payeAnnual: 0.00, payeMonthly: 0.00, preTaxDeductions: 0.00, postTaxDeductions: 0.00,
      netPay: 3641.74, employerNis: 364.80, employerTotalCost: 4221.94,
    },
  },
];
```

### 6.1 Vitest usage

```ts
import { describe, expect, it } from 'vitest';
import { PAYROLL_CASES } from './09-calculation-test-matrix.fixture';
import { calculatePayslip } from '../src/payroll/calculatePayslip'; // your implementation

// Normalise numeric output to cents before comparing, e.g. expect(round2(actual.netPay)).toBe(expected.netPay)
describe('T&T payroll — 2026/2027 worked cases', () => {
  it.each(PAYROLL_CASES)('$id $title', ({ input, expected }) => {
    const actual = calculatePayslip(input);
    expect(actual).toEqual(expected);
  });
});
```

Implementation notes for the fixture:

- All numeric literals are TT dollars; compare in cents (integers) or with a `round2` helper to avoid `350.72999999999996` style drift.
- The fixture assumes optional inputs are filled with defaults: `taxableAllowances = 0`, `nonTaxableAllowances = 0`, `bonus = 0`, `commission = 0`, `unpaidDays = 0`, `preTaxDeductionsMonthly = 0`, `postTaxDeductionsMonthly = 0`, `otherTd1DeductionsAnnual = 0`, `inReceiptOfRetirementBenefit = false`, no `startDate`.
- For T18/T19/T22, `earningsClass` is the band from insurable earnings (`VII`/`XII`), while `nisBasis` tells you Class Z is being applied; `nisEmployeeWeekly`/`nisEmployerWeekly` are the standard-class rates and `classZWeekly` the employer-only Class Z rate, so tests can recompute `nisEmployee = standardWeeks × nisEmployeeWeekly` and `nisEmployer = classZWeeks × classZWeekly + standardWeeks × nisEmployerWeekly`.
- `healthSurchargeWeeklyRate` is always the threshold rate from emoluments; `healthSurchargeWeeks` is the number of Mondays actually charged after age exemptions (0 for exempt months).
- T31 is deliberately at Class XVI so `earningsClass` is the same whether you classify from the contractual 30,000.00 or the prorated 13,928.57; see JS-1 for other joiners.
- T32/T33 assert the current-month × 12 annualization; see PAYE-1 if you implement the cumulative/YTD alternative.

---

## 7. Sources and verification trail

All URLs were fetched on **23 December 2026**. Primary sources are listed first.

**NIBTT (National Insurance Board of Trinidad & Tobago)**
1. *Earning Classes, Contribution Rates and Benefit Rates* (index page listing the 2026 and 2027 tables): <https://www.nibtt.net/Contribution_Rates/rates.html>. Lists “2027 Earnings Classes and Contribution Rates (effective January 4, 2027) — January 4, 2027 based on 19.2%” and “2026 Earnings Classes and Contribution Rates (effective January 5, 2026) — January 5, 2026 based on 16.2%”.
2. *Earnings Classes and Contributions from 05 January 2026 (Based on a contribution rate of 16.2%) — Subject to all legislative approvals*: <https://nibtt.net/Contribution_Rates/NISContributions20260105.pdf> (also reachable as `NISContributions_20260105.pdf`). PDF parsed directly for the 2026 table and Class Z column.
3. *Earnings Classes and Contributions from 4th January 2027 (Based on a contribution rate of 19.2%)*: <https://nibtt.net/Contribution_Rates/NISContributions20270104.pdf>. PDF parsed directly for the 2027 table and Class Z column.
4. *Employer's Guide* (NIBTT): <https://nibtt.net/Downloads/emp-guide-rev.pdf>. Quotations used: “A week for National Insurance purposes is a period from midnight on Sunday of one week to midnight of the following Sunday and includes any part of a week. Where salaries are paid in respect of a calendar month, the number of contributions due are based on the number of Mondays in the said month.”; Class Z eligibility; contributions due for each week or part of a week; payment due on or before the last day of the month.

**Legislation**
5. *Legal Notice No. 487 of 2025 — The National Insurance (Contribution) (Amendment) Regulations, 2025*, Legal Supplement Part B, Vol. 64, No. 190, 31 December 2025: <https://papers.ttparliament.org/wp-content/uploads/2026/01/The-National-Insurance-Contribution-Amendment-Regulations-2025.pdf>. Regulation 10 subregulations (12) and (13): 16.2% for 5 Jan 2026–3 Jan 2027 and 19.2% from 4 Jan 2027 (voluntary contribution tables; commencement 1 Jan 2026).
6. *Income Tax Act, Chap. 75:01* (consolidated PDF, IRD): <https://www.ird.gov.tt/Media/Default/IRDLegislation/Ch2024_75.01-Income-Tax-Act--2024.pdf>. s.18 (personal allowance of ninety thousand dollars), s.31(1)(c) (“seventy per cent of the annual amount of the contribution so paid”), Third Schedule Part I para 1 (25 cents per dollar up to $1,000,000; 30 cents per dollar above).
7. *Health Surcharge Act, Chap. 75:05*: s.3(1) (who is liable), s.3(2) (exemptions under 16 and 60+), s.3(4)(a) (8.25 over $469.99 monthly / $109.00 weekly, 4.80 otherwise), s.4(3)–(4) (employer deducts and remits by the 15th of the following month). Text obtained from <https://laws.gov.tt/ttdll-web/revision/download/117262?type=amendment> and related laws.gov.tt revisions.

**Inland Revenue Division (IRD) / Ministry of Finance**
8. *Health Surcharge*: <https://www.ird.gov.tt/health-surcharge>. Exemptions; “Employees whose monthly emoluments are more than $469.99 or whose weekly emoluments are more than $109.00 — the rate is $8.25 per week. All other employed persons — the rate is $4.80 per week.”
9. *Pay-As-You-Earn (PAYE)*: <https://www.ird.gov.tt/PAYE>. Employer duties, remittance “on or before the 15th day of the month following”, payslips, TD4.
10. *Deductions and Required Supporting Documents, Individual Income Tax Return*: <https://www.ird.gov.tt/individual/deductions-and-required-supporting-documents>. Personal allowance $90,000 as of 01/01/2023; contributions/pension + 70% NIS limited to $60,000 as of 01/01/2022; tertiary $72,000 as of 01/01/2019; first-time home $30,000 as of 01/01/2022; deed of covenant 15%.
11. *Form T.D.-1 (2023) — Employee's Declaration of Emoluments, Deductions and Tax Credits*: <https://www.ird.gov.tt/Media/Default/IRDForms/F-TD1--2023.pdf>. Line 1: “Personal Allowance ($90,000)”; line 4(b): “N.I.S (70% of Employees Contribution)”; line 4 total 4(a)–(e) “Limited to $60,000” (Note 4: “limited to 60,000 w.e.f. 01-01-2022”).
12. *Budget Statement 2027* (Ministry of Finance, 12 October 2026), Measure 11: increase in personal allowance for pensioners from $90,000 to $102,000 with effect from 1 January 2027: <https://www.finance.gov.tt/wp-content/uploads/2026/10/Budget-Statement-2027.pdf>. PwC, *Budget Insights 2027*: <https://www.pwc.com/tt/en/publications/assets/trinidad-and-tobago-national-budget-2027.pdf> — confirms HS rates, 70% NIS, $60,000 cap, $72,000 tertiary, $30,000 first-time home unchanged; pensioner allowance increase is proposed.

**Independent secondary validation (not relied on for rates, used to cross-check formulas/rates)**
13. PwC, *Trinidad and Tobago — Individual — Other taxes* (reviewed 2 June 2026): <https://taxsummaries.pwc.com/trinidad-and-tobago/individual/other-taxes> — 16.2% from Jan 2026, maximum total weekly 508.50 (169.50 employee / 339.00 employer) for monthly income 13,600 and over; 19.2% from Jan 2027, maximum 602.40 (200.80 / 401.60); health surcharge 8.25/week over 470/month.
14. Grant Thornton Trinidad and Tobago, *NIS contribution rate increase: effective 4 January 2027* (26 Nov 2026): <https://www.grantthornton.tt/en/insights/press-releases-2026/nis-contribution-rate-increase-effective-4-january-2027> — reproduces the full 2027 table matching NIBTT's PDF.
15. TT Paysheet, *Why is NIS different every month in Trinidad? Four and five Mondays* and *Is your payroll over-deducting PAYE or NIS?* (27 Oct 2026): <https://ttpaysheet.com/articles/why-nis-changes-every-month-trinidad>, <http://ttpaysheet.com/articles/is-my-payroll-over-deducting-paye-nis-trinidad>. Used to cross-check Monday counts (2026 five-Monday months: March, June, August, November) and PAYE values (8,000 → 50.91; 8,500 → [our calculation] 167.04; 9,000 → 292.04; 10,000 → 532.48; NIS for 10,000 → 488.00 in 4-Monday months and 610.00 in 5-Monday months — all reproduced by §2's algorithm).

**Verification notes**
- NIBTT 2026 and 2027 PDFs were downloaded and their text extracted; the tables in §1.1 and §1.2 are transcribed from those extractions, not from memory.
- Monday dates were generated with Python's `calendar`/`datetime` for every month of 2026 and 2027 and cross-checked against published calendar pages (e.g. February 2026 Mondays 2, 9, 16, 23; March 2026 Mondays 2, 9, 16, 23, 30; February 2027 Mondays 1, 8, 15, 22).
- Every fixture number in §6 was produced by an independent decimal-arithmetic script implementing §2 and checked against the hand-worked blocks in §4; the script reproduces the published TT Paysheet PAYE and NIS check values cited above.
- **Not tax advice.** This document is a research and test fixture for software development. Rates can change by legal notice or Finance Act; verify current NIBTT/IRD publications before filing or paying.

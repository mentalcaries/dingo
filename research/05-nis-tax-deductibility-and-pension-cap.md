# Track 5 — NIS Tax Deductibility & Pension/Annuity Cap (Trinidad & Tobago)

**Research date:** 23 December 2026  
**Applies to:** Resident employees in Trinidad & Tobago, PAYE years of income 2025, 2026 and 2027  
**Primary statutes:** Income Tax Act, Chap. 75:01; Income Tax (Employment) Regulations; Finance Acts 2024–2026  
**Prepared for:** `tt-payslip` implementation planning

---

## 0. Executive summary (answers to the brief)

| Question | Answer | Confidence |
|---|---|---|
| Is 70% of employee NIS still deductible for PAYE in 2025/2026? | **Yes.** Income Tax Act s. 27(1)(d) + s. 31(1)(c): "a deduction of **seventy per cent of the annual amount of the contribution so paid**." No amendment in Finance Acts 2024, 2025 or 2026. | **High** |
| Whose NIS contribution is deductible? | **The employee's own contribution only.** The employer's contribution is not part of the employee's deduction. IRD TD1 line 4(b) reads "N.I.S (70% of Employees Contribution)". | **High** |
| Is the 70% NIS deduction based on NIS actually deducted? | **Yes.** The statute says "has paid a contribution ... annual amount of the contribution so paid." TD4/TD1 use the employee's NIS contribution deducted from wages. For PAYE the annual amount is estimated from the TD1 declaration. | **High** |
| Does a Class Z employee (no employee NIS deduction) get any NIS tax deduction? | **No.** No employee contribution → 70% × $0 = **$0**. Employer-only Class Z contributions are not the employee's contribution. | **High** |
| What is the combined annual cap? | **TT$60,000 per year of income**, aggregate across: (a) approved pension fund plan / approved deferred annuity / approved fund or scheme / Widows' & Orphans' / Legislative Service retiring allowances, **and** (b) 70% of employee NIS contributions. | **High** |
| Does 70% NIS count **inside** the $60,000 cap, or is it separate? | **Inside the same single $60,000 aggregate cap.** It is **not** a separate additional allowance. | **High** |
| Cap unchanged for 2025/2026? | **Yes.** Raised from $50,000 to $60,000 effective 1 Jan 2022 by Finance (No. 2) Act 2021 s. 7(c). Finance Acts 2024, 2025 and 2026 made no change. Budget 2027 (Oct 2026) proposes keeping the $60,000 cap. | **High** |
| Formula in brief? | `chargeable_annual = max(0, taxable_gross_annual − personal_allowance − min(60000, 0.70 × annual_employee_nis + annual_pension_annuity_capped_items) − other_annual_deductions)` | **High** |
| How does monthly PAYE apply the annual cap? | **Annualise → apply the annual $60,000 cap → compute annual tax → divide by pay periods (÷12 for monthly).** No statutory cumulative YTD true-up. For a steady full-year employee this looks like $5,000/month, but there is **no separate monthly $5,000 statutory cap**. | **High** on method; **Medium** on exact IRD tax-table rounding |

---

## 1. Sources and hierarchy used

Primary / official sources relied on:

1. **Income Tax Act, Chap. 75:01** — official IRD consolidated PDF (2024 revision incorporating amendments up to Act No. 15 of 2024):
   - IRD: <https://www.ird.gov.tt/Media/Default/IRDLegislation/Ch2024_75.01-Income-Tax-Act--2024.pdf>
   - Laws of T&T digital library (returned HTTP 503 on 23 Dec 2026, citation only): <https://laws.gov.tt/ttdll-web2/revision/download/79416?type=act>
2. **IRD Form T.D.-1 (2023, current form linked from ird.gov.tt/forms)**: <https://www.ird.gov.tt/Media/Default/IRDForms/F-TD1--2023.pdf>
3. **IRD — Deductions And Required Supporting Documents**: <https://www.ird.gov.tt/individual/deductions-and-required-supporting-documents>
4. **IRD — Pay-As-You-Earn (PAYE)**: <https://www.ird.gov.tt/PAYE>
5. **IRD — Responsibilities of Corporations ("How to Compute PAYE")**: <https://www.ird.gov.tt/corporations>
6. **Finance (No. 2) Act, 2021 (Act No. 16 of 2021)**: <https://www.ttparliament.org/wp-content/uploads/2022/01/a2021-16g.pdf>
7. **Finance Act, 2024 (Act No. 18 of 2024)**: <https://laws.gov.tt/ttdll-web/revision/download/120710?type=amendment>
8. **Finance Act, 2025 (Act No. 14 of 2025)**: <https://www.ttparliament.org/wp-content/uploads/2025/12/a2025-14g.pdf>
9. **Finance Act, 2026 (Act No. 16 of 2026)**: <https://www.ttparliament.org/wp-content/uploads/2026/07/a2026-16g.pdf>
10. **NIBTT — Earnings Classes and Contributions from 5 Jan 2026 (16.2%)**: <https://nibtt.net/Contribution_Rates/NISContributions_20260105.pdf>
11. **NIBTT — Earnings Classes and Contributions from 4 Jan 2027 (19.2%)**: <https://nibtt.net/Contribution_Rates/NISContributions20270104.pdf>
12. **NIBTT — Registration / Contributions (Class Z / who pays)**: <https://www.nibtt.net/Registration_09/emp_contribution.html>
13. **NIBTT — Contributions FAQs**: <https://www.nibtt.net/faq/cont_FAQs_all.html>

Corroborating secondary sources (used only for sanity checks / 2026–2027 context, not as authority):
- Deloitte, *Trinidad and Tobago Tax Highlights 2026* (updated Jan 2026): <https://www.deloitte.com/content/dam/assets-shared/docs/services/tax/2026/dttl-tax-trinidadandtobagohighlights-2026.pdf>
- PwC Worldwide Tax Summaries, T&T Individual Deductions (reviewed 2 Jun 2026): <https://taxsummaries.pwc.com/trinidad-and-tobago/individual/deductions>
- EY, *Focus on Trinidad & Tobago Budget 2027* (12 Oct 2026): <https://www.ey.com/content/dam/ey-unified-site/ey-com/en-tt/documents/ey-tt-2027-budget-review.pdf>

> **Access note (23 Dec 2026):** `laws.gov.tt` returned HTTP 503 during this research. The Income Tax Act text was therefore read from the IRD-hosted consolidated official PDF; Finance Acts 2024–2026 were read from official Parliament / IRD copies. No statutory wording below depends on a secondary summary.

---

## 2. The 70% NIS deduction — statute and scope

### 2.1 Statutory basis

**Income Tax Act, Chap. 75:01, s. 27(1)(d)** (the charging/permission provision):

> "An individual to whom section 17 applies who— ...  
> (d) being an insured person within the meaning of the National Insurance Act, has paid a contribution under the system of national insurance established by that Act ...  
> shall be allowed, subject to section 28(15), a deduction of the contribution in accordance with sections 28 to 32."

**s. 31(1)(c)** (the quantum provision):

> "An individual to whom section 17 applies who— ...  
> (c) being an insured person within the meaning of the National Insurance Act, has paid a contribution as is mentioned in section 27(1)(d), shall be allowed a deduction of **seventy per cent of the annual amount of the contribution so paid**."

Key points from the text:

1. **"Seventy per cent"** — unchanged in the 2024 consolidated Act. Finance Acts 2024, 2025 and 2026 did not amend s. 31(1)(c) or s. 27(1)(d).
2. **"Annual amount of the contribution so paid"** — the deduction is based on the employee's actual annual NIS contribution paid (for PAYE, estimated via the TD1 declaration).
3. **"being an insured person ... has paid a contribution"** — only a contribution the employee has paid qualifies. The employer's NIS share is not the employee's contribution.
4. **"An individual to whom section 17 applies"** — s. 17 applies to an individual resident in Trinidad & Tobago. Non-residents are not within the s. 31(1) deduction (separate from the non-resident pension-income allowance in s. 18). Scope v1 to resident employees accordingly.

### 2.2 Employee only — not employer share

- **s. 31(1)(c)** refers to a contribution "as is mentioned in section 27(1)(d)", i.e. a contribution *paid by the insured person*.
- **TD1 (2023), line 4(b)** is expressly labelled: **"N.I.S (70% of Employees Contribution)"**.
- **TD4 Supplementary** separately captures the employee's NIS deduction and the employer's own contribution. The employee deduction line is the employee's contribution.
- NIBTT contribution sharing is approximately **1/3 employee + 2/3 employer**. 70% of the employee's one-third is therefore roughly **23.3% of the total weekly NIS contribution**, not 70% of the employer-plus-employee total.
- The employer's own NIS contribution is a business cost for the employer and is not part of the employee's taxable income or employee deduction.

### 2.3 Based on NIS actually deducted

- Text: "the annual amount of the contribution **so paid**" (s. 31(1)(c)).
- The source record is the employee NIS actually deducted from wages: TD4 Supplementary reports the employee's NIS contribution deducted and TD4 reports annual NIS deducted.
- On a month-to-month basis NIS is a fixed weekly class amount per Monday (NIBTT table). If the employee changes class, leaves employment, has unpaid weeks, or moves to Class Z, the actual contribution paid changes accordingly.
- For **PAYE withholding** the employer works from the employee's **TD1 declaration of annual deductions** (see §6). The true-up against actual annual NIS occurs through the TD4 / annual return process.

### 2.4 Class Z / no employee NIS → zero deduction

The National Insurance Act / NIBTT rules provide **no employee deduction** for:

- employees **under 16**;
- employees **65 and over**;
- employees aged **60 to under 65 who are receiving a Retirement Benefit** and have returned to work;
- unpaid apprentices (employer pays $1.00/week or Class Z; no employee contribution).

NIBTT, *Registration – Contributions*:

> "The following are instances in which no deductions are made from the employees wages/salaries and in which the employer only, pays a contribution:
> - Employees under 16 and over 65 years.
> - Employees aged 60 years to under 65 years who have retired, and have started to receive their Retirement Benefit and subsequently returned to work."

Consequence under the Income Tax Act:

- Employee NIS contribution = **$0** → 70% × $0 = **$0** NIS tax deduction.
- The employer-only **Class Z** contribution is **not** an employee contribution and gives the employee **no 70% deduction**.
- If the employee contributes to an approved pension or annuity, only that amount counts toward the $60,000 pool; there is no NIS component to add.
- An employee below the lowest earnings class (below TT$867/month or TT$200/week) has no Class I–XVI employee contribution either → $0 NIS deduction.

### 2.5 Maximum 70% NIS deduction (it cannot reach $60,000 alone)

| Year | NIS total rate | Class XVI employee weekly | Approx. annual employee NIS (52 Mondays) | 70% NIS deduction |
|---|---|---|---|---|
| 2025 | 13.2% (from 5 Sep 2016) | TT$138.10 | TT$7,181.20 | **TT$5,026.84** |
| 2026 | 16.2% (from 5 Jan 2026) | TT$169.50 | TT$8,814.00 | **TT$6,169.80** |
| 2027 | 19.2% (from 4 Jan 2027) | TT$200.80 | TT$10,441.60 | **TT$7,309.12** |

Sources: NIBTT 2026 and 2027 tables; NIBTT historical 2016 13.2% table; Finance (No. 2) Act 2016 Table A9.

Notes:
- 2025, 2026 and 2027 each have **52 Mondays** (2025/2026/2027 are non-leap years starting Wed/Thu/Fri; the extra weekday is not Monday). In a year with 53 Mondays (e.g. 2024 or 2029), add one weekly contribution for a constant-class employee.
- Even at the 2027 top class, 70% of NIS is only about **TT$7,309**, far below the TT$60,000 cap. Therefore "NIS inside the cap" only becomes practically relevant when approved pension/annuity contributions are also claimed (the NIS slice can push the combined claim over $60,000).

### 2.6 Widows' and Orphans' Fund special rule

TD1 (2023) Note 4(b):

> "You are allowed 70 per cent of your National Insurance contributions as a deduction. However if you contribute to the Widows' and Orphans' Fund you will be allowed 100 per cent of your contribution towards Widows' and Orphans' Fund attributed to National Insurance and 70 per cent of any excess."

This is a narrow special rule for contributors to the Government Widows' and Orphans' Pension Fund (mainly certain public servants). For a standard private-sector payroll app, model it only if offering a W&O line; otherwise keep NIS at 70%.

---

## 3. The combined TT$60,000 annual cap

### 3.1 The operative provision — s. 28(15)

**Income Tax Act, Chap. 75:01, s. 28(15)**:

> "Where a person claims a deduction under section 27(1)(c), (d) or (e), section 31(1), and under this section, the deduction shall be limited to an **aggregate amount of sixty thousand dollars**."

The cross-references confirm the single combined pool:

| Component | Statutory provision | Included in $60,000 pool? |
|---|---|---|
| 70% of employee NIS contribution | s. 27(1)(d) + s. 31(1)(c) | **Yes** |
| Approved pension fund plan contributions | s. 31(1)(b); s. 28(14) | **Yes** |
| Approved deferred annuity plan premiums | s. 31(1)(b); s. 28(14) | **Yes** |
| Approved fund or scheme / approved Provident or Superannuation fund | s. 27(1)(c) + s. 31(1)(b) | **Yes** |
| Government Widows' & Orphans' Pension Fund | s. 27(1)(c) + s. 31(1)(b) | **Yes** |
| Retiring Allowances (Legislative Service) contributions | s. 27(1)(e) | **Yes** |
| Personal allowance ($90,000) | s. 18 | **No** — separate allowance |
| Tertiary education expenses (up to $72,000 per household; TD1 item 2) | s. 10(9) | **No** — separate |
| First-time home acquisition allowance ($30,000) | s. 18A | **No** — separate |
| Alimony / maintenance under court order | TD1 item 5 | **No** — separate |
| Covenanted donations (15% total income limit) | s. 27A | **No** — separate |
| Registered animal shelter donations (lower of 20% total income / $20,000) | s. 18C (inserted by Finance Act 2025) | **No** — separate |
| Contributions to Funds under s. 43 Exchequer & Audit Act (lower of 20% total income / $20,000) | s. 18D (inserted by Finance Act 2026) | **No** — separate |
| Tax credits (e.g. solar water heater, CNG kit, tax-free bonds) | TD1 item 6 / ss. 48B–48D etc. | **No** — reduce tax payable, not chargeable income |

**Decisive proof that 70% NIS is inside the cap:**

1. s. 28(15) names **"section 31(1)"** (which includes s. 31(1)(c), the 70% NIS rule) in the same aggregate limit as s. 27(1)(c)/(d)/(e) and s. 28(14).
2. IRD Form **TD1 (2023)** has lines 4(a)–4(e):
   - 4(a) Government Widows' and Orphans' Fund
   - 4(b) **N.I.S (70% of Employees Contribution)**
   - 4(c) Approved Provident, Superannuation Fund, Approved Fund or Scheme
   - 4(d) Approved Pension Fund Plan
   - 4(e) Approved Deferred Annuity Plan
   
   and immediately underneath: **"Total [Lines 4 (a) to (e)] Limited to $60,000"**.
3. TD1 Note 4: **"Contributions/Premiums – (Total lines 4a- 4e limited to 60,000 w.e.f 01-01-2022)"**.
4. IRD deductions page heading: **"Contributions/Premiums paid to Deferred Annuity/Tax Savings/Pension Fund Plans and 70% NIS contributions - limited to $60,000 as of 01/01/2022"**.

### 3.2 History of the cap (and why it was $50,000 before 2022)

**Finance (No. 2) Act, 2021 (Act No. 16 of 2021), s. 7(c)**:

> "in section 28(15), by deleting the words 'fifty thousand dollars' and substituting the words 'sixty thousand dollars'"

and s. 15 brought s. 7 into effect on **1 January 2022**.

So:

- 2015 through 2021: TT$50,000 aggregate limit.
- **1 January 2022 onward: TT$60,000 aggregate limit.**
- IRD's "Deductions and Required Supporting Documents" page still notes the increase "as of 01/01/2022", and the IRD by-income-year table shows $50,000 for 2018–2021 and **$60,000 for 2022 and 2023**.

### 3.3 Finance Acts 2024–2026: no change to the cap or 70%

| Act | What it did to Income Tax Act (relevant parts) | Changed $60,000 cap or 70%? |
|---|---|---|
| **Finance Act 2024** (Act 18 of 2024) | Replaced s. 103A (waiver of interest/penalties for pre-2024 liabilities). No amendment to s. 28(15) or s. 31(1)(c). | **No** |
| **Finance Act 2025** (Act 14 of 2025) | Restructured Board provisions (s. 2, 3, 3A–3E); inserted s. 18C (registered animal shelter deduction, 20% / $20,000). No amendment to s. 28(15) or s. 31(1)(c). | **No** |
| **Finance Act 2026** (Act 16 of 2026) | Inserted s. 8(1)(ta)/(tb) and (1B) (exemption for income from approved deferred annuity / pension fund plans from 1 Jan 2026, conditions met); inserted s. 18D (Fund donations); replaced s. 28(9) (surrender before retirement/maturity remains taxable); inserted s. 48O (landlord tax credit). | **No** |

**2027 context (as at 23 Dec 2026):** EY's *Focus on Trinidad & Tobago Budget 2027* (Budget delivered 12 Oct 2026) lists proposed 2027 allowances including "Contribution to approved pension/retirement fund/deferred annuity/70% NIS contribution ... $60,000", and proposes raising the **pensioner** personal allowance from $90,000 to $102,000 from 1 Jan 2027. The $60,000 pooled deduction is proposed to remain unchanged. Because Budget 2027 proposals may not yet be enacted, treat 2027 as $60,000 cap and $90,000 general personal allowance unless/until a Finance Act says otherwise.

### 3.4 How the cap operates internally

- It is a **single aggregate annual cap** per individual per year of income (calendar year). The statute does **not** prescribe an order of application between NIS, pension and annuity amounts; only the total deduction is limited.
- If raw eligible amounts total more than $60,000, the allowable deduction is $60,000 and the excess is **lost for that year** (the Act contains no carry-forward for excess pension/NIS contributions).
- It is **not** a monthly cap in the statute. The monthly expression is derived from annualising PAYE (see §6).
- The deduction cannot reduce chargeable income below zero; if the total deductions exceed taxable income, the excess does not produce a negative tax or refundable credit.
- It is a **per-person, per-year** cap, not per employer. An employee with two employers cannot claim $60,000 at each; the Board approval/TD1.A process applies where there are multiple sources.
- **Do not** apply the $60,000 limit to the whole of TD1 "Total Deductions" — the TD1 total also includes personal allowance, tertiary education, first-time home and alimony, which are **outside** this cap.

---

## 4. Exact formula

### 4.1 Definitions

| Symbol | Meaning |
|---|---|
| `taxable_gross_annual` | Annual emoluments subject to PAYE (salary, wages, taxable allowances/BIF, overtime, bonus, commission, etc.) for the calendar year. |
| `annual_employee_nis` | Employee's NIS contribution actually paid (or projected) for the year — the employee's 1/3 share only. `$0` for Class Z / non-insured / below Class I. |
| `annual_approved_pension_annuity` | Employee's own contributions/premiums paid in the year to BIR-approved pension fund plans, approved deferred annuity plans, approved funds/schemes, W&O (per special rule), Legislative Service. |
| `personal_allowance` | `$90,000` for a resident individual (2025/2026; general allowance). |
| `other_td1_deductions` | Annual deductions outside the $60,000 pool, each subject to its own statutory limit (tertiary education up to $72,000/household; first-time home $30,000; alimony; covenants up to 15% total income; animal shelter up to lower of 20%/$20,000; s. 18D Funds up to lower of 20%/$20,000; etc.). **Must exclude NIS/pension/annuity.** |
| `tax_credits` | Credits deducted from tax liability after rates (solar water heater, CNG kit, tax-free bonds, etc.). |

### 4.2 Computation

```
# Step 1 — combined pension / annuity / NIS pool (s. 28(15))
nis_component        = 0.70 * annual_employee_nis
pool_raw             = nis_component + annual_approved_pension_annuity
pool_allowed         = min(60000, pool_raw)
pool_disallowed      = max(0, pool_raw - 60000)

# Step 2 — chargeable income (floor at zero)
chargeable_annual = max(
    0,
    taxable_gross_annual
      - personal_allowance
      - pool_allowed
      - other_td1_deductions
)

# Step 3 — tax on chargeable income (Third Schedule Part I)
#   25% of first $1,000,000; 30% above $1,000,000
tax_before_credits =
    0.25 * min(chargeable_annual, 1000000)
  + 0.30 * max(0, chargeable_annual - 1000000)

# Step 4 — credits and PAYE spread
annual_tax_liability = max(0, tax_before_credits - tax_credits)
paye_per_period      = annual_tax_liability / pay_periods_per_year   # 12 monthly
```

This matches the brief's formula after one clarification:

```text
chargeable_annual =
  taxable_gross_annual
  - personal_allowance
  - min(60000, 0.70 * annual_employee_nis + annual_approved_pension_annuity [+ other s.28(15) items])
  - other_td1_allowances
```

**Clarifications:**

1. `other_td1_allowances` / `other_td1_deductions` must **exclude** NIS, pension and annuity amounts; otherwise they are double counted outside the cap.
2. The `min(60000, ...)` applies only to the s. 28(15) pool. Other allowances are outside it.
3. Floor chargeable income at zero.
4. Apply tax credits **after** computing tax on chargeable income, not as a deduction from income.
5. For **monthly PAYE**, use *expected annual* emoluments and *expected annual* TD1 deductions (annualise), not a different monthly cap.

### 4.3 Statutory order vs algebraic order

The statute computes "chargeable income" by allowing the s. 27–32 deductions and the s. 18 personal allowance. Because all are subtractions, the order among `personal_allowance`, `pool_allowed` and `other_td1_deductions` does not change the result. The **only order-sensitive part** is that the $60,000 cap must be applied to the eligible pension/annuity/NIS pool **before** subtracting it from income and must not be applied after tax rates. IRD's "How to Compute PAYE" presents it as:

> "1. Total Annual Income - Total Tax Deductions = Chargeable Income  
> 2. Chargeable Income x Tax Rate = Tax on Chargeable Income  
> 3. Tax on Chargeable Income - Tax Credits = Income Tax Liability  
> 4. Income Tax Liability ÷ Number of pay periods per year = Tax per pay period"

where "Total Tax Deductions" comes from the TD1 (personal allowance + capped line 4 + other TD1 deductions).

### 4.4 Rates used in examples

**Third Schedule, Part I, paragraph 1** (as amended):

> "(a) twenty-five cents for every dollar up to $1,000,000 of chargeable income; and  
> (b) thirty cents for every dollar that exceeds $1,000,000 of chargeable income."

Personal allowance: **s. 18** — "an individual who is resident in Trinidad and Tobago ... is entitled to a personal allowance of **ninety thousand dollars**." (2025/2026 general amount; moved to $90,000 from 1 Jan 2023, unchanged by Finance Acts 2024–2026.)

---

## 5. Monthly PAYE and annual caps — how it actually works

### 5.1 Statutory framework

**Income Tax (Employment) Regulations** (subsidiary to Chap. 75:01):

- **Reg. 2(1)** defines `chargeable income` as:
  > "the **estimated emoluments** of the person concerned for the year of income less the amount of the allowable deductions, if any, that are claimed under a declaration for the time being in force"
- **Reg. 4(1)** requires the employer to deduct the amount from the tax tables corresponding to the employee's chargeable income.
- **Reg. 4(4)(a)**: for applying the tax tables, chargeable income is rounded to the nearest whole dollar (50 cents rounded up).
- **Reg. 5(1)**: for **bonus, retroactive increase or overtime**, the tax to deduct is the **difference** between:
  - tax table amount on chargeable income *including* the payment, and
  - tax table amount on chargeable income *excluding* the payment.
- **Reg. 21(1)**: tax tables are constructed so that, so far as practicable, "the total tax payable in respect of any emoluments is deducted from the emoluments paid during the year."
- **Reg. 7(a)**: no tax is deducted where the employee has no chargeable income.
- **Reg. 7** also exempts from deduction emoluments of an exempt employee etc.

**IRD's published PAYE computation** (Responsibilities of Corporations):

> "1. Total Annual Income - Total Tax Deductions = Chargeable Income  
> 2. Chargeable Income x Tax Rate = Tax on Chargeable Income  
> 3. Tax on Chargeable Income - Tax Credits = Income Tax Liability  
> 4. Income Tax Liability ÷ Number of pay periods per year = Tax per pay period"

The older IRD *PAYE Booklet* ("Know Your Income Tax", text prepared by Inland Revenue, 2011) applied the same method with explicit divisors:

> "Weekly paid employees – Divide annual tax by 52  
> F/nightly paid employees – Divide annual tax by 26  
> Monthly paid employees – Divide annual tax by 12"

and worked examples annualised the pay (e.g. monthly salary × 12), deducted the annual TD1 deductions, applied the rate, then divided by 12.

### 5.2 Answer: annualised/pro-rated, not a monthly cap with YTD true-up

T&T PAYE is an **annualised estimated liability spread evenly over pay periods**:

1. Estimate the employee's **annual** emoluments for the year (e.g. monthly taxable pay × 12, plus expected taxable bonuses/overtime if known).
2. Apply the **annual** TD1 deductions, including the **annual** $60,000 cap on the pension/NIS pool.
3. Compute the **annual** tax liability.
4. Divide by pay periods per year (12 for monthly; 52 weekly; 26 fortnightly).

Implications:

- There is **no separate monthly statutory cap**. The $60,000 cap is an annual cap; the apparent monthly equivalent for a steady full-year employee is **$60,000 ÷ 12 = $5,000/month**, but only as a consequence of annualising.
- **No mandatory cumulative YTD true-up** (recomputing YTD chargeable income each month and catching up) is prescribed in the Regulations or IRD formula. The tax tables are designed to spread the annual estimated tax across the pay periods.
- The final reconciliation to actual annual NIS/pension/pay occurs through:
  - the **TD4** certificates issued to the employee by end February (showing actual annual NIS deducted and PAYE deducted);
  - the employee's income tax return / refund claim if actual amounts differ from the estimate; and
  - a revised **TD1** when deductions change (lodged within 7 days of a change; employer recalculates prospectively).

### 5.3 What to use for annual employee NIS in the PAYE estimate

Do **not** annualise NIS by multiplying a 4-Monday month's NIS by 12 — that understates the annual contribution and therefore understates the 70% deduction in 4-Monday months.

Recommended:

- `annual_employee_nis` = sum of projected weekly employee contributions across all contribution weeks in the calendar year (weekly employee amount from the NIBTT class × number of Mondays in each month), assuming constant class.
- For a constant-class 2026 employee: **52 × weekly employee contribution**. For 2025–2027 all have 52 Mondays; 2024 and 2029 have 53.
- Alternatively: YTD actual employee NIS + projection for remaining months (especially if the employee changed class or joined mid-year).
- For monthly payslips, the employee NIS line itself still follows **Mondays in the month** (e.g. 4 × $169.50 = $678.00; 5 × $169.50 = $847.50 for Class XVI in 2026), while the PAYE withholding stays approximately level because it uses the annual estimate.

Example of the difference (2026 Class XVI, $15,000/mo):
- Annual NIS = 52 × $169.50 = $8,814.00 → 70% = $6,169.80 → monthly PAYE = **$1,746.46**.
- Wrongly annualising a 4-Monday month: $678 × 12 = $8,136 → 70% = $5,695.20 → annual tax $118.65 higher → monthly PAYE ≈ **$1,756.35** (about $9.89/mo too high). Avoid this.

### 5.4 What about the annual cap on a monthly payroll?

For a full-year employee claiming the maximum $60,000:
- Annual pool allowed = $60,000.
- Monthly PAYE computed on annual basis; the deduction embedded in annual chargeable income is $60,000 (equivalent to $5,000/mo).
- The cap is **not** prorated down for a part-year employee by the statute (it is a fixed $60,000 annual limit), but actual contributions paid in the part-year will usually be less and the annual return reconciles.
- If pension contributions are lumpy (e.g. $55,000 paid in one month), the annual TD1 declaration/total still determines the annual deduction up to $60,000; monthly withholding does not simply allow the full lump in one month unless the annual estimate includes it. For simplicity and compliance, use the employee's annual TD1 figures and annualise.

### 5.5 Irregular payments (bonus, overtime, retroactive pay)

**Reg. 5(1)** handles these by computing the **marginal annual tax** of the extra payment:

```
extra_tax = tax_on_annual_chargeable_including_payment
          - tax_on_annual_chargeable_excluding_payment
```

The extra tax is withheld from that payment (subject to reg. 7). Important: NIS/pension deductions in the annual estimate should be updated consistently; a bonus may change NIS class for the month and should update annual NIS projection if material.

### 5.6 Mid-year joiners, leavers, salary changes

- The Regulations use **estimated** annual emoluments and deductions; special cases can be directed by the Board (reg. 4(2), reg. 8).
- For a new employee, the employer uses the TD1 and annualised pay. If the employee will only work part of the year, the annual estimate should reflect expected actual annual emoluments where known; otherwise tax may be over-withheld and refunded on return.
- On a revised TD1 or salary change, recompute the annual liability and spread over remaining pay periods (or adopt the revised monthly figure) — the Act does not prescribe a YTD catch-up formula for ordinary salary changes.
- On termination, final pay is subject to PAYE; TD4 is issued for the year.
- Multiple employers at the same time: the Board directs the tax (reg. 4(2)(e)); the $60,000 cap is per person per year, not per employer.

### 5.7 Rounding and tax tables caveat

- The Regulations require use of the **tax tables** prepared by the Board (s. 101; reg. 21). Reg. 4(4)(a) requires **chargeable income rounded to the nearest whole dollar** (50c up) before applying the tables.
- IRD's published calculation is a formula; exact tax-table lookups may differ by a few cents due to whole-dollar rounding and table increments.
- For the app: compute the formula to cents (`round2`), and optionally offer a "nearest-dollar chargeable income" / table-rounding mode. Either way, show the calculation breakdown and label results as estimates; IRD tables/employer's payroll remain final.

### 5.8 Recommended app algorithm (monthly)

```text
function computeAnnualPaye(employee, taxYear):
    grossAnnual     = expectedAnnualTaxableEmoluments(employee, taxYear)
    nisAnnual       = expectedAnnualEmployeeNIS(employee, taxYear)   # 52/53 weeks × class weekly, 0 for Class Z
    pensionAnnual   = employee.approvedPensionAnnuityAnnual          # from TD1 / approved plan
    wnoAnnual       = employee.widowsOrphansAnnual                   # special rule; usually 0
    otherTd1Annual  = cappedNonPoolDeductions(employee, taxYear)     # tertiary, home, alimony, covenants, etc.

    nisDeduction    = 0.70 * nisAnnual
    poolRaw         = nisDeduction + pensionAnnual + wnoAnnual
    poolAllowed     = min(60000, poolRaw)

    chargeable      = max(0, grossAnnual - 90000 - poolAllowed - otherTd1Annual)
    # optional: chargeable = roundToNearestDollar(chargeable)
    taxBeforeCredit = 0.25 * min(chargeable, 1000000) + 0.30 * max(0, chargeable - 1000000)
    annualTax       = max(0, taxBeforeCredit - employee.taxCreditsAnnual)

    monthlyPaye     = round2(annualTax / 12)

    return {
        grossAnnual, nisAnnual, nisDeduction,
        poolRaw, poolAllowed,
        capExcess: max(0, poolRaw - 60000),
        chargeable, annualTax, monthlyPaye
    }
```

On each payslip, compute the **actual current-month NIS** separately (`weekly employee contribution × Mondays in month`) for the NIS deduction line. Keep the annual estimate fields stored per employee/year so mid-year changes can recalculate PAYE.

---

## 6. Worked examples (all TT$)

### Example 1 — 2026, monthly $15,000, no pension/annuity

- Monthly taxable gross: $15,000.00 → annual **$180,000.00**
- NIS 2026: Class XVI (monthly ≥ $13,600), employee **$169.50/week**; 52 Mondays → annual NIS **$8,814.00**
- 70% NIS deduction = 0.70 × $8,814.00 = **$6,169.80**
- Pension/annuity = $0 → pool raw = $6,169.80 (< $60,000) → pool allowed **$6,169.80**
- Personal allowance = **$90,000.00**
- Chargeable = $180,000 − $90,000 − $6,169.80 = **$83,830.20**
- Tax = 25% × $83,830.20 = **$20,957.55**
- Monthly PAYE = $20,957.55 ÷ 12 = **$1,746.46** (1,746.4625 rounded to cents)

On a 4-Monday month the payslip NIS line is 4 × $169.50 = $678.00; on a 5-Monday month $847.50. PAYE remains the annualised monthly figure.

### Example 2 — 2026, monthly $20,000, annual approved pension $55,000 (cap hit; NIS inside cap)

- Annual taxable gross = 12 × $20,000 = **$240,000.00**
- NIS 2026: Class XVI employee $169.50/week × 52 = **$8,814.00**
- 70% NIS = **$6,169.80**
- Approved pension contributions = **$55,000.00**
- Pool raw = $6,169.80 + $55,000.00 = **$61,169.80**
- Cap: pool allowed = **$60,000.00**; excess disallowed = **$1,169.80**
- Chargeable = $240,000 − $90,000 − $60,000 = **$90,000.00**
- Tax = 25% × $90,000 = **$22,500.00**
- Monthly PAYE = $22,500 ÷ 12 = **$1,875.00**

**Why "NIS inside the cap" matters:** If 70% NIS were wrongly treated as *separate* from the $60,000 cap, the deduction in this example would be $55,000 + $6,169.80 = $61,169.80, chargeable income $88,830.20, tax $22,207.55 → $292.45/yr too little tax. The correct tax is $292.45/yr higher than that "NIS outside the cap" result. If pension contributions fill the cap at $60,000 plus $6,169.80 NIS, the entire $6,169.80 is disallowed and correct tax is $1,542.45/yr (25% × $6,169.80) higher than an uncapped calculation.

### Example 3 — Class Z employee (age 65+ / retirement benefit recipient), monthly $20,000, approved annuity $20,000

- Class Z: **no employee NIS deduction**. Employer pays Class Z weekly amount only (Class XVI 2026 Class Z = $25.43/week, employer-only). Employee NIS = **$0.00**.
- 70% NIS deduction = 0.70 × $0 = **$0.00**
- Approved annuity = **$20,000.00** (assuming approved plan)
- Pool raw = $20,000.00 → pool allowed **$20,000.00**
- Chargeable = $240,000 − $90,000 − $20,000 = **$130,000.00**
- Tax = 25% × $130,000 = **$32,500.00**
- Monthly PAYE = $32,500 ÷ 12 = **$2,708.33**

(Without the annuity, chargeable = $150,000, tax = $37,500, monthly $3,125.00. The employer's Class Z contribution does not add any employee deduction.)

### Example 4 — 2027 rates (19.2%), monthly $20,000, approved pension $54,000

- 2027 Class XVI employee = **$200.80/week**; 52 Mondays → annual NIS = **$10,441.60**
- 70% NIS = **$7,309.12**
- Pension = **$54,000.00**
- Pool raw = $61,309.12 → pool allowed = **$60,000.00**; disallowed = $1,309.12
- Chargeable = $240,000 − $90,000 − $60,000 = **$90,000.00**
- Tax = **$22,500.00**; monthly PAYE = **$1,875.00**

This shows the 2027 NIS rate rise increases the 70% NIS raw deduction to $7,309.12 but does not increase the combined relief beyond $60,000 when pension contributions already fill the cap.

### Example 5 — Other TD1 allowance sits outside the $60,000 cap

2026, monthly $15,000 (Class XVI), approved annuity $10,000/yr, first-time home allowance $30,000/yr, 70% NIS $6,169.80:

- Pool raw = $6,169.80 + $10,000.00 = $16,169.80 → pool allowed **$16,169.80** (well below $60,000)
- Chargeable = $180,000 − $90,000 − $16,169.80 − $30,000 = **$43,830.20**
- Tax = 25% × $43,830.20 = **$10,957.55**
- Monthly PAYE = $10,957.55 ÷ 12 = **$913.13**

The $30,000 first-time home allowance does **not** consume the $60,000 pension/NIS pool and is not limited by it.

---

## 7. Edge cases & implementation rules for the app

1. **Store two separate deduction buckets per employee/year:**
   - `s28_15_pool_raw` = `0.70 × employeeNISAnnual` + approved pension + approved deferred annuity + W&O/Legislative items;
   - `otherTD1Deductions` = everything else with its own cap.
2. **Apply cap to the pool only:** `poolAllowed = min(60000, poolRaw)`. Show `capExcess` separately rather than arbitrarily cutting NIS first — the statute sets only an aggregate limit.
3. **Class Z / under 16 / 65+ / 60–64 retired with Retirement Benefit** → employee NIS = 0, 70% NIS deduction = 0. Do not use employer Class Z as employee contribution.
4. **Health Surcharge is separate** and is **not** part of NIS and **not** deductible for PAYE. Only employee NIS enters the 70% calculation.
5. **TD1 gating/approval:**
   - TD1 must be lodged on commencement and within 7 days of a change (reg. 20(2); IRD PAYE page).
   - Claims only for personal allowance, NIS and company group pension plans do not require prior Board approval; claims for tertiary education, first-time home, approved deferred annuity, alimony, or tax credits require Board approval (TD1 notes; IRD approval page). The app should capture whether required approvals are held before applying such deductions.
   - "Approved" plans must genuinely be Board of Inland Revenue approved. TD1 supporting docs note statement must state "This Plan is Approved by the Board of Inland Revenue".
6. **No TD1 / no NIS declaration:** the employer may deduct without allowances (historical PAYE Booklet). In practice the app should prompt for TD1 and allow a toggle if the employee has not submitted/claimed 70% NIS. (Statute allows the deduction; payroll mechanics depend on declaration.)
7. **Approved pension/annuity is 100% deductible** (not 70%); only NIS is 70%. Both share the same $60,000 cap.
8. **Employer contributions** to a pension plan/NIS are generally not employee deductions. Do not include employer NIS/pension in the employee's pool. (s. 27(6) has a narrow deeming rule for an employer contribution paid on behalf of an employee to an approved fund/scheme under s. 27(1)(c); do not generalise it to ordinary employer pension contributions.)
9. **Excess pension/NIS relief above income:** `chargeable = max(0, ...)`; excess is not refundable. Tax credits are separate and applied to tax after rates.
10. **Non-resident employees:** s. 31(1) applies to individuals to whom s. 17 applies (resident). v1 should scope to resident employees; if adding a non-resident flag, disable the NIS/pension personal deduction and personal allowance (except qualifying non-resident 60+ with T&T pension under s. 18).
11. **Year-end reporting:** TD4 and TD4 Supplementary must report actual employee NIS deducted and PAYE deducted; the annual estimate may differ from actual. Store annualised PAYE inputs (`annual_employee_nis`, `pension_annual`, `other_deductions`, `chargeable`, `annual_tax`) in each payslip snapshot for auditability.
12. **2026/2027 rate changes:** only NIS rates and top-class weekly amounts change (2026 16.2%/$169.50; 2027 19.2%/$200.80). The 70% rule, $60,000 cap, $90,000 general personal allowance and 25%/30% bands remain unchanged as at 23 Dec 2026. New 2026 income-tax exemption for benefits from approved deferred annuity/pension plans (Finance Act 2026 s. 8(1)(ta)/(tb)) affects **receipts/pensions**, not the contribution deduction. Surrender before retirement/maturity remains taxable (s. 28(9) as replaced).
13. **Rounding:** use integer cents / decimal-safe rounding (`round2`, half-up) and avoid negative zero; consider optional nearest-dollar chargeable rounding for table parity (reg. 4(4)(a)).
14. **2027 Budget (proposed, not relied on):** proposed pensioner personal allowance $102,000 from 1 Jan 2027 and unchanged $60,000 pool per EY Budget 2027 review; do not hard-code until Finance Act 2027 enacted. General employee allowance remains $90,000 for 2026.

---

## 8. Confidence notes, ambiguities and conflicting secondary sources

### High-confidence findings

- 70% of employee NIS is deductible (s. 31(1)(c)); unchanged through 2026; employee share only; Class Z = $0 deduction. **High** (express statutory text + TD1 + NIBTT Class Z rules).
- $60,000 aggregate cap includes 70% NIS inside the same pool (s. 28(15) + TD1 line 4 total + IRD deductions page). **High**.
- Cap history: $50,000 → $60,000 effective 1 Jan 2022 (Finance (No. 2) Act 2021 s. 7(c)); Finance Acts 2024–2026 did not change it. **High**.
- General formula and tax rates/personal allowance ($90,000) used in worked examples. **High** for statute; **Medium** for any rounding/table differences.

### Medium / open items

1. **Exact IRD tax-deduction table values for 2025/2026**: the Board's current tables were not publicly downloadable from the pages accessed. The calculation method (annualise → ÷ pay periods) is confirmed by the IRD corporations page, the Employment Regulations, and the historical IRD PAYE Booklet. Exact table rounding may move monthly PAYE by a few cents. Treat app output as estimate.
2. **Exact handling of mid-year salary changes / revised TD1 / part-year employment** is not fully set out in the public guidance reviewed; the Board has discretionary direction powers (reg. 4(2), 8). Recommend prospective recalculation on revised TD1 plus year-end reconciliation via return.
3. **Monthly-vs-annual timing of NIS estimate**: the statute bases the deduction on the annual amount paid, but monthly PAYE guidance relies on TD1 annual estimates. Recommended annual estimate is projected Mondays × weekly class amount (52/53 weeks), not current-month NIS × 12.
4. **Employer-paid pension contributions / s. 27(6) deeming**: narrow technical area; not modelled as employee deduction for standard payroll.

### Conflicting / unreliable secondary claims seen online (do not follow)

- A 2026 payroll blog (Paytime) claims "in Trinidad & Tobago, NIS is not deductible from the PAYE base" — **contradicted** by s. 27(1)(d), s. 31(1)(c), TD1 line 4(b), IRD deductions page and every current tax summary. Ignore.
- Some guides treat the $60,000 cap as a monthly cap or apply it to all deductions — **incorrect**; it is an annual cap on the pension/NIS/W&O pool only.
- Some guides say NIS is a "separate" deduction outside the $60k pension cap — **incorrect**; s. 28(15) aggregates s. 31(1), and TD1 line 4 totals 4(a)–(e) under the $60,000 limit.
- Some blogs annualise NIS from the current month (4-Monday month × 12) — **incorrect annual estimate**; use full-year contribution weeks.
- One blog attributes the $60,000 limit to "s. 31(1)(c)" — the cap is actually **s. 28(15)**; s. 31(1)(c) contains the 70% rule.
- Older IRD blank TD1 (`F-TD1--.pdf`, last-modified 2021) still contains legacy $25,000 home allowance and older text; the current IRD forms page links **`F-TD1--2023.pdf`**, which reflects $90,000 personal allowance, $30,000 home allowance and $60,000 cap. Use the 2023 form.

---

## 9. Key source excerpts (for audit file)

**Income Tax Act s. 31(1)(c):**
> "being an insured person within the meaning of the National Insurance Act, has paid a contribution as is mentioned in section 27(1)(d), shall be allowed a deduction of seventy per cent of the annual amount of the contribution so paid."

**Income Tax Act s. 28(15):**
> "Where a person claims a deduction under section 27(1)(c), (d) or (e), section 31(1), and under this section, the deduction shall be limited to an aggregate amount of sixty thousand dollars."

**Income Tax Act s. 18:**
> "In ascertaining chargeable income for any year— (a) an individual to whom section 17 applies; and (b) an individual who is not resident in Trinidad and Tobago and in receipt of pension income accruing or derived from Trinidad and Tobago, is entitled to a personal allowance of ninety thousand dollars."

**Third Schedule Part I, para. 1:**
> "(a) twenty-five cents for every dollar up to $1,000,000 of chargeable income; and (b) thirty cents for every dollar that exceeds $1,000,000 of chargeable income."

**TD1 (2023):**
> Line 4(b) "N.I.S (70% of Employees Contribution)";  
> "Total [Lines 4 (a) to (e)] Limited to $60,000";  
> Note 4: "Contributions/Premiums – (Total lines 4a- 4e limited to 60,000 w.e.f 01-01-2022)";  
> "You are allowed 70 per cent of your National Insurance contributions as a deduction."

**IRD Deductions page:**
> "Contributions/Premiums paid to Deferred Annuity/Tax Savings/Pension Fund Plans and 70% NIS contributions - limited to $60,000 as of 01/01/2022"

**Finance (No. 2) Act 2021 s. 7(c):**
> "in section 28(15), by deleting the words 'fifty thousand dollars' and substituting the words 'sixty thousand dollars'"

**NIBTT Registration — Contributions:**
> "The following are instances in which no deductions are made from the employees wages/salaries and in which the employer only, pays a contribution: Employees under 16 and over 65 years. Employees aged 60 years to under 65 years who have retired, and have started to receive their Retirement Benefit and subsequently returned to work."

**Deloitte T&T Tax Highlights 2026:**
> "An allowance of up to TTD 60,000 is available for contributions to Board of Inland Revenue-approved pension/annuity plans and for 70% of National Insurance Scheme (NIS) contributions."

---

## 10. Quick implementation checklist

- [ ] Store `annualEmployeeNIS`, `annualApprovedPensionAnnuity`, `annualOtherCappedItems` per employee/year; compute `rawPool`, `allowedPool = min(60000, rawPool)`, `capExcess`.
- [ ] Compute `nisDeduction = 0.70 × annualEmployeeNIS`; force `0` if employee Class Z / under 16 / 65+ / 60–64 retired with Retirement Benefit / not insured.
- [ ] Keep `otherTD1Deductions` separate from the $60,000 pool; enforce each own limit; tax credits after tax.
- [ ] Monthly PAYE: annualise expected taxable emoluments and annual TD1 deductions → apply cap → compute annual tax (25%/30%) → divide by 12.
- [ ] Compute monthly NIS line separately from Mondays in month × NIBTT weekly employee amount; do not annualise from current-month NIS.
- [ ] Display transparent breakdown: Gross annual → 70% NIS → Pension/Annuity → Cap applied (pool capped at $60,000, excess shown) → Personal allowance $90,000 → Other TD1 deductions → Chargeable income → Tax → Monthly PAYE.
- [ ] Use `round2` half-up; optional nearest-dollar chargeable rounding for tax-table parity; label estimates; disclaimer that IRD tables and employer/Board determinations prevail.
- [ ] Log 2026/2027 NIS table version used in each payslip snapshot.

---

*End of Track 5 report.*

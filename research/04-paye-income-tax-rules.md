# Track 4 — Trinidad & Tobago PAYE Income Tax Rules (Income Years 2025 & 2026)

**Prepared:** 23 December 2026
**Jurisdiction:** Republic of Trinidad & Tobago (TT)
**Currency:** Trinidad & Tobago dollars (TT$), 100 cents = TT$1.00
**Scope:** Income tax on employment income of resident individuals collected under Pay-As-You-Earn (PAYE); Income Tax Act, Chap. 75:01 (the "Act") and the Income Tax (Employment) Regulations (the "PAYE Regulations"); IRD published guidance; statutory changes through 23 December 2026 (including announcements for 2027).

> This document is technical research for the payslip app. It is not tax advice. Every figure below is tied to a primary statute, gazetted Act, Budget Statement, Bill, or IRD publication. Items I could not verify from a primary source are explicitly flagged as **AMBIGUITY** or **GAP**.

---

## 0. TL;DR — Locked-in facts

| Item | 2025 income year | 2026 income year | Authority / status |
|---|---|---|---|
| **Personal allowance (resident individual)** | **TT$90,000 / year** (TT$7,500 / month equivalent) | **TT$90,000 / year** (unchanged) | Income Tax Act s.18; in force 1 Jan 2023 (Act 21 of 2022); IRD deductions page ("$90,000 as of 01/01/2023"); TD1 (2023) line 1. Not amended by Finance Act 2024, 2025 or 2026. |
| **Personal allowance (non-resident)** | Only if in receipt of TT pension income (s.18(b)) | Same | s.17, s.18(b); TD1 line 1(b). Non-resident employees with TT employment income get **no** allowance per IRD. |
| **Rate 1** | **25%** on first **TT$1,000,000** of **chargeable income** | Same | Third Schedule, Part I, para. 1(a); unchanged since 1 Jan 2017 (Act 10 of 2016). |
| **Rate 2** | **30%** on chargeable income **above TT$1,000,000** | Same | Third Schedule, Part I, para. 1(b). Unchanged in 2025/2026. |
| **70% employee NIS deduction** | 70% of annual employee NIS contribution actually paid | Same (amount changes as NIS rates change) | s.31(1)(c). Not amended in 2025/2026. |
| **Pension / annuity / 70% NIS aggregate cap** | **TT$60,000 / year** | Same | s.28(15); TD1 line 4 total. Not amended in 2025/2026. |
| **NIS contribution table feeding the 70% deduction** | 2025 table (13.2% total) | **Table A10 from Mon 5 Jan 2026 (16.2% total)** | Finance Act 2025 (Act 14 of 2025), NIS Act Second Schedule, Tables A10 & A11. NIS **19.2%** from Mon 4 Jan 2027 (Table A11). |
| **IRD published PAYE formula** | Annualise income → subtract TD1 deductions → apply rates → subtract credits → **divide by pay periods (12 monthly)** | Same | IRD `/corporations` "How to Compute PAYE"; IRD PAYE Booklet (2011). |
| **Statutory PAYE mechanism** | Deduct per BIR "tax tables" (Reg. 4); bonus/retroactive/overtime = difference of table amounts (Reg. 5(1)) | Same | Income Tax (Employment) Regulations regs. 4, 5, 21; Act ss.99–101. |
| **Rounding** | Recommended: compute in cents and round only the **monthly deduction** to the nearest cent (half-up). Reg. 4(4)(a) whole-dollar table rounding is an optional strict-table variant. | Same | Reg. 4(4)(a) applies "for the purpose of applying the tax tables"; see §3.3. Track 9 fixtures use cents-exact. |
| **New 2026 income tax measures (context)** | — | Private pension/deferred-annuity maturity income exempt from 1 Jan 2026; new s.18C animal-shelter deduction; new s.18D Fund-contribution deduction (enacted by Finance Act 2026) | Finance Act 2025 s.15; Finance Act 2026 s.21. None changes the employee PAYE rate/allowance/threshold. |
| **Announced 2027 change** | — | — | Budget 2027 (October 2026) proposes **pensioners'** allowance TT$102,000 from 1 Jan 2027. Finance (No. 2) Bill 2026 cl. 13(e) would insert s.18(2) giving TT$102,000 **only to specified retired public-sector pensioners**. Passed House 15 Dec 2026 and Senate 18 Dec 2026; **not yet assented/gazetted as at 23 Dec 2026**. It does **not** change the TT$90,000 allowance or 25%/30% rates for ordinary employees. |

**Bottom line for the app:** for 2025 and 2026 employee payroll, the PAYE parameters are identical: **TT$90,000 personal allowance; 25% up to TT$1,000,000 chargeable; 30% above; 70% NIS deduction inside a TT$60,000 shared cap**. What changes between 2025, 2026 and 2027 is the **NIS table** (and therefore the 70% NIS deduction amount and net pay), not the PAYE rate schedule.

---

## 1. Sources and verification trail

All primary sources were fetched/read on **23 December 2026**.

| # | Source | URL | What it verifies |
|---|---|---|---|
| S1 | **Income Tax Act, Chap. 75:01**, consolidated to 2024 (official IRD-hosted copy, Office of the Attorney General / Laws of T&T) | https://www.ird.gov.tt/Media/Default/IRDLegislation/Ch2024_75.01-Income-Tax-Act--2024.pdf | s.5 (charge), s.8 (exemptions), s.17–18 (residence/allowance), s.18A, s.28(15) (TT$60k cap), s.31(1) (70% NIS & pension), s.47 (temporary residents), s.48 & Third Schedule Part I (rates), ss.98–101 (PAYE), s.125; Income Tax (Employment) Regulations (regs. 2, 4, 5, 7, 21). |
| S2 | **Income Tax Act page / Legislation index**, IRD | https://www.ird.gov.tt/law-policy/legislation | Confirms S1 is the Act copy currently published by IRD. |
| S3 | **IRD — Pay-As-You-Earn (PAYE)** | https://www.ird.gov.tt/PAYE | PAYE is withholding under the Act + PAYE Regulations; employer duties; TD1 timing; 15th-of-following-month remittance; 25%/$40 penalty + 20% interest; payslips and TD4 required. |
| S4 | **IRD — Responsibilities of Corporations → "How to Compute PAYE"** | https://www.ird.gov.tt/corporations | Official 4-step formula: `Total Annual Income − Total Tax Deductions = Chargeable Income`; `× Tax Rate`; `− Tax Credits = Income Tax Liability`; `÷ number of pay periods = tax per pay period`. |
| S5 | **IRD — Deductions and Required Supporting Documents** | https://www.ird.gov.tt/individual/deductions-and-required-supporting-documents | Personal allowance TT$90,000 "as of 01/01/2023"; history table (2018–2020: TT$72,000; 2021–2022: TT$84,000; 2023: TT$90,000); tertiary education TT$72,000; first-time homeowner TT$30,000 (from 2022, 5 years); pension/annuity + 70% NIS capped TT$60,000. |
| S6 | **IRD Form TD-1 (2023 version)** — Employee's Declaration of Emoluments, Deductions and Tax Credits | https://www.ird.gov.tt/Media/Default/IRDForms/F-TD1--2023.pdf | Line 1 personal allowance TT$90,000 for (a) resident individual, (b) non-resident in receipt of TT pension; line 4(b) "N.I.S (70% of Employees Contribution)"; line 4 total limited to TT$60,000; tax-credit fields; approval rules. |
| S7 | **IRD — International Tax** | https://www.ird.gov.tt/international-tax | Non-resident = present fewer than 183 days in calendar/tax year (subject to treaties); non-residents taxable on TT-derived income; "Non-residents are not entitled to personal tax allowances or deductions (unless physically present ... more than 183 days)". |
| S8 | **Finance Act, 2024** (Act No. 18 of 2024, assented 6 Dec 2024, gazetted 6 Dec 2024) | https://www.ttparliament.org/wp-content/uploads/2024/11/a2024-18g.pdf | Income Tax Act amended only by repealing/substituting s.103A (temporary waiver of interest/penalties). No change to s.18 or Third Schedule. |
| S9 | **Finance Act, 2025** (Act No. 14 of 2025, assented 23 Dec 2025, gazetted 25 Dec 2025) | https://www.ttparliament.org/wp-content/uploads/2025/12/a2025-14g.pdf | s.15 amends Income Tax Act only: Board of Inland Revenue composition/governance (ss.3–3E), new s.18C (animal-shelter deduction). Commencement 1 Jan 2026 (s.23(1)). NIS amendments insert **Table A10 (16.2% from 5 Jan 2026)** and **Table A11 (19.2% from 4 Jan 2027)**. No change to s.18 or Third Schedule. |
| S10 | **Finance Act, 2026** (Act No. 16 of 2026, assented 25 Jun 2026, gazetted 29 Jun 2026) | https://www.ttparliament.org/wp-content/uploads/2026/07/a2026-16g.pdf | s.21 amends Income Tax Act: s.8(1)(ta),(tb),(1B) private pension/deferred annuity exemptions "with effect from January 1, 2026"; new s.18D (contributions to s.43 Exchequer & Audit Act Funds); s.28(9) substitution (surrender before retirement/maturity taxable); s.48O landlord surcharge credit; Third Schedule Part II withholding rates unchanged in the Act (later Bill changes them for 2027). No change to s.18, s.31 or Third Schedule Part I. |
| S11 | **Budget Statement 2026** (Minister of Finance, 13 Oct 2025) | https://www.finance.gov.tt/wp-content/uploads/2025/10/Budget-Statement-2026-for-web.pdf | No change to personal allowance or individual rates. Proposes removal of tax on private pensions from 1 Jan 2026; NIS rate +3% on 5 Jan 2026 and +3% on 4 Jan 2027; retirement-age changes. |
| S12 | **Budget Statement 2027** (Minister of Finance, October 2026; PDF file dated 14-10-26) | https://www.finance.gov.tt/wp-content/uploads/2026/10/2027-Budget-Statement-14-10-26.pdf | Measure 11: "increase the Personal Allowance for pensioners from $90,000 to $102,000 per year ... effect from January 1, 2027." No change to general personal allowance or 25%/30% rates. |
| S13 | **Finance (No. 2) Bill, 2026** (House Bill No. 20 of 2026, introduced 15 Dec 2026) + Minister's statement | https://www.ttparliament.org/wp-content/uploads/2026/12/b2026h20.pdf · https://www.finance.gov.tt/wp-content/uploads/2026/12/Statement-by-the-Minister-of-Finance-in-the-HOR-on-the-Finance-No.-2-Bill-2026.pdf | Clause 13(e) inserts s.18(2): TT$102,000 allowance for specified retired/pensioned members of Police, Fire, Prison, Defence, Teachers' Pension Act, Statutory Authorities, Public Service and Judicial & Legal Service. Clause 21(1): s.13(e) comes into force 1 Jan 2027. Clause 13(j): withholding on distributions 8%→10%, 3%→5%. |
| S14 | **Parliament bill tracker — Finance (No. 2) Bill 2026** | https://www.ttparliament.org/publication/the-finance-no-2-bill-2026/ | House: passed 3rd reading 15 Dec 2026 (26 for, 9 against); Senate: passed 3rd reading 18 Dec 2026 (16 for, 8 against, 6 abstentions). Tracker status as at 23 Dec 2026: "Senate – 3rd Reading and Passage of the Bill"; no assent date shown. |
| S15 | **IRD PAYE Booklet (2011)** — "Know Your Income Tax", Inland Revenue Division | Mirror: https://pdfcoffee.com/paye-booklet-pdf-free.html (original formerly on ird.gov.tt; no longer linked from the current PAYE page) | Historic IRD worked method: annualise weekly ×52 / fortnightly ×26 / monthly ×12; subtract TD1 deductions; tax; divide by pay periods. Examples on 2006–2011 rates/allowances. **Secondary mirror of a dated IRD booklet — use only for the method, not current amounts.** |
| S16 | **Independent corroborating commentary** (not primary; used only to corroborate) | PwC *Budget Insights 2026* & *2027*; Deloitte *T&T Tax Highlights 2026*; KPMG *Finance Act 2026* note | Confirm no change to TT$90,000 allowance, 25/30 rates for 2026; confirm pensioner-only $102,000 proposal for 2027; confirm private pension exemption and NIS tables. |

**Why the statute, not blog posts:** several secondary payroll calculators still show stale figures (e.g., TT$84,000 allowance or "capped at TT$138.10"/old NIS rates, or apply 70% NIS without the cap). The controlling text is S1 read with S9/S10.

---

## 2. Personal allowance — verified

### 2.1 Current law (2025 and 2026)

Income Tax Act, Chap. 75:01, **s.18** (as printed in the 2024 consolidation, S1):

> **18.** In ascertaining chargeable income for any year—
> (a) an individual to whom section 17 applies; and
> (b) an individual who is not resident in Trinidad and Tobago and in receipt of pension income accruing or derived from Trinidad and Tobago,
> is entitled to a personal allowance of **ninety thousand dollars**.

- s.17 applies to an individual **resident in Trinidad and Tobago** (reliefs allowable to residents).
- There is **no age condition** in the current s.18. IRD's own deductions-by-income-year table for 2018–2023 shows a single flat allowance for **all resident individuals**, and the TD1 (2023) has a single TT$90,000 line for resident individuals. Some older IRD material still refers to "60 years and over" (e.g. for non-resident pensioners); the **current s.18(b) text and TD1 impose no age condition** for the non-resident pensioner allowance. Treat older "60+" wording as superseded and confirm with IRD if a case turns on it.
- Statutory amount is **annual**. TT$7,500/month is simply TT$90,000 ÷ 12 (the TD1 and IRD guidance present annual figures; payroll prorates / annualises).

### 2.2 History of the amount

| Income year(s) | Personal allowance | Source |
|---|---|---|
| 2018, 2019, 2020 | TT$72,000 | IRD deductions-by-income-year table (S5); s.18 historical note |
| 2021, 2022 | TT$84,000 | Same (Finance Act 2020, Act 30 of 2020) |
| **2023, 2024, 2025, 2026** | **TT$90,000** | Finance Act 2022 (Act 21 of 2022) amending s.18; commencement note: "Amendments made to section 18 ... took effect on 1st January 2023" (S1 p.4); IRD S5; TD1 S6 |

### 2.3 Did any 2025 or 2026 Budget / Finance Act change it?

**No.** Verified against the enacted texts:

- **Finance Act 2024 (Act 18 of 2024)** — s.4 only substituted s.103A (waiver of interest/penalties). No amendment to s.18 or the Third Schedule.
- **Budget 2026 (13 Oct 2025)** — no proposal to change the personal allowance or the 25%/30% rates. Its income-tax-related proposals were: removal of tax on private pensions (from 1 Jan 2026), NIS contribution-rate increases, retirement-age reform, landlord business surcharge, asset levy, etc.
- **Finance Act 2025 (Act 14 of 2025)** — s.15 touches only ss.2, 3, new 3A–3E (Board governance), and inserts s.18C (animal-shelter deduction). s.23(1) commences s.15 on 1 Jan 2026. **s.18 (TT$90,000) and Third Schedule Part I (25/30) untouched.**
- **Finance Act 2026 (Act 16 of 2026)** — s.21 amends s.8 (private pension exemption), inserts s.18D (Fund contributions deduction), substitutes s.28(9) (early surrender taxable) and inserts s.48O (landlord credit). **s.18 and Third Schedule Part I untouched.**
- PwC's *Tax facts* for Budget 2026 shows "Personal allowance $90,000 (2025) → $90,000 (2026)"; PwC *Budget Insights 2027* shows "Personal allowance TT$90,000 — no change; proposed TT$102,000 for pensioners from 1 January 2027" (S16).

### 2.4 Announced increase effective 2027 — pensioners only (pending assent)

- **Budget 2027 Statement, October 2026** (S12): "I therefore propose to increase the Personal Allowance for pensioners from $90,000 to $102,000 per year ... will take effect from January 1, 2027."
- **Finance (No. 2) Bill 2026**, cl. 13(e) (S13) would insert **s.18(2)**: a retired person within specified public-sector groups is entitled to a personal allowance of **$102,000**:
  - (a) retired member of the TT Police Service in receipt of a Police Service Act pension;
  - (b) retired member of the TT Fire Service in receipt of a Fire Service Act pension;
  - (c) retired member of the TT Prison Service in receipt of a Prison Service Act pension;
  - (d) retired member of the TT Defence Force in receipt of a Defence Act pension;
  - (e) teacher appointed by the Teaching Service Commission in receipt of a Teachers' Pension Act pension;
  - (f) officer appointed by the Statutory Authorities Service Commission in receipt of a Pensions Extension Act pension;
  - (g) public officer appointed by the Public Service Commission in receipt of a Pensions Act pension;
  - (h) public officer appointed by the Judicial and Legal Service Commission in receipt of a Pensions Act pension.
- **Status at 23 Dec 2026:** passed House 15 Dec 2026 and Senate 18 Dec 2026 (S14); not yet shown as assented/gazetted. Treat as **pending law**, and in any event **not applicable to ordinary employees**. The general s.18(1) allowance remains **TT$90,000**, and Budget 2027 proposed no change to the 25%/30% rate schedule.
- **App implication:** 2027 PAYE config for ordinary employees uses **TT$90,000** and rates 25%/30%; only the NIS table changes (Table A11, 19.2%, from 4 Jan 2027). If pensioner payroll is ever added, model the s.18(2) group separately after assent.

---

## 3. Tax brackets and tax computation

### 3.1 Statutory rates

**Income Tax Act, Chap. 75:01, Third Schedule, Part I — Rates of tax payable on chargeable income of a person other than a company** (S1):

> **1.** The rate of tax payable on the chargeable income of a person, other than a company is—
> (a) **twenty-five cents for every dollar up to $1,000,000** of chargeable income; and
> (b) **thirty cents for every dollar that exceeds $1,000,000** of chargeable income.

- Effective from **1 January 2017** (Finance (No. 3) Act 2016, Act 10 of 2016, which replaced the previous flat 25% and first introduced the $1,000,000 threshold). **Unchanged through 2025 and 2026.**
- The $1,000,000 threshold is on **chargeable income** (after the personal allowance and deductions), not gross salary. The 30% band therefore begins at roughly TT$1,090,000+ of gross income for a resident with no other deductions (or ~TT$1,096,169.80 of gross in 2026 for a top-Class-XVI employee: $1,000,000 + $90,000 + $6,169.80 70%-NIS deduction). Those gross crossovers are derived illustrations, not statutory figures.
- s.48: "There shall be levied and paid on the chargeable income of every person tax at the rates set forth in Part I of the Third Schedule."

### 3.2 Tax function

Let `CI ≥ 0` be annual chargeable income in TT$:

```
gross_tax(CI) = 0.25 × min(CI, 1,000,000) + 0.30 × max(0, CI − 1,000,000)
```

Then:

```
annual_tax_liability = max(0, gross_tax(CI) − allowable_tax_credits_year)
```

- **No new brackets or tax rebates** were introduced for 2025 or 2026. The only individual "credits" are the longstanding TD1 tax credits (venture capital, CNG kit/cylinder, solar water heating, National Tax Free Savings Bonds — see §4.4 and Track 7), which are **credits against the tax amount**, not changes to the rate schedule.
- New 2026 deductions (s.18C animal shelter, s.18D Fund contributions) are **deductions in computing chargeable income**, not rebates, and are capped at the lower of 20% of total income or $20,000 (see §4.3 and Track 7).

### 3.3 Rounding (statutory and practical)

- **PAYE Regulations reg. 4(4)(a)** (S1): "For the purpose of applying the tax tables in accordance with subregulation (1)— (a) the chargeable income of an employee or office holder shall be **rounded off to the nearest number of whole dollars, an amount of fifty cents being rounded off to the next highest number of whole dollars**."
- This rounding is literally about **applying the Board's tax tables**. The Board's current tables are not published on ird.gov.tt (see §5.4), so the app computes the statutory formula directly.
- **Recommended convention (cents-exact, used by Track 9's fixtures):** compute annual chargeable income to the cent; apply `0.25 × min(CI, 1,000,000) + 0.30 × max(0, CI − 1,000,000)`; subtract credits; divide by pay periods; **round only the final monthly deduction to the nearest cent (half-up)**. This matches IRD's published 4-step formula as written (it contains no whole-dollar instruction).
- **Optional strict-table variant:** round annual chargeable income to the nearest whole dollar (half-up) before applying rates, then round the monthly deduction to cents. Difference vs cents-exact is at most $0.15/year of tax (e.g. $8,000/mo: $50.92 vs $50.91; $100,000/mo: $23,429.08 vs $23,429.09).
- **AMBIGUITY (minor):** choose **cents-exact** as the app default for consistency with the published IRD formula and Track 9; if the employer insists on literal table-style rounding, expose `strictTableRounding` as a documented flag (and keep the same flag across all calculations). Never mix conventions within a payroll.

### 3.4 Legacy provisions in the Act that should NOT be applied to modern payroll without IRD confirmation

1. **Third Schedule, Part I, para. 2** (still printed in the 2024 consolidation): for a resident individual with chargeable income not exceeding $5,000, "no tax shall be charged", with a marginal-relief band for chargeable income $5,000–$8,500 (tax limited/reduced by formulas). This is a leftover from an earlier rate structure; it is widely treated as a dead letter. IRD's published PAYE method applies 25% from the first dollar of chargeable income, and no modern IRD/industry guidance applies para. 2. **Do not implement in v1; flag for IRD confirmation.** Its potential effect is confined to annual chargeable income between $1 and $8,500 (for 2026, with no other deductions, roughly annual taxable emoluments between about $93,600 and $104,700 depending on NIS class), and even IRD's PAYE tables are not known to apply it.
2. **s.8(1)(k)**: exempts "the income of any **resident** individual where the total income does not exceed **sixty thousand dollars** for a year of income." This $60,000 threshold pre-dates the $90,000 personal allowance and is redundant for resident employees (anyone with total income ≤ $60,000 has chargeable income nil anyway). It does not benefit non-residents. Ignore for PAYE computation.

---

## 4. What goes into chargeable income for payroll

### 4.1 Emoluments (taxable gross)

- **s.100** (and PAYE Reg. 2(1)): "emoluments" means *all salary, wages, overtime, bonus, remuneration, perquisites including the value of board and lodging, stipend, commission or other amounts for services, directors' fees, retiring allowances or pension, arising or accruing in or derived from or received in Trinidad and Tobago and which are assessable to income tax* — excluding profits from a trade/profession carried on by the person.
- Taxable emoluments therefore include (subject to specific exemptions): basic salary/wages, overtime, bonus, commission, acting/shift allowances, taxable housing/rent and other allowances, taxable benefits-in-kind, directors' fees, taxable pensions, gratuities/retiring allowances. The detailed allowance-by-allowance matrix is Track 6; the payroll engine simply needs the **taxable-gross** total from the itemised pay lines.
- **Excluded** from the employee's taxable emoluments: the employer's own NIS contribution; employer reimbursements of business expenses genuinely incurred (subject to exemption rules); exempt allowances/benefits identified in Track 6; statutory severance up to TT$500,000 (s.5(6), separate treatment).

### 4.2 Deductions claimed through the TD1 that reduce PAYE

From TD1 (2023) (S6) and the Act:

| TD1 item | Section | 2025/2026 amount |
|---|---|---|
| 1. Personal allowance | s.18 | TT$90,000 (resident individual; or non-resident with TT pension income) |
| 2. Tertiary education expenses (foreign institution, conditions) | s.10 | Up to TT$72,000 (per household per TD1 note) |
| 3. First-time acquisition of house | s.18A | Up to TT$30,000/year for 5 years |
| 4(a) Government Widows' & Orphans' Fund | s.27(1)(c)/(e), s.31(1) | Actual |
| 4(b) **NIS — 70% of employee's contributions** | **s.31(1)(c)** | **70% of annual employee NIS paid** |
| 4(c) Approved provident/superannuation fund, approved fund or scheme | s.27(1)(c), s.31(1)(b) | Actual |
| 4(d) Approved pension fund plan | s.28, s.31(1)(b) | Actual premiums |
| 4(e) Approved deferred annuity plan | s.28, s.31(1)(b) | Actual premiums |
| **Total of 4(a)–(e)** | **s.28(15)** | **Limited to TT$60,000 in aggregate** |
| 5. Alimony / maintenance under court order (or cohabitation affidavit) | s.10 | Actual / as ordered |
| 6. Tax credits (Venture Capital; CNG kit & cylinder; solar water heating; National Tax Free Savings Bonds) | ss.48A, 48K–48N | Credits against tax, capped; separate from deductions |

**Approval rule (TD1 notes, S6):** claims using **only** Personal Allowance, NIS (70%), and company/group pension plan do **not** need Board approval (the TD1 is lodged directly with the employer). Claims for tertiary education, first-time home, deferred annuity/pension plan, alimony/maintenance and tax credits require the Board's "Certificate of Approval for PAYE Tax Deductions". Employees with two or more sources of emolument income simultaneously also need Board approval (TD1.A; reg. 4(2)(e)). The employer should only use amounts on the TD1 / Certificate of Approval.

**New 2026 deductions not on the 2023 TD1 form:**
- **s.18C** (inserted by Finance Act 2025, in force 1 Jan 2026): deduction for *bona fide* contributions to a registered animal shelter, capped at lower of **20% of total income or $20,000**.
- **s.18D** (inserted by Finance Act 2026): deduction for contributions to a Fund established under s.43 of the Exchequer and Audit Act, same **20% / $20,000** cap.

Neither is a deduction the employer can administer via the current TD1 layout; likely claimed on the annual return. **Recommendation:** do not include them as payroll TD1 presets in v1; mention in "other annual deductions" help text (Track 7). Flag for confirmation if IRD issues an updated TD1.

### 4.3 Annual chargeable-income formula (resident employee)

Let all amounts be annual TT$ (for a current pay period, use the projected annual amounts as in §6):

```
annual_taxable_emoluments
  = Σ taxable pay items for the year
    (basic + taxable allowances + overtime + bonus + commission + taxable BIK + ...)

nis_employee_annual
  = Σ employee NIS contributions actually payable for the contribution weeks in the year
    (for a steady monthly-paid employee in 2025, 2026 or 2027: 52 × weekly employee contribution
     for the employee's NIS earnings class; bonus months may change that month's class)

s28_pool_gross
  = 0.70 × nis_employee_annual
  + approved_pension_fund_plan_premiums
  + approved_deferred_annuity_premiums
  + approved_provident/superannuation/approved_fund_contributions
  + Government Widows' & Orphans' Fund contributions

s28_deduction = min(60,000, s28_pool_gross)          -- s.28(15) cap

other_td1_deductions
  = tertiary_education (≤72,000) + first_time_home (≤30,000)
  + alimony_maintenance + covenanted_donations (≤15% total income, per s.27A) + ...

chargeable_income = max(0, annual_taxable_emoluments − 90,000 − s28_deduction − other_td1_deductions)
```

Then:

```
-- CI = max(0, annual_taxable_emoluments − 90,000 − s28_deduction − other_td1_deductions), computed to the cent
gross_tax = 0.25 × min(CI, 1,000,000) + 0.30 × max(0, CI − 1,000,000)
annual_tax_liability = max(0, gross_tax − tax_credits)
```

**Order of operations is fixed:** taxable emoluments → subtract personal allowance and s.28(15)/TD1 deductions → (optional strict-table whole-dollar round) → apply marginal rate schedule → subtract credits. Tax credits do not reduce chargeable income; they reduce the tax liability (and cannot exceed it: s.48A).

### 4.4 Items that do NOT reduce PAYE chargeable income

- **Health Surcharge** (employee-only weekly charge; separate IRD deduction, not an income-tax deduction — Track 3).
- **Employer's NIS contribution** (not employee income; not deductible by employee).
- **Post-tax voluntary deductions** (credit union savings/loans, staff loans, salary advances, union dues, medical co-pay, etc.) — these come out of net pay after PAYE; they do not reduce taxable income.
- **Non-taxable allowances/reimbursements** (Track 6) — excluded from taxable emoluments altogether.
- **NIS employee contribution in full** — only **70%** is deductible, and only within the $60,000 s.28(15) pool.

### 4.5 Interaction pointer to Track 5

Track 5 owns the detailed proof of the 70% NIS rule (s.31(1)(c)), the $60,000 cap (s.28(15)), and TD1 allowance mechanics. For this report, the controlling points are:
- 70% is of the **employee's** annual NIS contribution actually paid (not the employer's share);
- combined with approved pension/annuity/W&O/fund contributions, total deduction cannot exceed **TT$60,000**;
- the cap is **not indexed** and was unchanged for 2025 and 2026;
- because NIS contributions rose from 13.2% total (2025) to 16.2% (from 5 Jan 2026) and 19.2% (from 4 Jan 2027), the 70% NIS deduction **rises** even though the PAYE rate schedule does not. At a 25% marginal rate, each extra $1 of NIS yields $0.70 of deduction and $0.175 of tax saved (70% × 25%).

---

## 5. PAYE legal mechanics — what the Act and Regulations actually say

### 5.1 Statute

| Provision | Effect |
|---|---|
| **s.98** | Employee must file a declaration (TD1) with the employer; a declaration shall **not** be filed by a person resident outside Trinidad and Tobago. Penalty for failure/false declaration: $10,000 summary conviction. |
| **s.99(1)** | Notwithstanding anything to the contrary, where emoluments arise/accrue/are derived/received in TT, **tax shall be deducted or withheld by the person providing the emolument** in accordance with regulations under s.125. |
| **s.99(4)** | Failure to deduct or remit: 25% of amount or $40 (greater) plus 20% per annum interest (plus offence). IRD PAYE page adds fine up to $30,000 and/or 2 years. |
| **s.100** | Defines "emoluments" for PAYE (see §4.1). |
| **s.101** | The Board "shall from time to time ... prepare **tax tables**" for the purpose of enabling employers to calculate deductions. |
| **s.125** | Power to make regulations, including for deductions by reference to the tax tables prepared under s.101. |
| **s.48 & Third Schedule Part I** | Rate schedule (25%/30%). |
| **s.17, s.18, s.18A, s.28(15), s.31(1)** | Allowances/deductions (above). |
| **s.5(6)** | Severance exemption up to $500,000; excess taxed separately at the employee's average rate for the preceding year. Not normal monthly PAYE. |

### 5.2 Income Tax (Employment) Regulations (subsidiary legislation, printed in S1)

- **Reg. 2(1)** definitions: "chargeable income" = *estimated emoluments of the person concerned for the year of income less the amount of the allowable deductions claimed under a declaration for the time being in force*; "tax tables" = the tables under s.101 prepared per reg. 21.
- **Reg. 4(1)**: every person paying emoluments "shall deduct or withhold therefrom ... such amount as appears in the appropriate column of the tax tables opposite to the range of amounts ... that corresponds to the **chargeable income** of the employee".
- **Reg. 4(2)**: where (b) chargeable income exceeds the highest table amount, (c) casual or seasonal employment, (d) impracticable to use tables, (e) emoluments from more than one source at the same time, or (f) spouses living together both receiving emoluments — **the Board shall direct employers** as to the amount to deduct.
- **Reg. 4(4)(a)**: chargeable income rounded to nearest whole dollar (50c rounds up) for applying the table.
- **Reg. 4(4)(b)**: appropriate column is the one under the total allowable tax credits claimed (or the no-credit column if no declaration/direction).
- **Reg. 5(1)** (as substituted by LN 106/1989): *"Where a payment in respect of a **bonus, a retroactive increase, or any overtime services** is made to an employee, the amount of tax to be deducted shall, subject to regulation 7, be the **difference between**— (a) the amount determined according to the tax tables in respect of the chargeable income **including** the payment; and (b) the amount determined according to the tax tables in respect of the chargeable income **excluding** the payment."*
- **Reg. 5(2)**: every person making a payment for services rendered in TT by a **non-resident**, otherwise than in the course of regular and continuous employment, shall deduct tax in accordance with the no-allowable-credit column of the tax tables.
- **Reg. 7**: no tax to be deducted from emoluments of an employee/office-holder who **does not, in the year of income, have any chargeable income**; exempt employees; emoluments paid outside TT to an employee outside TT; foreign pension/retiring allowance; domestic-service payments in the employer's own residence (unless the Board directs otherwise).
- **Reg. 8**: questions on deduction amounts, casual/seasonal/multi-source cases, or whether a payment is a bonus/retroactive increase are determined by the Board.
- **Reg. 9**: employer pays deducted tax to the Board **on or before the 15th day of the month next succeeding** the month of payment of emoluments.
- **Reg. 21(1)**: tax tables "shall be constructed by the Board with a view to securing that **so far as practicable the tax to be deducted ... may be readily ascertained** and with a view to securing that **so far as practicable the total tax payable in respect of any emoluments is deducted from the emoluments paid during the year**."
- **Reg. 21(2)**: "total tax payable" = total tax estimated to be payable having regard to allowable deductions and tax credits claimed.
- No regulation prescribes a "cumulative year-to-date" arithmetic formula.

### 5.3 What IRD's official employer guidance says

**IRD `/corporations` — "How to Compute PAYE" (S4)** — the published formula:

1. `Total Annual Income − Total Tax Deductions = Chargeable Income`
2. `Chargeable Income × Tax Rate = Tax on Chargeable Income`
3. `Tax on Chargeable Income − Tax Credits = Income Tax Liability`
4. `Income Tax Liability ÷ Number of pay periods per year = Tax per pay period`

**IRD PAYE Booklet (2011) (S15)** — worked examples of the same annualised method:

- Annual emoluments: weekly × **52**, fortnightly × **26**, monthly × **12**.
- Subtract total deductions shown on the TD1 → chargeable income.
- Multiply by tax rate → annual tax liability.
- Divide: weekly ÷ 52, fortnightly ÷ 26, **monthly ÷ 12**.
- Example (monthly): $11,500 × 12 = $138,000; less $90,000 deductions = $48,000 chargeable; × 25% = $12,000; ÷ 12 = **$1,000/month** (2011 allowances/rate context; method unchanged).
- The booklet also says the Board will determine the deduction for **casual/seasonal** workers, **irregular/commission-only** pay, **more than one employment**, and where using the tables is impracticable — consistent with reg. 4(2).
- The booklet reminds employers: "EMPLOYERS MUST NOT ACCEPT ANY INSTRUCTIONS FROM EMPLOYEES TO REDUCE OR CEASE THE DEDUCTION OF TAX FROM THEIR INCOME."

**IRD PAYE page (S3)** — employer duties: deduct each time a payment is made (weekly/fortnightly/monthly); remit by the 15th of the following month via PAYE/Health Surcharge Monthly Return; issue payslips; file PAYE Annual Return/TD4 by end of February; keep records. It says the BIR's responsibility is to "provide Tax Deduction Tables and Instructions".

### 5.4 GAP — the actual current tax deduction tables

- I could **not** locate the BIR's current (2025/2026) Tax Deduction Tables published or linked on `ird.gov.tt`. The PAYE page refers to tax tables and says the BIR provides them, but no table download is linked from the PAYE, corporations, forms or legislation pages checked on 23 Dec 2026. The consolidated regulations say the Board prepares them (s.101/reg. 21) and employers apply the appropriate column (reg. 4).
- Therefore the app cannot literally reproduce the Board's table columns. It computes deductions using the statutory formula that the tables implement: annualised chargeable income × statutory rates ÷ pay periods, cents-exact by default (optional reg. 4(4)(a) whole-dollar rounding, §3.3). For steady monthly salaries this equals the IRD 4-step formula at the annual level and to the cent per month.
- **AMBIGUITY / ACTION:** Before commercial release, confirm with IRD PAYE Section whether current monthly tables produce any difference from the annualised formula (e.g. due to different rounding per pay period, or legacy Third Schedule para. 2). Keep the calculation breakdown on the payslip/transparency drawer so the employer can justify the figure.

---

## 6. Monthly PAYE calculation methods

Two families of methods are used in T&T payroll practice. **Both use the same annual liability function; they differ in how changes during the year are spread.**

### 6.1 Method A — IRD published annualised (static) method

For a monthly-paid employee in month `m` (or on each regular pay run):

```
annual_taxable        = monthly_taxable_emoluments × 12
annual_employee_nis   = projected annual employee NIS for the year
                        (52 × weekly employee contribution in 2025/2026/2027 for steady
                         monthly pay; use the NIS module's Monday count by month)
s28_deduction         = min(60,000, 0.70 × annual_employee_nis + annual_approved_pension/annuity/...)
chargeable_income     = max(0, annual_taxable − 90,000 − s28_deduction − other_annual_td1_deductions)   -- to the cent
annual_tax            = max(0, 0.25 × min(chargeable_income, 1,000,000) + 0.30 × max(0, chargeable_income − 1,000,000) − annual_tax_credits)

monthly_paye          = round_half_up_cents(annual_tax / 12)
```

(For weekly-paid: annualise × 52 and divide by 52; fortnightly: × 26 and ÷ 26. IRD's formula divides by "number of pay periods per year".)

**Properties:** simple, matches IRD's published examples; monthly PAYE is constant when pay/TD1 claims are constant; year total equals 12 × monthly (≈ annual tax, subject to rounding). **Weaknesses:** a mid-year joiner is taxed as if the monthly salary ran all 12 months (over-withholds); bonuses/one-offs annualised × 12 would massively over-withhold unless handled separately; variable pay/allowances and 4-vs-5-Monday NIS months cause small mismatches against the actual annual liability; the final actual liability is only trued-up when the employee files a return (or Board direction).

### 6.2 Method B — Cumulative year-to-date (YTD) true-up

This is the "projected annual tax, less what has already been withheld, spread over the remaining pay periods" engine used by modern payroll systems. **There is no explicit cumulative formula in the PAYE Regulations or in IRD's published employer guide**; it is an implementation method consistent with reg. 21(1)'s objective that the total tax payable for the year is deducted during the year (and with reg. 4(2) Board directions for irregular cases). For a steady monthly salary from January with constant claims it produces **the same monthly amount as Method A** (T/12, to rounding), and it preserves that result through changes.

Definitions at a pay run in month `m` (1 = January … 12 = December); `r = 13 − m` = number of pay periods remaining **including** this one (Dec: r = 1). For a leaver, set `r = 1` on the final pay. `YTD_paye` is PAYE withheld **before** this run.

```
-- 1. Project the year's taxable emoluments.
--    One-off items already paid are in YTD actuals and do not recur;
--    future months are projected at the current regular taxable pay.
annual_taxable_baseline = YTD_taxable_before
                        + current_regular_taxable
                        + (r − 1) × regular_taxable_expected_for_future_months
                        -- default: regular_taxable_expected = current_regular_taxable

-- 2. Project annual employee NIS (from the NIS module, Monday by Monday,
--    using the projected class for each month; a one-off bonus in this month
--    may lift this month's class and therefore this year's NIS).
annual_nis_baseline = YTD_nis_before + current_regular_nis + projected_future_nis(no one-off)
annual_nis_with_one_off = YTD_nis_before + current_nis_with_one_off + projected_future_nis(no one-off)

-- 3. Annual liability helper (same as §6.1: personal allowance, s.28 cap, TD1, cents-exact; credits):
T(taxable, nis) = annual_tax_liability(taxable, nis)

T_base    = T(annual_taxable_baseline, annual_nis_baseline)              -- annual liability without this month's one-off
T_with    = T(annual_taxable_baseline + one_off_this_month, annual_nis_with_one_off)

-- 4. Tax on a bonus / retroactive increase / overtime one-off (Reg. 5(1) difference):
one_off_tax = max(0, T_with − T_base)

-- 5. Regular PAYE: spread the uncollected balance of the baseline annual liability over the remaining pay periods.
regular_paye = max(0, (T_base − YTD_paye) / r)

-- 6. Amount to deduct this month:
paye_this_month = round_cents(regular_paye) + one_off_tax      -- one_off_tax already rounded if any
```

After this month, `YTD_taxable` and `YTD_paye` include the amounts; next month the projection re-runs. In December (r = 1) the formula collects `T − YTD_paye`, so the 12-month PAYE total equals the annual liability exactly (to the cent).

**Why step 4 + step 5 work together (bonus paid in month m):**
- Step 4 withholds the full incremental annual tax attributable to the one-off in the payment month — the literal outcome of reg. 5(1)'s "difference between ... including the payment ... excluding the payment".
- Because the one-off then sits inside `YTD_taxable` for later months, `T_base` later equals the annual liability including the bonus; since `YTD_paye` already contains the full `one_off_tax`, the remaining spread in step 5 returns to the regular monthly amount. Result: the bonus's full tax is collected in the bonus month, subsequent months unchanged, and the year total equals `T_with` exactly.

**If the bonus were simply left in the projection (no step 4):** it would be spread over the remaining r months — valid alternative timing, same year-end total, but not the literal reg. 5(1) "difference" treatment. **Recommendation:** implement the reg. 5(1) top-up (step 4) as the default for explicitly flagged one-off payments.

**If `T_base − YTD_paye` is negative** (over-withheld earlier in the year, e.g. pay cut, correction, leaver): regular_paye = 0 for the month, and the negative balance must be flagged as an over-withholding to be refunded/credited (employer policy or employee claim via return/reg. 23/24 complaint; do not silently increase net pay unless the employer chooses to refund). Under reg. 7(a) no tax is deductible where there is no chargeable income for the year.

### 6.3 Worked illustration of Method B (steady salary)

Employee on **TT$15,000/month**, 2026, no TD1 claims except the standard personal allowance and 70% NIS; NIS Class XVI employee $169.50/week; 52 weeks:

- `annual_nis = 169.50 × 52 = 8,814.00`; 70% = `6,169.80` (below $60,000 cap); `chargeable = 180,000 − 90,000 − 6,169.80 = 83,830.20`; tax = 83,830.20 × 25% = **20,957.55**; Method A monthly = 20,957.55 / 12 = **1,746.4625 → 1,746.46**.
- Method B (cents-exact): Jan–Jun and Aug, Oct, Dec = 1,746.46; Jul, Sep, Nov = 1,746.47 (the 5c annual residual spread by the true-up); sum = **20,957.55** exactly. (Method A's fixed 1,746.46 × 12 = 20,957.52 is 3c short; the final-period true-up closes it.)

### 6.4 Worked illustration of Method B with a bonus

Same employee, **TT$10,000 bonus paid in June 2026**:

- Annual taxable with bonus = 190,000; NIS unchanged (already Class XVI) = 8,814; 70% = 6,169.80; chargeable = 93,830.20; tax = **23,457.55**.
- `one_off_tax = 23,457.55 − 20,957.55 = 2,500.00` (25% × $10,000).
- June: regular 1,746.46 + 2,500.00 = **4,246.46**; Jul–Dec follow the same rounding pattern as the no-bonus schedule (1,746.47 in Jul/Sep/Nov, 1,746.46 otherwise); full-year total = **23,457.55**.
- If the bonus were paid in **December**: Nov YTD = 19,211.09 (per Method B rounding), Dec regular = 20,957.55 − 19,211.09 = 1,746.46; Dec total = 1,746.46 + 2,500.00 = **4,246.46**; year total 23,457.55. The YTD true-up settles the year to the cent regardless of bonus timing.

### 6.5 Comparison summary

| Aspect | Method A (static annualised) | Method B (cumulative YTD true-up) |
|---|---|---|
| Source basis | IRD 4-step formula + 2011 booklet; reg. 21 objective | Implementation pattern; reg. 21 objective; reg. 5 for one-offs |
| Steady monthly salary, full year, from January | T/12 every month | Same (T/12, rounding true-up in Dec) |
| Mid-year joiner / leaver | Over-withholds (taxes as if 12 months of current pay) | Project actual year income → correct annual liability |
| Bonus / one-off | Must handle separately (reg. 5) or it annualises ×12 (wrong) | Reg. 5 top-up in payment month + clean reversion |
| Variable pay / allowances | Re-annualises each month, can oscillate | Smooths true-up over remaining months |
| 4 vs 5 Monday NIS months | Monthly PAYE based on projected annual NIS can stay constant while actual NIS varies | Same annual projection; actual YTD NIS tracked; year total reconciles |
| Mid-year salary change | Recalculates T/12 at new salary (prior months not adjusted) | Adjusts remaining months so year total = projected annual liability |
| TD1 change mid-year | New T/12 going forward | Balance spread over remaining months |
| December / leaver | No statutory true-up mechanism in formula | Automatic year-end true-up to annual liability |
| Alignment with IRD published examples | Exact | Exact for steady cases; same annual total always |

### 6.6 Recommendation for the payslip app

**Adopt Method B (cumulative YTD true-up) as the engine for v1, with reg. 5(1) one-off top-ups, and show Method A's T/12 as an informational "annualised check" in the calculation-breakdown drawer.** Rationale:

1. The app stores paid payslips and YTD aggregates per employee per tax year (already required for the payslip YTD summary). That is exactly the data Method B needs.
2. It handles the real small-business cases — mid-year hires, leavers, bonuses/commissions, variable overtime, mid-year TD1 update — without over-withholding or manual corrections, and guarantees the TD4 year total equals the annual liability.
3. For the plain-vanilla employee (steady monthly salary from January, no bonus), **it produces the exact IRD 4-step result** (e.g. $15,000/mo → $1,746.46/mo; $8,500/mo → $167.04/mo), so it can be reconciled line-by-line to IRD's formula and any accountant's check.
4. It stays within reg. 21(1)'s purpose and the annual liability set by the Act; for irregular/one-off pay, reg. 5(1)'s difference rule is implemented explicitly.
5. Rounding: use half-up cents; carry YTD in cents; compute chargeable income and annual tax cents-exact (no whole-dollar rounding by default); round each monthly deduction to cents and let the final pay period true up the residual. Expose `strictTableRounding` only if an employer wants reg. 4(4)(a) table-style rounding, and never mix conventions.

**Guardrails to include in the app:**
- Always recompute using the **tax year of the pay date** (calendar-year config: 2025, 2026, 2027). If a pay date crosses into a new year, reset YTD and switch rules/NIS table.
- Snapshot on each payslip: projected annual taxable, projected annual NIS, s.28 deduction used, chargeable income (cents), annual tax, one-off tax, YTD PAYE before/after, method name/version, rounding mode, and the IRD static-check monthly figure.
- If `employee.taxResidency === 'non-resident'` → different engine/flag (see §8), default disabled.
- If employee has **multiple concurrent employers** or **more than one source of emolument income** → show a warning that Board approval/direction is required (reg. 4(2)(e), reg. 8); the app assumes single-employer data.
- If unpaid leave / no pay in a month → don't run PAYE; still let the projection use expected future pay only if the employee remains active (default: remaining months at regular pay; if leaver, r = 1 on final pay).
- Disclaimer in the app: estimates based on published IRD/NIBTT rules; employer remains responsible for remittances and confirming TD1/Board directions.

**Simpler alternative (if product wants a minimal v1):** Method A (T/12) with reg. 5 bonus top-up, plus a manual "true-up/December adjustment" button. But this leaves mid-year joiners over-withheld and is harder to defend in practice. Method B is only marginally more code given YTD already exists.

---

## 7. Worked examples — 2026 canonical values

All examples: resident employee, no TD1 items other than personal allowance and 70% NIS, 2026 NIS Table A10 (from 5 Jan 2026), 52 Mondays. **Cents-exact convention (matches Track 9):** chargeable income to the cent, tax computed, divided by 12, rounded half-up to cents.

| # | Monthly taxable pay | NIS class / employee weekly | Annual employee NIS | 70% NIS deduction | Annual chargeable income | Annual tax (25% / 30%) | **Monthly PAYE (cents-exact)** |
|---|---|---|---|---|---|---|---|
| A | **$7,000** | Class IX (6,457–7,409.99) / $86.40 | $4,492.80 | $3,144.96 | 0 (84,000 − 90,000 − 3,144.96 < 0) | 0.00 | **$0.00** |
| B | **$8,000** | Class X (7,410–8,276.99) / $97.70 | $5,080.40 | $3,556.28 | 2,443.72 | 610.93 | **$50.91** |
| C | **$8,500** | Class XI (8,277–9,272.99) / $109.40 | $5,688.80 | $3,982.16 | 8,017.84 | 2,004.46 | **$167.04** |
| D | **$15,000** | Class XVI (≥$13,600) / $169.50 | $8,814.00 | $6,169.80 | 83,830.20 | 20,957.55 | **$1,746.46** |
| E | **$100,000** | Class XVI / $169.50 | $8,814.00 | $6,169.80 | 1,103,830.20 | 281,149.06 | **$23,429.09** |

Notes:
- **C vs no-NIS-deduction:** without the 70% NIS deduction, $8,500/mo would give chargeable $12,000 → tax $3,000 → $250.00/mo. The 70% NIS relief reduces PAYE to **$167.04** (a saving of $82.96/mo). This is the "exact effect of 70% NIS" for that salary.
- **PAYE threshold with 70% NIS:** at $7,000/mo PAYE is $0. The 70% NIS deduction adds ~$3,556 to the effective zero-tax band; annual chargeable income first turns positive just above **$7,796.36/mo** (derived: (90,000 + 3,556.28)/12; Class X, 52 weeks). At $7,797/mo, annual chargeable is $7.72 → annual tax $1.93 → **$0.16/mo**. Without any NIS relief the break-even is exactly $7,500/mo. Derived, not statutory.
- **B–E:** $8,000 → 2,443.72 × 25% = 610.93 → 50.9108 → $50.91; $8,500 → 8,017.84 × 25% = 2,004.46 → 167.0383 → $167.04; $15,000 → 83,830.20 × 25% = 20,957.55 → 1,746.4625 → $1,746.46; $100,000 → 250,000 + 30% × 103,830.20 = 281,149.06 → 23,429.0883 → $23,429.09.
- **Strict-table variant (reg. 4(4)(a)):** rounding CI to the whole dollar first would give B $50.92 (CI 2,444 → tax 611.00), C $167.04 (CI 8,018 → 2,004.50), D $1,746.46 (CI 83,830 → 20,957.50), E $23,429.08 (CI 1,103,830 → 281,149.00). Use one convention app-wide; Track 9 uses cents-exact.

### 7.1 Bonus illustration ($15,000/mo + TT$10,000 bonus)

- Without bonus: annual chargeable 83,830.20; tax 20,957.55.
- With bonus (same month, NIS already capped at Class XVI): annual income 190,000; chargeable 93,830.20; tax 23,457.55.
- Reg. 5(1) bonus tax = **$2,500.00** (25% × 10,000) deducted in the bonus month.
- Payslip for bonus month: regular $1,746.46 + bonus tax $2,500.00 = **$4,246.46** total PAYE (June example); the year's total PAYE = **$23,457.55**.
- Strict-table variant: base 20,957.50, with-bonus 23,457.50, bonus 2,500.00, year total $23,457.50.

### 7.2 Bonus illustration (30% band): $100,000/mo + TT$20,000 bonus

- Without bonus: annual chargeable 1,103,830.20; tax 281,149.06.
- With bonus: annual chargeable 1,123,830.20; tax = 250,000 + 30% × 123,830.20 = 250,000 + 37,149.06 = **287,149.06**.
- Bonus tax = **$6,000.00** (30% × 20,000). Note the bonus is taxed at the marginal 30% because the employee is already above $1m chargeable; a bonus that pushes a lower earner across $1m is split between 25% and 30% automatically by the piecewise tax function.

### 7.3 Mid-year joiner — July start on $10,000/mo (2026)

- **Method B (recommended):** projected 2026 taxable = 6 × 10,000 = **60,000** (no prior YTD); annual NIS = 6 months of Mondays × Class XII $122.00 = ~26 weeks × 122 = 3,172; 70% ≈ 2,220.40; chargeable = 60,000 − 90,000 − 2,220.40 < 0 → **$0 PAYE** each month (reg. 7(a) also says no deduction where no chargeable income). Total PAYE = **$0**.
- **Method A (static annualised, for contrast):** annualises 10,000 × 12 = 120,000; NIS 6,344; 70% 4,440.80; CI 25,559.20; tax 6,389.80; monthly **$532.48** × 6 = **$3,194.88** withheld — all of which exceeds the actual annual liability of $0 and would have to be refunded/reclaimed. This is why cumulative true-up is recommended.

### 7.4 2026 vs 2027 NIS schedule effect on PAYE ($15,000/mo, top class)

| Item | 2026 (Table A10, 16.2%) | 2027 (Table A11, 19.2%) |
|---|---|---|
| Weekly employee NIS (Class XVI) | $169.50 | $200.80 |
| Annual employee NIS (52 Mondays) | $8,814.00 | $10,441.60 |
| 70% NIS deduction | $6,169.80 | $7,309.12 |
| Annual chargeable income | $83,830.20 | $82,690.88 |
| Annual tax (25%) | $20,957.55 | $20,672.72 |
| **Monthly PAYE** | **$1,746.46** | **$1,722.73** |
| Employee NIS per year | $8,814.00 | $10,441.60 (+$1,627.60) |

The 19.2% NIS table reduces PAYE slightly (more 70% deduction) but the employee's NIS deduction rises much more, so **net pay falls** unless salary rises. PAYE allowance/rates are unchanged.

### 7.5 With an approved pension contribution ($15,000/mo + $12,000/yr pension)

- 70% NIS 6,169.80 + pension 12,000 = 18,169.80 (below $60k); chargeable = 180,000 − 90,000 − 18,169.80 = 71,830.20; tax 17,957.55; **monthly $1,496.46** (saving $250.00/mo = 12,000 × 25% / 12).
- If pension premiums plus 70% NIS exceed $60,000, cap the pool at $60,000 (e.g. $60,000/mo salary, $60,000 pension: 70% NIS 6,169.80 + 60,000 = 66,169.80 → cap 60,000; chargeable 720,000 − 90,000 − 60,000 = 570,000; tax 142,500; monthly $11,875.00).

---

## 8. Non-resident vs resident rules

### 8.1 Statute and IRD practice

- **Charging basis — s.5(2):** for income arising outside TT to a person **not ordinarily resident or not domiciled** in TT, tax is payable on the amount **received** in TT; however, where an **employment or office is exercised in TT**, the gains/profits are treated as income arising in TT and taxed **whether received in TT or not**. Residents are taxed on worldwide income (s.5(1)).
- **Residence definition:** the Income Tax Act does **not** define "resident", "ordinarily resident" or "domicile" for individuals and contains **no statutory 183-day test**. Those are common-law/administrative tests.
- **IRD administrative practice (S7):** "A non-resident (for tax purposes) is an individual present in Trinidad and Tobago ... for a period of **fewer than 183 days** in a calendar/tax year (subject to the Permanent Establishment Article in Trinidad and Tobago signed Tax Treaties)." Residents taxed on worldwide income; non-residents only on TT-derived income unless exempt/treaty relief; "**Non-residents are not entitled to personal tax allowances or deductions** (unless they are physically present in Trinidad and Tobago for more than 183 days during the tax year)." Non-residents must visit the **International Tax Unit** for evaluation.
- **s.47 — temporary residents:** tax is not payable on income arising outside TT of a person in TT for a temporary purpose only, without intent to establish residence, who has not actually resided in TT for six months in the year of income (foreign income only; TT employment income remains taxable under s.5(2) proviso).
- **s.17 & s.18:** the personal allowance is for residents (s.17) and for non-residents **in receipt of TT pension income** (s.18(b)). A non-resident employee earning TT salary does not get the $90,000 allowance.
- **s.98(1):** "a declaration shall not be filed by a person resident outside Trinidad and Tobago" — i.e. a non-resident does not submit a TD1 and gets no TD1 deductions/credits. **Reg. 5(2):** payments for services rendered in TT by a non-resident, otherwise than in regular and continuous employment, are taxed using the no-allowable-credit column of the tax tables.
- **Older IRD PAYE Booklet (2011):** non-resident under 60 in receipt of TT emolument income is taxed under PAYE on total TT income with no deductions/allowances/credits; non-resident 60+ in receipt of TT pension income was allowed the personal allowance (now reflected in s.18(b) without an age condition).
- **Treaties:** T&T has double taxation treaties that can alter taxing rights/residence for nationals of treaty partners (e.g. short-stay business visitors). Treaty relief is fact-specific and administratively handled by IRD's International Tax Unit. Do not attempt treaty logic in the app.
- **Health Surcharge and NIS** for non-residents are separate regimes (Tracks 1–3); do not assume they match income-tax residency. (E.g., Health Surcharge applies to employed persons aged 16–59 liable to pay NIS, subject to Track 3 rules.)

### 8.2 Scope for v1 and the "non-resident flag"

**Recommendation: scope v1 PAYE computation to resident individuals; include a simple `taxResidency` flag but not a full non-resident engine.**

- Store `taxResidency: 'resident' | 'non-resident'` per employee (default `'resident'`) plus optional `residencyNote`.
- If `'non-resident'` is selected:
  - **Recommended safe behaviour:** show a prominent warning that the employer should obtain IRD International Tax Unit evaluation; disable the personal allowance and all TD1 deductions/credits; and (optionally) compute a clearly-labelled estimate using the same 25%/30% rate schedule on total TT taxable emoluments with **zero allowance** (which matches IRD's stated treatment for an employee non-resident under 60 without treaty relief), no 70% NIS deduction, no TD1 items, and reg. 5(2) no-credit basis. Do **not** apply TD1, aged-60, pensioner or treaty assumptions.
  - Block/warn for non-residents who are 60+ in receipt of TT pension income (s.18(b) $90,000 allowance applies) or who have been present ≥183 days (IRD says allowances may then apply) — those need manual review.
- Because a wrong non-resident computation carries treaty/penalty risk and small T&T businesses rarely run non-resident payroll without advice, a **hard-gated flag with warning + "estimate only"** is better than silently ignoring residency.

---

## 9. Special rules and edge cases

| Situation | Rule | App behaviour / recommendation |
|---|---|---|
| **Bonus / 13th-month / performance bonus** | Part of "emoluments" (s.100; reg. 2); **reg. 5(1)** difference rule: tax = table amount on chargeable income including payment − table amount excluding payment. Equivalent here: `T(annual taxable incl. bonus) − T(annual taxable excl. bonus)`, including any extra NIS deduction impact. | Flag pay line as one-off `bonus`; use Method B step 4 top-up in payment month. Show breakdown. NIS class for the month may rise (Track 2) — include extra employee NIS in the 70% projection. |
| **Retroactive pay increase / back pay** | Reg. 5(1) treats "retroactive increase" like a bonus: difference rule. | Treat as one-off (or, if employer prefers, as correction to projection — but default one-off top-up). |
| **Overtime** | "Emoluments" includes overtime; reg. 5(1) lists "any overtime services" in the difference rule. But regular/recurring overtime can be treated as part of regular taxable pay and annualised. 2011 booklet treats overtime where TD1 was already applied via no-deductions method (dated). **AMBIGUITY:** whether one-off vs recurring overtime. | Default: recurring overtime included in `regular_taxable` and projected; irregular/one-off overtime flagged as `one_off` and taxed via reg. 5(1) difference. Document in help. |
| **Commission** | Emoluments; irregular/commission-only pay is a Board-direction case under reg. 4(2)(d) & reg. 8 and the 2011 booklet. | If commission is regular and predictable, include in regular taxable; if irregular, treat as one-off in Method B (same result as Board direction to use annualised/cumulative estimate). Warn for commission-only employees to confirm with IRD. |
| **Part-year / mid-year joiners** | Personal allowance is annual (full $90,000 for a resident for the year); chargeable income is annual; reg. 7(a) no deduction where no chargeable income. | Method B projects only actual remaining months → correct low/zero PAYE. Do not use static Method A for joiners. |
| **Leavers / final pay** | Annual liability is based on actual year emoluments; employer must issue TD4 by end of February and remit PAYE by 15th of following month. | On final pay set r = 1 to true-up the year. If YTD PAYE exceeds liability, set PAYE = 0 and flag over-withholding for refund/claim. |
| **Unpaid leave / no-pay month** | No emoluments → no PAYE that month; annual projection falls if future expected pay falls; reg. 7(a). | Allow a zero-pay month; keep YTD; recompute projection using updated expected future pay. |
| **Salary increase / decrease mid-year** | Annualised liability changes; reg. 4 tables reapply from the change. | Method B recomputes projected annual taxable using YTD actual + remaining × new regular pay; balance spreads over r. |
| **Mid-year TD1 change (new/approved TD1)** | TD1 must be filed within 7 days of change (s.98/reg. 20(2)); reg. 26 requires further declaration if deductions decrease; employer uses declaration in force. | Store effective-from date; recompute annual deductions from that date; Method B spreads the tax adjustment over remaining months. For approved claims (tertiary, home, alimony, pension/annuity, credits) require certificate/approval reference. |
| **Multiple employments / second income source** | Reg. 4(2)(e); Board directs deductions; TD1 must list all sources; TD1.A approval. | Show a blocking/warning banner; v1 computes single-employer only. |
| **Casual / seasonal workers** | Reg. 4(2)(c); Board direction; 2011 booklet says table-based deductions over short periods can far exceed annual liability. | Out of scope v1; flag for Board direction; Method B would handle actual annual income but Board direction should be sought. |
| **Directors' fees / office-holders** | "Employee" excludes office-holder, but "employer" includes payer to office-holder; emoluments include directors' fees (s.100). PAYE applies. | Support as pay type; irregular fees → one-off treatment. |
| **Pension income (employer pension payroll)** | Paired with s.8(1)(ta)/(tb): from 1 Jan 2026 income from approved deferred annuity plans (purchased by resident, maturing age 50–70) and approved pension fund plans (on maturity, contributions by/on behalf of resident) is **exempt**; surrender before retirement/maturity remains taxable (s.28(9)). Public-sector pensions remain taxable (subject to 2027 proposal). TD4 type "Pension" exists. | Not v1 employee payroll. Flag: do not compute PAYE on newly exempt private pension income from 1 Jan 2026; Finance Act 2026 received assent 25 Jun 2026 (gazetted 29 Jun 2026) — confirm treatment of earlier 2026 withholding with IRD. 2027 $102k allowance is for qualifying public-sector pensioners only, pending assent. |
| **Severance / redundancy / ill-health termination** | s.5(6): first $500,000 exempt; remainder taxed separately at average rate for preceding year, not included in chargeable income; TD4 type "Severance". | Out of v1 scope; offer as separate calculation or warning. |
| **Tax credits on TD1** | Credits reduce annual tax liability after rate computation; cannot exceed tax assessed (s.48A). TD1 fields: venture capital; CNG kit & cylinder; solar water heating; National Tax Free Savings Bonds. Some carry forward up to 3 years (IRD table note). | Optional advanced TD1 section; require certificate/approval; subtract from annual tax in `T(...)` before spreading. Track 7 owns detail. |
| **New s.18C/s.18D deductions (2026)** | Animal-shelter donations and s.43 Fund contributions: deduction capped at lower of 20% of total income or $20,000; not on 2023 TD1. | Not in payroll TD1 v1; mention as annual-return deductions; flag for IRD guidance/updated TD1. |
| **Covenanted donations** | Deduction up to 15% of total income; TD1 approval required? IRD deductions page lists under annual return; 2011 booklet. | Track 7; optional annual-relief section only if TD1/approval supports. |
| **Employees under 16 / 60+ / pensioners** | Personal allowance has no age condition; Health Surcharge and NIS Class Z age rules are separate (Tracks 1–3). | Do not change PAYE allowance by age. NIS 70% deduction may be nil for Class Z (no employee NIS) → correctly reduces s.28 deduction. |
| **Multi-currency / foreign income** | Out of scope v1; worldwide basis for residents. | Warn; TT$ payroll only. |

---

## 10. Interaction with NIS, Health Surcharge and other levies

- **NIS employee contributions** reduce PAYE only through the **70% deduction** inside the **$60,000** s.28(15) pool. NIS itself is computed by the NIS module (Tracks 1–2): weekly employee amount by earnings class × number of Mondays in the month. The PAYE projection needs the **projected annual employee NIS** = sum over contribution weeks in the calendar year (52 for 2025, 2026, 2027; 53 in years with 53 Mondays — e.g. 2024 had 53). Do not approximate with 12 × a 4-Monday month; for steady pay use 52 × weekly amount. NIS table switches on the first Monday of January: **5 Jan 2026** (Table A10, 16.2%) and **4 Jan 2027** (Table A11, 19.2%).
- **NIS Class Z** (no employee contribution; employer pays Class Z only, per Table A10) → employee NIS = 0 → no 70% deduction from NIS; PAYE is computed without it.
- **Health Surcharge** is an employee-only weekly deduction ($8.25 or $4.80 per week × Mondays in month, exemptions under 16 / 60+ etc. — Track 3). It is **not** deductible for PAYE and **not** part of taxable emoluments.
- **Employer NIS share** is a payroll cost, not employee income and not a deduction for the employee.
- **Unemployment Levy**: not an employee payroll deduction; it applies only to petroleum companies (Budget 2027 measures raise it from 5% to 8% on petroleum companies' taxable profits from 1 Jan 2027). **No employee withholding.**
- **Remittance (IRD):** PAYE + Health Surcharge monthly return and payment due **on or before the 15th of the following month** (s.99; reg. 9; IRD PAYE page). Penalty for late payment: 25% of deduction or $40 (greater) plus 20% p.a. interest (s.99(4)).
- **Year-end:** TD4 certificate to each employee by **last day of February** following the income year; PAYE Annual Return (TD4 summary) to IRD; IT76 where applicable.

---

## 11. Ambiguities, gaps and verification checklist

| # | Issue | Impact | Recommendation |
|---|---|---|---|
| 1 | **Current BIR Tax Deduction Tables not published online** (checked 23 Dec 2026) | Can't verify table rounding/cents vs our formula | Confirm with IRD PAYE Section before release; keep formula + breakdown transparent; random-sample test against IRD's tables if obtainable. |
| 2 | **Cumulative YTD method is not expressly in IRD guidance** | An IRD audit expecting tax-table deductions may ask why a month differs from static annualisation | Default to Method B but keep annual total = statutory annual liability; show Method A check; disclose methodology; advise employers with unusual pay to seek Board direction (reg. 4(2), 8). |
| 3 | **Legacy Third Schedule Part I para. 2** ($5,000 nil / $5,000–$8,500 marginal relief) still printed in Act | Strict literal reading could zero/reduce tax for chargeable income ≤ $8,500 (~gross $90k–$98.5k) | Not implemented; treated as obsolete/spent; confirm with IRD. |
| 4 | **Bonus/overtime reg. 5(1) translation to annualised formula** | Wording refers to "tax tables" with/without payment; our implementation uses annual liability difference and deducts full increment in bonus month | Document mapping; matches literal "difference" outcome and annual total; confirm with IRD if a bonus crosses the $1m threshold (piecewise formula handles it automatically). |
| 5 | **Rounding per pay period** | Board tables may round each table cell; cents-exact annual-then-divide can differ from a literal table by 1c–2c/month (≤$0.15/yr of tax) | Default cents-exact (matches Track 9 and IRD 4-step formula as written); optional `strictTableRounding` applies reg. 4(4)(a) whole-dollar CI rounding; Dec/leaver true-up removes drift. |
| 6 | **New 2026 deductions s.18C/s.18D not on 2023 TD1** | Employees may ask to claim via payroll | Not offered in payroll v1; guide users to annual return; monitor IRD for updated TD1. |
| 7 | **Private pension exemption effective 1 Jan 2026 but enacted 25 Jun 2026 (FA 2026)** | Pension payroll Jan–Jun 2026 may have withheld tax later exempted | Out of employee payroll scope; flag to pension-paying employers to check IRD refund/credit mechanics. |
| 8 | **Pensioner $102,000 allowance is a Bill, not yet law (as at 23 Dec 2026), and narrower than Budget Statement** | Do not apply in 2027 config for ordinary employees; if pensioner module later, apply only to listed public-sector groups after assent | Monitor gazette/assent; encode as a separate `pensionerPublicSectorAllowance` config only when enacted. |
| 9 | **Residence is not statutorily defined; 183-day rule is IRD practice/treaty-based** | Non-resident payroll cannot be fully automated | Scope v1 to residents; gated non-resident flag with warning; refer to IRD International Tax Unit. |
| 10 | **70% NIS basis uses "annual amount of contribution so paid"** | Should use actual annual employee NIS paid (52 weekly contributions in 2025–2027), not monthly×12 | Use NIS module's Monday calendar/projection; in Method B track actual YTD and projected remaining weeks. |
| 11 | **"Temporary resident" s.47 / non-domiciled remittance basis** | Edge cases for foreign income / short-term assignees | Out of v1; warning only. |

---

## 12. Implementation appendix — configuration, pseudocode and snapshot fields

### 12.1 Versioned rule configuration

```ts
type TaxBracket = { upToCents: number | null; rate: number };

type PayeRuleSet = {
  taxYear: number;                 // calendar income year
  effectiveFrom: string;           // "2025-01-01" etc.
  personalAllowanceCents: number;  // 9_000_000 (TT$90,000) for 2025, 2026, 2027 ordinary employees
  brackets: TaxBracket[];          // [{ upToCents: 100_000_000, rate: 0.25 }, { upToCents: null, rate: 0.30 }]
  nisDeductionRate: number;        // 0.70, s.31(1)(c)
  s28PoolCapCents: number;         // 6_000_000 (TT$60,000), s.28(15)
  nisTableVersion: "2025" | "2026" | "2027"; // selects NIS weekly table from NIBTT/Track 1
  notes: string[];                 // e.g. "Pensioner $102k allowance NOT applied"
};

export const PAYE_RULES: Record<number, PayeRuleSet> = {
  2025: {
    taxYear: 2025, effectiveFrom: "2025-01-01",
    personalAllowanceCents: 9_000_000,
    brackets: [{ upToCents: 100_000_000, rate: 0.25 }, { upToCents: null, rate: 0.30 }],
    nisDeductionRate: 0.70, s28PoolCapCents: 6_000_000,
    nisTableVersion: "2025",
    notes: ["Finance Act 2024 made no change to s.18 or Third Schedule."],
  },
  2026: {
    taxYear: 2026, effectiveFrom: "2026-01-01",
    personalAllowanceCents: 9_000_000,
    brackets: [{ upToCents: 100_000_000, rate: 0.25 }, { upToCents: null, rate: 0.30 }],
    nisDeductionRate: 0.70, s28PoolCapCents: 6_000_000,
    nisTableVersion: "2026", // Table A10 (16.2%) from Mon 5 Jan 2026
    notes: ["Finance Acts 2025/2026 did not change allowance/rates.", "NIS 16.2% table from 5 Jan 2026."],
  },
  2027: {
    taxYear: 2027, effectiveFrom: "2027-01-01",
    personalAllowanceCents: 9_000_000, // general employees; pensioner Bill NOT applied
    brackets: [{ upToCents: 100_000_000, rate: 0.25 }, { upToCents: null, rate: 0.30 }],
    nisDeductionRate: 0.70, s28PoolCapCents: 6_000_000,
    nisTableVersion: "2027", // Table A11 (19.2%) from Mon 4 Jan 2027
    notes: ["Finance (No. 2) Bill 2026 s.18(2) $102,000 pensioner allowance pending assent; not for ordinary employees."],
  },
};
```

### 12.2 Core functions (integer cents; half-up rounding)

```ts
// All money in integer cents. half-up integer division (n>=0, d>0): floor((n + d/2) / d).
function roundHalfUpDiv(n: bigint, d: bigint): bigint {
  return (n + d / 2n) / d;
}

// OPTIONAL strict tax-table emulation (reg. 4(4)(a)). Not the default: Track 9 fixtures use cents-exact.
function roundWholeDollarsHalfUpToCents(cents: bigint): bigint {
  return ((cents + 50n) / 100n) * 100n;
}

function annualIncomeTax(
  chargeableCents: bigint,
  rules: PayeRuleSet,
  opts: { strictTableRounding?: boolean } = {},
): bigint {
  if (chargeableCents <= 0n) return 0n;
  const ci = opts.strictTableRounding ? roundWholeDollarsHalfUpToCents(chargeableCents) : chargeableCents;
  // 25% on first TT$1,000,000 of chargeable income; 30% on the excess.
  const b1 = rules.brackets[0].upToCents; // 100_000_000n cents = TT$1,000,000
  const tier1 = ci < b1 ? ci : b1;
  const tier2 = ci > b1 ? ci - b1 : 0n;
  // Rates in basis points to stay integral: 0.25 -> 2500bp, 0.30 -> 3000bp. Inputs and output are cents.
  return roundHalfUpDiv(tier1 * 2500n, 10000n) + roundHalfUpDiv(tier2 * 3000n, 10000n);
}

function s28DeductionCents(args: {
  annualEmployeeNisCents: bigint;
  annualApprovedPensionAndAnnuityAndFundCents: bigint;
}, rules: PayeRuleSet): bigint {
  const gross = roundHalfUpDiv(args.annualEmployeeNisCents * 70n, 100n)
              + args.annualApprovedPensionAndAnnuityAndFundCents;
  return gross < rules.s28PoolCapCents ? gross : rules.s28PoolCapCents;
}

function annualTaxLiabilityCents(args: {
  annualTaxableEmolumentsCents: bigint;
  annualEmployeeNisCents: bigint;
  annualApprovedPensionEtcCents: bigint;
  otherTd1DeductionsAnnualCents: bigint;
  annualTaxCreditsCents: bigint;
}, rules: PayeRuleSet): bigint {
  const s28 = s28DeductionCents({
    annualEmployeeNisCents: args.annualEmployeeNisCents,
    annualApprovedPensionAndAnnuityAndFundCents: args.annualApprovedPensionEtcCents,
  }, rules);
  const ci = args.annualTaxableEmolumentsCents
           - rules.personalAllowanceCents
           - s28
           - args.otherTd1DeductionsAnnualCents;
  const gross = annualIncomeTax(ci > 0n ? ci : 0n, rules, { strictTableRounding: false });
  const net = gross - args.annualTaxCreditsCents;
  return net > 0n ? net : 0n;
}
```

> **Implementation notes:** (a) default is cents-exact; to expose the reg. 4(4)(a) strict-table variant, thread `strictTableRounding` through `annualTaxLiabilityCents` into `annualIncomeTax` and record it in the snapshot. (b) The 70% NIS amount is rounded half-up to cents (`s28DeductionCents`). For 2026/2027 table amounts this is exact (e.g. $5,688.80 × 0.70 = $3,982.16; $5,080.40 × 0.70 = $3,556.28; $86.40 × 52 × 0.70 = $3,144.96).

### 12.3 Method A (static annualised) — for the check line

```ts
function staticMonthlyPayeCents(args: {
  monthlyTaxableEmolumentsCents: bigint;
  projectedAnnualEmployeeNisCents: bigint;
  annualApprovedPensionEtcCents: bigint;
  annualOtherTd1DeductionsCents: bigint;
  annualTaxCreditsCents: bigint;
}, rules: PayeRuleSet): bigint {
  const annualTax = annualTaxLiabilityCents({
    annualTaxableEmolumentsCents: args.monthlyTaxableEmolumentsCents * 12n,
    annualEmployeeNisCents: args.projectedAnnualEmployeeNisCents,
    annualApprovedPensionEtcCents: args.annualApprovedPensionEtcCents,
    otherTd1DeductionsAnnualCents: args.annualOtherTd1DeductionsCents,
    annualTaxCreditsCents: args.annualTaxCreditsCents,
  }, rules);
  return roundHalfUpDiv(annualTax, 12n);
}
```

### 12.4 Method B — recommended cumulative engine (per monthly pay run)

```ts
type PayRunPayeInput = {
  rules: PayeRuleSet;
  monthIndex: number;                 // 1..12 for monthly-paid
  isFinalPayForYearOrLeaver: boolean; // true -> r = 1
  ytd: {
    taxableEmolumentsCents: bigint;   // before this run
    employeeNisCents: bigint;         // before this run
    payeWithheldCents: bigint;        // before this run
  };
  current: {
    regularTaxableEmolumentsCents: bigint;
    oneOffTaxableCents: bigint;       // bonus / retroactive / one-off overtime (0 if none)
    regularEmployeeNisCents: bigint;
    employeeNisWithOneOffCents: bigint; // NIS module result incl. class bump from one-off
  };
  expectedFuture: {
    regularTaxablePerMonthCents: bigint;       // default = current.regularTaxableEmolumentsCents
    projectedFutureEmployeeNisCents: bigint;   // sum for remaining months after this one
  };
  annualPensionEtcCents: bigint;       // annualised approved pension/annuity/fund/etc.
  annualOtherTd1DeductionsCents: bigint;
  annualTaxCreditsCents: bigint;
};

function cumulativeMonthlyPayeCents(inp: PayRunPayeInput): {
  payeCents: bigint; regularCents: bigint; oneOffTaxCents: bigint;
  overWithheldFlag: boolean; annualTaxBaselineCents: bigint; annualTaxWithOneOffCents: bigint;
} {
  const r = inp.isFinalPayForYearOrLeaver ? 1n : BigInt(13 - inp.monthIndex);
  const R = r; // remaining pay periods including this one

  // 1. Projected annual taxable emoluments EXCLUDING this period's one-off
  const annualTaxableBase = inp.ytd.taxableEmolumentsCents
    + inp.current.regularTaxableEmolumentsCents
    + (R - 1n) * inp.expectedFuture.regularTaxablePerMonthCents;

  // 2. Projected annual employee NIS (baseline and with this month's one-off)
  const annualNisBase = inp.ytd.employeeNisCents
    + inp.current.regularEmployeeNisCents
    + inp.expectedFuture.projectedFutureEmployeeNisCents;
  const annualNisWith = inp.ytd.employeeNisCents
    + inp.current.employeeNisWithOneOffCents
    + inp.expectedFuture.projectedFutureEmployeeNisCents;

  // 3. Annual liabilities
  const T_base = annualTaxLiabilityCents({
    annualTaxableEmolumentsCents: annualTaxableBase,
    annualEmployeeNisCents: annualNisBase,
    annualApprovedPensionEtcCents: inp.annualPensionEtcCents,
    otherTd1DeductionsAnnualCents: inp.annualOtherTd1DeductionsCents,
    annualTaxCreditsCents: inp.annualTaxCreditsCents,
  }, inp.rules);

  const T_with = annualTaxLiabilityCents({
    annualTaxableEmolumentsCents: annualTaxableBase + inp.current.oneOffTaxableCents,
    annualEmployeeNisCents: annualNisWith,
    annualApprovedPensionEtcCents: inp.annualPensionEtcCents,
    otherTd1DeductionsAnnualCents: inp.annualOtherTd1DeductionsCents,
    annualTaxCreditsCents: inp.annualTaxCreditsCents,
  }, inp.rules);

  // 4. Reg. 5(1) one-off difference (full amount in payment month)
  const oneOffTax = inp.current.oneOffTaxableCents > 0n ? (T_with - T_base) : 0n;

  // 5. Regular cumulative spread over remaining pay periods
  const balance = T_base - inp.ytd.payeWithheldCents;
  const overWithheldFlag = balance < 0n;
  const regularRounded = roundHalfUpDiv(balance > 0n ? balance : 0n, R);
  const payeCents = regularRounded + oneOffTax;
  return {
    payeCents, regularCents: regularRounded, oneOffTaxCents: oneOffTax,
    overWithheldFlag, annualTaxBaselineCents: T_base, annualTaxWithOneOffCents: T_with,
  };
}
```

> **Rounding note:** `annualTaxLiabilityCents` returns whole cents (cents-exact by default; optional whole-dollar CI rounding only if `strictTableRounding` is on). The only remaining division is `balance / R`, rounded half-up to the nearest cent. Because YTD is updated with the rounded amount, the final period collects the residual automatically. Do not round intermediate projected values (keep integer cents); round only the actual monthly deduction and the tax figures displayed.

**Update after the run:**

```ts
ytd.taxableEmolumentsCents += current.regularTaxableEmolumentsCents + current.oneOffTaxableCents;
ytd.employeeNisCents += current.employeeNisWithOneOffCents; // or regular + extra actual
ytd.payeWithheldCents += result.payeCents;
```

**Cross-check for steady salary:** Jan `(T−0)/12`; Feb `(T−Jan)/11`; … all equal `round(T/12)` until rounding residual makes one month ±$0.01; Dec collects residual → sum = T. Matches Method A's T/12 to the cent.

### 12.5 Non-resident variant (gated)

```ts
// Only if user enables non-resident estimate; NOT part of default resident engine.
function nonResidentEstimateMonthlyPayeCents(monthlyTaxableEmolumentsCents: bigint, rules: PayeRuleSet) {
  // No personal allowance, no TD1 deductions/credits, no 70% NIS deduction.
  const annualChargeable = monthlyTaxableEmolumentsCents * 12n;
  const annualTax = annualIncomeTax(annualChargeable, rules);
  return roundHalfUpDiv(annualTax, 12n);
}
// UI must show: "Non-resident estimate only — no allowances/deductions. Treaty relief, 183-day presence,
// 60+ TT pension income or IRD International Tax Unit directions may change this. Confirm with IRD."
```

### 12.6 Suggested payslip snapshot fields (PAYE-related)

```ts
type PayeSnapshot = {
  taxYear: 2025 | 2026 | 2027;
  ruleSetVersion: string;               // e.g. "TT-PAYE-2026.1"
  method: "cumulative_ytd" | "annualised_static" | "non_resident_estimate";
  payPeriod: { monthIndex: number; periodStart: string; periodEnd: string; payDate: string };
  residency: "resident" | "non-resident";
  // inputs
  taxableEmolumentsThisPeriodCents: bigint;
  regularTaxableCents: bigint;
  oneOffTaxableCents: bigint;           // bonus/retro/OT flagged
  employeeNisThisPeriodCents: bigint;
  ytdEmployeeNisInclThisPeriodCents: bigint;
  projectedAnnualEmployeeNisCents: bigint;
  s28DeductionCents: bigint;            // 70% NIS + pension/annuity/etc capped at $60,000
  personalAllowanceCents: bigint;       // 9_000_000
  otherTd1DeductionsAnnualCents: bigint;
  taxCreditsAnnualCents: bigint;
  // outputs
  projectedAnnualTaxableCents: bigint;
  projectedAnnualChargeableCents: bigint;      // cents-exact
  strictTableRoundedChargeableCents?: bigint;  // only if strictTableRounding enabled (reg. 4(4)(a))
  roundingMode: "cents_exact" | "strict_table_whole_dollar";
  annualTaxBeforeCreditsCents: bigint;
  annualTaxLiabilityCents: bigint;
  oneOffTaxCents: bigint;
  payeThisPeriodCents: bigint;
  ytdPayeAfterCents: bigint;
  // informational / audit
  staticAnnualisedMonthlyCheckCents: bigint;  // T/12 for transparency drawer
  overWithheldFlag: boolean;
};
```

---

## 13. References

**Primary legislation / gazettes**

1. Income Tax Act, Chap. 75:01 (consolidated to 2024, unofficial Laws of T&T version hosted by IRD): https://www.ird.gov.tt/Media/Default/IRDLegislation/Ch2024_75.01-Income-Tax-Act--2024.pdf (provisions: ss.5, 8, 17, 18, 18A, 18C, 18D, 28(15), 31(1), 47, 48, 98–101, 125; Third Schedule Part I; Income Tax (Employment) Regulations regs. 2, 4, 5, 7, 21).
2. Finance Act, 2024 (Act No. 18 of 2024): https://www.ttparliament.org/wp-content/uploads/2024/11/a2024-18g.pdf
3. Finance Act, 2025 (Act No. 14 of 2025): https://www.ttparliament.org/wp-content/uploads/2025/12/a2025-14g.pdf (s.15; NIS Tables A10/A11; commencement s.23)
4. Finance Act, 2026 (Act No. 16 of 2026): https://www.ttparliament.org/wp-content/uploads/2026/07/a2026-16g.pdf (s.21)
5. Budget Statement 2026, 13 October 2025: https://www.finance.gov.tt/wp-content/uploads/2025/10/Budget-Statement-2026-for-web.pdf
6. Budget Statement 2027, October 2026: https://www.finance.gov.tt/wp-content/uploads/2026/10/2027-Budget-Statement-14-10-26.pdf
7. Finance (No. 2) Bill, 2026 (House Bill No. 20 of 2026): https://www.ttparliament.org/wp-content/uploads/2026/12/b2026h20.pdf
8. Minister of Finance statement on the Finance (No. 2) Bill, 2026 (Dec 2026): https://www.finance.gov.tt/wp-content/uploads/2026/12/Statement-by-the-Minister-of-Finance-in-the-HOR-on-the-Finance-No.-2-Bill-2026.pdf
9. Parliament bill tracker, Finance (No. 2) Bill 2026: https://www.ttparliament.org/publication/the-finance-no-2-bill-2026/

**IRD guidance / forms**

10. IRD — Pay-As-You-Earn (PAYE): https://www.ird.gov.tt/PAYE
11. IRD — Responsibilities of Corporations ("How to Compute PAYE"): https://www.ird.gov.tt/corporations
12. IRD — Deductions and Required Supporting Documents: https://www.ird.gov.tt/individual/deductions-and-required-supporting-documents
13. IRD — Form TD-1 (2023): https://www.ird.gov.tt/Media/Default/IRDForms/F-TD1--2023.pdf
14. IRD — International Tax: https://www.ird.gov.tt/international-tax
15. IRD — PAYE Booklet (2011), "Know Your Income Tax" (secondary mirror; original not linked from current PAYE page): https://pdfcoffee.com/paye-booklet-pdf-free.html
16. IRD — Legislation and Tax Laws index: https://www.ird.gov.tt/law-policy/legislation

**Corroborating secondary commentary (not controlling)**

17. PwC Trinidad and Tobago — *Budget Insights 2026* and *Budget Insights 2027* (tax facts: personal allowance TT$90,000; proposed TT$102,000 for pensioners from 1 Jan 2027): https://www.pwc.com/tt/en/publications/assets/trinidad-and-tobago-national-budget-2026.pdf ; https://www.pwc.com/tt/en/publications/assets/trinidad-and-tobago-national-budget-2027.pdf
18. Deloitte — *Trinidad and Tobago Tax Highlights 2026* (Deloitte's NIS cap wording is stale; use Table A10 only): https://www.deloitte.com/content/dam/assets-shared/docs/services/tax/2026/dttl-tax-trinidadandtobagohighlights-2026.pdf
19. KPMG — *Trinidad and Tobago: Tax measures in Finance Act 2026* (secondary summary of Act 16 of 2026): https://kpmg.com/us/en/taxnewsflash/news/2026/07/trinidad-tobago-tax-measures-finance-act-2026.html

---

## 14. One-paragraph hand-off to synthesis / Track 9

For 2025 and 2026, resident PAYE is: **taxable emoluments − TT$90,000 personal allowance − min(TT$60,000, 70% of annual employee NIS + approved pension/annuity/etc.) − other TD1 deductions = chargeable income** (floor 0, cents-exact); tax = **25% on first TT$1,000,000 + 30% above**; subtract any TD1 tax credits; divide by 12 monthly pays (or use the cumulative YTD true-up recommended in §6). No 2025 or 2026 Act changed the allowance or rates. Reg. 4(4)(a) permits whole-dollar chargeable-income rounding when applying the Board's tables; the recommended default (and Track 9's convention) is cents-exact with optional `strictTableRounding` (≤$0.15/yr tax difference). From 5 Jan 2026 the NIS table is 16.2% (employee max $169.50/wk, annual $8,814.00), and from 4 Jan 2027 it is 19.2% (employee max $200.80/wk, annual $10,441.60), which raises the 70% NIS deduction and slightly lowers PAYE. Canonical 2026 monthly PAYE values (cents-exact): $8,000 → $50.91; $8,500 → $167.04 (vs $250 without 70% NIS); $15,000 → $1,746.46; $100,000 → $23,429.09; a $10,000 bonus for a $15,000/mo employee adds $2,500.00 PAYE in the bonus month (year total $23,457.55). Scope v1 to residents with a gated non-resident flag; 2027's $102,000 allowance is a pensioner-only, public-sector-limited proposal still awaiting assent and does not affect ordinary employee payroll.

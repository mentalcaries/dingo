# Track 3 — Trinidad & Tobago Health Surcharge Rules (IRD)

**Status:** Research complete — implementation-ready
**Prepared:** 23 December 2026
**Scope:** Employee payroll Health Surcharge in Trinidad & Tobago (monthly, weekly, fortnightly and similar employee pay). Self-employed Health Surcharge is noted only where relevant.
**Primary authorities:** Health Surcharge Act, Chap. 75:05; Income Tax Act, Chap. 75:01; National Insurance Act, Chap. 32:01 and National Insurance (Contribution) Regulations; IRD website, forms and instructions; Finance Acts 2024–2026 and 2027 Budget documents.

---

## 1. Executive summary

| Question | Answer | Confidence / caveat |
|---|---|---|
| Higher weekly rate | **TT$8.25 per week** where monthly emoluments are **more than $469.99** or weekly emoluments are **more than $109.00** | Statutory text (Chap. 75:05, s. 3(4)(a)); IRD Health Surcharge page. |
| Lower weekly rate | **TT$4.80 per week** for all other employed persons | Same. |
| Exact boundary | **Strict `>`**. At exactly $469.99/month or $109.00/week, the lower rate applies. $470.00/month or $109.01/week is higher rate. | Act says "more than"; IRD Form 400 Schedule D labels the lower bracket "equal to or less than $469.99 per month or $109.00 per week". |
| Monthly amount | Count **Mondays in the month** × weekly rate. Four-Monday month: **$33.00** (higher) / **$19.20** (lower). Five-Monday month: **$41.25** (higher) / **$24.00** (lower). | Arithmetic from s. 3(4)(a) plus the IRD/NIB Monday-counting convention. The Act itself does **not** say "Mondays" — this is administrative practice, confirmed by IRD return fields, NIS regs and industry sources. |
| Do public holidays on Monday reduce the count? | **No.** All Mondays in the month count, including Monday public holidays. | No holiday exception in Chap. 75:05 or the Monday-counting rule; NIS reg. 3(2) counts Mondays with no exception. |
| Do absences affect it? | **Not for paid leave or ordinary absence**; full-month employees still count all Mondays. For **unpaid/no-pay leave** or months with no emoluments, no deduction is made in practice; partial unpaid leave is not addressed by the Act and needs an override. | Ambiguous for partial unpaid leave; see §5.5 and edge cases. |
| Age exemptions | **Under 16** and **60 years and over**. IRD guidance is **day-based**: 16-year-olds pay **with effect from their 16th birthday**; 60-year-olds pay **only up to the day before their 60th birthday**. It is **not** a "whole birthday month" rule. | Chap. 75:05 s. 3(2); IRD Instructions for Forms 400 ITR / 440 EMO (2017), instruction 19. |
| Additional IRD-listed exemptions | **Pension-only income** (IRD Health Surcharge page) and **NIS benefit recipients** (IRD 400/440 instructions). These are **not** in s. 3(2) of the Act; apply as employee flags only where the facts fit. | Ambiguity: Act lists only age; IRD guidance lists more. |
| Employee-only? | **Yes.** Health Surcharge is imposed on the employee and merely withheld/remitted by the employer. **No employer match or employer share.** | Chap. 75:05 ss. 3(1), 4(3), 4(4), 5; contrast NIS (National Insurance Act s. 38). |
| Tax-deductible for PAYE? | **No.** It is not an allowable deduction in computing chargeable income, and it is not part of emoluments. It neither reduces nor increases PAYE. | Income Tax Act ss. 10, 11, 27(1)(d), 28(15), 31(1)(c); IRD deductions page omits Health Surcharge. |
| Remittance deadline | **On or before the 15th day of the month following the month in which the surcharge was deducted** (i.e., month of pay date). IRD e-Tax guidance moves a weekend/public-holiday deadline to the **next business day**. | Chap. 75:05 s. 4(4); IRD PAYE page; IRD e-Tax Non-Logged In Returns FAQs. |
| 2025/2026/2027 changes | **None.** Rates/thresholds have been unchanged since the 1987 Act. Finance Acts 2024, 2025 and 2026 do not amend Chap. 75:05; 2027 Budget proposals also keep $4.80/$8.25. | Finance Act texts searched; EY Budget 2026 and 2027 reviews; Dawgen Budget Review 2026/27. |

**Three material ambiguities to handle explicitly in the app:**

1. **"Mondays" is not in the Health Surcharge Act.** The Act charges "per week" and leaves week-counting to administration. IRD payroll returns report weekly counts, and the NIS rule (Contribution Regulations reg. 3(2)) defines weeks in a month by Mondays. The app should use the Monday convention and document it.
2. **53-Monday calendar years.** 2024 and 2029 have 53 Mondays. Counting every Monday gives 53 weekly charges in the year, but IRD's e-Tax PAYE Annual Return fields allow only 0–52 weeks. No official resolution was found. Do not silently cap; surface a warning and allow an explicit override/cap if IRD rejects 53.
3. **Mid-period birthdays and mid-month joiners/leavers.** IRD's age rule is day-based, but the Act does not say how a monthly payroll splits a birthday month or partial month. This report recommends a deterministic **Monday-based** rule (age tested on each Monday; employment-week overlap for partial months) and makes it configurable.

---

## 2. Primary sources and legal framework

### 2.1 Statutes and subsidiary legislation

| Instrument | Key provisions | URL |
|---|---|---|
| **Health Surcharge Act, Chap. 75:05** (Act No. 14 of 1987, formerly Part I of the Finance Act 1987; amended by Acts 11/1988, 6/1991, 2/2002, 5/2004, 30/2007, 10/2021; L.R.O. 1/2023 version) | s. 3(1) charge; s. 3(2) age exemptions; s. 3(4)(a) employee rates/thresholds; s. 3(5)–(6) Ministerial rate Orders; s. 3(7) + Schedule; s. 3(8) definitions; s. 4(3) employer withholding; s. 4(4) 15th-of-following-month remittance; s. 4(5) return; s. 5 offences/25% penalty/20% interest; s. 9 TD4 certificate by last day of February; Schedule | https://laws.gov.tt/ttdll-web/revision/download/117262?type=amendment |
| Health Surcharge Act — older accessible consolidation (same employee wording) | Same s. 3(2), s. 3(4)(a), s. 4(3)–(4) | https://laws.gov.tt/ttdll-web/revision/download/92552?type=act |
| **Income Tax Act, Chap. 75:01** (IRD consolidation to 2024) | s. 100 "emoluments"; ss. 10–11 deductions; s. 27(1)(d) NIS contribution; s. 28(15) $60,000 aggregate cap; s. 31(1)(c) 70% NIS deduction | https://www.ird.gov.tt/Media/Default/IRDLegislation/Ch2024_75.01-Income-Tax-Act--2024.pdf |
| **National Insurance Act, Chap. 32:01** and **National Insurance (Contribution) Regulations** | NIS reg. 3(2): number of weeks in a month = number of Mondays in that month; NIS reg. 2(1) "week … includes any part of a week"; NIS Act s. 38 employee/employer shares and age range (16 up to 65) | https://www.finance.gov.tt/wp-content/uploads/2019/07/The-National-Insurance-Act.pdf |
| NIBTT, *An Employer's Guide to NIS* | "Contributions are due in respect of each week or part of a week that an employee works"; "Where salaries are paid in respect of a calendar month, the number of contributions due are based on the number of Mondays in the said month." | https://www.nibtt.net/Downloads/emp-guide-rev.pdf |
| **Health Surcharge Regulations, 1984** (LN 84/1984, made under the former NIS Act Part IIIA) — historical | Return form headed "Weekly Deductions for the Month of …" with columns for $4.80 and $8.25 and "No. of Surcharge Deductions"; confirms weekly-count-by-month model predates the 1987 transfer to IRD | https://laws.gov.tt/ttdll-web/revision/download/19497?type=amendment |

> **Note on the Schedule to the Health Surcharge Act (s. 3(7)):** It applies selected Income Tax Act provisions and **regulations 2(3), 17, 22 and 25 of the Income Tax (Employment) Regulations** (principal employer; record of emoluments; production of documents; tax as a single debt). It does **not** incorporate the National Insurance (Contribution) Regulations or any express "Mondays" rule. This is why the Monday rule must be described as the IRD/NIB administrative convention, not an express Health Surcharge Act provision.

### 2.2 IRD pages, forms and guidance

| Source | What it confirms | URL |
|---|---|---|
| IRD — Health Surcharge | Exemption bullets (under 16, 60+, pension-only income); higher rate "monthly emoluments more than $469.99 or weekly emoluments more than $109.00 — $8.25 per week"; "all other employed persons — $4.80 per week"; self-employed quarterly rules | https://www.ird.gov.tt/health-surcharge |
| IRD — Pay-As-You-Earn (PAYE) | Employer must deduct and remit monthly via PAYE/Health Surcharge Monthly Return by the 15th of following month; late penalty; TD4 certificates by last day of February; payslip obligation | https://www.ird.gov.tt/PAYE |
| IRD — PAYE Annual Return | Annual return due last working day of February; TD4 Supplementary certificates to employees | https://www.ird.gov.tt/PAYE/AnnualReturn |
| IRD — PAYE Annual Return File Guide: Supplemental File Preparation | e-file fields: field 23 "Total Health Surcharge Weeks" 0–52; field 24 "Health Surcharge Weeks @ $8.25" 0–52; field 25 "Health Surcharge Weeks @ $4.80" 0–52; field 26 "Health Surcharge Amount" | https://www.ird.gov.tt/PAYE/AnnualReturn/Guide/file/supplemental |
| IRD — TD4 Supplementary template | "Health Surcharge Calculation" boxes: "Number of Weeks for which Health Surcharge was Deducted", "Number of Weeks at $8.25", "Number of Weeks at $4.80", "Health Surcharge Deducted" | https://www.ird.gov.tt/Media/Default/IRDForms/PAYE/F-TD4_Supplementary--.pdf |
| IRD — Instructions for Form 400 ITR and Form 440 EMO (2017), instruction 19 (Schedule D — Health Surcharge Computation) | Exempt persons; 16-year-olds pay **with effect from their 16th birthday**; 60-year-olds pay **for the period up to the day before their 60th birthday** | https://www.ird.gov.tt/Media/Default/IRDForms/2017/I-400ITR_440EMO--2017.pdf |
| IRD — Form 400 ITR / Form 440 EMO, Schedule D | Labels: "(a) Income more than $469.99 per month or $109.00 per week" (rate $8.25); "(b) Income equal to or less than $469.99 per month or $109.00 per week" (rate $4.80); "Rate × No. of weeks"; self-employed uses 52 weeks | https://www.ird.gov.tt/Media/Default/IRDForms/2017/F-400ITR--2017.pdf |
| IRD — e-Tax: Non-Logged In Returns FAQs | PAYE deadline table: "15th of the month following the end of the filing period or the next business day" | https://www.ird.gov.tt/etax/non-logged_in_returns/faqs |
| IRD — Individual Income Tax Deductions and Required Supporting Documents | Lists the $60,000 cap for pension/annuity + **70% NIS**; Health Surcharge is **not** listed among deductions/allowances | https://www.ird.gov.tt/individual/deductions-and-required-supporting-documents |
| IRD — Responsibilities of Corporations / Self-Employed / Small Business Person | Repetition of the same employee Health Surcharge rules; PAYE account used for Health Surcharge remittance | https://www.ird.gov.tt/corporations ; https://www.ird.gov.tt/self-employed-sole-trader ; https://www.ird.gov.tt/small-business-person |

### 2.3 Budget and Finance Act sources

| Source | What it says about Health Surcharge | URL |
|---|---|---|
| Finance Act, 2024 (Act No. 18 of 2024) | Does not amend the Health Surcharge Act | https://www.ttparliament.org/wp-content/uploads/2024/11/a2024-18g.pdf |
| Finance Act, 2025 (Act No. 14 of 2025, assented 23 Dec 2025) | Amends the National Insurance Act to insert Tables A10 (16.2% from 5 Jan 2026) and A11 (19.2% from 4 Jan 2027); **does not amend Chap. 75:05** | https://www.ttparliament.org/wp-content/uploads/2025/12/a2025-14g.pdf |
| Finance Act, 2026 (Act No. 16 of 2026, assented 25 Jun 2026) | Contains **no Health Surcharge Act amendments** (no reference to Chap. 75:05) | https://www.ttparliament.org/wp-content/uploads/2026/07/a2026-16g.pdf |
| Finance (No. 2) Bill, 2026 (passed House 15 Dec 2026; passed Senate 18 Dec 2026; awaiting assent/gazette as at 23 Dec 2026) | Amends NIA, Income Tax Act, VAT, Miscellaneous Taxes etc.; **no amendment to the Health Surcharge Act** | https://www.ttparliament.org/wp-content/uploads/2026/12/b2026h20.pdf |
| EY, *Focus on Trinidad & Tobago Budget 2026* (budget delivered 13 Oct 2025), p. 24 | Proposed tax rates for income year 2026: "Health surcharge $4.80/$8.25 per week" | https://www.ey.com/content/dam/ey-unified-site/ey-com/en-tt/documents/ey-tt-budget-review-2026-10142026.pdf |
| EY, *Focus on Trinidad & Tobago Budget 2027* (budget delivered 12 Oct 2026), p. 32 | Proposed tax rates for income year 2027: "Health surcharge … $4.80/$8.25 per week"; NIS 19.2% proposed | https://www.ey.com/content/dam/ey-unified-site/ey-com/en-tt/documents/ey-tt-2027-budget-review.pdf |
| Dawgen Global, *Trinidad and Tobago Budget Review 2026/27* | Payroll table: "Health surcharge — Unchanged"; NIS 16.2% since Jan 2026, rising to 19.2% in Jan 2027 | https://www.dawgen.global/wp-content/uploads/budget-reviews-2026/Dawgen_Global_Budget_Review_Trinidad_and_Tobago_2026.pdf |

---

## 3. Rates and earnings thresholds

### 3.1 Statutory text

**Health Surcharge Act, Chap. 75:05, s. 3(4)(a)** (L.R.O. 1/2023; emphasis added):

> "employed persons whose monthly emoluments are **more than $469.99** or whose weekly emoluments are **more than $109.00**—**$8.25 per week**. All other employed persons—**$4.80 per week**;"

**IRD Health Surcharge page** (retrieved 23 Dec 2026):

> "Employees whose monthly emoluments are more than $469.99 or whose weekly emoluments are more than $109.00 - the rate is $8.25 per week. All other employed persons - the rate is $4.80 per week."

**IRD Form 400 ITR / 440 EMO, Schedule D (2017)** confirms the boundary from the other side:

- "(a) Income **more than** $469.99 per month or $109.00 per week" → **$8.25**
- "(b) Income **equal to or less than** $469.99 per month or $109.00 per week" → **$4.80**

### 3.2 Exact boundary rule

| Test | Result |
|---|---|
| Monthly emoluments = **$469.99** | Lower rate **$4.80/week** (not "more than") |
| Monthly emoluments = **$470.00** | Higher rate **$8.25/week** |
| Weekly emoluments = **$109.00** | Lower rate **$4.80/week** (not "more than") |
| Weekly emoluments = **$109.01** | Higher rate **$8.25/week** |

In integer cents:
- Monthly-paid employee: high tier iff `emolumentsCents > 46999`.
- Weekly-paid employee: high tier iff `emolumentsCents > 10900`.

Do not write `>= 470.00` in floating point; compare integer cents against `46999`.

### 3.3 Which threshold applies? Frequency matching

The statutory wording uses "or", but the two thresholds do not convert exactly:

- $109.00/week × 52 ÷ 12 = **$472.33/month**
- $469.99/month × 12 ÷ 52 = **$108.46/week**

If one mechanically tested a weekly-paid employee against the monthly-equivalent threshold, **everyone earning above about $108.46/week** would be higher-rate and the explicit $109.00 weekly threshold would be meaningless. The workable reading, confirmed by IRD's own monthly/weekly presentation and by practitioner analysis, is to **match the test to the pay frequency**:

| Pay frequency | High-tier test (strict `>`) | Why |
|---|---|---|
| Monthly | monthly emoluments > **$469.99** | Expressed monthly |
| Weekly | weekly emoluments > **$109.00** | Expressed weekly |
| Fortnightly | weekly equivalent (fortnightly pay ÷ 2) > **$109.00** | Weekly-based pay cycle |
| Semi-monthly | monthly equivalent (semi-monthly pay × 2) > **$469.99** | Monthly-based pay cycle |
| Daily/casual | weekly equivalent for the week > **$109.00** | Weekly-based |

**"Frequency trap"** (real, documented by practitioners): the same annual pay can land in different tiers depending on pay frequency.
- Monthly-paid at $470.00/month = $5,640/year → **higher** ($8.25/wk).
- Weekly-paid at $108.50/week = $5,642/year → **lower** ($4.80/wk), because $108.50 is not more than $109.00 even though $108.50 × 52 ÷ 12 = $470.17/month.
- Weekly-paid at exactly $109.00/week = $5,668/year → **lower** ($4.80/wk) under the frequency-matched weekly test. (A literal "monthly equivalent OR weekly" reading would make it higher; that would collapse the weekly threshold and is not recommended.)

**Recommendation:** implement the frequency-matched test above. If the employer / IRD insists on the literal "either derived equivalent" reading for non-standard frequencies, expose a policy flag; for monthly and weekly employees the result is unambiguous.

### 3.4 What counts as "emoluments"

Chap. 75:05 s. 3(8): **"emoluments" has the same meaning assigned to it by section 100 of the Income Tax Act.**

ITA s. 100 defines emoluments as:

> "all salary, wages, overtime, bonus, remuneration, perquisites including the value of board and lodging, stipend, commission or other amounts for services, directors' fees, retiring allowances or pension, arising or accruing in or derived from or received in Trinidad and Tobago and which are assessable to income tax, but does not include any salary or share of profits arising from a trade, business, profession or vocation carried on by any person either by himself or in partnership with any other person."

Practical rule for the app:
- Use the **gross taxable employment emoluments for the pay period** — the same gross employment-income base used for PAYE before any deductions.
- Include salary/wages, overtime, bonus, commission, taxable allowances, taxable perquisites/benefits, directors' fees, and taxable pension/retiring allowances paid as emoluments.
- Exclude non-emolument reimbursements / approved non-taxable travel dispensations, employer NIS contributions, employer pension contributions, and purely severance payments (TD4 type "Severance" is separate).
- **Do not simply use NIS insurable earnings**: ITA s. 100 and the NIS earnings definition are not identical. Use the PAYE/emoluments base; Track 6's allowance matrix should determine inclusion.
- The threshold is on **gross** emoluments, not net pay and not take-home pay.

### 3.5 Amount table (derived from weekly rate × Mondays)

| Weekly rate | 4-Monday month | 5-Monday month | Average month (52 ÷ 12) | 52-week year | 53-Monday year (e.g. 2024, 2029) |
|---|---:|---:|---:|---:|---:|
| **$8.25** (higher) | **$33.00** | **$41.25** | $35.75 | $429.00 | $437.25 |
| **$4.80** (lower) | **$19.20** | **$24.00** | $20.80 | $249.60 | $254.40 |
| Difference | $13.80 | $17.25 | $14.95 | $179.40 | $182.85 |

- A calendar month can contain only **4 or 5 Mondays** (28 days = exactly 4 weeks; 30/31-day months can add one more).
- The user-facing labels "$33.00 / $19.20" and "$41.25 / $24.00" are correct for 4- and 5-Monday months respectively.
- These product amounts are derived arithmetic; IRD does not publish a 4/5-Monday product table on its Health Surcharge page. Corroborated by multiple secondary sources (e.g., Oxford Business Group; Activ Services calculator; TT Paysheet) and by the IRD TD4/annual return requirement to report weeks at $8.25 and $4.80.

---

## 4. The "number of Mondays in the month" rule

### 4.1 What the law says — and what it does not

- **Express text:** s. 3(4)(a) imposes a rate **"per week"**; s. 4(3) requires the employer, "at the time that payment of such emoluments is made", to deduct "a sum equal to the amount of the surcharge imposed under this Act".
- **Not express in the Health Surcharge Act:** the words "Monday" or "number of Mondays" do not appear. The Schedule does not apply the National Insurance (Contribution) Regulations.
- **Administrative/related-law basis for Mondays:**
  1. **National Insurance (Contribution) Regulations reg. 3(2)** (made under National Insurance Act s. 44): "For the purposes of subregulation (1), the number of weeks in a month shall be calculated according to the number of Mondays in that month." Reg. 2(1) defines "week" as a period of seven days and "includes any part of a week". NIBTT's Employer Guide repeats: contributions are due for each week or part of a week worked; where salaries are paid monthly, the number of contributions is based on the number of Mondays in the month.
  2. **Historical Health Surcharge Regulations 1984 return**: "Weekly Deductions for the Month of …", columns for $4.80/$8.25 and "No. of Surcharge Deductions" — a monthly collection built from weekly deductions.
  3. **IRD TD4 Supplementary form**: requires "Number of Weeks for which Health Surcharge was Deducted", "Number of Weeks at $8.25", "Number of Weeks at $4.80".
  4. **IRD e-Tax PAYE Annual Return** supplemental fields 23–25: "Total Health Surcharge Weeks", "Health Surcharge Weeks @ $8.25", "Health Surcharge Weeks @ $4.80" (all whole numbers 0–52).
  5. **Form 400 ITR Schedule D** computes annual Health Surcharge as "Rate × No. of weeks"; for the self-employed it explicitly uses 52 weeks.

**Conclusion:** Use **one weekly Health Surcharge deduction for each Monday in the pay period/month**. This is the IRD-compatible payroll convention and aligns with NIS counting; it is not an express statutory formula. Treat the Monday dates as part of the payslip snapshot so historical payslips remain reproducible.

### 4.2 2026 and 2027 Monday calendars

| Month | 2026 Mondays | Count | 2027 Mondays | Count |
|---|---|---:|---|---:|
| January | 5, 12, 19, 26 | 4 | 4, 11, 18, 25 | 4 |
| February | 2, 9, 16, 23 | 4 | 1, 8, 15, 22 | 4 |
| March | 2, 9, 16, 23, 30 | **5** | 1, 8, 15, 22, 29 | **5** |
| April | 6, 13, 20, 27 | 4 | 5, 12, 19, 26 | 4 |
| May | 4, 11, 18, 25 | 4 | 3, 10, 17, 24, 31 | **5** |
| June | 1, 8, 15, 22, 29 | **5** | 7, 14, 21, 28 | 4 |
| July | 6, 13, 20, 27 | 4 | 5, 12, 19, 26 | 4 |
| August | 3, 10, 17, 24, 31 | **5** | 2, 9, 16, 23, 30 | **5** |
| September | 7, 14, 21, 28 | 4 | 6, 13, 20, 27 | 4 |
| October | 5, 12, 19, 26 | 4 | 4, 11, 18, 25 | 4 |
| November | 2, 9, 16, 23, 30 | **5** | 1, 8, 15, 22, 29 | **5** |
| December | 7, 14, 21, 28 | 4 | 6, 13, 20, 27 | 4 |
| **Year total** | | **52** | | **52** |

**Five-Monday months**
- **2026:** March, June, August, November.
- **2027:** March, May, August, November.

**Annual totals around the period:**

| Year | Mondays in year | 5-Monday months |
|---|---:|---|
| 2024 | **53** | Jan, Apr, Jul, Sep, Dec |
| 2025 | 52 | Mar, Jun, Sep, Dec |
| 2026 | 52 | Mar, Jun, Aug, Nov |
| 2027 | 52 | Mar, May, Aug, Nov |
| 2028 | 52 | Jan, May, Jul, Oct |
| 2029 | **53** | Jan, Apr, Jul, Oct, Dec |
| 2030 | 52 | Apr, Jul, Oct, Dec |

### 4.3 The 53-Monday conflict (flag; unresolved)

In a 53-Monday calendar year (2024, 2029), counting every Monday in every month produces **53 contribution weeks** for a full-year monthly-paid employee. However:
- IRD's e-Tax PAYE Annual Return supplemental file guide limits fields 23, 24 and 25 ("Total Health Surcharge Weeks", "Weeks @ $8.25", "Weeks @ $4.80") and field 9 "Weeks Employed" to **0–52**.
- NIS explicitly allows a contribution year of "fifty-two weeks or fifty-three weeks" depending on the calendar (National Insurance Act definition of "contribution year"), but the Health Surcharge Act has no equivalent annual cap.
- No IRD guidance was found on which week to drop or whether e-Tax accepts 53.

**Recommended app behavior:**
- Default: compute actual Mondays (so 53 in 2024/2029) — legally defensible under the monthly Monday convention.
- Maintain a YTD `weeks` counter; if it exceeds 52, show a **blocking/warning** for annual-return reporting ("e-Tax annual field maximum is 52 weeks").
- Offer an explicit, auditable **annual cap at 52 weeks** option (or allow selecting a week to zero out) for employers whose e-Tax filing rejects 53; do **not** silently cap inside the core calculation.
- Flag for follow-up with IRD before 2029 payroll.

### 4.4 Public holidays on a Monday

**No reduction.** Neither Chap. 75:05 nor the Monday-counting rule excludes public holidays. NIS reg. 3(2) counts Mondays in the month without exception, and NIBTT counts a week in which an employee works or is employed for any part. A Monday public holiday remains a Monday and is part of the weekly count.

Examples in 2026:
- **March 2026** has five Mondays: 2, 9, 16, 23 and **30 March (Spiritual Baptist Liberation Day)**. Count remains 5 → higher $41.25 / lower $24.00.
- **April 2026** has four Mondays: **6 April (Easter Monday)**, 13, 20, 27. Count remains 4 → higher $33.00 / lower $19.20.
- **August 2026** has five Mondays: 3, 10, 17, 24 and **31 August (Independence Day)**. Count remains 5.
- **November 2026** has five Mondays: 2, 9 (Divali holiday in lieu of Sunday 8 Nov), 16, 23, 30. Count remains 5.

(Carnival Monday/Tuesday are public festivals, not statutory public holidays under the Public Holidays and Festivals Act; either way, they do not change the Monday count.)

### 4.5 Employee absence and leave

| Situation | Recommended treatment | Basis / caveat |
|---|---|---|
| Paid vacation, paid sick leave, paid public holiday, ordinary paid absence | Count all Mondays in the month; no reduction | Employer continues to pay emoluments; no statutory exception |
| Monday public holiday | Count that Monday | No holiday exception in law or practice |
| Full month with **no emoluments** (unpaid/no-pay leave) | **$0** Health Surcharge; no deduction from zero pay | Common payroll practice (e.g., Eve Caribbean FAQ: NIS/Health Surcharge not deducted on no-pay leave); Act says deduct "from the emoluments … at the time payment … is made" (s. 4(3)). Not an express exemption. |
| Partial unpaid leave in a month with some pay | Not specified. Default algorithm counts all Mondays; to match no-pay practice, pass an explicit `weeksOverride` (e.g., deduct only chargeable weeks) and store the reason. | Ambiguous; no statute or IRD guidance. Do not silently prorate by salary. |
| Employee receiving NIS sickness/maternity/injury benefit | IRD 400/440 instructions list "Individuals who are in receipt of NIS Benefits" as not required to pay; common practice is no Health Surcharge deduction from NIS benefit. Use the `nisBenefitOnly` / NIS-benefit-period flag. | Not in Chap. 75:05 s. 3(2); IRD form guidance / administrative practice. |

### 4.6 Partial-month employment (joiner/leaver)

The Act does not prescribe how to count weeks for an employee who joins or leaves mid-month. Two deterministic policies are possible:

1. **`nis-week-overlap` (recommended default, aligns with NIS):** Attribute a week to the month containing its Monday. Include a Monday `M` if the employment interval intersects the week `[M, M+6 days]` — i.e., `M <= employmentEnd` and `M+6 >= employmentStart`. This mirrors NIS reg. 2(1) "week … includes any part of a week" and reg. 3(2) "number of Mondays in that month".
   - Example: hire Wednesday **7 Jan 2026**, employed through month end. January Mondays are 5, 12, 19, 26. Because the week of Monday 5 Jan includes 7–11 Jan, all four count.
   - Example: terminate Wednesday **7 Jan 2026** (employed from before). Monday 5 Jan week counts; Mondays 12/19/26 do not. 1 week.
2. **`monday-in-employment` (alternative, more conservative):** Count only Mondays with `employmentStart <= M <= employmentEnd`.
   - Hire 7 Jan 2026 → Mondays 12, 19, 26 = 3 weeks (the week of 5 Jan is not charged because its Monday precedes hire).

**Recommendation:** use the same week count as the NIS module so a single "contribution weeks (Mondays)" figure appears on the payslip for both NIS and Health Surcharge (consistent with the project's pay-period design). Store the actual Monday dates used. Allow a manual `weeksOverride` for HR/IRD-directed adjustments. Document the alternative rule in the settings/help text.

---

## 5. Exemptions and age boundary

### 5.1 Statutory age exemptions — s. 3(2)

**Health Surcharge Act, Chap. 75:05, s. 3(2)**:

> "Subsection (1) does not apply to individuals who—
> (a) have not attained the age of 16 years; or
> (b) have attained the age of 60 years."

So:
- **Under 16:** exempt. On attaining 16, no longer exempt.
- **60 and over:** exempt. On attaining 60, exempt from the 60th birthday onward.

### 5.2 IRD's day-based interpretation (authoritative for operations)

**IRD Instructions for Forms 400 ITR and 440 EMO (2017), instruction 19 (Schedule D)** (same wording appears in 2012 and 2014 instructions):

> "The following persons are not required to pay Health Surcharge:
> (a) Individuals under the age of sixteen (16) years.
> (b) Individuals sixty (60) years and over.
> (c) Individuals whose sole source of income is from pensions.
> (d) Individuals who are in receipt of NIS Benefits.
>
> Individuals who have attained the age of 16 years during the year of income are required to pay Health Surcharge **with effect from their 16th birthday**.
>
> Individuals who have attained the age of 60 years during the year of income are required to pay Health Surcharge **for the period up to the day before their 60th birthday**."

Therefore:
- **NOT a birthday-month rule.** Do not mark an employee exempt for the whole month in which they turn 60 if they were liable for part of it; do not exempt the whole month for a 16-year-old who turns 16 during it.
- **Birthday day boundary:**
  - 16-year-old: liable from the **16th birthday** onward (inclusive of birthday).
  - 60-year-old: liable through the **day before** the 60th birthday; exempt from the **60th birthday** onward.
- The Act says "attained"; IRD's stated operational rule is explicit, so the app should follow it rather than a common-law attainment argument.

### 5.3 Recommended deterministic convention for monthly payroll

Apply the age test to **each contribution Monday** (the `monday` age policy):

- A Monday `M` is chargeable for age iff **`M >= 16th birthday`** and **`M < 60th birthday`**.
- For weekly/fortnightly payrolls, apply the same test to the Monday of each week.

This gives clean, auditable results and partitions a 52-Monday year at the birthday:

- Employee turns **16 on Wednesday 17 June 2026** (monthly, high tier):
  - June Mondays: 1, 8, 15, 22, 29.
  - Chargeable Mondays: 22 and 29 only (2 weeks) → **2 × $8.25 = $16.50** for June.
  - Full-year view: 24 Mondays before 17 June are exempt; 28 Mondays from 17 June onward are chargeable (24 + 28 = 52).
- Employee turns **16 on Monday 15 June 2026**: chargeable Mondays 15, 22, 29 → **$24.75**.
- Employee turns **60 on Wednesday 17 June 2026** (monthly, high tier):
  - Chargeable Mondays: 1, 8, 15 (3 weeks) → **$24.75**; exempt from 17 June.
  - Full-year: 24 chargeable weeks, 28 exempt weeks.
- Employee turns **60 on Monday 15 June 2026**: chargeable Mondays 1 and 8 only → **$16.50**; the week beginning 15 June (birthday) is exempt.
- Employee already 60 before the month: **$0**.
- Employee under 16 for all Mondays: **$0**.

**Alternative policy (`pay-date`):** test age at the pay date only (if paid at month end, a mid-month 60th birthday makes the whole month exempt; a mid-month 16th birthday makes the whole month chargeable). This is simpler but does not match IRD's day-based wording as closely. It is included only as an optional policy flag; **default should be `monday`**.

**Important:** For a 16-year-old employee, do not simply inherit an "exempt" flag from onboarding. Re-evaluate every payroll from the stored date of birth.

### 5.4 Pension-only and NIS benefit recipients (IRD vs statute)

IRD's Health Surcharge page lists three employee exceptions:

- Under 16
- 60 and over
- **"Whose only source of income is pension"**

The IRD 400/440 instructions add **"Individuals who are in receipt of NIS Benefits"**.

Chap. 75:05 s. 3(2) contains **only** the age exemptions. Possible explanations:
- "Whose only source of income is pension" describes a person who is not in receipt of employment emoluments at all (i.e., not an "employed person" for this purpose), consistent with the Act's charge on employed persons. An active employee earning wages normally does not have pension as their only source of income.
- "NIS benefit recipients" is an IRD administrative instruction mainly relevant to the annual return / non-employed filers; for payroll, employees on NIS sickness/maternity/injury benefit typically receive no wages or a top-up and may not have Health Surcharge withheld in practice.

**App handling:**
- Add optional employee-level flags `pensionOnlyIncome` and `nisBenefitRecipient` (or `nisBenefitPeriod`), default false.
- If true, return $0 and record the reason, citing IRD guidance.
- Do not infer these flags from age; they are separate. A 60+ employee is already age-exempt.
- For an active employee receiving wages, leave both flags false unless HR confirms the facts.

### 5.5 Other age-boundary details

- **Missing DOB:** Age exemption cannot be verified. Default to "not exempt by age" (treat as 16–59) and display a warning requiring DOB or an explicit exemption override. Do not silently assume 60+ or under 16.
- **29 February birthday:** `addYears` should clamp to **28 February** in non-leap years (or an explicit business rule). The Act and IRD guidance do not address leap-day DOB; document the chosen convention. (Some legal systems treat attainment as 1 March or the day before; this is a tiny edge case — flag it for professional advice if it ever arises.)
- **Age boundary vs NIS boundary:** Health Surcharge stops at **60**; NIS employee contributions generally run **16 to 64**, with Class Z employer-only contributions from **65** or earlier on retirement/re-employment. Ages 60–64 may therefore pay NIS but **no** Health Surcharge; 65+ pay neither employee NIS nor Health Surcharge. Keep the age/exemption engines separate.
- **Directors / office holders:** "employed person" means a person in receipt of emoluments from any employment or office (s. 3(8)); directors' fees/emoluments paid through payroll are within scope if the person is liable to pay NIS. Same age rules apply.

---

## 6. Health Surcharge is employee-only (no employer match)

**Statute:**
- s. 3(1)(a): the tax is charged on every **employed person** who pays or is liable to pay contribution under the National Insurance Act.
- s. 4(3): the employer "shall deduct from the emoluments of the employed person … a sum equal to the amount of the surcharge imposed under this Act and deposit the sum so deducted with the Board."
- s. 4(4): deposit by the 15th of the following month.
- s. 4(6): where the employer deducts the surcharge, the employer is "acquitted and discharged" as against the employee for the amount deducted.
- s. 5(1): offence for failing/neglecting to deduct or to deposit.

**No employer contribution:**
- There is no provision in Chap. 75:05 for an employer share, employer match, or employer-funded contribution.
- Historical confirmation: the former National Insurance Act Part IIIA (inserted by Act No. 13 of 1984, s. 56A(2), later replaced when the 1987 Finance Act moved Health Surcharge to the IRD) expressly said: "**Health surcharge is payable wholly by the employed person.**"
- Contrast NIS: National Insurance Act s. 38 splits contributions between employee and employer; employer share is two-thirds and is a true employer cost. Health Surcharge has no such split.
- IRD return fields report only the employee-level Health Surcharge amount/weeks; Annual Return "Remittances and Deductions" asks for Health Surcharge deducted and remitted, not an employer share.

**App design consequences:**
- Payslip employee deductions: include `Health Surcharge (Employee)`.
- Payslip employer statutory contributions section: **do not** add a Health Surcharge employer line. (You may show "Health Surcharge withheld — remitted to IRD" in a remittance summary, but it is an employee deduction, not employer cost.)
- Net pay = gross emoluments − employee NIS − PAYE − **Health Surcharge (employee)** − other employee deductions.
- Employer cost = gross emoluments + employer NIS only (plus any other employer taxes/levies), **not** Health Surcharge.
- If an employer voluntarily chooses to bear the surcharge, the employee is still the taxpayer; any employer payment of the employee's liability may create a taxable benefit/agreement issue. Do not implement employer "matching" as a statutory option; if needed, model it as a separate employer-paid benefit with advice.

---

## 7. Health Surcharge is NOT deductible for PAYE

**Conclusion: Health Surcharge does not reduce chargeable income and does not reduce PAYE. It also is not part of taxable emoluments.** It is a separate tax collected through the PAYE machinery.

**Statutory basis:**
- Health Surcharge is imposed by Chap. 75:05 as a separate tax ("A tax to be called a health surcharge"), not by the Income Tax Act.
- The Income Tax Act allows deductions only as specified. The relevant provisions are:
  - **s. 10** — general deduction rule for outgoings/expenses wholly and exclusively incurred in production of income (employment expenses limited to travelling/transport);
  - **s. 11** — specific allowances; s. 11(1)(i) allows **employer** NIS contributions;
  - **s. 27(1)(d)** — an insured person under the National Insurance Act who has paid a contribution under the national insurance system;
  - **s. 31(1)(c)** — "being an insured person within the meaning of the National Insurance Act, has paid a contribution as is mentioned in section 27(1)(d), shall be allowed a deduction of **seventy per cent of the annual amount of the contribution so paid**";
  - **s. 28(15)** — aggregate cap of **$60,000** where a person claims deductions under s. 27(1)(c), (d) or (e), s. 31(1), and s. 28 (approved pension/annuity etc.).
- There is **no** provision in the Income Tax Act allowing a deduction for Health Surcharge. The IRD deductions page lists:
  - Tertiary education (up to $72,000)
  - First-time home owner (up to $30,000)
  - Deed of covenant (up to 15% of total income)
  - "Contributions/Premiums paid to Deferred Annuity/Tax Savings/Pension Fund Plans and **70% NIS contributions** — limited to $60,000"
  - Alimony/maintenance
  - Personal allowance ($90,000 as of 1 Jan 2023)
  - Travelling expenses, etc.
  - **No Health Surcharge line.**
- Consequently, Health Surcharge must **not** be subtracted in the chargeable income formula. The PAYE formula includes only the personal allowance, 70% of employee NIS within the $60,000 aggregate cap, approved pension/annuity contributions, and TD1 allowable deductions.

**Historical footnote (do not apply):** The Provisional Collection of Taxes Order, 1987 (LN 16/1987), s. 5A(6), then dealing with a provisional self-employed health surcharge, said "The health surcharge is a deductible allowance for tax purposes." That provisional Order was superseded by the Finance Act 1987, Part I (now Chap. 75:05), which contains no such deduction, and no current Income Tax Act provision or IRD guidance allows it. Treat the current law as **non-deductible**.

**PAYE order:**
1. Gross taxable emoluments (the same figure used for Health Surcharge threshold; see §3.4).
2. Less personal allowance and TD1 allowable deductions (including 70% employee NIS subject to $60,000 aggregate cap, approved pension/annuity, etc.).
3. = Chargeable income → apply 25% up to $1,000,000 and 30% above (per Track 4).
4. PAYE is **independent of Health Surcharge**.
5. Net pay = gross emoluments − employee NIS − PAYE − **Health Surcharge** − voluntary deductions.

---

## 8. Remittance, returns and penalties

| Item | Rule | Source |
|---|---|---|
| Who remits | Employer withholds from employee emoluments and deposits with the **Board of Inland Revenue (IRD)**. Health Surcharge does **not** go to NIBTT. | Chap. 75:05 s. 4(3)–(4); IRD Health Surcharge page; IRD Self-Employed page |
| Deadline | **On or before the 15th day of the month following the month in which the surcharge was deducted** (month of pay date, not necessarily pay period month). | Chap. 75:05 s. 4(4); IRD PAYE page |
| Weekend/public holiday | IRD e-Tax FAQ: deadline is "15th of the month following the end of the filing period **or the next business day**". Statutory date remains the 15th; treat next business day as administrative extension. | https://www.ird.gov.tt/etax/non-logged_in_returns/faqs |
| Form | **PAYE/Health Surcharge Monthly Return** (one combined return for PAYE, Health Surcharge, severance/benefits as applicable); e-Tax filing available. | IRD PAYE page; IRD Self-Employed page; IRD Annual Return guide |
| Payment | Deposit with Board; Act says cash or certified cheque accompanied by a return in Board-approved form (s. 4(5)); modern practice includes e-Tax/e-payment. | Chap. 75:05 s. 4(5) |
| Late deduction/deposit offence | Employer guilty of an offence; liable for the surcharge plus **25% penalty** and **20% per annum interest** on the amount and penalty from due date, unless Board otherwise directs. | Chap. 75:05 s. 5(1)–(2) |
| IRD published late penalty | "A penalty of 25% of the deduction **or $40.00 whichever is greater** and interest on both the amount deducted and the penalty at 20% per annum from the due date"; plus fine of $30,000 or 2 years imprisonment or both on summary conviction. | IRD PAYE page (note: $40 minimum is IRD administrative publication; not verbatim in s. 5(2)) |
| Annual TD4 certificate | On or before the **last day of February** following the year of income, employer gives each employee a certificate showing name/address, total emoluments, **total Health Surcharge deducted**, and employment start/end dates within the year. | Chap. 75:05 s. 9; IRD PAYE page; TD4 Supplementary |
| Annual PAYE return | Due on or before last working day of February; attach TD4 supplementaries; Health Surcharge weeks/amount fields. | IRD PAYE Annual Return page; IRD File Guide supplemental |
| Record-keeping | Employer must keep records of emoluments and tax deducted (Income Tax (Employment) Regulations reg. 17, applied to Health Surcharge by Schedule to Chap. 75:05); employee may inspect Health Surcharge record once a month at employer's premises (s. 6). | Chap. 75:05 s. 6; Schedule |
| Self-employed (out of scope) | Quarterly instalments on 31 March, 30 June, 30 September, 31 December; 20% p.a. interest on late payment. | Chap. 75:05 s. 4(1)–(2); IRD page |

**Payslip display recommendation:** Show Health Surcharge as an employee statutory deduction with the breakdown `weeks × weekly rate` (e.g., "Health Surcharge — 5 Mondays × TT$8.25 = TT$41.25"), and in the remittance summary show "Health Surcharge withheld: TT$X — remit to IRD by 15 [next month]". Do not show an employer Health Surcharge match.

**Pay-date vs pay-period month for due date:** Because s. 4(4) keys off the month the surcharge is **deducted** (when emoluments are paid, s. 4(3)), compute the default due date from the **pay date** month: pay date in January → due 15 February; pay date 1 February for January wages → due 15 March. The IRD PAYE page example ("Deductions made in January must be remitted by the 15th February") is consistent with using the month of deduction/pay date. If the employer pays January wages in February, confirm the intended IRD filing period; safest is the pay-date month.

---

## 9. 2024–2027 Budget and Finance Act changes

| Measure | Outcome for Health Surcharge |
|---|---|
| Budget 2025 / Finance Act 2024 | **No change to Health Surcharge.** Finance Act 2024 (Act No. 18 of 2024) amends the Registration of Clubs Act, National Insurance Act, Income Tax Act, VAT Act, Stamp Duty Act and Property Tax Act; it does not amend the Health Surcharge Act (Chap. 75:05). |
| Budget 2026 (delivered 13 Oct 2025) / Finance Act 2025 (Act 14 of 2025, assented 23 Dec 2025) | **No change to Health Surcharge.** EY's proposed tax rates for income year 2026 list "Health surcharge $4.80/$8.25 per week". Finance Act 2025's payroll change is to NIS: new Tables A10 (16.2% from 5 Jan 2026) and A11 (19.2% from 4 Jan 2027). No amendment to Chap. 75:05. |
| Finance Act 2026 (Act 16 of 2026, assented 25 Jun 2026) | **No change.** Contains no Health Surcharge Act amendments. (It does amend Income Tax Act, Miscellaneous Taxes Act, etc. for other matters.) |
| Budget 2027 (delivered 12 Oct 2026) / Finance (No. 2) Bill 2026 | **Unchanged proposal.** EY's proposed rates for income year 2027 list "Health surcharge … $4.80/$8.25 per week"; Dawgen's payroll table says Health surcharge "Unchanged". The Finance (No. 2) Bill 2026 (passed Parliament 18 Dec 2026, pending assent as at 23 Dec 2026) does not amend Chap. 75:05. |

**Longevity:** The current Act text (L.R.O. 1/2023) and the 1987 Finance Act both show **$8.25 / $4.80** and **$469.99 / $109.00**. The same weekly rates appeared in the 1984 Health Surcharge Regulations. No rate change, tier change, or abolition has been enacted through 23 Dec 2026.

**Future change mechanism:** Chap. 75:05 s. 3(5)–(6): the Minister may by Order amend the rates, subject to affirmative resolution of Parliament. Always store rates with an effective date/version in the app and review after each Budget/Finance Act.

---

## 10. Deterministic algorithm (implementation-ready)

### 10.1 Inputs and constants

**Constants (integer cents):**

```ts
export const HSC = {
  ruleVersion: '2026-12-23', // rates/thresholds unchanged since 1987; IRD page retrieved 2026-12-23
  highWeeklyCents: 825,
  lowWeeklyCents: 480,
  monthlyThresholdCents: 46999, // high tier iff monthly emoluments > 46999
  weeklyThresholdCents: 10900,  // high tier iff weekly emoluments > 10900
  ageFloorYears: 16,            // chargeable from 16th birthday
  ageCeilingYears: 60,          // exempt from 60th birthday
} as const;
```

**Required inputs per employee per pay run:**
- `payFrequency`: `'monthly' | 'weekly' | 'fortnightly' | 'semi_monthly'`
- `periodStart`, `periodEnd`, `payDate` — ISO dates (`YYYY-MM-DD`), treated as calendar dates in UTC
- `emolumentsCents` — gross ITA s. 100 emoluments for the period, integer cents (≥ 0)
- `dob` — ISO date, or null/undefined if missing (required for age compliance; show warning if missing)
- `employmentStart`, `employmentEnd` — optional ISO dates for partial-month workers
- `pensionOnlyIncome`, `nisBenefitRecipient` — optional booleans (default false)
- `weeksOverride` — optional integer (0–5) for no-pay leave, IRD direction, or manual adjustment; must be audited
- Policy flags (global defaults recommended): `agePolicy: 'monday'` (default) or `'pay-date'`; `partialMonthPolicy: 'nis-week-overlap'` (default) or `'monday-in-employment'`; `annualCap52Weeks: false` (default; warning at YTD > 52)

**Outputs / snapshot to store on the payslip:**
- `exempt` and `exemptionReason` (`'under_16' | 'age_60_plus' | 'pension_only' | 'nis_benefit_only' | 'no_emoluments' | null`)
- `highTier` boolean; `weeklyRateCents` (825 or 480)
- `weeks`, `weeksAt825`, `weeksAt480` (for TD4 split)
- `mondayDates` used (ISO strings) — snapshot
- `employeeAmountCents`, `employerAmountCents: 0`, `taxDeductible: false`
- `dueDate` (15th of month following payDate) and optionally `filingDueDate` (next business day)
- `warnings` array

### 10.2 Reference TypeScript-style implementation

```ts
export type PayFrequency = 'monthly' | 'weekly' | 'fortnightly' | 'semi_monthly';
export type AgePolicy = 'monday' | 'pay-date';
export type PartialMonthPolicy = 'nis-week-overlap' | 'monday-in-employment';

const DAY_MS = 86_400_000;
const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY_MS);

function addYearsClamped(d: Date, years: number): Date {
  const y = d.getUTCFullYear() + years;
  const m = d.getUTCMonth();
  const day = d.getUTCDate();
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  // Policy for Feb 29 DOB in non-leap years: 28 Feb (documented ambiguity)
  return new Date(Date.UTC(y, m, Math.min(day, lastDay)));
}

function mondaysInRange(start: Date, end: Date): Date[] {
  const out: Date[] = [];
  const offset = (8 - start.getUTCDay()) % 7; // Sunday=0 -> +1; Monday=1 -> +0
  let d = addDays(start, offset);
  while (d.getTime() <= end.getTime()) {
    out.push(d);
    d = addDays(d, 7);
  }
  return out;
}

function nextMonth15th(payDate: Date): Date {
  return new Date(Date.UTC(payDate.getUTCFullYear(), payDate.getUTCMonth() + 1, 15));
}

function isHighTier(emolumentsCents: number, frequency: PayFrequency): boolean {
  switch (frequency) {
    case 'monthly':
      return emolumentsCents > HSC.monthlyThresholdCents;                // > 46999
    case 'semi_monthly':
      return emolumentsCents * 2 > HSC.monthlyThresholdCents;            // monthly equiv
    case 'weekly':
      return emolumentsCents > HSC.weeklyThresholdCents;                 // > 10900
    case 'fortnightly':
      return emolumentsCents > 2 * HSC.weeklyThresholdCents;             // > 21800
  }
}

export interface HscInput {
  payFrequency: PayFrequency;
  periodStart: string; periodEnd: string; payDate: string;
  emolumentsCents: number;
  dob?: string | null;
  employmentStart?: string | null; employmentEnd?: string | null;
  pensionOnlyIncome?: boolean; nisBenefitRecipient?: boolean;
  weeksOverride?: number | null;
  agePolicy?: AgePolicy;                    // default 'monday'
  partialMonthPolicy?: PartialMonthPolicy;  // default 'nis-week-overlap'
  capAt52Weeks?: boolean;                   // default false
}

export interface HscResult {
  exempt: boolean;
  exemptionReason: 'under_16' | 'age_60_plus' | 'pension_only' | 'nis_benefit_only' | 'no_emoluments' | null;
  highTier: boolean; weeklyRateCents: 825 | 480;
  weeks: number; weeksAt825: number; weeksAt480: number;
  mondayDates: string[];
  employeeAmountCents: number; employerAmountCents: 0; taxDeductible: false;
  dueDate: string; warnings: string[];
}

export function computeHealthSurcharge(input: HscInput): HscResult {
  const warnings: string[] = [];
  const payDate = utc(input.payDate);
  const start = utc(input.periodStart);
  const end = utc(input.periodEnd);
  const dueDate = iso(nextMonth15th(payDate));

  const zero = (reason: HscResult['exemptionReason']): HscResult => ({
    exempt: reason !== null, exemptionReason: reason,
    highTier: false, weeklyRateCents: 480,
    weeks: 0, weeksAt825: 0, weeksAt480: 0, mondayDates: [],
    employeeAmountCents: 0, employerAmountCents: 0, taxDeductible: false,
    dueDate, warnings,
  });

  // 1. Administrative/IRD-listed exemptions
  if (input.pensionOnlyIncome) return zero('pension_only');
  if (input.nisBenefitRecipient) {
    warnings.push('NIS benefit recipient exemption is IRD guidance, not express in s.3(2)');
    return zero('nis_benefit_only');
  }

  // 2. No emoluments -> nothing to deduct (unpaid leave / zero pay)
  if (!Number.isInteger(input.emolumentsCents) || input.emolumentsCents <= 0) {
    return zero('no_emoluments');
  }

  // 3. Age dates
  const age16 = input.dob ? addYearsClamped(utc(input.dob), HSC.ageFloorYears) : null;
  const age60 = input.dob ? addYearsClamped(utc(input.dob), HSC.ageCeilingYears) : null;
  if (!input.dob) warnings.push('DOB missing: age exemption unverified; treating as liable (16-59)');

  const agePolicy = input.agePolicy ?? 'monday';
  if (age16 && payDate.getTime() < age16.getTime()) return zero('under_16');
  if (age60 && payDate.getTime() >= age60.getTime() && agePolicy === 'pay-date') {
    return zero('age_60_plus');
  }

  // 4. Candidate Mondays in the pay period (for a standard calendar month, all Mondays in month)
  let candidates = mondaysInRange(start, end);

  // 5. Employment filter (partial-month joiners/leavers)
  if (input.employmentStart || input.employmentEnd) {
    const empStart = input.employmentStart ? utc(input.employmentStart) : null;
    const empEnd = input.employmentEnd ? utc(input.employmentEnd) : null;
    if ((input.partialMonthPolicy ?? 'nis-week-overlap') === 'nis-week-overlap') {
      candidates = candidates.filter(m =>
        (!empEnd || m.getTime() <= empEnd.getTime()) &&
        (!empStart || addDays(m, 6).getTime() >= empStart.getTime())
      );
    } else {
      candidates = candidates.filter(m =>
        (!empStart || m.getTime() >= empStart.getTime()) &&
        (!empEnd || m.getTime() <= empEnd.getTime())
      );
    }
  }

  // 6. Age filter on Monday dates for `monday` policy
  let chargeableMondays = candidates;
  if (agePolicy === 'monday' && age16 && age60) {
    chargeableMondays = candidates.filter(m =>
      m.getTime() >= age16.getTime() && m.getTime() < age60.getTime()
    );
    if (chargeableMondays.length === 0 && candidates.length > 0) {
      if (candidates.every(m => m.getTime() < age16.getTime())) return zero('under_16');
      if (candidates.every(m => m.getTime() >= age60.getTime())) return zero('age_60_plus');
    }
  }

  // 7. Weeks (override if supplied)
  let weeks = chargeableMondays.length;
  if (input.weeksOverride != null) {
    if (!Number.isInteger(input.weeksOverride) || input.weeksOverride < 0) {
      throw new Error('weeksOverride must be a non-negative integer');
    }
    weeks = input.weeksOverride;
    warnings.push(`Manual weeksOverride=${weeks} used (audit reason required)`);
  }
  if (weeks === 0) {
    return {
      exempt: false, exemptionReason: null, highTier: false, weeklyRateCents: 480,
      weeks: 0, weeksAt825: 0, weeksAt480: 0, mondayDates: [],
      employeeAmountCents: 0, employerAmountCents: 0, taxDeductible: false,
      dueDate, warnings,
    };
  }

  // 8. Rate tier (frequency-matched) and amount
  const highTier = isHighTier(input.emolumentsCents, input.payFrequency);
  const weeklyRateCents = highTier ? 825 : 480;
  const weeksAt825 = highTier ? weeks : 0;
  const weeksAt480 = highTier ? 0 : weeks;
  const employeeAmountCents = weeklyRateCents * weeks;

  // Sanity checks for UI
  const maxWeeks = input.payFrequency === 'weekly' ? 1
    : input.payFrequency === 'fortnightly' ? 2
    : input.payFrequency === 'semi_monthly' ? 3 : 5;
  if (weeks > maxWeeks) warnings.push(`Unusual weeks=${weeks} for ${input.payFrequency} pay`);

  return {
    exempt: false, exemptionReason: null, highTier, weeklyRateCents,
    weeks, weeksAt825, weeksAt480,
    mondayDates: chargeableMondays.map(iso),
    employeeAmountCents, employerAmountCents: 0, taxDeductible: false,
    dueDate, warnings,
  };
}
```

### 10.3 YTD / TD4 aggregation

Because an employee can move between the $8.25 and $4.80 tiers during a year (raise, bonus, fluctuating hours), store and aggregate separately:

```ts
// after each pay run, append to employee YTD for the calendar tax year:
ytd.weeksAt825 += result.weeksAt825;
ytd.weeksAt480 += result.weeksAt480;
ytd.hscWeeks = ytd.weeksAt825 + ytd.weeksAt480;
ytd.hscAmountCents += result.employeeAmountCents;
// warning if ytd.hscWeeks > 52 and annualCap52Weeks is false:
// "YTD Health Surcharge weeks exceed 52; IRD e-Tax annual return fields allow 0-52."
```

- TD4 certificate needs **total Health Surcharge deducted** and weeks split at **$8.25** and **$4.80**.
- PAYE Annual Return supplemental fields 23–26 map to `ytd.hscWeeks`, `ytd.weeksAt825`, `ytd.weeksAt480`, `ytd.hscAmountCents`.
- Store the rule version, rate cents, weekly count and Monday dates inside the immutable payslip snapshot so later rate changes do not rewrite history.
- Payslip snapshot should also record `employerAmountCents: 0` and `taxDeductible: false` (or at least not include HSC in the PAYE chargeable-income build-up).

### 10.4 Implementation notes

1. **Use integer cents everywhere.** Rates are whole cents and weeks are integers; multiplication is exact. No floating-point rounding is required. Format as `TT$ 41.25`.
2. **Use UTC date arithmetic** (`Date.UTC` / `getUTC*`) to avoid timezone shifts. Never use local-time `new Date('YYYY-MM-DD')` mixed with `getDate()`.
3. **DOB is mandatory for compliance.** Show a clear warning if missing; allow override only with a recorded reason. Recompute age each payroll.
4. **Do not hard-code 2026 week counts.** Generate Mondays from the actual period dates; store the dates.
5. **Pay date drives due date** and the month of deduction. Also offer a "next business day" label for 15th weekend/holiday; keep statutory date visible.
6. **No employer match, no PAYE deduction effect.** Do not include HSC in employer cost or chargeable income.
7. **Self-employed / pension-only / NIS benefit** are outside normal employee withholding; use flags and show explanatory help text referencing IRD guidance vs Act.
8. **Manual override** (`weeksOverride`) must capture reason, user, timestamp for audit and appear on the internal remittance workpaper (not necessarily on the employee payslip).

---

## 11. Edge-case table

Assumptions unless stated: monthly-paid employee, full-month employment, DOB present, no administrative exemption, `agePolicy='monday'`, `partialMonthPolicy='nis-week-overlap'`, integer cents. All amounts are employee Health Surcharge only; employer share is always $0.

| # | Scenario | Key inputs | Result | Basis / notes |
|---:|---|---|---:|---|
| 1 | Monthly at exact monthly threshold, 4-Monday month | $469.99/mo, Feb 2026 (Mondays 2,9,16,23) | **$19.20** (4 × $4.80) | Strict `>`: $469.99 is not "more than $469.99" |
| 2 | Monthly at exact monthly threshold, 5-Monday month | $469.99/mo, Mar 2026 (Mondays 2,9,16,23,30) | **$24.00** (5 × $4.80) | Same lower tier × 5 |
| 3 | Monthly just above threshold, 4-Monday month | $470.00/mo, Feb 2026 | **$33.00** (4 × $8.25) | $470.00 > $469.99 |
| 4 | Monthly just above threshold, 5-Monday month | $470.00/mo, Mar 2026 | **$41.25** (5 × $8.25) | 5 Mondays; includes 30 Mar public holiday |
| 5 | Weekly-paid at exact weekly threshold | $109.00/week, any week | **$4.80/week**; 4/5 weeks = **$19.20/$24.00** | Strict `>`; matches frequency-matched weekly test |
| 6 | Weekly-paid just above threshold | $109.01/week | **$8.25/week**; 4/5 weeks = **$33.00/$41.25** | $109.01 > $109.00 |
| 7 | Fortnightly boundary | $218.00/fortnight = $109.00/wk; $218.01 = $109.005/wk | **$9.60/fortnight** (low: 2 × $4.80); **$16.50/fortnight** (high: 2 × $8.25) | Frequency-matched weekly equivalent |
| 8 | Common monthly earner, 2026 | $8,000/mo, Feb 2026 (4 Mondays); Mar 2026 (5 Mondays) | **$33.00** (Feb); **$41.25** (Mar) | Higher tier; weekly count changes by month |
| 9 | Low-paid monthly worker, 2026 | $400/mo, Feb 2026; Mar 2026 | **$19.20** (Feb); **$24.00** (Mar) | Lower tier; all other employed persons |
| 10 | Bonus pushes low-paid worker over threshold | $400/mo + $100 bonus in Dec 2026 (Mondays 7,14,21,28) → $500 emoluments | **$33.00** (high, 4 × $8.25) vs $19.20 without bonus | Ambiguity: threshold on total period emoluments vs regular salary. Recommended default: total period emoluments. |
| 11 | One-cent bonus crosses monthly threshold in 5-Monday month | $469.99 + $0.01 bonus in Mar 2026 → $470.00 | **$41.25** (vs $24.00 with no bonus) | Demonstrates cliff edge; rate tested per pay period |
| 12 | Employee under 16 all month | DOB 2010-07-01, Jun 2026 | **$0** | s. 3(2)(a) "have not attained 16"; exempt |
| 13 | Turns 16 mid-month, Wednesday | DOB 2010-06-17; Jun 2026 Mondays 1,8,15,22,29; high tier | **$16.50** (2 Mondays: 22, 29) | IRD: pay with effect from 16th birthday; Monday-date convention |
| 14 | Turns 16 on a Monday | DOB 2010-06-15; Jun 2026; high tier | **$24.75** (3 Mondays: 15, 22, 29) | Birthday Monday is first chargeable Monday |
| 15 | Turns 60 mid-month, Wednesday | DOB 1966-06-17; Jun 2026; high tier | **$24.75** (3 Mondays: 1, 8, 15) | IRD: pay up to day before 60th birthday; exempt from 17 June |
| 16 | Turns 60 on a Monday | DOB 1966-06-15; Jun 2026; high tier | **$16.50** (2 Mondays: 1, 8) | Week beginning 15 June (birthday) is exempt |
| 17 | Employee already 60 | DOB 1960-01-01; any 2026 month | **$0** | s. 3(2)(b) "have attained 60" |
| 18 | Employee turns 60 mid-month, low tier, 5-Monday month | DOB 1966-06-17; Jun 2026 emoluments ≤ $469.99 | **$14.40** (3 × $4.80) | Lower weekly rate still applies to chargeable weeks |
| 19 | Monday public holiday in 5-Monday month | Full-month employee, Mar 2026 (30 Mar Spiritual Baptist Liberation Day); high / low | **$41.25 / $24.00** | Public holiday does **not** reduce Monday count |
| 20 | Monday public holiday in 4-Monday month | Full-month employee, Apr 2026 (6 Apr Easter Monday); high / low | **$33.00 / $19.20** | Count remains 4 |
| 21 | New hire mid-month (Wednesday) — default policy | Hire 7 Jan 2026, monthly, high tier; Jan Mondays 5,12,19,26 | **$33.00** (4 weeks, week of 5 Jan overlaps employment) | NIS-style overlap default; alternative `monday-in-employment` → **$24.75** (3 Mondays) |
| 22 | Termination mid-month (Wednesday) — default policy | Terminate 7 Jan 2026 (employed from before), monthly, high; Jan Mondays 5,12,19,26 | **$8.25** (1 week: 5 Jan) | Week of 5 Jan includes employment; later Mondays do not |
| 23 | Full month unpaid/no-pay leave | Emoluments $0 for Jun 2026 | **$0**; weeks 0 | No emoluments to deduct; IRD/industry practice; not express in Act |
| 24 | Partial unpaid leave in a paid month | Monthly, 4 Mondays, 2 weeks unpaid, some pay remains | Default algorithm would count all 4; use **`weeksOverride=2`** with reason | Statutory silence; do not silently prorate; record override |
| 25 | NIS benefit recipient / pension-only flag | `nisBenefitRecipient=true` or `pensionOnlyIncome=true` | **$0** | IRD guidance; not express in s. 3(2); use only where facts fit |
| 26 | Missing DOB | `dob=null`, emoluments $8,000, Feb 2026 | Default **$33.00** + warning to capture DOB | Risk of wrong age exemption; do not guess 60+ or under 16 |
| 27 | Weekly employee turns 60 on Monday of pay week | DOB such that 60th birthday is week's Monday | **$0** for that week; prior week chargeable | Week beginning birthday exempt |
| 28 | 53-Monday calendar year (2024/2029) | Full-year monthly, high tier, 2024 | **53 × $8.25 = $437.25** (actual) | IRD annual return fields max 52 weeks; flag and offer audited cap option |
| 29 | Full 2026 year, monthly high / low | 8 four-Monday months + 4 five-Monday months | **$429.00** high / **$249.60** low | 52 Mondays; matches 52-week annual |
| 30 | No-emoluments month / zero hours | `emolumentsCents=0` | **$0** | s. 4(3) deducts from emoluments when paid; nothing to deduct |
| 31 | Pay date in month after period | January 2026 wages paid 1 Feb 2026 | HSC for that payroll due **15 March 2026** | s. 4(4) keys off month deduction made; verify payroll remittance period |
| 32 | 15th falls on Sunday | January 2026 pay date 31 Jan → statutory due 15 Feb 2026 (Sunday) | Statutory date **15 Feb**; IRD next business day **Mon 16 Feb 2026** | IRD e-Tax FAQ; Carnival Monday is not a statutory public holiday |

---

## 12. Implementation checklist / ambiguities register

### Must implement
- [x] Constants in integer cents: 825, 480, 46999, 10900; strict `>` comparisons.
- [x] Frequency-matched tier test (monthly/weekly/fortnightly/semi-monthly).
- [x] Monday count from actual pay-period dates (calendar month for monthly payroll); store Monday dates in payslip snapshot.
- [x] Age-rule default: Monday-date convention (`M >= 16th birthday` and `M < 60th birthday`); DOB required/warned.
- [x] Employee-only display; `employerAmountCents = 0`; never include in PAYE chargeable income.
- [x] `weeksAt825` / `weeksAt480` split + YTD totals for TD4/annual return.
- [x] Due date = 15th of month following pay date; show next-business-day note for weekends/holidays.
- [x] Rule version / effective date stored with every payslip snapshot.
- [x] Warnings for missing DOB, 53-week year/ YTD > 52, manual override, zero emoluments, NIS-benefit exemption being administrative.

### Open questions / ambiguities (documented, do not hide)
1. **Statutory silence on Mondays:** The Health Surcharge Act charges "per week" but does not define the Monday counting rule; it comes from NIS regulations, IRD return fields/forms, and practice. Recommend using it and citing IRD/NIS guidance in help content.
2. **53-Monday years:** No official IRD rule reconciles calendar 53 Mondays with the 0–52 week fields on the annual return. Flag for IRD confirmation before 2029; default actual computation, optional audited cap.
3. **Mid-period 16th/60th birthdays:** IRD's instructions are day-based ("from 16th birthday"; "up to day before 60th birthday") but do not specify monthly payroll splitting. Recommended Monday-date convention; alternative pay-date policy available; document on payslip/help.
4. **Partial-month joiners/leavers:** Act silent; recommended NIS-style week-overlap for alignment with NIS and NIBTT's "any part of week" guide. If the NIS module chooses a different rule, make Health Surcharge follow it.
5. **Pension-only and NIS-benefit exemptions:** Not in s. 3(2), but in IRD Health Surcharge page / 400-440 instructions. Implement as explicit flags, not automatic inferences.
6. **Threshold on bonus/irregular months and partial pay:** "Monthly emoluments" can be read as actual period emoluments or regular monthly salary. Recommended actual period emoluments (consistent with ITA s. 100 and per-period rate test); flag if employer wants regular-salary test.
7. **Unpaid leave partial month:** No statutory rule; default counts all Mondays, use manual `weeksOverride` for no-pay weeks. Full no-pay month yields $0 because no emoluments are paid.
8. **Leap-day DOB:** No rule found; default clamp to 28 February in non-leap years.
9. **Non-resident / employees not liable to NIS:** Scope assumes resident employees liable to NIS (s. 3(1)(a)). If an employee is outside NIS coverage, legal advice is needed; do not assume Health Surcharge automatically applies or does not.
10. **Future rate changes:** None enacted through 2026; 2027 Budget proposes unchanged. Monitor Ministerial Orders (s. 3(5)–(6)) and annual Finance Acts.

---

## 13. Source URLs (retrieved 23 December 2026 unless noted)

**Legislation**
- Health Surcharge Act, Chap. 75:05 (L.R.O. 1/2023): https://laws.gov.tt/ttdll-web/revision/download/117262?type=amendment
- Health Surcharge Act (older L.R.O. 2015 consolidation): https://laws.gov.tt/ttdll-web/revision/download/92552?type=act
- Income Tax Act, Chap. 75:01 (IRD consolidation to 2024): https://www.ird.gov.tt/Media/Default/IRDLegislation/Ch2024_75.01-Income-Tax-Act--2024.pdf
- National Insurance Act, Chap. 32:01 (incl. National Insurance (Contribution) Regulations): https://www.finance.gov.tt/wp-content/uploads/2019/07/The-National-Insurance-Act.pdf
- Health Surcharge Regulations, 1984 (LN 84/1984, historical): https://laws.gov.tt/ttdll-web/revision/download/19497?type=amendment
- Finance Act 2024: https://www.ttparliament.org/wp-content/uploads/2024/11/a2024-18g.pdf
- Finance Act 2025: https://www.ttparliament.org/wp-content/uploads/2025/12/a2025-14g.pdf
- Finance Act 2026: https://www.ttparliament.org/wp-content/uploads/2026/07/a2026-16g.pdf
- Finance (No. 2) Bill 2026: https://www.ttparliament.org/wp-content/uploads/2026/12/b2026h20.pdf

**IRD**
- Health Surcharge: https://www.ird.gov.tt/health-surcharge
- PAYE: https://www.ird.gov.tt/PAYE
- PAYE Annual Return: https://www.ird.gov.tt/PAYE/AnnualReturn
- PAYE Annual Return File Guide — Supplemental File Preparation: https://www.ird.gov.tt/PAYE/AnnualReturn/Guide/file/supplemental
- TD4 Supplementary template: https://www.ird.gov.tt/Media/Default/IRDForms/PAYE/F-TD4_Supplementary--.pdf
- Instructions for Forms 400 ITR and 440 EMO (2017): https://www.ird.gov.tt/Media/Default/IRDForms/2017/I-400ITR_440EMO--2017.pdf
- Form 400 ITR (2017): https://www.ird.gov.tt/Media/Default/IRDForms/2017/F-400ITR--2017.pdf
- e-Tax Non-Logged In Returns FAQs: https://www.ird.gov.tt/etax/non-logged_in_returns/faqs
- Individual Income Tax Deductions and Required Supporting Documents: https://www.ird.gov.tt/individual/deductions-and-required-supporting-documents
- Corporations (PAYE/Health Surcharge): https://www.ird.gov.tt/corporations
- Self-Employed/Sole Trader: https://www.ird.gov.tt/self-employed-sole-trader
- Small Business Person: https://www.ird.gov.tt/small-business-person

**NIBTT and budget commentary**
- NIBTT, An Employer's Guide to NIS: https://www.nibtt.net/Downloads/emp-guide-rev.pdf
- NIBTT, Registration — Contributions: https://www.nibtt.net/Registration_09/emp_contribution_2.html
- EY, Focus on Trinidad & Tobago Budget 2026: https://www.ey.com/content/dam/ey-unified-site/ey-com/en-tt/documents/ey-tt-budget-review-2026-10142026.pdf
- EY, Focus on Trinidad & Tobago Budget 2027: https://www.ey.com/content/dam/ey-unified-site/ey-com/en-tt/documents/ey-tt-2027-budget-review.pdf
- Dawgen Global, Trinidad and Tobago Budget Review 2026/27: https://www.dawgen.global/wp-content/uploads/budget-reviews-2026/Dawgen_Global_Budget_Review_Trinidad_and_Tobago_2026.pdf
- Ministry of Finance, Paying Your Taxes: https://www.finance.gov.tt/services/income-tax/paying-your-taxes/

**Secondary corroboration only (not primary authority)**
- Oxford Business Group (4-Monday $33 / 5-Monday $41.25): https://oxfordbusinessgroup.com/reports/trinidad-tobago/2017-report/economy/paving-the-way-national-legal-system-ideal-foreign-investment
- TriblockHR, Health Surcharge: two rates / three exemptions: https://triblockhr.com/trinidad-tobago-health-surcharge/
- TriblockHR, two rates (frequency trap): https://triblockhr.com/trinidad-tobago-health-surcharge-two-rates/
- Activ Services payroll calculator (per-Monday HSC): https://activ-services.co/payroll-calculator/
- Eve Caribbean FAQ (no NIS/Health Surcharge on no-pay leave / NIS benefit): https://evecaribbean.com/askeve/your-payroll-frequently-asked-questions/

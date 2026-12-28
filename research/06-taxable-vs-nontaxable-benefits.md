# Track 6 — Trinidad & Tobago Allowances & Benefits: PAYE vs NIS vs Health Surcharge

**Research date:** 23 December 2026  
**Scope:** Trinidad & Tobago resident employees; private-sector employer; 2026 tax year (with 2027 NIS rate change noted only where relevant).  
**Purpose:** Define, for the payslip app's Benefits & Allowances feature, which common allowances and benefits are included in (1) PAYE taxable income, (2) NIS insurable earnings, and (3) Health Surcharge emoluments — and recommend safe default flags/presets.

> **Bottom line:** PAYE and Health Surcharge use the same broad statutory concept of **"emoluments"** (ITA s.100), so they generally move together. **NIS uses a narrower, different definition of "earnings"** under the National Insurance Act / Contribution Regulations and NIBTT guidance. The app therefore cannot use one "taxable" toggle. It needs at least two independent flags (`payeTaxable`, `nisInsurable`), with the Health Surcharge flag derived from `payeTaxable` (plus a small number of special cases).

---

## 1. Executive summary

- **PAYE base:** Very broad. ITA s.100 defines "emoluments" to include salary, wages, overtime, bonus, remuneration, perquisites (including value of board and lodging), stipend, commission, and "other amounts for services". ITA s.5(1)(e) also brings in "any other allowance granted in respect of employment or office whether in money or otherwise". IRD's working rule is that **any allowance or payment to an employee is taxable unless the Board of Inland Revenue has granted a specific dispensation or the Act exempts it**.
- **The main allowance-specific relief is the Travelling Dispensation:** Board-approved, discretionary, **maximum TT$1,500 per month**, effective only from the date of approval. Without it, a travelling/motor vehicle allowance is fully taxable. IRD's TD4 instructions treat *only* (a) employer contributions to approved funds/contracts and (b) travelling allowances covered by a Board dispensation as "Non-Taxed Allowances and Benefits".
- **Benefits in kind (BIKs)** such as a company car, employer-provided accommodation, entertainment, utilities/telephone, club subscriptions, private medical, and low-interest loans are taxable perquisites under ITA ss.133–135 and are reported on **I.T. Form 76 (Supplementary)** and carried into TD4 Supplementary box 5 / box 12.
- **NIS base:** NIBTT's published list of earnings explicitly includes: **acting allowances, overtime, stipends, housing allowance, cost of living allowance, commission on sales, production or efficiency bonuses, danger/dirt money, payments for standby duty, and allowances for dependants**. NIBTT expressly says these are **not** earnings: pensions for past services, severance benefits, payments under private health insurance plans, and dividends from investments. Cash allowances not on either list are best treated as insurable by default (they are "wages or salary" in substance), but NIBTT has **no published item-by-item guidance** for meal, shift, telephone, entertainment, uniform, laundry, Christmas bonus, or non-cash BIKs.
- **Health Surcharge base:** Health Surcharge Act s.3(8) defines "emoluments" by reference to ITA s.100. Therefore **every PAYE-taxable allowance/benefit is also in the Health Surcharge emoluments base**, subject to the employee-level exemptions (under 16, 60+, pension-only) and the flat weekly rate thresholds ($8.25/week if monthly emoluments > $469.99 or weekly > $109.00; otherwise $4.80/week). Health Surcharge is **employee-only** and flat-rate — not a percentage of allowances.
- **Special regimes:** Statutory severance (redundancy/ill-health retirement) is exempt up to **TT$500,000**; excess is charged at the employee's prior-year average rate; contract gratuity is taxed at **25% up to TT$1m / 30% above**, with no exemption; Government pension gratuity is exempt under s.8(1)(m). **None of these termination payments are NIS earnings.** Do not run them through the normal monthly allowance engine.
- **Death benefits:** Lump-sum death benefits under an approved pension fund/deferred annuity plan are exempt (ITA s.8(1)(x)); NIBTT benefits are exempt (s.8(1)(g)); approved death/retirement benefit arrangements are not perquisites (s.134(6)). Not NIS earnings, not Health Surcharge emoluments.
- **Sick/maternity pay:** Employer-paid sick leave, maternity pay and top-ups are **taxable emoluments** (PAYE + Health Surcharge). NIS contributions are **not** due for weeks the employee is receiving NIBTT Sickness/Maternity/Injury Benefit (NIBTT credits those weeks). NIBTT benefits themselves are exempt income and not emoluments/earnings.
- **Conservative default for the app:** most cash allowances, bonuses, overtime, commission, acting, shift, housing, meal, telephone, vehicle, entertainment, uniform and laundry allowances = **Taxable & Insurable & HSC**. Non-cash BIK = **Taxable & HSC, not NIS** by default (flag for confirmation). Documented business-expense reimbursements and approved/exempt benefits = **Non-taxable / non-insurable / not HSC**.

---

## 2. Legal framework and primary sources

### 2.1 Primary and official sources used

| # | Source | What it establishes | URL |
|---|---|---|---|
| S1 | **Income Tax Act, Chap. 75:01** (2024 consolidation, IRD) | Definition of "emoluments" (s.100); charge on employment income and allowances (s.5(1)(e)); perquisites/expense allowances (ss.133–135); severance exemption and gratuity rules (s.5(6), (6B), (10)); exemptions (s.8) | https://www.ird.gov.tt/Media/Default/IRDLegislation/Ch2024_75.01-Income-Tax-Act--2024.pdf |
| S2 | **IRD — Pay-As-You-Earn (PAYE)** | Employer obligations; deductions from emoluments; monthly remittance; PAYE/Health Surcharge return | https://www.ird.gov.tt/PAYE |
| S3 | **IRD — PAYE Annual Return** | TD4 Supplementary / IT76 filing; IT76 is the benefits-in-kind form; annual return due last day of February | https://www.ird.gov.tt/PAYE/AnnualReturn |
| S4 | **IRD — Application for Travelling Dispensation** | Any allowance/payment taxable unless Board grants dispensation; max TT$1,500/month; only effective from approval date; conditions and limitations | https://www.ird.gov.tt/application-for-travelling-dispensation |
| S5 | **IRD — General Guidelines for Severance & Gratuity** | Contract gratuity taxed 25% up to $1m / 30% above, no exemptions; severance exemption $500,000 from 30 Nov 2018; excess at prior-year average rate; Retrenchment and Severance Benefits Act exclusions | https://www.ird.gov.tt/general-guidelines-for-severance-gratuity |
| S6 | **IRD — Health Surcharge** | Employee exemptions (under 16, 60+, pension-only); $8.25 vs $4.80 weekly thresholds; employer deduction/remittance | https://www.ird.gov.tt/health-surcharge |
| S7 | **Health Surcharge Act, Chap. 75:05** | s.3(1) charge; s.3(2) age exemptions; s.3(4) rates; s.3(8) "emoluments" has same meaning as ITA s.100; s.4 employer deduction/remittance | https://laws.gov.tt/ttdll-web/revision/download/106650?type=act |
| S8 | **NIBTT — What are Earnings / What are Not Earnings** | Published list of earnings and exclusions; current official NIBTT guidance | https://nibtt.net/Registration_09/emp_earnings.html |
| S9 | **NIBTT — Registration FAQs (What are Earnings)** | Duplicates earnings list | https://www.nibtt.net/faq/registration_09_all.html |
| S10 | **NIBTT — An Employer's Guide to NIS** | Earnings list; "not earnings" list; retroactive increases (salary, acting allowance, overtime, bonus) adjust class only from week/month paid; no contributions while receiving NIBTT Sickness/Maternity/Injury Benefit | https://nibtt.net/Downloads/emp-guide-rev.pdf |
| S11 | **NIBTT — Registration: Contributions / Benefit Credits** | No NIS contributions due while employees receive NIBTT short-term benefits; NIBTT meets contributions; weekly Monday counting | https://www.nibtt.net/Registration_09/emp_contribution_2.html |
| S12 | **NIBTT — Sickness Benefit / Maternity Benefit pages** | Benefit credits during Sickness/Maternity Benefit; NIBTT pays/credits contributions for those weeks | https://www.nibtt.net/benefits_09/Sickness%20Benefit.html ; https://www.nibtt.net/benefits_09/Maternity%20Benefit.html |
| S13 | **National Insurance Act, Chap. 32:01** and **National Insurance (Contribution) Regulations** | Statutory basis; reg. 2(1) "earnings" definition: wages or salary and includes overtime payments, cost of living allowances, long service payments, allowances for dependants, commission on sales, production or efficiency bonuses, danger or dirt money and payment for stand-by duty | https://www.finance.gov.tt/wp-content/uploads/2019/07/The-National-Insurance-Act.pdf ; https://laws.gov.tt/ttdll-web/revision/download/43105?type=act ; 2025 amendment: https://laws.gov.tt/ttdll-web/revision/download/118843?type=amendment |
| S14 | **IRD — TD4 Supplementary Form** | Boxes: commissions; taxable allowances (IT 76); other taxable allowances (e.g. travelling without dispensation); non-taxed allowances/benefits (approved fund contributions; dispensed travelling only) | https://www.ird.gov.tt/Media/Default/IRDForms/PAYE/F-TD4_Supplementary--.pdf |
| S15 | **IRD — I.T. Form 76 (Supplementary)** | Eleven categories of employer-provided benefits: motor vehicles/equipment for private use; entertainment; living accommodation (incl. furniture, domestic staff, telephone service, utilities); club subscriptions; private medical/dental; family education; free/below-market goods/services; work at employee's home; unapproved s.134(6) plan contributions; below-repo loans/write-offs; any other benefit | https://www.ird.gov.tt/Media/Default/IRDForms/PAYE/F-IT76--2021.pdf |
| S16 | **IRD — PAYE Booklet ("Know Your Income Tax", 2011)** | TD4 boxes 12/13/10; treatment of travelling allowance without dispensation; benefits-in-kind perquisites; overtime/bonus deduction instructions; allowances/deductions | https://idoc.tips/download/paye-booklet-pdf-free.html |
| S17 | **Maternity Protection Act, Chap. 45:57, s.9** | Employer pays 1 month full pay + 2 months half pay during maternity leave; top-up where employer pay + NIBTT benefit < full pay | https://rgd.legalaffairs.gov.tt/laws2/Alphabetical_List/lawspdfs/45.57.pdf |
| S18 | **Unilever Caribbean Ltd v Board of Inland Revenue (T&T Court of Appeal, 2016)** | Company motor vehicle private use and maintenance costs are taxable perquisites; onus on employer to deduct PAYE on BIK | https://webopac.ttlawcourts.org/LibraryJud/Judgments/coa/2015/rajkumar/CvA_15_P041DD14dec2016.pdf |

> **Source-quality note:** Several commercial "payroll guide" web pages contain incorrect or outdated statements (e.g., confusing T&T with Jamaica's uniform/laundry exemption, or claiming NIS rate/ceiling figures that do not match NIBTT). This report relies on the Acts, IRD pages/forms, NIBTT pages, and the NIBTT Employer's Guide. Where NIBTT has not published item-level guidance, that is flagged explicitly.

### 2.2 PAYE / IRD framework

**Statutory definition — ITA s.100 (emoluments):**

> "all salary, wages, overtime, bonus, remuneration, perquisites including the value of board and lodging, stipend, commission or other amounts for services, directors' fees, retiring allowances or pension, arising or accruing in or derived from or received in Trinidad and Tobago and which are assessable to income tax…"

**Charging provision — ITA s.5(1)(e):** gains or profits from employment or office include pensions/emoluments within s.100 and:

> "the estimated annual value of any quarters or board or residence or of any other allowance granted in respect of employment or office whether in money or otherwise"

**Perquisites and expense allowances — ITA ss.133–135:**

- **s.133(1):** any sum paid in respect of expenses by a company to a director/employee is treated as a **perquisite** and included in emoluments and chargeable to tax. **s.133(2):** includes sums put at the employee's disposal and paid away by the employee.
- **s.134(1):** where a company incurs expense in providing **living or other accommodation, entertainment, domestic or other services, or other benefits or facilities of whatsoever nature**, the expense (to the extent not made good by the employee) is chargeable to tax.
- **s.134(3)–(5) exclusions:** (3) accommodation/supplies/services provided **in the company's business premises** and used **solely in performing duties**; (4) living accommodation in business premises where the employee is required to reside for duties (subject to conditions, and not for directors/controllers); (5) **meals in a staff canteen provided for staff generally**.
- **s.134(6)–(6A):** s.134(1) does not apply to employer expense for pension, annuity, lump sum, gratuity or similar death/retirement benefit **only if** the fund/contract is approved by the Board. **s.134(6C):** s.134(6A) approval rule does not apply to employer contributions to a **group life insurance policy**.
- **s.134(8)–(10): company motor vehicle.** Private use of a company vehicle/equipment is a perquisite. For vehicles/equipment **acquired before 1 Jan 2006**: 1% of cost of acquisition per month **or** 33⅓% of monthly rental. For vehicles/equipment **acquired on or after 1 Jan 2006**: **50% of the wear and tear allowance or 50% of the rental value** for the period of use per month (whether or not the employer claims wear and tear — s.134(10A)).
- **s.135(3):** where company-owned property is made available as living/accommodation (not used solely in duties), the employer is treated as paying an amount equal to the **fair rental value** (open-market rent). Furniture/other asset use and utilities/domestic staff fall under s.134/135.

**IRD practice on allowances:**

- IRD's Travelling Dispensation page states: *"Any allowances or payments made to employees should be charged to tax unless the Board of Inland Revenue has granted a traveling dispensation. The travelling dispensation becomes effective ONLY from the date of approval."* Limit: **not more than $1,500.00 per month** (S4).
- PAYE Booklet (S16) TD4 instructions:
  - Box 12: **Taxable Allowances (Form IT 76)**.
  - Box 13: **Other Taxable Allowances** — e.g. *"Travelling allowance for which no dispensation is granted"*.
  - Box 10: **Non-Taxed Allowances and Benefits** — only (i) employer contribution to approved fund/contract under s.134(6), and (ii) *"ONLY Travelling allowances for which the Board has approved a dispensation."*
  - Box 4: Commissions.
- TD4 Supplementary (S14) carries the same box structure.

**Tax rates / deductibility context (not the focus of this track):** 25% on chargeable income up to TT$1,000,000 and 30% above; personal allowance TT$90,000; 70% of employee NIS contribution deductible within the TT$60,000 combined pension/NIS cap. These are handled in other tracks.

### 2.3 NIS / NIBTT framework

**Statutory definition — National Insurance (Contribution) Regulations, reg. 2(1) (S13):**

> "'earnings' means wages or salary and includes overtime payments, cost of living allowances, long service payments, allowances for dependants, commission on sales, production or efficiency bonuses, danger or dirt money and payment for stand-by duty."

**NIBTT's current published list (S8/S9/S10):** earnings include:

- Acting allowances
- Overtime payments
- Stipends
- Housing Allowance
- Cost of Living Allowances
- Commission on sales
- Production or efficiency bonuses
- Danger or dirt money
- Payments for standby duty
- Allowances for dependants

**NIBTT's published exclusions (S8/S10):**

1. Pensions for past services
2. Severance benefits
3. Payments under private health insurance plans
4. Dividends from investments

**Important operational NIBTT points:**

- Earnings are reported/contribution-classed **per pay period**; monthly-paid employees use the number of Mondays in the month (S10, S11).
- Retroactive increases e.g. "salary, acting allowance, overtime, bonus" adjust the contribution class **only from the week/month in which the increase was paid** (S10).
- **No NIS contributions** are due while an employee is receiving NIBTT **Sickness, Maternity or Injury Benefit**; NIBTT credits those weeks (S10, S11, S12).
- The **maximum insurable earnings ceiling for 2026 is TT$13,600/month** (Class XVI) per NIBTT's current contribution table (other tracks cover the exact table). Note that NIBTT's legacy "What are Earnings" page still displays obsolete ceiling text ($10,000/month); use the current rate table for 2026/2027, not that legacy sentence.

**NIS gap/ambiguity:** NIBTT has **not** published item-by-item guidance for:
- meal allowance
- shift allowance / shift premium
- travelling allowance / car allowance
- telephone/utilities allowance
- entertainment allowance
- uniform/protective clothing allowance
- laundry allowance
- Christmas bonus (though "production or efficiency bonuses" and "bonus" in the Employer's Guide strongly suggest bonuses are earnings)
- non-cash benefits in kind (company car, employer-paid accommodation/utilities)

Conservative approach for cash payments not expressly excluded: include in insurable earnings. For pure non-cash BIK: NIBTT's statutory language is "wages or salary"; its published list is cash-focused. Default to **not insurable** for non-cash BIK, but tell the employer to confirm with NIBTT (and if the employer pays a cash equivalent or the BIK is monetised through payroll, include it).

### 2.4 Health Surcharge framework

- **Health Surcharge Act, Chap. 75:05, s.3(1):** charge payable by (a) every employed person who pays/is liable to pay contributions under the National Insurance Act, and (b) self-employed/other individuals liable to file a return.
- **s.3(2):** does not apply to individuals under 16 or who have attained 60.
- **s.3(4)(a):** employed persons whose monthly emoluments are **more than $469.99** or weekly emoluments **more than $109.00** — **$8.25 per week**. All other employed persons — **$4.80 per week**.
- **s.3(8):** **"emoluments" has the same meaning assigned to it by section 100 of the Income Tax Act**. This is the critical link: the HSC base is the PAYE emolument base, including allowances and perquisites.
- **s.4(3):** employer deducts the surcharge from emoluments at the time emoluments are paid; remits by the 15th day of the following month.
- **IRD Health Surcharge page (S6):** exemptions — under 16, 60 and over, or whose only source of income is pension. Employee-only; no employer matching contribution.

**App implication:** Health Surcharge is a **flat weekly amount per Monday in the month** (handled in Track 3), not a percentage of allowances. However, whether an allowance is an "emolument" **does** affect the $469.99/month and $109/week threshold tier. Adding a taxable allowance or taxable BIK to a low-paid employee's monthly emoluments can move them from $4.80 to $8.25/week. Non-taxable reimbursements/exempt benefits are not included.

### 2.5 Three bases at a glance

| Question | PAYE | NIS | Health Surcharge |
|---|---|---|---|
| Statutory base | ITA s.100 "emoluments" + s.5(1)(e) allowances | NIS Contribution Regs reg. 2(1) "earnings" + NIBTT list | HSC Act s.3(8) → ITA s.100 "emoluments" |
| Economic character | Broad; cash + BIK + most allowances | Cash wages/salary + listed cash allowances; not severance/past-service pensions/private health plan/dividends | Follows PAYE emoluments |
| Dispensations/exemptions | Travelling dispensation (max $1,500/mo); approved fund contributions; s.8 exemptions | Limited statutory exclusions; no "dispensation" regime published | Employee age/pension exemption; otherwise follows PAYE base |
| Rate mechanics | Tax on annual chargeable income | Fixed weekly class amounts per Monday | Flat weekly amount per Monday (two tiers) |

---

## 3. Master matrix — 19 common items

**Legend**

- **Yes** — included in the base under the primary rule.
- **Yes\*** — included by conservative default. Not explicitly named in NIBTT's published list, but is cash remuneration ("wages or salary") and not excluded; confirm with NIBTT for unusual structures.
- **Cond.** — conditional; see notes.
- **No** — excluded/exempt.
- **BIK** — non-cash benefit in kind.
- **HSC** — Health Surcharge.

| # | Item | In PAYE taxable income? | In NIS insurable earnings? | In HSC emoluments? | Basis / notes / key citations | App preset |
|---|---|---|---|---|---|---|
| 1 | **Travelling allowance** | **Cond.** — taxable unless Board-approved dispensation; max **TT$1,500/mo**; only from approval date; excess always taxable. | **Yes\*** for cash allowance; **No** if genuine documented reimbursement of business travel. NIBTT has no dispensation regime. | **Yes** if PAYE-taxable; **No** for dispensed portion. | ITA s.5(1)(e), s.100; IRD Travelling Dispensation (S4); TD4 box 13 / box 10; PAYE Booklet (S16). NIBTT list does not name travelling allowance; no exclusion; default include cash. | `TI` default; `TRAVEL_DISP` modifier when dispensation approved |
| 2 | **Meal allowance** | **Yes** — cash allowance is an allowance/perquisite; no exemption. Exception: employer-provided meals in a staff canteen for staff generally (s.134(5)). | **Yes\*** — cash; not explicitly listed; no exclusion. | **Yes** | ITA s.5(1)(e), s.133/s.134(1); s.134(5) canteen exception; IT76 item 11 "any other benefit" (S15). | `TI`; staff-canteen meals `NN` |
| 3 | **Housing / rent allowance** | **Yes** — cash allowance; also IT76 item 3 for living accommodation provided. Employer-provided accommodation taxable at fair rental value / cost (ss.134–135). | **Yes** — NIBTT explicitly lists "Housing Allowance". For **non-cash** employer-provided accommodation, NIBTT list is silent; default not insurable, confirm. | **Yes** | ITA s.5(1)(e), ss.133–135; IT76 item 3; NIBTT earnings list. | `TI` for cash housing allowance; `TN` for non-cash accommodation BIK |
| 4 | **Utilities / telephone allowance** | **Yes** — cash allowance; IT76 item 3(e) includes telephone service and utilities within living accommodation benefit; item 11 other benefit. Genuine documented business telephone/broadband reimbursement may be non-taxable. | **Yes\*** for cash allowance; not explicit. **No** for documented pure business reimbursement. | **Yes** | ITA s.5(1)(e), s.134(1); IT76 item 3(e) and item 11; no specific exemption for a cash utilities/telephone allowance. | `TI`; documented business reimbursement `NN` |
| 5 | **Vehicle / motor vehicle allowance** | **Cond.** — same as travelling allowance: taxable unless Board dispensation (max $1,500/mo). A "car allowance" paid as part of package is taxable absent dispensation. | **Yes\*** for cash allowance; not explicitly listed; no exclusion. | **Yes** if taxable; **No** for dispensed portion. | ITA s.5(1)(e); IRD Travelling Dispensation (S4); PAYE Booklet (S16). | `TI` default; `TRAVEL_DISP` modifier |
| 6 | **Acting allowance** | **Yes** | **Yes** — explicitly listed ("Acting allowances"). | **Yes** | ITA s.5(1)(e); NIBTT earnings list (S8/S10). | `TI` |
| 7 | **Overtime** | **Yes** — s.100 explicitly includes overtime. | **Yes** — explicitly listed ("Overtime payments"). | **Yes** | ITA s.100; NIBTT earnings list; PAYE Booklet (overtime paid after salary tax applied uses tax tables). | `TI` |
| 8 | **Shift allowance** | **Yes** — remuneration/allowance for employment; no exemption. | **Yes\*** — not explicitly named in NIBTT's published list, but is cash remuneration for work and not excluded. | **Yes** | ITA s.5(1)(e), s.100; NIBTT "wages or salary" + no exclusion. Confirm with NIBTT if a non-cash shift-related benefit. | `TI` |
| 9 | **Commission** | **Yes** — s.100 explicitly includes commission; TD4 box 4 "Commissions". | **Yes** — explicitly "commission on sales". If commission is not sales-based (e.g., referral), still likely wages/salary; include. | **Yes** | ITA s.100; TD4 box 4 (S14); NIBTT earnings list. | `TI` |
| 10 | **Productivity bonus** | **Yes** — "bonus" in s.100. | **Yes** — explicitly "production or efficiency bonuses". | **Yes** | ITA s.100; NIBTT earnings list; NIBTT Employer's Guide (bonus as earnings). | `TI` |
| 11 | **Gratuity / severance** | **Special / Cond.** — see §4.3. Statutory severance exempt up to **TT$500,000**; excess at prior-year average rate. Contract gratuity taxed **25% up to $1m / 30% above**, no exemption. Government pension gratuity exempt. Ex-gratia/termination payments under s.5(6B) case-by-case. | **No** — severance benefits and pensions for past services are expressly **not earnings**. Contract gratuity for past service also not NIS earnings on NIBTT's "pensions for past services" exclusion; confirm unusual cases. | **No\*** — IRD administers severance and contract gratuity separately from normal monthly PAYE withholding, so default to no HSC; however s.100 "emoluments" includes "retiring allowances", so confirm HSC treatment with IRD if a gratuity is run through payroll. | ITA s.5(6),(6B),(7),(10), s.8(1)(m); IRD Severance & Gratuity (S5); NIBTT "not earnings" (S8/S10). | `TERMINATION` special module — never a regular monthly allowance |
| 12 | **Christmas bonus** | **Yes** — a bonus is an emolument; no statutory 13th-month requirement, but if paid it is taxable. | **Yes** — bonuses are earnings; NIBTT Employer's Guide refers to "bonus" as an earnings item for contribution-class adjustment, and NIBTT lists production/efficiency bonuses; conservative include. | **Yes** | ITA s.100; NIBTT Employer's Guide (S10); NIBTT earnings list. A genuine personal gift unrelated to employment is distinguishable, but employer-to-employee festive payments should be treated as taxable. | `TI` |
| 13 | **Uniform / protective clothing allowance** | **Yes** for cash allowance. No T&T statutory exemption found for a cash uniform/laundry allowance. Employer-supplied required uniform/protective clothing used solely for duties may be non-taxable under s.134(3) principles (not a personal benefit), but confirm. | **Yes\*** for cash allowance; not explicit. Employer-supplied required uniform is not wages/salary; default not insurable. | **Yes** for cash allowance; **No** if employer-supplied required work clothing is not an emolument. | ITA s.5(1)(e), s.134(3); no T&T equivalent of Jamaica's uniform/laundry exemption. **Do not import Jamaica's $5,739/$3,395 limits.** | `TI` for cash allowance; `NN` for employer-supplied required uniform (work use only) |
| 14 | **Entertainment allowance** | **Yes** — IT76 item 2 "Entertainment"; s.134(1) includes entertainment benefits. Cash entertainment allowance taxable. | **Yes\*** for cash allowance; not explicit; no exclusion. | **Yes** | ITA s.5(1)(e), s.134(1); IT76 item 2; IT76 item 11. (Employer's own deduction for business entertainment is a separate corporate-tax question — s.10(1)(d) 75% limit — and does not make the employee's allowance non-taxable.) | `TI` |
| 15 | **Laundry allowance** | **Yes** for cash allowance; no T&T statutory exemption found. | **Yes\*** for cash; not explicit; no exclusion. | **Yes** | ITA s.5(1)(e); IT76 item 11; no T&T laundry exemption. **Do not apply Jamaica's $3,395 exemption.** | `TI` |
| 16 | **Company-provided vehicle** | **Yes** — taxable BIK; perquisite under s.134(8). Value per month: for vehicles acquired on/after 1 Jan 2006, **50% of wear and tear allowance or 50% of rental value**; pre-2006, **1% of cost or 33⅓% of monthly rental**. Reported on IT76 item 1; PAYE on value. | **No\*** — non-cash BIK is not in NIBTT's published earnings list (which is cash/wages focused). Default not insurable; confirm with NIBTT. If employer instead pays a cash car allowance, see row 5 (insurable). | **Yes** — perquisite within s.100 emoluments; HSC Act s.3(8) adopts that definition. | ITA s.134(8)–(10A); IT76 item 1; Unilever v BIR (S18); HSC Act s.3(8). | `TN` — taxable BIK, not NIS, HSC yes; cash-equivalent input separate |
| 17 | **Death benefit** | **No** — lump-sum death benefit under Board-approved pension fund/deferred annuity plan exempt (s.8(1)(x)); NIBTT benefits exempt (s.8(1)(g)); approved death/retirement benefit contributions excluded from perquisite (s.134(6)); group life policy contributions covered by s.134(6C). Unapproved plan contributions can be a taxable benefit under s.134(6A). Direct ex-gratia death payment outside approved arrangements: case-by-case; not employee's emolument. | **No** — not earnings; NIBTT/private insurer death benefits are not wages/salary; private health insurance plan payments expressly not earnings. | **No** | ITA s.8(1)(g),(x); s.134(6),(6A),(6C); NIBTT "not earnings" list. | `NN` — exempt / outside payroll; if employer funds an unapproved plan, flag for advice |
| 18 | **Sick leave pay** | **Yes** for employer-paid sick leave or top-up (salary/wages/leave pay emolument). NIBTT Sickness Benefit itself is exempt (s.8(1)(g)). | **Cond.** — insurable if employer pays sick leave/top-up and employee is **not** receiving NIBTT Sickness Benefit. **No NIS contributions for weeks in receipt of NIBTT Sickness Benefit** (NIBTT credits). | **Yes** for employer-paid sick pay/top-up; **No** for NIBTT benefit. | ITA s.100, s.8(1)(g); NIBTT Benefit Credits (S10/S11/S12); NIBTT Sickness Benefit page. | `TI` default; apply "NIBTT sickness benefit in payment" week toggle → NIS off |
| 19 | **Maternity leave pay** | **Yes** for employer-paid maternity pay/top-up under Maternity Protection Act s.9; NIBTT Maternity Allowance/Grant is exempt (s.8(1)(g)). | **Cond.** — no NIS contributions while employee is receiving NIBTT Maternity Benefit (NIBTT credits those weeks; employer should not deduct NIS from maternity pay for that period). Otherwise, employer maternity pay is insurable as earnings. | **Yes** for employer-paid maternity pay/top-up; **No** for NIBTT Maternity Allowance/Grant. | Maternity Protection Act Chap. 45:57 s.9 (S17); ITA s.8(1)(g); NIBTT Maternity Benefit page and Benefit Credits (S10–S12). | `TI` default; apply "NIBTT maternity benefit in payment" toggle → NIS off |

---

## 4. Item-by-item analysis and ambiguities

### 4.1 Cash allowances — generally taxable and insurable

**Acting allowance, overtime, commission, productivity bonus** are the easiest because NIBTT names them explicitly:

- **Acting allowance:** NIBTT list: "Acting allowances". Taxable under ITA s.5(1)(e)/s.100. HSC included.
- **Overtime:** NIBTT list: "Overtime payments"; s.100 includes overtime; IRD PAYE Booklet treats overtime as taxable and contains a mechanical instruction where overtime is paid after salary tax has already been applied (use tax tables on the overtime payment). No exemption. HSC included.
- **Commission:** s.100 includes commission; TD4 box 4 specifically reports commissions; NIBTT includes "commission on sales". If a commission is not strictly sales commission (e.g., referral bonus), it is still "remuneration/other amounts for services" under s.100 and "wages or salary" in substance; conservative default include for NIS. HSC included.
- **Productivity bonus:** s.100 includes bonus; NIBTT explicitly includes "production or efficiency bonuses". HSC included.

**Housing allowance** is also explicit for NIS ("Housing Allowance"). For PAYE, cash housing allowance is simply an allowance under s.5(1)(e). If the employer instead provides rent-free or subsidised accommodation, that is a BIK under ss.133–135: fair rental value for company-owned property, rent paid + furniture/utilities/domestic staff for rented property, less employee reimbursement. IT76 item 3 captures the details. For NIS, the published list says "Housing Allowance" (cash), not employer-provided accommodation; default treat non-cash accommodation as not insurable but flag for confirmation. HSC follows PAYE treatment.

**Meal allowance, shift allowance, telephone/utilities allowance, uniform allowance, entertainment allowance, laundry allowance, Christmas bonus** are cash payments that are not expressly excluded by NIBTT and fall within "wages or salary" in substance. For PAYE, only the general exemptions matter:

- **Meal allowance:** cash meal allowance is taxable. The only clear carve-out in the Act is **meals provided in a staff canteen for staff generally** (s.134(5)) — that is an in-kind canteen arrangement, not a cash allowance. A cash meal allowance remains taxable. NIBTT has no meal-allowance exclusion; conservative default insurable.
- **Shift allowance:** no T&T exemption; taxable and, on a conservative basis, insurable. (Do not rely on the St Vincent NIS Employer's Guide "payment for night or shift work" language as T&T law; T&T's NIBTT list does not name it, but the catch-all "wages or salary" covers it.)
- **Telephone/utilities:** a cash telephone/utility allowance is taxable. If the employer merely reimburses documented business calls/broadband used for business, the reimbursement is not a personal perquisite; mark as a documented reimbursement (non-taxable/non-insurable). IT76 item 3(e) expressly lists "telephone service and utilities" as part of a living-accommodation benefit, and item 11 catches other benefits.
- **Uniform/protective clothing:** cash allowance taxable; no T&T exemption like Jamaica's. Employer-supplied uniforms/protective clothing required for the job and used solely for duties are generally not a personal benefit (s.134(3) principle; not an emolument). If the employer provides a cash allowance, it is taxable and, conservatively, insurable.
- **Entertainment allowance:** IT76 item 2 explicitly lists "Entertainment"; ITA s.134(1) includes entertainment benefits. A cash entertainment allowance is taxable and, conservatively, insurable. A documented reimbursement of actual business entertainment expenses may be treated differently, but IRD's default posture is that allowances are taxable unless exempt; do not assume non-taxable without support.
- **Laundry allowance:** taxable cash allowance; no T&T exemption. Do not apply the Jamaica $3,395 rule.
- **Christmas bonus:** bonus in s.100; NIBTT Employer's Guide treats "bonus" as an earnings event for contribution-class adjustment. No statutory 13th-month pay in T&T, but a paid Christmas bonus is taxable/insurable/HSC. A genuine personal gift from an employer unrelated to employment is a theoretical exception; the app should treat employer festive bonuses as taxable.

> **Warning on copied guidance:** Jamaica's Employer's Guide and Jamaica Tax Administration pages provide a tax-free uniform allowance of J$5,739 and laundry allowance of J$3,395. Those are **Jamaican** rules. No equivalent T&T exemption was located in the Income Tax Act or IRD guidance. Do not hard-code them into the T&T app.

### 4.2 Travelling allowance and motor vehicle allowance — the dispensation exception

This is the one common cash allowance with an explicit IRD relief.

**Without dispensation:** fully taxable. IRD's PAYE Booklet expressly lists a "Travelling allowance for which no dispensation is granted" as "Other Taxable Allowances" in TD4 box 13. It is also "other allowance granted in respect of employment" under ITA s.5(1)(e) and an expense allowance/sum under s.133.

**With dispensation (S4):**

- Application by employer letter on company letterhead to the Commissioner of Collections, with employee name, BIR file number, position, vehicle number, salary, other allowances, certified copy of vehicle ownership and insurance (employee must be owner; joint owner must disclaim), and 3 months of certified mileage logs.
- Board must be satisfied the employee incurs travelling expenses **wholly, exclusively and necessarily** for the specific purposes of the duties.
- **Maximum: $1,500.00 per month.**
- **Effective only from the date of approval** (not retroactive).
- Not granted where vehicle is leased, registration is not "P", or assessed tax liabilities are unpaid without arrangements.
- New application needed on vehicle change, ownership change, no longer required to travel, or change in job functions.

**App logic for travelling/car allowance:**

- Inputs: gross allowance paid for the period; `dispensationApproved` boolean; `dispensationMonthlyCap` (≤ $1,500); `dispensationStartDate`.
- Taxable/exempt split for PAYE/HSC:
  - If no dispensation or period before approval date: 100% taxable.
  - If dispensation applies: exempt portion = lesser of (amount paid, approved monthly amount, $1,500); taxable portion = excess.
- **NIS:** NIBTT does not publish a travelling dispensation concept. A cash travelling/car allowance is cash remuneration and should be included in insurable earnings by default even if IRD has dispensed it for PAYE. If the payment is purely a reimbursement of documented business mileage/expenses (not a round-sum allowance), it can be excluded as not earnings. Make this an explicit user choice: "Cash allowance (NIS-insurable)" vs "Documented reimbursement (not NIS-insurable)".
- If the employer pays a **company car** instead of a cash allowance: use the BIK valuation rules in §4.4, not the travelling dispensation.

**NIS ambiguity flag:** NIBTT's list does not name "travelling allowance", and the statutory definition is not exhaustive ("wages or salary and includes…"). A conservative employer includes regular cash travelling/car allowances in NIS earnings. If the allowance is a true reimbursement of business expenses, it is not wages/salary and should be excluded. The app should surface this choice and a note to confirm with NIBTT.

### 4.3 Gratuity / severance — special termination regime (not a monthly allowance)

Do **not** model this as a normal allowance with simple taxable/non-taxable flags. Use a separate termination-payment flow.

**(a) Statutory severance pay — ITA s.5(6), s.5(7), added by Act 19/2018 effective 30 Nov 2018**

- Applies where under a contract of employment the employer is liable to pay severance pay on termination by reason of **redundancy of the position** or **retirement/other termination by reason of ill health** (Board must be satisfied).
- **First TT$500,000 exempt** from income tax.
- Excess: treated as income in year of termination; **not** part of chargeable income; separately charged at the employee's **average rate of tax for the preceding year of income** (s.5(6)(b)(ii)).
- "Severance pay" includes **payment in lieu of notice** and **any payment made in relation to past service** (s.5(7)).
- IRD guidance (S5) notes that under the Retrenchment and Severance Benefits Act, Chap. 88:13 s.3(1)(a)–(e), workers with less than one year's completed service, casual workers, temporary workers, contracted employees and seasonal workers **do not qualify for the tax exemption**. IRD also states payments on voluntary resignation or other reasons (not redundancy or ill health) do not qualify as "Severance Pay".
- IRD requires the employer to supply the PAYE Section with particulars before payment (name/BIR number of employee, reason for termination, amount, medical report for ill-health, etc.).

**(b) Ex-gratia / termination payments — ITA s.5(6B)**

- s.5(6B) extends the s.5(6)(a)/(b) treatment to a payment not otherwise chargeable to tax made directly or indirectly in consideration/consequence of/connection with termination of office or employment or change in functions/emoluments, including commutation of annual/periodic payments.
- s.5(6D) excludes certain lump sums: approved pension scheme; approved pension fund/deferred annuity plan; Board-approved fund/contract under s.134(6A); payments on death or for injury/disability.
- Whether a payment falls within s.5(6B) is fact-specific; the app should not decide it. Flag for professional advice; do not withhold standard PAYE automatically.

**(c) Contract gratuity — IRD General Guidelines (S5)**

- Tax rate: **25% up to TT$1,000,000; 30% in excess of TT$1,000,000**.
- **No exemptions**.
- IRD says no tax returns are required for processing contract gratuity; outstanding tax liability can trigger a garnishee.
- This is the IRD's administrative treatment for "contract gratuity" payments (typically fixed-term contract completion gratuity). It is not part of the monthly PAYE emolument calculation.

**(d) Government pension gratuity**

- ITA s.8(1)(m) exempts gratuity payable under a Government Pension Act to a monthly-paid officer/employee, subject to s.8(1A) for certain early voluntary termination gratuities (which are instead routed through s.5(6) severance treatment).

**NIS treatment of all of the above:** NIBTT expressly says **severance benefits** and **pensions for past services** are **not earnings**. Contract gratuity paid on completion of a fixed-term contract is payment for past services and should likewise be excluded from insurable earnings. No NIS contributions should be deducted from termination payments.

**Health Surcharge:** These termination payments are not normal monthly emoluments and IRD processes severance/contract gratuity outside the normal PAYE withholding return. Treat as **not HSC** by default. However, note a textual ambiguity: ITA s.100's "emoluments" includes "retiring allowances or pension", and HSC Act s.3(8) adopts that definition. IRD has not published specific HSC guidance on termination payments. Confirm with IRD before treating a contract gratuity or other termination payment as an HSC emolument; the conservative default for the app is no HSC withholding on the special termination flow.

### 4.4 Non-cash benefits in kind (BIKs) — taxable for PAYE/HSC, NIS treatment is the open question

**PAYE — taxable perquisites.** ITA ss.133–135 and IT76 (S15) cover:

1. Motor vehicles or equipment owned/leased by employer and available for private use.
2. Entertainment.
3. Living accommodation: company-owned (fair rental value); rented (rent paid + furniture + domestic staff + telephone service + utilities); less employee reimbursement.
4. Club subscriptions.
5. Private medical/dental treatment.
6. Education of employee's family.
7. Goods/services supplied free or below market value (unless discount facilities equally available to employees generally).
8. Work carried out at employee's own house/property/assets (cost to employer).
9. Employer contributions under s.134(6) plans/contracts not approved by BIR.
10. Loans at below Central Bank repo rate (difference) or written off.
11. Any other expense or benefit not listed.

**Motor vehicle valuation specifics:**

- Vehicle acquired **on/after 1 Jan 2006**: monthly perquisite = **50% of wear and tear allowance** of the vehicle **or 50% of the rental value** for the period of use (ITA s.134(10)). Applies whether or not employer claims wear and tear (s.134(10A)).
- Vehicle acquired **before 1 Jan 2006**: monthly perquisite = **1% of cost of acquisition** or **33⅓% of monthly rental** (s.134(9)).
- Private use of equipment similarly taxable (s.134(8)).
- In *Unilever Caribbean Ltd v BIR* (S18), the Court of Appeal confirmed that a company vehicle made available for private use is an emolument perquisite and that additional maintenance costs paid by the employer in respect of the vehicle were also taxable, with the onus on the employer to deduct and remit PAYE.

**NIS — not specified.** NIBTT's published earnings list contains no BIK items. The statutory definition is "wages or salary"; it does not say "benefits in kind" (unlike some other Caribbean jurisdictions whose Employer's Guides expressly list "payments in kind"). Conservative app default: **non-cash BIK is not included in NIS insurable earnings**, but display a note: "NIBTT does not publish guidance on non-cash benefits; confirm with NIBTT. If you pay a cash allowance instead, it is insurable." If the employer converts a BIK into a cash allowance or reimburses a cash amount through payroll, include the cash in NIS earnings.

**Health Surcharge — included.** HSC Act s.3(8) adopts ITA s.100 "emoluments", which includes perquisites (value of board and lodging, etc.). So a taxable BIK counts toward the monthly emoluments threshold and the HSC base. In practice, if the employee is already above $469.99/month, the flat $8.25/week applies regardless of the BIK addition; if the BIK pushes a low-paid employee over $469.99, the higher tier applies.

**App modeling:** BIK entries should be flagged `isCash: false`, `payeTaxable: true`, `nisInsurable: false`, `hscEmolument: true`. They add to taxable emoluments but **not** to cash net pay. Example: company car value added to PAYE/HSC taxable base only; employee's cash salary is unchanged.

### 4.5 Death benefits and exempt statutory benefits

- **NIBTT benefits** — Sickness, Maternity, Employment Injury, Disablement, Survivors', Retirement, Funeral Grant, etc. — are paid out of the National Insurance Fund/Employment Injury Benefit Fund and are **exempt from income tax** under ITA s.8(1)(g) (benefits including lump sum payments paid out of the Employment Injury Benefit Fund and Short Term Benefits Funds) and s.8(1)(o) (NIS pensions). They are not "emoluments" of the employer, not NIS earnings, and not Health Surcharge emoluments.
- **Lump-sum death benefit under an approved pension fund/deferred annuity plan** is exempt under ITA s.8(1)(x). Employer contributions to an approved fund/contract for death/retirement benefits are excluded from the employee's perquisite by s.134(6); a group life insurance policy is carved out of the approval requirement by s.134(6C). If the employer contributes to an **unapproved** fund/contract, the contribution is a taxable benefit reported at IT76 item 9 (s.134(6A)).
- **Death benefit paid directly by an employer** to a deceased employee's family outside an approved fund: this is not the deceased employee's emolument; do not deduct PAYE/NIS/HSC from it as if it were salary. Tax treatment of the recipient may depend on the facts; flag for advice.
- **App default:** `NN` (non-taxable, non-insurable, not HSC). Do not include in gross earnings or NIS earnings.

### 4.6 Sick leave and maternity pay — distinguish employer pay from NIBTT benefit

This is the second area where the "which payer?" question matters.

**Employer-paid sick leave / sick pay / top-up:**

- Is salary/wages/leave pay and therefore a taxable emolument under ITA s.100 → PAYE and Health Surcharge apply.
- NIS: If the employee is **not** receiving NIBTT Sickness Benefit for that week, treat as normal insurable earnings. If the employee **is** receiving NIBTT Sickness Benefit, NIBTT's rule is that **no contributions are due for those weeks** (NIBTT credits the weeks). The employer's top-up remains taxable for PAYE/HSC but no NIS deduction should be taken for the NIBTT-benefit weeks. Because the app counts NIS by Mondays in the month, allow selecting which weeks are NIBTT benefit weeks; do not simply apply NIS to the entire month's pay.

**Employer-paid maternity pay:**

- Maternity Protection Act Chap. 45:57 s.9(2): eligible employee (12 months' continuous service) gets 14 weeks' maternity leave; employer pays **one month at full pay and two months at half pay**. s.9(3): if employer pay + NIBTT Maternity Benefit is less than full pay for the period, employer pays the difference (top-up).
- This employer-paid maternity pay/top-up is an emolument → PAYE and HSC apply.
- NIS: NIBTT says no NIS contributions are due while the employee is receiving NIBTT **Maternity Benefit**; NIBTT credits those weeks. For the maternity period covered by the NIBTT Maternity Allowance, the employer should **not deduct NIS** from maternity pay. If the employee is not receiving NIBTT Maternity Benefit (e.g., not claiming/not eligible), the general rule applies and employer maternity pay is insurable earnings — confirm with NIBTT.
- NIBTT Maternity Allowance (up to 14 weeks, lump sum) and Maternity Grant ($3,750 per child as of 4 March 2013) are exempt NIBTT benefits; not PAYE/NIS/HSC.

**Common FAQ confusion:** Some payroll FAQs say "NIS and Health Surcharge are not deducted when in receipt of a NIS benefit." That is correct for the **NIBTT benefit payment itself**, which is not an emolument and from which the employer does not withhold. It does **not** convert employer-paid sick leave or employer-paid maternity pay/top-up into a non-taxable or non-HSC payment. Employer-paid amounts remain emoluments for PAYE and HSC; only the NIS contribution weeks are affected by the NIBTT benefit credit.

**App default:** Preset `TI` for employer-paid sick/maternity pay, with an optional per-employee/per-period toggle **"NIBTT short-term benefit in payment (Sickness/Maternity/Injury)"** that suppresses NIS contributions (and therefore reduces the NIS class/weeks) while leaving PAYE and HSC on the employer-paid amount. Provide inline guidance: "Do not deduct NIS for weeks covered by an NIBTT Sickness/Maternity/Injury Benefit; NIBTT credits those weeks."

---

## 5. Recommended defaults for the app's Benefits & Allowances UI

### 5.1 Data model: three flags, not one

Use three booleans per allowance/benefit line (or store two and derive HSC):

```ts
type BenefitTaxFlags = {
  payeTaxable: boolean;      // included in PAYE emoluments (s.100)
  nisInsurable: boolean;     // included in NIS insurable earnings
  hscEmolument: boolean;     // included in Health Surcharge emoluments
  isCash: boolean;           // true: affects net pay; false: BIK only (adds to taxable base)
  treatment: 'TI' | 'TN' | 'NN' | 'TERMINATION' | 'TRAVEL_DISPENSED';
};
```

**Validation rule:** by law `hscEmolument` normally equals `payeTaxable` (HSC Act s.3(8) → ITA s.100). Show a warning if the user sets them differently, except for termination payments/special items. In the UI, present "Taxable for PAYE & Health Surcharge" as one toggle, plus a separate "NIS insurable" toggle. Still store all three flags so future special cases and exports are explicit.

### 5.2 Presets

| Preset | Code | PAYE taxable | NIS insurable | HSC emolument | Use for |
|---|---|---:|---:|---:|---|
| **Taxable & insurable** (default) | `TI` | Yes | Yes | Yes | Most cash allowances, overtime, acting, shift, commission, productivity/performance/Christmas bonus, housing/meal/telephone/entertainment/uniform/laundry cash allowances, employer sick/maternity pay (outside NIBTT benefit weeks) |
| **Taxable BIK, not NIS** | `TN` | Yes | No | Yes | Company car/vehicle BIK, employer-provided accommodation, employer-paid utilities/telecom, other non-cash perquisites (confirm NIS with NIBTT) |
| **Non-taxable** | `NN` | No | No | No | Documented business-expense reimbursements (mileage at approved rates, business calls with receipts), staff canteen meals provided generally, employer-supplied required uniforms/protective clothing, approved fund contributions, death benefits, NIBTT benefits paid outside payroll |
| **Travelling with dispensation** | `TRAVEL_DISP` | Split: exempt up to approved dispensation (max $1,500/mo) from approval date; excess taxable | Yes by default for cash allowance; No only if documented reimbursement | Split same as PAYE | Travelling/motor vehicle allowance with current Board dispensation |
| **Termination payment** | `TERMINATION` | Special: severance up to $500k exempt; excess at prior-year average rate; contract gratuity 25%/30%; ex-gratia s.5(6B) case-by-case | No | No | Statutory severance, contract gratuity, ex-gratia termination payments — separate workflow, not monthly allowance |

### 5.3 Default mapping by benefit type

| Benefit type (UI) | Default preset | Notes / prompt |
|---|---|---|
| Travelling allowance | `TI` | Offer "IRD travelling dispensation approved?" with cap ≤ $1,500 and start date. Separate "cash allowance" vs "documented reimbursement" for NIS. |
| Motor vehicle allowance | `TI` | Same dispensation controls as travelling allowance. |
| Meal allowance | `TI` | Offer "staff canteen meal provided generally (not a cash allowance)" → `NN`. |
| Housing/rent allowance | `TI` | Cash = `TI`. "Employer-provided accommodation" → `TN` with fair rental value/rent + utilities input. |
| Utilities/telephone allowance | `TI` | Offer "documented business expense reimbursement" → `NN`. |
| Acting allowance | `TI` | — |
| Overtime | `TI` | Include in NIS insurable earnings and PAYE emoluments. |
| Shift allowance | `TI` | Confirm NIBTT if unusual non-cash shift benefit. |
| Commission | `TI` | Tag TD4 box 4. |
| Productivity/performance bonus | `TI` | — |
| Christmas bonus | `TI` | Show note: no statutory 13th month, but if paid it is taxable; NIS may move employee to a higher class for the month paid. |
| Uniform/protective clothing allowance | `TI` | Cash = `TI`; employer-supplied required uniform (non-cash) → `NN`. Do not use Jamaica limits. |
| Entertainment allowance | `TI` | Tag IT76 item 2 if BIK/expense benefit. |
| Laundry allowance | `TI` | Do not use Jamaica limits. |
| Company-provided vehicle (BIK) | `TN` | Input monthly BIK value (50% of W&T or rental value for post-2005 vehicles). `isCash=false`. Adds to PAYE/HSC base only. |
| Employer-provided accommodation (BIK) | `TN` | `isCash=false`; fair rental value / rent + furniture/utilities. |
| Death benefit | `NN` | Outside payroll/non-taxable. Warn if employer funds an unapproved plan. |
| Sick leave pay (employer-paid) | `TI` | Toggle "NIBTT Sickness Benefit in payment for these weeks" → suppress NIS on those weeks only. |
| Maternity leave pay (employer-paid) | `TI` | Toggle "NIBTT Maternity Benefit in payment" → suppress NIS on those weeks only. |
| Severance / gratuity | `TERMINATION` | Route to termination-payment screen; never include in monthly insurable earnings. |

### 5.4 UI copy and guardrails

1. **Health Surcharge is not a percentage of the allowance.** Show a badge "Counts toward Health Surcharge emoluments" rather than a computed HSC amount per line. The HSC calculation is per Monday in the month and uses the two-tier weekly amount. If a taxable allowance/BIK is added, recalculate whether monthly emoluments exceed $469.99 (or weekly $109.00) for the employee's HSC tier.
2. **NIS is class-based, not percentage-of-each-allowance.** Marking an item `nisInsurable` changes the employee's total insurable earnings for the pay period, which determines the earnings class and the per-Monday contribution. Do not show a line-level NIS percentage deduction.
3. **Dispensation fields:** Only allow a dispensed exempt amount up to TT$1,500/month; require an approval date; warn that the dispensation is effective only from approval date and must be reapplied on vehicle/ownership/job-function changes.
4. **Benefit-period toggle:** For sick/maternity, clearly label that NIBTT credits the weeks and no employee/employer NIS is due for those weeks; employer pay remains taxable PAYE/HSC.
5. **Termination payments separate:** Require a reason (redundancy / ill-health / retirement / contract completion / other), because the tax treatment differs. Do not auto-apply the $500k exemption to voluntary resignation. IRD guidance says payments on voluntary resignation or other non-qualifying reasons are not "Severance Pay" for this exemption.
6. **Non-cash BIK warning:** If `isCash=false` and `nisInsurable=true`, warn the user; if `isCash=false` and `nisInsurable=false`, show "Confirm NIS treatment with NIBTT."
7. **Reimbursement guardrail:** `NN` should be available only with a "documented business expense" reason/note; do not let users mark ordinary cash allowances as non-taxable without an explicit exception (e.g., dispensation, canteen, approved fund).
8. **Record snapshots:** Save the flags used on each payslip line (like rates) so historical payslips/TD4 summaries remain accurate when presets or user defaults change.

### 5.5 TD4 / IT76 reporting tags for annual returns

Tag each benefit type for the annual PAYE return so export can map to the correct boxes:

| Tag | TD4 Supplementary / IT76 location | Examples |
|---|---|---|
| `td4Commissions` | TD4 box 4 — Commissions | Sales commission |
| `td4TaxableAllowanceIT76` | TD4 box 12 — Taxable Allowances (IT 76) | Taxable BIK value reported through IT76; benefits-in-kind |
| `td4OtherTaxableAllowance` | TD4 box 13 — Other Taxable Allowances | Travelling allowance without dispensation; other cash taxable allowances not on IT76 |
| `td4NonTaxed` | TD4 box 10 — Non-Taxed Allowances and Benefits | Employer contribution to approved fund/contract (s.134(6)); travelling allowance covered by Board dispensation **only** |
| `it76Item1` | IT76 item 1 | Company car/equipment private use |
| `it76Item2` | IT76 item 2 | Entertainment |
| `it76Item3` | IT76 item 3 | Living accommodation incl. furniture, domestic staff, telephone service, utilities |
| `it76Item4` | IT76 item 4 | Club subscriptions |
| `it76Item5` | IT76 item 5 | Private medical/dental |
| `it76Item6` | IT76 item 6 | Education of family |
| `it76Item7` | IT76 item 7 | Goods/services free or below market |
| `it76Item8` | IT76 item 8 | Work at employee's home/on their property |
| `it76Item9` | IT76 item 9 | Contributions under unapproved s.134(6) plans/contracts |
| `it76Item10` | IT76 item 10 | Below-repo loans / written-off loans |
| `it76Item11` | IT76 item 11 | Any other expense or benefit not listed |

Keep the annual-return tags separate from the taxability flags: an item can be `payeTaxable=true` and still belong in TD4 box 12 vs box 13 depending on whether it came through IT76.

---

## 6. Open questions / points to confirm with IRD or NIBTT

1. **NIS treatment of non-cash benefits in kind** (company car, employer-provided accommodation, employer-paid utilities/telecom). NIBTT's published list is cash-focused. This report defaults to not insurable and flags for confirmation. If NIBTT's current practice includes BIK at cash-equivalent value, the app should allow a per-employer override.
2. **NIS treatment of travelling/car allowances with an IRD dispensation.** NIBTT does not publish a dispensation. Default: include cash allowance in NIS earnings even if IRD-dispensed; exclude only documented reimbursements. Confirm with NIBTT for a specific employer's practice.
3. **NIS treatment of meal, shift, telephone, entertainment, uniform, laundry and Christmas bonus** is not itemised by NIBTT. Default: include cash payments as insurable "wages or salary"; exclude only genuine reimbursements/employer-supplied work items.
4. **Health Surcharge on taxable BIK and termination payments.** HSC Act s.3(8) equates HSC emoluments with ITA s.100, which includes perquisites — conservative default includes BIK. For severance/contract gratuity, ITA s.100 also literally mentions "retiring allowances or pension", while IRD administers severance/gratuity separately; confirm with IRD whether HSC applies when such a payment is processed through payroll.
5. **"Christmas bonus" vs genuine gift.** If an employer makes a purely personal gift not connected with employment, taxability could differ. The app should not rely on that distinction for employer festive payments; default taxable.
6. **NIBTT page legacy data.** NIBTT's "What are Earnings" page still shows an obsolete $10,000 monthly ceiling; the current NIBTT contribution table sets Class XVI at $13,600/month for 2026. Use the current table and flag the stale page in user-facing help text if the app links to it.

---

## 7. Source URLs (checked 23 December 2026)

**IRD / Board of Inland Revenue**
- PAYE overview: https://www.ird.gov.tt/PAYE
- PAYE Annual Return: https://www.ird.gov.tt/PAYE/AnnualReturn
- Travelling Dispensation: https://www.ird.gov.tt/application-for-travelling-dispensation
- Severance & Gratuity: https://www.ird.gov.tt/general-guidelines-for-severance-gratuity
- Health Surcharge: https://www.ird.gov.tt/health-surcharge
- TD4 Supplementary: https://www.ird.gov.tt/Media/Default/IRDForms/PAYE/F-TD4_Supplementary--.pdf
- IT 76 Supplementary (2021): https://www.ird.gov.tt/Media/Default/IRDForms/PAYE/F-IT76--2021.pdf
- Income Tax Act Chap. 75:01 (2024 consolidation): https://www.ird.gov.tt/Media/Default/IRDLegislation/Ch2024_75.01-Income-Tax-Act--2024.pdf
- PAYE Booklet (2011) mirror: https://idoc.tips/download/paye-booklet-pdf-free.html

**Laws of Trinidad & Tobago**
- Health Surcharge Act Chap. 75:05: https://laws.gov.tt/ttdll-web/revision/download/106650?type=act
- National Insurance Act Chap. 32:01: https://www.finance.gov.tt/wp-content/uploads/2019/07/The-National-Insurance-Act.pdf
- National Insurance (Contribution) Regulations: https://laws.gov.tt/ttdll-web/revision/download/43105?type=act
- 2025 amendment (earnings definition): https://laws.gov.tt/ttdll-web/revision/download/118843?type=amendment
- Maternity Protection Act Chap. 45:57: https://rgd.legalaffairs.gov.tt/laws2/Alphabetical_List/lawspdfs/45.57.pdf

**NIBTT**
- What are Earnings / What are Not Earnings: https://nibtt.net/Registration_09/emp_earnings.html
- Registration FAQs — What are Earnings: https://www.nibtt.net/faq/registration_09_all.html
- Employer's Guide to NIS: https://nibtt.net/Downloads/emp-guide-rev.pdf
- Contributions / Benefit Credits: https://www.nibtt.net/Registration_09/emp_contribution_2.html
- Sickness Benefit: https://www.nibtt.net/benefits_09/Sickness%20Benefit.html
- Maternity Benefit: https://www.nibtt.net/benefits_09/Maternity%20Benefit.html

**Case law**
- Unilever Caribbean Ltd v Board of Inland Revenue, Civ. App. P041/2015 (T&T CA, 14 Dec 2016): https://webopac.ttlawcourts.org/LibraryJud/Judgments/coa/2015/rajkumar/CvA_15_P041DD14dec2016.pdf

---

*This report is research for the payslip application and is not legal or tax advice. Statutory rates and administrative practice can change; verify current IRD/NIBTT guidance before filing.*

# Track 7 — Trinidad & Tobago TD1 Annual Allowances, Deductions, and Post-Tax Voluntary Deductions

**Researched:** 23 December 2026
**Scope:** Employer-facing payroll guidance for a small-business payslip application (Web + Tauri v2, local-first). Focus: what can legitimately reduce PAYE through the TD1 / Certificate of Approval mechanism; what is return-only; and what is strictly post-tax.
**Primary sources used:** IRD/Board of Inland Revenue pages and forms (`ird.gov.tt`), the Income Tax Act Chap. 75:01 as consolidated to 2024 (`ird.gov.tt`), Finance Acts 2018, 2021 (No. 2), 2025, 2026 and the Finance (No. 2) Bill 2026, Budget Statements 2026/2027, Exchequer and Audit Act Chap. 69:01, and cross-checks against PwC, Deloitte, EY and KPMG budget/tax summaries.

> **Verification legend**
> **[PRIMARY]** = statute, gazetted Finance Act, IRD form/page, or Finance Ministry publication.
> **[SECONDARY]** = professional-services budget commentary / tax summary (used only to corroborate or to fill a gap where a primary document is ambiguous).
> **⚠** = caveat, discrepancy, or item to confirm with IRD.

---

## 1. Executive summary — what a T&T payslip app must get right

1. **The "TD1" is the employee's declaration to the employer, not a claim form for everything.** Form T.D.-1 is titled *"Employee's Declaration of Emoluments, Deductions and Tax Credits"*. The **most recent fully updated form we could locate** (F-TD1--2023.pdf) has **five deduction lines (1–5) plus tax credits (6)**:
   - 1. Personal Allowance — **TT$90,000**
   - 2. Tertiary Education Expenses — **TT$72,000** per household
   - 3. First Time Acquisition of House — **TT$30,000** per year for 5 years
   - 4. Contributions/Premiums paid — aggregate **TT$60,000** cap, comprising:
     (a) Government Widows' and Orphans' Fund;
     (b) N.I.S. (70% of employee's contribution);
     (c) Approved Provident, Superannuation Fund, Approved Fund or Scheme;
     (d) Approved Pension Fund Plan;
     (e) Approved Deferred Annuity Plan
   - 5. Alimony / Maintenance — 100% of amount payable under a registered deed / court order
   - 6. Tax Credits — Venture Capital; CNG kit & cylinder; Solar water heating; National Tax Free Savings Bonds (not deductions; out of scope for v1)
2. **Deed-of-covenant donations, animal-shelter donations and new s.18D Fund donations are NOT lines on the TD1.** They are **income-tax-return deductions**, not PAYE payroll reliefs. The 15% cap is real, but the app should **not** put covenanted donations inside the PAYE calculation. Present them at most as informational "return-only" items.
3. **All monetary amounts in the plan are confirmed current for 2025 and 2026**, and the 2027 Budget proposes **no change** to any of them: First-Time Homeowner **TT$30,000/yr × 5 yrs**; Tertiary Education **TT$72,000/yr**; approved pension/deferred annuity/W&O + 70% NIS aggregate **TT$60,000/yr**; covenanted donations **15% of total income**; alimony **100%**.
4. **Two new 2026 individual deductions exist but are return-only (not TD1):**
   - **Registered animal shelters** — Finance Act 2025 inserted s.18C: lower of **20% of total income or TT$20,000**, effective **1 January 2026**.
   - **Funds established under s.43 of the Exchequer and Audit Act** — Finance Act 2026 inserted s.18D: lower of **20% of total income or TT$20,000** (no express commencement date; assented 25 June 2026).
5. **There is NO spouse allowance, child allowance, dependent allowance, disability allowance, mortgage-interest deduction, life-insurance-premium deduction, medical-expense deduction, or union-dues deduction in the current Income Tax Act.** These are common myths and appear on inaccurate online calculators. The TD1 does ask for spouse name/BIR number/date of marriage/spouse's employer, but that is informational only — it does **not** generate an allowance.
6. **First-Time Homeowner Allowance is a flat TT$30,000 deduction**, not a mortgage-interest deduction. The statute gives a fixed annual allowance; some Budget/press language ("on mortgage interest") is misleading. No mortgage-interest statement is required by the TD1 checklist.
7. **The 70% NIS deduction is inside the TT$60,000 pension aggregate.** The app must never deduct 70% NIS *and* the full TT$60,000 of pension/annuity/W&O. Formula: `pensionAggregate = min(60000, 0.70 × annualEmployeeNIS + approvedPensionAnnuityWandO)`.
8. **TD1 reliefs reduce PAYE only.** They do not reduce NIS insurable earnings or the Health Surcharge base. (NIS/Health Surcharge are computed on gross emoluments before TD1 deductions.)
9. **Post-tax voluntary deductions** — credit union savings/shares, credit union loan repayments, medical/health insurance co-pay, union dues, staff loan repayments, salary advance recovery, garnishee (subject to a separate s.20 alimony nuance) — are **deducted from net pay after PAYE/NIS/Health Surcharge**. They must not reduce taxable income. In T&T an employer should only make such deductions with the employee's agreement/contract or a court order (Truck Act Chap. 88:07 and general employment practice).
10. **Form-version warning ⚠:** the undated live PDF `F-TD1--.pdf` is a **stale composite**. Its page 2 ("Claims for Deductions and Tax Credits") still shows **Personal Allowance $84,000, First Time House $25,000, Contributions $50,000**; its notes also say First Time House is "$25,000". The 2023 revision (`F-TD1--2023.pdf`) shows the current **$90,000 / $30,000 / $60,000** values and says "w.e.f. 01-01-2022". Do not hard-code anything from page 2 of the undated form.
11. **Approval gate:** a TD1 must be presented to the IRD for approval **only** where the employee claims Tertiary Education Expenses, First Time Home Owner, Approved Deferred Annuity contributions (private annuity), Alimony/Maintenance, or Venture Capital Tax Credit. Claims consisting only of the personal allowance, NIS, and a company group pension plan need **no** BIR approval — lodge directly with the employer. Where approval is granted, IRD issues a **Certificate of Approval for PAYE Tax Deductions** to the employer.
12. **Record-keeping:** IRD states employers must keep on file TD1 Forms / Certificates of Approval submitted by all employees, showing all allowable (approved) deductions. The app should store a per-employee, per-tax-year TD1 record (and approval reference) even if it is never printed on the payslip.

---

## 2. How the TD1 mechanism works (and what it means for the app)

### 2.1 The declaration rules

- A TD1 determines the correct PAYE deduction for an employee and must be lodged with the **employer**:
  - on commencement of employment;
  - within **7 days** of a change in deductions or tax credits; and
  - when required by the Board. [PRIMARY: IRD Approvals — Tax Declaration Form (TD1); Income Tax (Employment) Regulations, reg. 20]
- Form notes also say it should be lodged with the employer "annually thereafter or where there is a change in Deductions or Tax Credits." [PRIMARY: F-TD1--2023 notes]
- An employee earning from **two or more sources at the same time** (e.g. salary + pension, two jobs) uses the **TD1.A** route and should obtain BIR approval (with payslips no older than 3 months). This is out of scope for a single-employer payslip app — but the app should flag it if the user indicates multiple employers. [PRIMARY: F-TD1--2023 notes; IRD Approvals — TD1]
- A false or unfiled declaration carries a fine (the 2023 form states $10,000; the undated form states $3,000 — ⚠ form inconsistency; treatment for the app is simply "employee certifies declaration is true").

### 2.2 Where IRD approval is required

| Claim | Requires IRD approval before employer applies it? |
|---|---|
| Personal Allowance | No |
| NIS (70%) | No |
| Company group pension plan | No |
| Tertiary Education Expenses | **Yes** |
| First Time Acquisition of House | **Yes** |
| Approved Deferred Annuity (private annuity) | **Yes** |
| Alimony / Maintenance | **Yes** |
| Venture Capital Tax Credit | **Yes** |
| Other tax credits (CNG, solar, NTFSB) | Listed on form line 6; best practice is to treat as approval/document-backed |
| Deed of covenant donation | Not on TD1 — return only |
| Animal shelter / s.18D Fund donations | Not on TD1 — return only |
| Travelling expenses (2/3) | Not on TD1 — return only |

**Primary support:** IRD "Approvals — Tax Declaration Form (TD1)" page ("must be completed and presented to the IRD Offices for approval ONLY where claims are made in respect of Tertiary Education Expenses, First Time Home Owner deduction, Approved Deferred Annuity contributions, Alimony/Maintenance Payments or Venture Capital Tax Credit"); TD1 form footnote: "WHERE CLAIMS ARE MADE ONLY IN RESPECT OF PERSONAL ALLOWANCE, NATIONAL INSURANCE CONTRIBUTIONS AND COMPANY'S GROUP PENSION PLANS, THIS FORM DOES NOT REQUIRE APPROVAL OF THE BOARD AND MUST BE LODGED DIRECTLY WITH YOUR EMPLOYER."; Ministry of Finance "Reducing Taxes" page.

### 2.3 What the employer does with the TD1

- IRD: "To determine the tax to be deducted from the employee's income, the employer must use the deductions and tax credits on the TD1 Form / Certified Approval of Tax declaration submitted by the employee." [PRIMARY: IRD — Responsibilities of Corporations]
- Where approved, the IRD issues a **Certificate of Approval for PAYE Tax Deductions** to the employer indicating the personal allowances, deductions and credits approved for the year of income. The employer should apply the approved annual amounts. [PRIMARY: IRD Approvals — TD1; F-TD1--2023 notes]
- **Employer liability:** The employer deducts PAYE, Health Surcharge and NIS and remits by the 15th of the following month; failure attracts penalties (25% or $40, whichever greater, plus 20% interest) and potential prosecution. [PRIMARY: IRD PAYE page]
- The **employee** is responsible for obtaining BIR approval where required; the employer is entitled to rely on the TD1 / Certificate. The app should therefore make the employee/employer responsibility explicit in helper copy and not attempt to "verify" BIR approval itself.

### 2.4 The legal scope of PAYE "allowable deductions" ⚠

The Income Tax (Employment) Regulations define **"allowable deductions"** as deductions allowable under **sections 10(3)\*, 20, 27, 28 and 31** of the Income Tax Act. The footnote says the s.10(3) reference "was repealed by Act No. 2 of 2006", and the definition pre-dates later insertions (s.18A, s.27A, s.18C, s.18D). In practice the **operational** list of PAYE-applicable reliefs is the TD1 form lines 1–5 (as approved by IRD), which include First Time Home Owner (s.18A) and Tertiary Education (now s.10(9)–(10)). The Regulations text has **not been updated** for renumbering — treat IRD's form, approval page and deduction table as the operational authority, and do not use the Regulations' literal section list to exclude FTHB or tertiary education.

### 2.5 Monthly application / annualization

- The TD1 declares **annual** amounts. The employer applies them against **estimated annual emoluments** to derive estimated chargeable income. Under the Regulations, "chargeable income" for PAYE means "the estimated emoluments of the person concerned for the year of income less the amount of the allowable deductions, if any, that are claimed under a declaration for the time being in force." [PRIMARY: Income Tax (Employment) Regulations, reg. 2(1)]
- For the app: take annual TD1 reliefs * 1/12 as the monthly equivalent when computing monthly PAYE via the annualized method (Track 4). If the app uses YTD cumulative PAYE, apply the **annual** reliefs against projected annual income and true-up YTD — do not simply subtract 1/12 blindly from a single month's PAYE without annualizing. Track 4 owns the exact formula; the interface returning `chargeableIncomeAnnual` inputs is defined in §6.

---

## 3. Verified relief-by-relief reference

### 3.1 Personal Allowance (baseline — owned by Track 4)

| Item | Detail |
|---|---|
| Statutory basis | Income Tax Act s.18 [PRIMARY] |
| Amount (2023–2026) | **TT$90,000 per year** for resident individuals; also for non-resident individuals in receipt of pension income accruing/derived from T&T. TD1 2023 line 1 shows "$90,000". |
| History | $72,000 (2018–2020), $84,000 (2021–2022), $90,000 from 2023 (see IRD table). [PRIMARY: IRD Deductions table] |
| 2027 change ⚠ | Budget 2027 (12 Oct 2026) proposed, and the Finance (No. 2) Bill 2026 (Bill No. 20 of 2026) implements, an increase to **TT$102,000** from **1 January 2027 for qualifying pensioners** — retired/pensioned members of the Police, Fire, Prison and Defence Services, Teachers' Service Commission teachers, Statutory Authorities officers, public officers and Judicial and Legal Service officers. Bill passed House 15 Dec 2026 and Senate 18 Dec 2026; awaiting Presidential assent as at 23 Dec 2026. This is **not** a general increase for all employees and is Track 4's call. [PRIMARY: Finance (No. 2) Bill 2026, cl. 13(e); Budget Statement 2027; SECONDARY: KPMG/EY] |
| TD1 | Line 1; no BIR approval needed. |
| App relevance | Not a separate editable "relief" input in the TD1 section; the PAYE engine owns it. Show it as a read-only line inside the TD1 section summary so users see the full picture. |

### 3.2 First-Time Homeowner Allowance — "First Time Acquisition of House"

| Item | Detail |
|---|---|
| Statutory basis | Income Tax Act **s.18A** [PRIMARY] |
| Current amount | **TT$30,000 per year** for **five years** from the year of acquisition. [PRIMARY: s.18A(1)–(2); IRD Deductions page "limited to $30,000 as of 01/01/2022"; TD1 2023 line 3] |
| History | $25,000 for 2011–2021; increased to $30,000 by **Finance (No. 2) Act 2021 (Act No. 16 of 2021), s.7(b)**, effective **1 January 2022** (s.15). ⚠ IRD's undated TD1 PDF still shows $25,000; ignore it. |
| Still current in 2025/2026/2027? | **Yes.** 2026 Budget unchanged ($30,000 for 2025 and proposed 2026); 2027 Budget unchanged ($30,000 proposed for 2027). [SECONDARY: KPMG Budget Highlights 2026 & 2027; EY Budget Reviews 2026 & 2027] |
| Eligible individual | A **resident** individual (s.18A(1); s.17 applies) who acquires a house **by purchase or construction** to be used as **his/her residence**, and who **was not the owner of a house at any time prior to 1 January 2011**. |
| Timing | Acquisition/completion on or after **1 January 2011**. Claim for each of the **first five years** commencing with the year in which the house is acquired. |
| Flat allowance, not mortgage interest | s.18A grants a fixed allowance "of thirty thousand dollars per year in respect of such acquisition". There is **no** requirement to prove mortgage interest paid, and no deduction for mortgage interest outside s.18A. No deduction for principal repayments. |
| Joint owners | Each co-owner may claim that proportion determined among themselves; **aggregate allowance for the year must not exceed TT$30,000** per household (s.18A(4)). TD1 asks for joint owner's name and BIR number; supporting letter from co-owner(s) required. |
| Conditions / proof | (a) proof of ownership; (b) BIR satisfied it is a first-time acquisition; (c) property taxes payable for the year claimed have been paid (s.18A(3)(c) — Property Tax Act). TD1/IRD checklist: statement from financial institution or affidavit confirming first-time acquisition; completion certificate (constructed) or deed of conveyance (purchased); certificate of assessment; co-owner letter + ID where joint. |
| Tax value | Deduction against income, worth up to **TT$7,500/yr** at the 25% rate (TT$9,000 at 30%). Not a refundable tax credit. |
| TD1 | Line 3; **requires BIR approval**. |
| Edge cases for app | Acquisition year vs claim year; if the employee is in year 6+, the relief should stop (auto-flag based on stored acquisition year). If co-owners share, the per-employee input is their share, not the household total. Non-resident → not eligible. |

### 3.3 Tertiary Education Expenses

| Item | Detail |
|---|---|
| Official name | **Tertiary Education Expenses** (also called "Tertiary Education Allowance" in commentary). |
| Statutory basis | Income Tax Act **s.10(9)–(10)** [PRIMARY] |
| Current amount | **TT$72,000 per household per year** (aggregate across spouses/claimants). [PRIMARY: s.10(9); Finance Act 2018 (Act No. 19 of 2018), s.25(c), effective 1 Jan 2019 (s.32(1)): "$60,000"→"$72,000"; IRD page "increased to seventy-two thousand dollars ($72,000)" w.e.f. 1 Jan 2019; TD1 2023 line 2] |
| History | $60,000 (Finance Act 2007) until 31 Dec 2018; $72,000 from 1 Jan 2019. ⚠ s.10(10) in the consolidated 2024 Act still says "$60,000" in the spouse-apportionment subsection — an apparent drafting oversight; IRD and all commentary use $72,000. |
| Still current in 2025/2026/2027? | **Yes** — unchanged in 2025, 2026 Budget and 2027 Budget. |
| Who can claim | A resident individual for expenses incurred on behalf of **himself/herself, his/her spouse, or children** ("child" includes step-child, illegitimate child, adopted child — s.2). A person and spouse may share the claim in any proportion they determine, with copies of IDs and letters confirming the apportionment. |
| Qualifying institution | Study at an institution **approved by the Ministry responsible for Tertiary Education**, **other than** (a) an institution situated in Trinidad & Tobago, or (b) a regional public institution supported substantially by public funds (whether or not in T&T). **Only payments to a foreign institution are allowed**, except that **St. George's University (Grenada)** is treated as a US institution and claims are allowed. ⚠ IRD page further notes: if a local institution is affiliated with a foreign institution, foreign expenses paid in pursuing the course may be claimable; the individual must be physically outside T&T, or if physically in T&T only fees paid to a recognised institution (no local expenditure) are allowed. |
| Qualifying study | At least **two semesters or one academic year**; level beyond Advanced Level; leads to award of a certificate, diploma or degree. |
| Qualifying expenses | Tuition, examinations, foreign and local travel (limited to one return airfare per year), books and other required purchases, board and lodging/rental accommodation away from home solely for attending classes, student registration/membership subscription fees; interest on a loan financing the tertiary education while still receiving it. |
| Timing | Expenses **must be paid in the current year**. For TD1, claim only in respect of **actual payments made to date**; otherwise claim on the annual return. |
| Documentation | Letter of acceptance; detailed statement of expenses; proof of payment (bank/wire transfers, credit card statements, receipts); evidence of household membership if names differ; apportionment letters where shared between spouses; ticket stub for airfare. |
| Tax value | Up to **TT$18,000/yr** at 25% (TT$21,600 at 30%). |
| TD1 | Line 2; **requires BIR approval**. |
| Edge cases for app | Per-household cap, not per-student. If both spouses work for the same employer or different employers, each must declare only their allocated share; the app can only validate the per-employee share, not the household total. Rename UI label to "Tertiary education expenses (foreign institution)" to avoid users claiming local school fees. Non-resident → not eligible. |

### 3.4 Approved Pension / Deferred Annuity / Widows' & Orphans' Fund / 70% NIS

| Item | Detail |
|---|---|
| Statutory basis | Income Tax Act **s.27(1)(c)–(e), s.28 (incl. s.28(15)), s.31(1)(b)–(c)** [PRIMARY] |
| Combined annual cap | **TT$60,000** — aggregate of all of the following. [PRIMARY: s.28(15) (as amended by Finance (No. 2) Act 2021 s.7(c), effective 1 Jan 2022); IRD Deductions page; TD1 2023 line 4] |
| History | Cap was **TT$50,000** for 2018–2021 (and $30,000 w.e.f. 1/1/2009 per the outdated IRD Annuities page); increased to **TT$60,000** from **1 January 2022**. ⚠ IRD "Approvals — Annuities" page still says "$30,000 (w.e.f. 1/1/09)" — stale, do not use. |
| Still current in 2025/2026/2027? | **Yes** — unchanged in 2025, 2026 Budget and 2027 Budget. |
| What counts toward the cap | The cap applies to the **aggregate** claim for: (a) Government Widows' and Orphans' Fund / approved fund or scheme (s.27(1)(c)); (b) NIS contributions — **70% of the annual employee contribution** (s.27(1)(d), s.31(1)(c)); (c) Approved Provident/Superannuation Fund/approved fund or scheme; (d) Approved Pension Fund Plan; (e) Approved Deferred Annuity Plan; plus contributions under the Retiring Allowances (Legislative Service) Act (s.27(1)(e)). In practice, TD1 lines 4(a)–(e). |
| NIS 70% | The employee gets a deduction for **70% of the annual amount of NIS contributions paid as an insured person** (s.31(1)(c)). This counts inside the TT$60,000 cap. It is auto-computed from the employee's actual/projected annual NIS. |
| Widows' & Orphans' special rule | If the employee contributes to the Widows' and Orphans' Fund, they get **100%** of the W&O contribution attributed to National Insurance and **70% of any excess** NIS contribution (TD1 note 4(b)). Applies mainly to appointed male public servants under the Government W&O Pension Fund. For general private-sector users the app can treat W&O as "other approved contribution" inside the cap; the 100%/70% attribution is an edge case best handled with a note. |
| Approved deferred annuity conditions | A contract with an insurance company / financial institution authorised to carry on annuities business in T&T, approved by the Board of Inland Revenue (s.28). Must not provide for benefits before retirement/maturity except refund/withdrawal of premiums; must pay an annuity for life from retirement/maturity (joint-life/survivor options permitted; guaranteed term ≤ 15 years); no contributions after retirement/maturity; retirement/maturity not before 50 or after 70; no surrender/commutation/assignment of the annuity. Approval is sought on behalf of the individual by the insurance firm/financial institution. |
| Pension plan conditions | Pension fund plan approved by the Board under s.28; employee contributions are deductible. Statement from the institution must state "This Plan is Approved by the Board of Inland Revenue". For TD1 approval of private pension/annuity plans, provide statement of premiums paid in previous year and projected payments for current year plus copy of BIR approval. Contributions deducted from wages directly are shown on the employee's **TD4**. |
| New 2026 tax treatment ⚠ | Finance Act 2026 (Act No. 16 of 2026), s.21(a) inserted s.8(1)(ta) and (tb): with effect from **1 January 2026**, income derived from an **approved deferred annuity plan** (matured between ages 50–70, resident individual) and income on maturity from an **approved pension fund plan** (resident individual) is **exempt from income tax**; s.28(9) was replaced to confirm that any sum received on **surrender before retirement or maturity is subject to tax**. This affects the taxation of payouts, not the deductibility of contributions. [PRIMARY: Finance Act 2026 s.21(a), (c); SECONDARY: Deloitte Tax Highlights 2026] |
| Tax value | Up to **TT$15,000/yr** at 25% (TT$18,000 at 30%) if the full TT$60,000 is used (including 70% NIS). |
| TD1 | Line 4; company group pension plans and NIS do **not** require approval; **private approved deferred annuity** does require approval. |
| App calculation | `nis70 = round2(0.70 × annualEmployeeNis)`; `pensionAggregate = min(60000, nis70 + otherApprovedContributionsAnnual)`; `appliedOther = max(0, pensionAggregate − nis70)`. Do not double-count. |

### 3.5 Alimony / Maintenance (court order)

| Item | Detail |
|---|---|
| Statutory basis | Income Tax Act **s.20** [PRIMARY] |
| Amount | Deduction equal to the amount of the maintenance/separation allowance or alimony paid. IRD table: **100%**; claim limited to the **lesser of payments made and the amount stated in the court order**. |
| Who can claim | An individual to whom s.17 applies (resident) who has paid: (a) a **maintenance or separation allowance** in accordance with the terms of a **registered deed of separation or an order of a court of competent jurisdiction** to his/her spouse from whom he/she is separated; or (b) **alimony to a former spouse** from whom he/she is divorced under a divorce recognised under T&T law. |
| Recipient's tax position | **s.20(2):** the deduction does **not** apply unless the spouse/former spouse receiving the maintenance/separation allowance or alimony is **chargeable to tax thereon** under the Act. Periodic maintenance/alimony falls within the charge to tax on "annuities or other annual or periodical sums" (s.5(1)(g)). Practical reading: payer deducts; recipient is taxable on the periodic payments. ⚠ The statutory wording is framed around a spouse/former spouse, not child support — do not present child maintenance as automatically deductible. |
| Common-law relationships | IRD deductions table: payments as a result of a **common law relationship may qualify under the Co-Habitation Act**; an **affidavit** is required where the claim is made in respect of a common-law relationship (also registered deed/court order, proof of payment). |
| Documentation | Copy of registered deed/court order; evidence of payment in the previous year; TD1 also captures recipient name/address, recipient BIR number, registered number and date of the deed/court order. |
| Tax value | Depends on amount; saves tax at the marginal rate (25% or 30%). |
| TD1 | Line 5; **requires BIR approval**. |
| App UX | Treat as an annual amount (not a monthly court-order amount, unless user toggles). Include optional fields: "Recipient BIR number", "Court order / deed reference", "Order date". Show a warning if no reference is entered (soft warning, not a block). No cap, but validate ≥ 0 and 2 decimals. If a garnishee order is deducted from the employee's net pay, that is separate from the s.20 deduction — see §5. |

### 3.6 Covenanted donations (Deeds of Covenant) — **return-only, not a TD1 deduction**

| Item | Detail |
|---|---|
| Statutory basis | Income Tax Act **s.27A** (inserted by Act No. 13 of 2010; s.27A(1) applies from year of income commencing 1 January 2011) [PRIMARY] |
| Amount | Allowance equal to the covenanted donation **paid during the year**, **not exceeding 15% of the total annual income** of the individual. IRD table: "Payment is limited to fifteen per cent (15%) of total annual income. The claim is the lesser of the value of the Deed of Covenant and the amount paid." |
| "Total income" | s.2: aggregate income from s.5 sources **before** deductions allowed by any provision other than ss.10, 11 and 16 — i.e. broadly after expense/loss deductions but before personal allowance and other reliefs. EY note 3 for Budget 2027: "Total income is the aggregate income after any deductions are made for expenses, allowances or loss relief." [PRIMARY: ITA s.2; SECONDARY: EY] |
| Approved recipients | A payment under a deed of covenant or other agreement in favour of: (a) a **sporting body** as defined in s.6(2) of the Corporation Tax Act and approved by the President in writing; (b) an **ecclesiastical, charitable or educational institution of public character** approved by the President in writing; or (c) the **Children's Life Fund** under the Children's Life Fund Act 2010. IRD checklist: the receiving organisation must be a registered charitable institution with the Ministry of Finance / Board of Inland Revenue. |
| Conditions | The deed or agreement must be **duly stamped** under the Stamp Duty Act **by 31 December of the year in which it was executed** (s.27A(2)). Claims may be made only for the years quoted in the deed and the year of payment. Deed must be in triplicate, legal size, word-form amounts, etc. [PRIMARY: IRD Approvals — Deeds of Covenants] |
| Documentation | Proof of payments; copy of the Deed of Covenant. |
| 2025/2026/2027 | Still **15% of total income**; unchanged in Budget 2026 and 2027. [SECONDARY: KPMG budgets 2026 & 2027] |
| **TD1 treatment** | **Not a line on the TD1 form (lines 1–6)**; not in the IRD "approval required" list; not in the Income Tax (Employment) Regulations' definition of "allowable deductions". **Do not put covenanted donations inside the monthly PAYE calculation.** If the app ever supports annual tax estimates, it may show an informational "return-only" card with the 15% cap and explain it is claimed on the income tax return. A payroll-deducted donation should be treated as a post-tax voluntary deduction (from net pay) — unless the employer has specific BIR guidance; the employee still claims the deduction on their return. |
| Why the plan said "15% of total income?" | **Confirmed.** And note the recipient list is narrower than "any charity": only President-approved sporting bodies, approved ecclesiastical/charitable/educational institutions of public character, or the Children's Life Fund. |

### 3.7 New 2026 deduction — contributions to registered animal shelters (return-only)

| Item | Detail |
|---|---|
| Statutory basis | Income Tax Act **s.18C** (inserted by **Finance Act 2025 (Act No. 14 of 2025), s.15(d)**), in force **1 January 2026** (s.23(1)). [PRIMARY] |
| Amount | Lower of **20% of total income** for the year of income or **TT$20,000**. |
| Conditions | Bona fide **financial** contribution to a "registered animal shelter" (defined by reference to s.10Z of the Corporation Tax Act: established in T&T for care/rescue/shelter/spaying/neutering of animals; registered under the Non-Profit Organisations Act 2019 or Companies Act; approved by the Minister of Agriculture and Fisheries). Shelter issues a certificate of donation in the form approved by the Minister of Agriculture and Fisheries. |
| 2025/2026/2027 | New for 2026; listed as unchanged for 2027. [SECONDARY: PwC Individual Deductions (reviewed 2 June 2026); KPMG Budget 2026/2027] |
| TD1 treatment | **Not on the TD1 form**; no BIR approval route listed. Claim on the annual return. Treat as return-only/informational; do not reduce PAYE. |
| App value | If shown at all, show separately under "Deductions claimed on your tax return (not applied to PAYE)". Do not include in the payroll cap engine. |

### 3.8 New 2026 deduction — contributions to Funds under s.43 Exchequer and Audit Act (return-only)

| Item | Detail |
|---|---|
| Statutory basis | Income Tax Act **s.18D** (inserted by **Finance Act 2026 (Act No. 16 of 2026), s.21(b)**; assented 25 June 2026). [PRIMARY: Finance Act 2026] |
| Amount | Lower of **20% of total income** or **TT$20,000**. |
| Conditions | Bona fide **contribution** (money donated) to a "Fund" established pursuant to **s.43 of the Exchequer and Audit Act** — i.e. one of the established funds listed in the First Schedule (e.g. NALIS Fund, National Disaster Relief Fund, Infrastructure Development Fund, Government Assistance for Tuition Expenses Fund, etc.). Verified by a certificate issued in accordance with s.43(2B). FA 2026 also amended s.43 to permit donations to such Funds and provide for the certificate. |
| Commencement ⚠ | s.21(b) as extracted contains **no express effective date** for the individual deduction (the parallel company deduction in s.10AA applies from "year of income commencing 1st January, 2026"). The Act was assented 25 June 2026. Assume it applies from income year 2026 but **confirm with IRD** before asserting a year on a paid product. |
| TD1 treatment | **Not on the TD1 form**; return-only. Do not reduce PAYE. |

### 3.9 Other deductions and tax credits (for completeness — mostly out of scope)

| Item | Basis | Amount | TD1? | Notes |
|---|---|---|---|---|
| Travelling expenses | ITA s.10(1)(a); IRD Deductions page | 2/3 of travelling expenses incurred, less any approved dispensation | **No** (not a TD1 line; return only) | Only for employees required to travel in the course of duties (not home-to-work); own vehicle in their name; schedule of expenses; employer letter; dispensation from BIR where granted. Employment expenses are **only** travel — there is no general expense deduction. |
| Employment expense (general) | ITA s.10(1)(a) | Only travel/keeping means of transport | No | PwC (2 June 2026): "An employed individual is not entitled to any blanket or standard deductions … only … unreimbursed travel expenses." |
| Conversion of house to approved guest house | ITA (capital expenditure) | 100% of approved capital expenditure | No | Requires Ministry of Tourism approval; return only. |
| Employer's NIS contributions for domestic workers | IRD Deductions table | 100% of actual amount paid | No | Return only; for individuals who employ domestic staff. |
| Venture Capital Tax Credit | TD1 line 6(a); ITA s.48B etc. | 30% of value of investment; unclaimed credit carried forward up to 3 years | Yes (requires BIR approval) | Tax credit, not a deduction. Out of scope for v1. |
| CNG Kit & Cylinder Tax Credit | TD1 line 6(b); ITA s.48C? | 25% of cost up to a maximum credit of $10,000 | Listed on TD1 | Receipt + certified copy of vehicle ownership. Out of scope v1. |
| Solar Water Heating Equipment Tax Credit | TD1 line 6(c) | 25% of cost up to maximum credit of $10,000 | Listed on TD1 | ⚠ EY budget summaries say "100% of cost up to $10,000"; IRD TD1 notes and KPMG say "25% up to $10,000". Follow IRD: 25% of cost, max credit $10,000. Out of scope v1. |
| National Tax Free Savings Bonds Tax Credit | TD1 line 6(d) | 25% of face value, capped at $5,000 credit; maturity 5, 7 or 10 years | Listed on TD1 | Unclaimed credit carried forward up to 3 years. Out of scope v1. |
| Landlord's annual tax liability credit | FA 2026 s.21(d) inserting ITA s.48O | Credit for Landlord Business Surcharge paid up to income tax liability | No | Not a payroll item. |

### 3.10 Reliefs that do **NOT** exist in T&T (myth-busting)

| Claimed relief | Status | Evidence / explanation |
|---|---|---|
| **Spouse allowance** | **Not available** | No spouse allowance in current ITA; the pre-1989 spouse allowance was abolished in the 1989 tax reform (the 1992 CIAT paper on T&T's 1989 reform confirms spouse/child allowances and "credit union shares" were converted to credits, which were later repealed). ITA ss.19 and 21–26 are repealed. The TD1's spouse fields (name, BIR number, date of marriage, spouse's employer) are informational only and do not produce an allowance. |
| **Child allowance / dependent allowance** | **Not available** | No provision in the current ITA or TD1 lines. |
| **Disability allowance** | **Not available as an income-tax relief** | No disability deduction in the ITA or TD1. T&T has social-welfare **Disability Assistance Grants** (Ministry of Social Development; grant increased in the 2027 Budget) — these are not PAYE reliefs. Do not conflate. |
| **Mortgage interest deduction** | **Not available separately** | No mortgage-interest deduction in the ITA. The First-Time Homeowner Allowance is a flat TT$30,000/year for 5 years (s.18A); it is commonly described as being "on mortgage interest", but the statute does not require or measure interest paid. There is no relief for interest after year 5 or for non-first-time owners. |
| **Life insurance premiums ("max $50,000")** | **Not available** | ITA s.27(1)(a),(b) (life insurance relief) were **repealed by Act No. 6 of 1989**. The "$50,000 life insurance" figure on some online calculators is wrong/outdated (and is also confused with the old $50,000 pension cap). Ordinary life insurance premiums (term, whole-life, etc.) are not deductible; only approved deferred annuity / approved pension contributions are, within the $60,000 aggregate. |
| **Medical / health insurance premiums or medical expenses** | **Not available** | No deduction for medical expenses or health insurance premiums in the ITA or TD1. Health Surcharge is a tax, not a deductible expense. |
| **Credit union shares/savings** | **Not deductible** | No provision. Pre-1989 credit union shares were briefly a tax credit after the 1989 reform; that relief no longer exists. |
| **Trade union dues** | **Not deductible (treat as post-tax)** | Current ITA s.10(1)(a) allows only travelling/transport expenses for employment income; no union-dues provision; not on the TD1. ⚠ One law-firm summary (Hamel-Smith) says employment expenses include "travelling … and trade union dues", which conflicts with the current Act, IRD's TD1 and PwC/Andersen. This appears to be an outdated statement; the safe position for payroll is **post-tax**. |
| **Staff loan repayments / salary advances / co-op loan repayments** | **Not deductible** | Repayment of principal or advance recovery is not an expense incurred in producing income; not in the ITA/TD1; post-tax only. |
| **Mortgage interest on rental property / employee home loan interest** | **Not deductible for employees** | Private/domestic or capital expense; s.12(1)(b)/(c); no employee deduction. (Rental-property interest is a different context — business/rental computation, not PAYE.) |
| **Guest house conversion etc. via TD1** | Not TD1 | Return-only, as above. |

⚠ **Online misinformation warning.** Several third-party calculators (e.g. `tax.mygovtt.com`) list "Spouse Allowance $84,000", "Child Allowance $9,000", "Life Insurance $50,000", "Mortgage Interest $30,000", "Dependent Allowance $4,500" and stale $84,000 personal allowance. Those are **not** supported by the IRD, the current ITA or the TD1. The app must not copy them; the marketing/help copy can explicitly say these are not T&T reliefs.

---

## 4. Consolidated allowance/deduction summary table (2025–2027)

| Relief / deduction | Statutory basis | 2025 | 2026 | 2027 (Budget/Finance) | Cap / formula | On TD1? | BIR approval? |
|---|---|---|---|---|---|---|---|
| Personal allowance (resident) | ITA s.18 | $90,000 | $90,000 | $90,000 | Annual | Line 1 | No |
| Personal allowance — qualifying pensioners | ITA s.18 (as amended by Finance (No. 2) Bill 2026) | $90,000 | $90,000 | **$102,000** (from 1 Jan 2027; Bill passed Parliament, awaiting assent at 23 Dec 2026) | Annual; only listed retired public-sector pensioners | Line 1 | No |
| First-Time Homeowner | ITA s.18A | $30,000 × 5 yrs | $30,000 × 5 yrs | $30,000 × 5 yrs | $30,000/yr, 5 years from acquisition; joint aggregate capped at $30,000 | Line 3 | **Yes** |
| Tertiary Education Expenses | ITA s.10(9)–(10) | $72,000 | $72,000 | $72,000 | $72,000 per household per year; foreign institutions only | Line 2 | **Yes** |
| Approved pension / deferred annuity / W&O / approved funds / 70% NIS | ITA ss.27, 28(15), 31(1); Finance (No. 2) Act 2021 s.7(c) | $60,000 aggregate | $60,000 aggregate | $60,000 aggregate | min($60,000, 70% NIS + approved contributions) | Line 4(a)–(e) | No for NIS/company pension; **yes** for private deferred annuity |
| Alimony / Maintenance (court order / registered deed) | ITA s.20 | 100% | 100% | 100% | Lesser of amount paid and order amount; recipient taxable | Line 5 | **Yes** |
| Covenanted donations (Deed of Covenant) | ITA s.27A | 15% of total income | 15% of total income | 15% of total income | Lesser of amount paid and 15% of total income | **No** | No (return only) |
| Registered animal shelter contributions | ITA s.18C; FA 2025 s.15(d) | — | lower of 20% of total income or $20,000 | same | max $20,000 | **No** | No (return only) |
| Contributions to s.43 Exchequer & Audit Funds | ITA s.18D; FA 2026 s.21(b) | — | lower of 20% of total income or $20,000 ⚠ commencement | same | max $20,000 | **No** | No (return only) |
| Travelling expenses | ITA s.10(1)(a) | 2/3 of expenses less dispensation | same | same | Only required travel; no home-to-work | **No** | No (return only; dispensation separately) |
| Tax credits: CNG kit; solar water heater; NTFSB; venture capital | TD1 line 6 | CNG 25% max $10,000; solar 25% max $10,000; NTFSB 25% max $5,000; VC 30% | same | same | Credits, not deductions | Line 6 | Venture capital **yes**; others documented |

**Budget status (2027):** Budget Statement 2027 was delivered 12 October 2026. KPMG/EY budget reviews show the only individual allowance change as the pensioner personal allowance to $102,000 from 1 Jan 2027; all TD1 items above were unchanged. As at 23 Dec 2026 the implementing Finance (No. 2) Bill 2026 had passed both Houses and was awaiting assent. [PRIMARY: Budget Statement 2027; Finance (No. 2) Bill 2026; SECONDARY: KPMG/EY 2027 budget reviews]

---

## 5. Post-tax voluntary deductions — confirmed treatment and app rules

### 5.1 Why they are post-tax

T&T income tax law does **not** provide a deduction for any of the following employee payments:

- the only employment expense deduction is travel/transport under ITA s.10(1)(a);
- s.12 denies deductions for private/domestic expenses, capital, and any expense not wholly and exclusively incurred in producing income;
- the Income Tax (Employment) Regulations' "allowable deductions" definition covers only the specific statutory relief sections (as operationalised on TD1 lines 1–5);
- the TD1 has **no lines** for credit union, medical insurance, union dues, loans or advances; and
- IRD's and PwC's lists of individual deductions do not include them.

**Therefore:** these deductions must be taken **after** PAYE, NIS (employee) and Health Surcharge, from the employee's **net pay**. They never reduce the PAYE base, the NIS insurable-earnings base, or Health Surcharge emoluments.

> **Labour-law note (not tax):** Under the Truck Act Chap. 88:07 (the old "payment of wages" statute still in force), wages must be paid in money; the Act permits limited deductions (e.g. tools, land rent) and forbids interest/discount on advances. General T&T practice (and union guidance) is that an employer may only deduct for statutory requirements (PAYE/NIS/Health Surcharge), a court order/garnishee, with the employee's agreement (e.g. credit union or union dues check-off), or where provided by contract/regulation. For the app: record that a voluntary deduction is employee-authorised and display it clearly; do **not** treat it as a tax relief. [Sources: Truck Act Chap. 88:07 ss.9, 11; know-your-rights.workersunion.org.tt; Terralex T&T Labour & Employment Guide (2025)]

### 5.2 Common T&T voluntary deductions — matrix

| Deduction (common T&T label) | Tax treatment | Reduces PAYE? | Reduces NIS/HS? | Deducted from | Typical payroll handling / app preset |
|---|---|---|---|---|---|
| **Credit union savings / shares / "credit union"** | Post-tax | No | No | Net pay | Preset `credit_union_savings`; monthly amount; label "Credit union savings/shares"; statutory deduction order: after NIS, HS, PAYE |
| **Credit union loan repayment** | Post-tax | No | No | Net pay | Preset `credit_union_loan`; note principal repayment, interest not deductible for employees; allow up to loan balance if tracked |
| **Medical / health insurance co-pay (employee share of group health premium)** | Post-tax | No | No | Net pay | Preset `medical_insurance`; label "Health/medical insurance (employee contribution)"; do not confuse with Health Surcharge (which is a separate statutory deduction) |
| **Union dues / check-off** | Post-tax | No | No | Net pay | Preset `union_dues`; note: not tax-deductible per current ITA; some third-party pages are wrong |
| **Staff loan repayment** | Post-tax | No | No | Net pay | Preset `staff_loan`; do not confuse with a salary advance (advance recovery is below) |
| **Salary advance recovery** | Post-tax | No | No | Net pay | Preset `salary_advance`; helps show advance balance remaining; never treat as reducing gross or taxable pay |
| **Co-operative / other loan repayment** | Post-tax | No | No | Net pay | Preset `other_loan` |
| **Court garnishee / judgment order** | Post-tax (from net) | No | No | Net pay | Preset `garnishee`; see alimony nuance below |
| **Deed of covenant donation deducted from salary** | Post-tax payroll deduction; employee may claim on return | No (do not reduce PAYE) | No | Net pay | If offered, keep out of TD1; label "Donation to approved charity (claim on return)". The deduction is claimed on the annual return, capped at 15% of total income |
| **Other / custom** | Post-tax by default | No | No | Net pay | Preset `other`; see §5.3 on custom pre-tax |

**Alimony nuance:** If an employee has a **court-ordered maintenance/alimony** obligation, and the payment meets ITA s.20 (spouse/former spouse; registered deed/court order; recipient taxable), the **payer** may claim the s.20 deduction via TD1 line 5. A **garnishee order** attaching the employee's wages is a different mechanism: the employer pays the garnishee from net pay, and the employee separately claims any s.20 deduction (if eligible) via TD1. An app should not assume that the payroll garnishee amount equals the TD1 alimony deduction; the user must enter the approved s.20 amount in the TD1 section.

### 5.3 Custom deductions — pre-tax vs post-tax

The product may include generic custom deductions with a pre-tax/post-tax flag (see Track 9 test matrix). Recommendation:

- **Default to post-tax** for every custom deduction; show a lock/explanation: "In T&T, only specific reliefs reduce PAYE — personal allowance, 70% NIS, approved pension/annuity/W&O, tertiary education, first-time home, alimony (with approval), and listed tax credits."
- **Do not allow a generic custom "pre-tax" deduction to silently reduce PAYE.** If the flag is retained:
  - Label it "Approved pre-tax deduction (TD1)" and require the user to choose a **qualifying category** (approved pension/annuity/W&O — counts inside $60,000 cap; or none/return-only). This routes the amount into the same capped aggregate as §3.4.
  - Show a persistent warning for any custom pre-tax deduction: "Custom pre-tax deductions are not recognised by IRD unless they fall within a TD1 relief. Verify BIR approval. This does not reduce NIS or Health Surcharge."
  - Alternatively, keep only post-tax custom deductions and direct users to the TD1 section for legitimate pre-tax reliefs. This is the safer design for a small-business tool.
- **Never** let any deduction (pre-tax or post-tax) reduce the **NIS** or **Health Surcharge** bases; those are computed on emoluments before TD1 reliefs.

### 5.4 Ordering on the payslip

```
Gross earnings
− NIS (employee)            [statutory; computed on gross emoluments]
− Health Surcharge          [statutory; computed on gross emoluments]
− PAYE                      [computed on chargeable income = annualised gross − personal allowance − TD1 reliefs (incl. 70% NIS in $60k cap)]
= Subtotal / Net before voluntary deductions
− Post-tax voluntary deductions (credit union savings, loan, medical co-pay, union dues, staff loan, salary advance, garnishee, other)
= Net Pay
```

- On payslip: show voluntary deductions in a separate "Other Deductions" section after "Statutory Deductions", consistent with Track 8.
- The app must guard against negative net pay: warn and block (or require explicit override per Track 14).

---

## 6. Calculation model for the app (TD1 engine inputs)

Track 5 defines the full chargeable-income formula. This section defines exactly the **TD1 inputs** your app should produce so the PAYE engine can slot them in without double-counting.

### 6.1 Recommended contract

```ts
// Annual TT$ amounts. All inputs are annual; UI may show monthly equivalents.
export interface Td1ReliefsInput {
  taxYear: number;                       // e.g. 2026
  enabled: boolean;                      // user toggled "Apply TD1 annual reliefs"
  residency: "resident" | "non_resident";

  tertiaryEducationAnnual: number;       // 0..72_000 per household; employee's allocated share
  firstTimeHomeownerAnnual: number;      // 0..30_000; employee's share
  firstTimeHomeownerAcquiredYear?: number; // optional YYYY; drives 5-year window & display
  approvedPensionAnnuityWandOAnnual: number; // 0..unbounded; subject to aggregate cap
  alimonyAnnual: number;                 // >= 0; lesser of paid and court order
  // optional metadata for compliance record:
  approvalReference?: string;            // "Certificate of Approval for PAYE Tax Deductions" ref/date
  approvalConfirmed: boolean;            // employee confirms BIR approval where required
}

export interface Td1Computed {
  personalAllowanceAnnual: number;       // from Track 4 (normally 90_000)
  nis70Annual: number;                   // round2(0.70 * annualEmployeeNis)
  pensionAggregateAnnual: number;        // min(60_000, nis70Annual + approvedPensionAnnuityWandOAnnual)
  appliedApprovedContributionsAnnual: number; // pensionAggregateAnnual - nis70Annual (what user's pension input contributes)
  cappedPensionInput: boolean;           // true if user's input was truncated by the $60k aggregate cap
  appliedTertiaryEducationAnnual: number; // min(72_000, max(0, input.tertiaryEducationAnnual))
  cappedTertiaryInput: boolean;
  appliedFirstTimeHomeownerAnnual: number; // min(30_000, max(0, input.firstTimeHomeownerAnnual))
  cappedFirstTimeHomeownerInput: boolean;
  appliedAlimonyAnnual: number;          // max(0, input.alimonyAnnual)
  otherTd1ReliefsAnnual: number;         // appliedTertiary + appliedFTHB + appliedAlimony
  totalAnnualReliefsApplied: number;     // pensionAggregate + otherTd1Reliefs (excludes personal allowance)
  returnOnlyReliefs?: {                  // informational only — NEVER used in PAYE
    covenantedDonationsAnnual?: number;  // cap: lesser of paid and 15% of total income
    animalShelterContributionsAnnual?: number; // cap: lower of 20% of total income or $20,000
    s43FundContributionsAnnual?: number; // cap: lower of 20% of total income or $20,000
  };
}
```

### 6.2 Pure functions

```ts
const CAP_PENSION = 60_000;
const CAP_TERTIARY = 72_000;
const CAP_FTHB = 30_000;

export function computeTd1Reliefs(
  input: Td1ReliefsInput,
  personalAllowanceAnnual: number,
  annualEmployeeNis: number
): Td1Computed {
  const nis70Annual = round2(0.70 * annualEmployeeNis);
  const appliedTertiaryEducationAnnual = Math.min(CAP_TERTIARY, Math.max(0, input.tertiaryEducationAnnual));
  const appliedFirstTimeHomeownerAnnual = Math.min(CAP_FTHB, Math.max(0, input.firstTimeHomeownerAnnual));
  const appliedAlimonyAnnual = Math.max(0, input.alimonyAnnual);

  // Personal allowance and TD1 reliefs apply to residents (non-resident only pension-income personal allowance).
  const resident = input.residency === "resident" && input.enabled;
  const nis70 = resident ? nis70Annual : 0;
  const rawPension = resident ? Math.max(0, input.approvedPensionAnnuityWandOAnnual) : 0;
  const pensionAggregateAnnual = resident ? Math.min(CAP_PENSION, nis70 + rawPension) : 0;
  const appliedApprovedContributionsAnnual = Math.max(0, round2(pensionAggregateAnnual - nis70));

  const otherTd1ReliefsAnnual = resident
    ? round2(appliedTertiaryEducationAnnual + appliedFirstTimeHomeownerAnnual + appliedAlimonyAnnual)
    : 0;

  return {
    personalAllowanceAnnual,
    nis70Annual,
    pensionAggregateAnnual,
    appliedApprovedContributionsAnnual,
    cappedPensionInput: resident && nis70 + rawPension > CAP_PENSION,
    appliedTertiaryEducationAnnual: resident ? appliedTertiaryEducationAnnual : 0,
    cappedTertiaryInput: resident && input.tertiaryEducationAnnual > CAP_TERTIARY,
    appliedFirstTimeHomeownerAnnual: resident ? appliedFirstTimeHomeownerAnnual : 0,
    cappedFirstTimeHomeownerInput: resident && input.firstTimeHomeownerAnnual > CAP_FTHB,
    appliedAlimonyAnnual: resident ? appliedAlimonyAnnual : 0,
    otherTd1ReliefsAnnual,
    totalAnnualReliefsApplied: round2(pensionAggregateAnnual + otherTd1ReliefsAnnual),
    // returnOnlyReliefs are passed through for display only; omitted from PAYE
  };
}
```

**Chargeable income hook for Track 4/5 (do not duplicate):**

```
chargeableIncomeAnnual =
  taxableGrossAnnual
  − personalAllowanceAnnual                          // $90,000 (or $102,000 for qualifying pensioners from 2027; Track 4)
  − pensionAggregateAnnual                           // min(60000, 70% NIS + approved pension/annuity/W&O)
  − otherTd1ReliefsAnnual                            // tertiary + FTHB + alimony
```

- The app should **not** subtract `totalAnnualReliefsApplied` *and* `personalAllowanceAnnual` in the same line without keeping the terms distinct; the formula above matches the plan's Track 5 skeleton.
- `returnOnlyReliefs` (deed of covenant, animal shelter, s.18D funds) are **excluded** from PAYE.

### 6.3 Worked examples (illustrative, 2026 NIS Class XVI)

Assumptions: resident employee; monthly gross TT$15,000 → annual TT$180,000; 2026 NIS Class XVI employee weekly contribution TT$169.50 × 52 = TT$8,814.00/year; 70% NIS = TT$6,169.80; personal allowance TT$90,000; all income within 25% band. (NIS rates/classes owned by Track 1; if numbers change, the mechanics remain.)

| Scenario | Computation | Chargeable income | Annual PAYE | Monthly PAYE |
|---|---|---|---|---|
| **A. No TD1 reliefs** | 180,000 − 90,000 − 6,169.80 | 83,830.20 | 20,957.55 | 1,746.46 |
| **B. Tertiary $20,000 + FTHB $30,000 + Alimony $12,000** | other reliefs = 62,000; chargeable = 83,830.20 − 62,000 | 21,830.20 | 5,457.55 | 454.80 |
| **C. Deferred annuity $55,000** | nis70 6,169.80 + 55,000 = 61,169.80 → capped 60,000; chargeable = 180,000 − 90,000 − 60,000 | 30,000.00 | 7,500.00 | 625.00 |
| **D. Deed of covenant $25,000** | Return-only. 15% × total income (assume 180,000) = 27,000; lesser of 25,000 and 27,000 = 25,000 deduction claimed on the *return*, not PAYE. PAYE stays as Scenario A. Illustrative tax saving if claimed: $6,250. | — | — | — |
| **E. Animal shelter $25,000 (2026)** | Return-only. 20% × 180,000 = 36,000; lower of 36,000 and $20,000 = $20,000 deduction on return. PAYE stays as Scenario A. | — | — | — |

Notes:
- Scenario B saves $15,500/year vs A at 25% (25% × 62,000). Maximum theoretical savings: FTHB $7,500/yr; tertiary $18,000/yr; pension aggregate $15,000/yr (at 25%).
- Scenario C shows the aggregate cap truncating the user's input; the UI must say "Capped at TT$60,000 (including 70% NIS)".
- These examples exclude any personal allowance change for pensioners; Track 4 handles that.

---

## 7. Recommended UX — clean primary form with an optional, collapsible "TD1 / Annual Relief" section

### 7.1 Design principles

1. **Primary employee form stays simple.** For a T&T small-business micro-payroll, most employees have **no** TD1 annual reliefs beyond the personal allowance and 70% NIS, which the app applies automatically. Keep the main flow to: Employee details → Pay & allowances → Preview → Save/Export.
2. **TD1 reliefs are optional and collapsed by default.** A single, closed disclosure row near the end of the employee form: **"TD1 / Annual Relief (optional)"** with a status chip: `None applied` (grey) or `TT$62,000/yr applied` (green) + "BIR approval: 3 of 4 confirmed" if tracking approvals. Do not scatter annual-relief fields across the primary form.
3. **Never pre-enable TD1 reliefs.** Default toggle off. Many employees never file a TD1 with extras; enabling by mistake reduces PAYE and creates an employer remittance shortfall.
4. **Separate "pre-tax (TD1)" from "post-tax (voluntary)".** Keep two visually distinct sections:
   - **TD1 / Annual Relief** — reduces PAYE only; available only for residents; inside the collapsible.
   - **Other (post-tax) deductions** — credit union, loans, union dues, medical co-pay, salary advance, etc.; visible in a normal "Deductions" section but clearly labeled "deducted from net pay — does not reduce PAYE, NIS or Health Surcharge".
5. **Plain language + statutory anchors.** Each relief field shows a helper line with the official name, the cap, and the approval requirement. Use a "What's this?" info popover for detail (conditions, documents) rather than long inline paragraphs.
6. **No jargon-only labels.** Use "First-time home owner (TD1 line 3)" with helper "Flat $30,000 per year for 5 years from the year you bought/built your first home (on or after 1 Jan 2011). Not a mortgage-interest claim. BIR approval required."
7. **Show the maths transparently.** Include a live "How this affects PAYE" mini-breakdown (annual reliefs → estimated monthly tax reduction; capped amounts flagged). Link to the Track 13 formula drawer concept.
8. **Non-blocking warnings for approval/document gaps; hard blocks only for values/caps.** The app is a payroll calculation tool, not the tax authority; do not refuse to compute because a document reference is blank, but show amber warnings and record the status.

### 7.2 Suggested layout (wireframe)

```
┌─ Employee: Jane Doe ─────────────────────────────────────────────┐
│ [Pay] [Statutory] [TD1 / Annual Relief ▸] [Other deductions]      │
│                                                                    │
│ ▸ TD1 / Annual Relief  (optional)                  [ None applied ]│
│   Employee declared annual reliefs on Form T.D.-1?      ( toggle ) │
├────────────────────────────────────────────────────────────────────┤
│ (expanded)                                                          │
│ Residency:  (•) Resident   ( ) Non-resident                        │
│                                                                    │
│ Applied automatically                                               │
│   Personal allowance (Track 4)                    TT$ 90,000.00    │
│   70% of employee NIS (auto from NIS engine)      TT$  6,169.80    │
│                                  ─────────────────────────────────  │
│ Approved pension / annuity / W&O relief             TT$ 60,000.00  │
│   cap TT$60,000 incl. 70% NIS — TT$ 0 headroom remaining           │
│                                                                    │
│ Claimed reliefs                                                     │
│  ① Tertiary education (foreign institution)   [ TT$ 20,000.00 ]    │
│     Max TT$72,000 per household/yr · BIR approval required ⓘ      │
│  ② First-time home owner                      [ TT$ 30,000.00 ]    │
│     Max TT$30,000/yr for 5 yrs · Year acquired [ 2023 ▾ ]         │
│     Claim year 4 of 5 · BIR approval required ⓘ                  │
│  ③ Approved pension / deferred annuity / W&O  [ TT$ 53,830.20 ]    │
│     (Other than NIS; shares TT$60,000 cap) · Annuity needs approval│
│  ④ Alimony / maintenance (court order)        [ TT$ 12,000.00 ]    │
│     Lesser of paid and court order · Recipient BIR [ 123456 ]     │
│     Court order ref [ ... ] · BIR approval required ⓘ             │
│                                                                    │
│   [x] BIR approval obtained for the above claims                   │
│       (Certificate of Approval ref/date [ optional ])              │
│                                                                    │
│ ── Total annual TD1 reliefs applied (excl. personal allowance) ──  │
│    TT$ 115,830.20/yr    ≈ TT$ 9,652.52/mo                         │
│    Estimated PAYE reduction: ≈ TT$ 2,413.13/mo (at 25%)   ⓘ       │
│                                                                    │
│ ▸ Deductions claimed only on your tax return (not applied to PAYE) │
│    Deed of covenant · Animal shelter · s.43 Fund contributions    │
│    [ informational card only; see §7.5 ]                           │
└────────────────────────────────────────────────────────────────────┘
```

### 7.3 Field specification table

All amounts are **annual TT$**, stored in cents; UI shows `TT$ 12,500.00` and `≈ TT$ 1,041.67/mo`. Shared validation: required only when its relief toggle is on; numeric with max 2 decimals; accept commas; no negatives; blank = 0/unset; on blur clamp & show cap message. Currency input uses Track 14 helpers.

| # | Field label (UI) | Data key | Control | Default / placeholder | Validation & caps | Helper text / tooltip | Approval badge |
|---|---|---|---|---|---|---|---|
| 0 | Apply TD1 annual reliefs | `td1.enabled` | Switch (section header) | Off | If employee non-resident → disabled with note | "Only turn on if the employee gave you a TD1 / Certificate of Approval for this tax year." | — |
| 1 | Residency for this employee | `residency` | Segmented control | Resident | Non-resident disables lines 2–5 | "TD1 annual reliefs apply to resident employees. Non-residents receiving a T&T pension get the personal allowance only." | — |
| 2 | Personal allowance | read-only | Computed by PAYE engine | $90,000 | Track 4 config | "Applied automatically. Non-residents with T&T pension only." | — |
| 3 | 70% of employee NIS | read-only | Computed by NIS engine | auto | `round2(0.70 × annualEmployeeNis)` | "Counts toward the TT$60,000 approved-contributions cap; do not enter it again below." | — |
| 4 | Tertiary education expenses | `tertiaryEducationAnnual` | Currency | blank | 0–72,000; >72,000 → clamp & inline message "Capped at TT$72,000 per household"; allocate share between spouses | "Payments made this year to a foreign tertiary institution for you, your spouse or children. Per household, not per student. BIR approval required." | Amber "BIR approval required" |
| 5 | First-time home owner | `firstTimeHomeownerAnnual` | Currency | blank | 0–30,000; joint owners share the $30,000 household cap | "Flat TT$30,000/year for the first 5 years from the year you bought/built your first home (acquired on/after 1 Jan 2011). Not a mortgage-interest claim." | Amber "BIR approval required" |
| 6 | Year acquired / completed | `firstTimeHomeownerAcquiredYear` | Year select | blank | 2011–current tax year; derive claim year = taxYear − acquiredYear + 1; if <1 or >5 → show error, apply 0 | "Used to count the 5-year window. Year 1 is the year of acquisition." | — |
| 7 | Joint owner's BIR number (optional) | `fthbJointOwnerBir` | Text (digits) | blank | optional; 6–12 digits, soft warn | "Required on the TD1 if the home is jointly owned." | — |
| 8 | Approved pension / deferred annuity / W&O contributions (other than NIS) | `approvedPensionAnnuityWandOAnnual` | Currency | blank | `min(input, max(0, 60000 − nis70))` applied; show "Capped at $60,000 total" when truncated; allow entry up to any value but clamp | "Employee contributions/premiums to approved pension fund, approved deferred annuity, Widows' & Orphans' fund or approved fund/scheme. Combined with 70% NIS, total capped at TT$60,000/yr." | Amber "Deferred annuity / private plan needs BIR approval" (company group pension does not) |
| 9 | Alimony / maintenance paid | `alimonyAnnual` | Currency | blank | ≥ 0; no cap; soft warn if no reference or recipient BIR | "Court-ordered maintenance or alimony to a separated/former spouse (registered deed or court order). Deduction is limited to the amount paid or the order amount; recipient must be taxable on it." | Amber "BIR approval required" |
| 10 | Recipient BIR number | `alimonyRecipientBir` | Text | blank | optional; digits; soft warn | "Shown on the TD1. Leave blank if not yet available." | — |
| 11 | Court order / deed reference | `alimonyOrderRef` | Text | blank | optional (max 40 chars) | "Registered number and date of the deed or court order." | — |
| 12 | BIR approval obtained | `approvalConfirmed` | Checkbox | off | If any of fields 4,5,8,9 has amount >0 and this is off → amber warning "BIR approval must be obtained and the Certificate kept on file." | Link/info: "Employees must get IRD approval for tertiary, first-time home, private annuity, alimony and tax credits before the employer applies them." | — |
| 13 | Approval reference (optional) | `approvalReference` | Text | blank | max 60 chars | "Certificate of Approval for PAYE Tax Deductions reference/date (for your records)." | — |

**Tax credits (v1 recommendation: omit from the form).** If product scope later adds them, they are **credits**, not deductions, and go in a separate collapsed "Tax credits (TD1 line 6)" sub-section with fields for Venture Capital, CNG kit/cylinder (25% of cost, max $10,000), Solar water heater (25% of cost, max $10,000), NTFSB (25% of face value, max $5,000). They reduce the tax payable, not chargeable income, and must not be summed with relief lines.

### 7.4 Validation and messaging matrix

| Situation | Severity | Message (suggested copy) | Behaviour |
|---|---|---|---|
| TD1 switch off | — | "No TD1 reliefs applied. PAYE uses the personal allowance and 70% NIS only." | Hide fields; preserve stored values |
| Non-resident selected with any relief > 0 | Warning | "TD1 annual reliefs are only for resident employees. They will not be applied." | Disable/grey out relief fields; exclude from calc |
| Tertiary or FTHB amount exceeds cap | Info/Clamp | "Capped at TT$72,000 per household" / "Capped at TT$30,000 per year" | Clamp applied amount; show original & applied |
| Pension aggregate exceeds $60,000 (incl. 70% NIS) | Info/Clamp | "Capped at TT$60,000 total (includes 70% NIS of TT$X). TT$Y of your contribution was allowed." | Clamp applied amount; do not error |
| FTHB claim year > 5 | Warning | "This is year 6 after acquisition. The first-time home owner allowance only runs for 5 years; it has not been applied." | Zero applied FTHB; keep field for reference |
| Acquisition year < 2011 | Error | "The property must be acquired or completed on or after 1 January 2011." | Block field / zero applied |
| Relief entered but approvalConfirmed off | Warning | "BIR approval required before the employer applies this relief. Keep the Certificate of Approval on file." | Still compute if owner accepts; show amber chip on employee list |
| Alimony entered without recipient BIR/order ref | Soft warning | "TD1 asks for the recipient's BIR number and court-order reference. You can add them later." | Allow |
| Non-resident + personal allowance | Info | "Show personal allowance only if the employee receives a T&T pension." | Track 4 config |
| Custom pre-tax deduction selected | Warning | "Only specific TD1 reliefs reduce PAYE in T&T. Custom pre-tax items may not be allowed by IRD." | Route only via approved-pension category; otherwise block pre-tax flag |
| Post-tax deductions ≥ remaining net | Error/Warning | "Deductions exceed net pay. Reduce the deduction or review the employee's pay." | Block save or require explicit override (Track 14) |
| TD1 year rollover (new tax year) | Prompt | "Employee's 2026 TD1 reliefs are stored. Carry forward to 2027? Confirm BIR approval is still valid." | Copy values into new year only after user confirmation; auto-decrement/flag FTHB year 6 |
| Multiple employers marked | Info | "Employee has more than one employer? They may need a TD1.A and BIR directions. Do not apply reliefs twice." | Flag if app has such toggle (optional) |

### 7.5 The "Return-only deductions" informational card

Inside the TD1 section, a collapsed sub-panel (closed by default) titled **"Deductions claimed on your tax return (not applied to PAYE)"** with three rows and no editable amounts in v1:

- **Covenanted donations (Deed of Covenant)** — up to 15% of total income; deed must be stamped by 31 Dec of the year executed; recipient must be an approved charity/sporting body/Children's Life Fund. Claim on return.
- **Registered animal shelter contributions** — lower of 20% of total income or TT$20,000 (from 1 Jan 2026). Claim on return.
- **Contributions to Funds under the Exchequer and Audit Act** — lower of 20% of total income or TT$20,000 (Finance Act 2026). Claim on return.

Footnote: "These are income-tax deductions, not TD1 payroll reliefs. They do not reduce PAYE, NIS or Health Surcharge. Keep the supporting certificates and claim them on the annual return."

Why include it at all? It educates users who ask "where do I put my deed of covenant / charity donations?" and prevents them from forcing it into a wrong field or treating it as a payroll pre-tax deduction. Keeping it read-only avoids scope creep and compliance risk. If the product later adds an annual tax estimator, these fields can become editable there.

### 7.6 Employee list and compliance record

- Show a compact chip on each employee row: `TD1: —` (grey) / `TD1: TT$X/yr` (green) / `TD1: approval pending` (amber).
- Per-employee `td1Records` per tax year (append-only history, never overwrite prior-year snapshot on payslips — Track 11 immutability):
  - `taxYear`, `enabled`, reliefs input & applied values, `nis70Annual` at time of calculation, `approvalConfirmed`, `approvalReference`, `td1ReceivedOn`, `storedDocumentIds?` (optional attachment of TD1 / Certificate of Approval as PDF/image, if the app supports local attachments; otherwise just a checklist flag), `updatedAt`.
- Provide a small **"TD1 checklist"** (read-only info) in an info popover per relief: tertiary (acceptance letter, statement of expenses, proof of payment); FTHB (proof of ownership, completion certificate/deed, certificate of assessment, affidavit/financial institution statement, co-owner letter); annuity (statement of premiums, copy of BIR approval); alimony (registered deed/court order, proof of payment). This reduces support burden and mirrors the IRD notes.
- **Payslip display:** do not itemize the employee's TD1 reliefs on the payslip. Show only the resulting PAYE. Optionally include a footnote "PAYE reduced by TD1 reliefs on file" — not required. Store the full calculation snapshot for audit/preview (Track 8/11).

### 7.7 Edge cases & behaviours

- **Mid-year hire / termination:** TD1 reliefs are annual amounts; if the PAYE engine annualises full-year gross (Track 4), use full annual reliefs (the employee may have claimed elsewhere that year — flag with an info note). If the engine pro-rates, pro-rate reliefs by months employed, but first confirm Track 4's chosen method; do not silently mix both.
- **Multiple jobs / TD1.A:** out of scope, but if the employee indicates another employer, show an info note and optionally disable reliefs by default (the employee must get BIR direction).
- **Employee turns 16/60/65:** those statuses affect NIS class, Health Surcharge and possibly personal allowance for pensioners — not TD1 reliefs; Track 1/3/4 handle. For a qualifying pensioner from 2027, Track 4 applies the $102,000 personal allowance; the TD1 section should simply reflect the engine's personal allowance.
- **Year rollover:** FTHB runs 5 years; if acquisitionYear is stored, auto-compute claimYear and block year 6. Tertiary capped per year. Alimony can continue if still under order. Pension depends on actual contributions. Reset "enabled" to off for new year until employee re-confirms or user carries forward.
- **Retroactive TD1 / new Certificate mid-year:** allow editing the effective-from month or the tax year; on recomputation, PAYE for future months should adjust (annualised method) — and any prior payslips stay immutable (snapshotted). Note for Track 4/11.
- **FTHB acquired before 2011:** not eligible.
- **Deed of covenant:** never inside PAYE; if the user wants to record a payroll-deducted donation, treat as post-tax voluntary deduction with a note to claim on return.
- **Tax credits:** out of scope v1; if added later, separate section and separate "credit" arithmetic.
- **Currency formatting:** follow Track 14 (`TT$ 12,500.00`), 2-decimal cents, no negative zero. Display monthly equivalents rounded to 2 dp with note "≈".

---

## 8. Common traps / fact-check notes for the build & content team

| Trap | Correction |
|---|---|
| Live IRD TD1 PDF page 2 shows $84,000 / $25,000 / $50,000 | It is stale. Use 2023 form / current IRD table: $90,000 / $30,000 / $60,000. |
| IRD Annuities page says $30,000 cap w.e.f. 1/1/09 | Stale; current cap $60,000 (from 1 Jan 2022). |
| "First-time homeowner is a mortgage interest deduction" | Statute gives flat $30,000/yr allowance; not tied to interest; no mortgage-interest relief elsewhere. |
| "Covenanted donations are a TD1 deduction" | Not on TD1; return-only, 15% of total income; stamping deadline 31 Dec; restricted recipient list. |
| "The $60,000 cap is separate from NIS 70%" | Wrong. s.28(15) aggregates 70% NIS + approved pension/annuity/W&O/etc. under $60,000. |
| "Spouse allowance / child allowance / dependent allowance" | Not in current T&T ITA; outdated/foreign/incorrect online calculators. |
| "Life insurance premiums up to $50,000 deductible" | Repealed in 1989; not deductible. |
| "Union dues are deductible" | Current ITA allows only travel for employees; treat union dues as post-tax. |
| "Health Surcharge is tax-deductible" | No. It is a separate statutory deduction; not a PAYE deduction. (Track 3) |
| "TD1 applies to NIS and Health Surcharge too" | No; TD1 reliefs reduce PAYE only. |
| "Deed/animal/Fund deductions reduce monthly PAYE" | Return-only; do not apply in payroll. |
| "Solar water heater credit is 100% of cost" (EY summary) | IRD TD1 notes and KPMG say 25% of cost up to a $10,000 credit. Prefer IRD. (Out of scope v1 anyway.) |

---

## 9. Sources (accessed 23 December 2026)

### Primary (IRD / Ministry of Finance / Parliament / statute)
1. IRD — Deductions and Required Supporting Documents, Individual Income Tax Return (including 2018–2023 table): https://www.ird.gov.tt/individual/deductions-and-required-supporting-documents
2. IRD — Tertiary Education Expenses: https://www.ird.gov.tt/deductions/tertiary-education-expenses
3. IRD — Approvals: Tax Declaration Form (TD1): https://www.ird.gov.tt/approval-of-tax-declaration-form-td1
4. IRD — Form T.D.-1 (2023 revision): https://www.ird.gov.tt/Media/Default/IRDForms/F-TD1--2023.pdf
5. IRD — Form T.D.-1 (undated live PDF, stale page 2): https://www.ird.gov.tt/Media/Default/IRDForms/F-TD1--.pdf
6. IRD — Approvals: Deeds of Covenants: https://www.ird.gov.tt/approvals-deeds-of-covenants
7. IRD — Approvals: Annuities (stale $30,000 page): https://www.ird.gov.tt/approvals-annuities-approval-surrender
8. IRD — Approvals: Pension Plans: https://www.ird.gov.tt/approvals-pension-plans-approval-surrender
9. IRD — PAYE: https://www.ird.gov.tt/PAYE
10. IRD — First Time Employee: https://www.ird.gov.tt/first-time-employee
11. IRD — Small Business Person (record-keeping; BIR/PAYE numbers): https://www.ird.gov.tt/small-business-person
12. IRD — Responsibilities of Corporations: https://www.ird.gov.tt/corporations
13. IRD — Income Tax Act Chap. 75:01, consolidated 2024 (includes Income Tax (Employment) Regulations): https://www.ird.gov.tt/Media/Default/IRDLegislation/Ch2024_75.01-Income-Tax-Act--2024.pdf
14. IRD — Individual Income Tax Deductions & Allowances by Income Year (2018–2023): https://www.ird.gov.tt/Media/Default/IRDForms/I-Individual_Income_Tax_Deductions_and_Allowances--2023.pdf
15. Ministry of Finance — Reducing Taxes: https://finance.gov.tt/services/income-tax/reducing-taxes
16. Finance Act 2018 (Act No. 19 of 2018), s.25(c), s.32 (tertiary $72,000 from 1.1.2019): https://www.finance.gov.tt/wp-content/uploads/2019/07/The-Finance-Act-2018.pdf
17. Finance (No. 2) Act 2021 (Act No. 16 of 2021), s.7(b),(c), s.15 (FTHB $30,000; pension cap $60,000 from 1.1.2022): https://www.ttparliament.org/wp-content/uploads/2022/01/a2021-16g.pdf
18. Finance Act 2025 (Act No. 14 of 2025), s.15(d) (s.18C animal shelters), s.23(1) (commencement 1.1.2026): https://www.ttparliament.org/wp-content/uploads/2025/12/a2025-14g.pdf
19. Finance Act 2026 (Act No. 16 of 2026), s.20, s.21 (s.18D funds; s.8(1)(ta)/(tb) annuity/pension maturity exemption; s.28(9) surrender taxable): https://www.ttparliament.org/wp-content/uploads/2026/07/a2026-16g.pdf
20. Finance (No. 2) Bill 2026 (Bill No. 20 of 2026), cl. 13(e) (pensioner personal allowance $102,000 from 1.1.2027): https://www.ttparliament.org/wp-content/uploads/2026/12/b2026h20.pdf
21. Budget Statement 2027 (12 Oct 2026): https://www.finance.gov.tt/wp-content/uploads/2026/10/2027-Budget-Statement-14-10-26.pdf
22. Budget Statement 2026 (13 Oct 2025): https://www.finance.gov.tt/wp-content/uploads/2025/10/Budget-Statement-2026-for-web.pdf
23. Exchequer and Audit Act Chap. 69:01, s.43 & First Schedule (established Funds): https://www.auditorgeneral.gov.tt/sites/default/files/Exchequer%20and%20Audit%20Act-69.01.pdf
24. Truck Act Chap. 88:07 (wage deductions context): https://laws.gov.tt/ttdll-web2/revision/download/106401?type=act

### Secondary (professional commentary — corroboration only)
25. PwC — Trinidad and Tobago Individual Deductions (last reviewed 2 June 2026): https://taxsummaries.pwc.com/trinidad-and-tobago/individual/deductions
26. Deloitte — Trinidad and Tobago Tax Highlights 2026 (updated Jan 2026): https://www.deloitte.com/content/dam/assets-shared/docs/services/tax/2026/dttl-tax-trinidadandtobagohighlights-2026.pdf
27. KPMG — Trinidad and Tobago Budget Highlights 2026: https://assets.kpmg.com/content/dam/kpmgsites/jm/pdf/KPMG's%20overview%20of%20Trinidad%20and%20Tobago's%202026%20budget.pdf
28. KPMG — Trinidad and Tobago Budget Highlights 2027: https://assets.kpmg.com/content/dam/kpmgsites/jm/pdf/Trinidad%20and%20Tobago%20Budget%20highlights%202027.pdf.coredownload.inline.pdf
29. EY — Focus on Trinidad & Tobago Budget 2027: https://www.ey.com/content/dam/ey-unified-site/ey-com/en-tt/documents/ey-tt-2027-budget-review.pdf
30. EY — Focus on Trinidad & Tobago Budget 2026: https://www.ey.com/content/dam/ey-unified-site/ey-com/en-tt/documents/ey-tt-budget-review-2026-10142026.pdf
31. KPMG/CIAT paper "Legal Innovations" (1992) on 1989 T&T tax reform and abolition of spouse/child allowances: https://www.ciat.org/Biblioteca/AsambleasGenerales/1992/Ingles/montego26_1992_kong_trinidadytobago.pdf
32. Workers Union (T&T) — Deductions from Wages (Truck Act summary): https://know-your-rights.workersunion.org.tt/know-your-rights/deductions-from-wages
33. Hamel-Smith — Income Tax Individuals (conflicting note on union dues; treat with caution): https://trinidadlaw.com/income-tax-individuals
34. Terralex — Trinidad & Tobago Labour & Employment Guide (2025): https://www.terralex.org/insights-cross-border-guides/cross-border-labor-and-employment-guidance/trinidad-and-tobago-labor-and-employment-guide

---

## 10. Open questions / caveats for the lead and cross-track coordination

1. **Finance (No. 2) Bill 2026 assent:** passed both Houses on 15/18 Dec 2026; check whether Presidential assent occurred before finalising Track 4's 2027 pensioner personal allowance ($102,000). No TD1 relief amounts were changed by the Bill.
2. **s.18D commencement ambiguity:** Finance Act 2026 s.21(b) has no express effective date for the individual Fund-contribution deduction; confirm with IRD whether it applies for income year 2026. It is return-only either way, so it does not affect PAYE calculations.
3. **IRD form versions:** recommend the app's help page cites the 2023 form and IRD pages, and does not embed the undated PDF. Raise with the client if they want a printable blank TD1: use F-TD1--2023.pdf until IRD publishes a newer revision.
4. **Approval tracking:** the app can record "BIR approval obtained" as a checkbox plus reference, but cannot verify it. Ensure the disclaimer (Track 14) says the app provides estimates and the employer remains responsible for applying only approved TD1s and for statutory remittance.
5. **Handoff to Track 4:** personal allowance ($90,000; $102,000 for qualifying pensioners from 2027, subject to Finance (No. 2) Bill 2026); annualised formula receives `otherTd1ReliefsAnnual` and `pensionAggregateAnnual` as separate inputs (not combined with personal allowance).
6. **Handoff to Track 5:** `pensionAggregateAnnual = min(60000, 0.70 × annualEmployeeNis + approvedPensionAnnuityWandOAnnual)`. Do not compute 70% NIS twice. The app should auto-derive 70% NIS from the NIS engine; if the user overrides, warn and keep the cap.
7. **Handoff to Track 8:** payslip shows statutory deductions and post-tax "Other deductions" separately; TD1 reliefs do not appear as line items, only as the resulting PAYE. Employer keeps TD1 / Certificate on file.
8. **Handoff to Track 9 (test cases):** add tests for: (a) tertiary cap $72,000; (b) FTHB cap $30,000 and year 6 stop; (c) pension aggregate cap with nis70 + contributions; (d) alimony uncapped; (e) non-resident with relief inputs → excluded; (f) deed of covenant / animal shelter / Fund inputs do not change PAYE; (g) post-tax deductions do not change PAYE/NIS/HS; (h) custom pre-tax flag blocked/routed; (i) negative net pay guard.
9. **Handoff to Track 13 (UX):** the collapsible TD1 section and return-only info card are the recommended patterns; keep primary form clean and default collapsed/off.
10. **Not verified:** whether IRD would accept a deed-of-covenant payroll deduction as a pre-tax item through a Certificate of Approval — no form or IRD page suggests it; current position is return-only. If the client insists, advise them to seek written IRD guidance before enabling it in payroll.

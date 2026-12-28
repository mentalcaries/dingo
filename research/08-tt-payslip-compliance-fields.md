# Track 8 — Legal & Best-Practice Payslip Fields for Trinidad & Tobago

**Research date:** 23 December 2026  
**Scope:** What a Trinidad & Tobago (T&T) payslip must contain by law, what should be included as best practice, how long records must be kept, and a recommended data model + layout + checklist for the TT Payslip app.  
**Companion tracks:** rules/rates live in Tracks 1–7, the calculation matrix in Track 9, PDF/tech in Track 10, storage in Track 11, UX in Track 13, validation in Track 14.

> **Bottom line:** T&T does have a legal payslip duty, but it is narrower than most people assume. The **Income Tax (Employment) Regulations, reg. 16(a)** require an employer who deducts PAYE to give the employee, for each pay period, **particulars of the payment including the gross emoluments and the PAYE tax deducted**. There is no prescribed payslip template and no general "Employment Act" payslip section. The app should therefore always issue an **itemised, comprehensive payslip** that shows all three statutory deductions (NIS, Health Surcharge, PAYE), all other deductions, net pay, employer NIS contributions (clearly separated) and YTD totals — that comfortably clears the legal floor and gives employees the information they are entitled to inspect under the NIS and Health Surcharge statutes.

---

## 1. Executive summary — verified findings

| # | Question | Verified answer |
|---|---|---|
| 1 | Are payslips legally required in T&T? | **Yes, where PAYE is deducted.** Income Tax (Employment) Regulations, reg. 16(a): the employer must furnish particulars of each payment including gross emoluments for the pay period and PAYE deducted. IRD states as an employer obligation: *"Issue Pay slips — The PAYE Regulations require the employer to give a statement of emoluments paid and the taxes deducted for each pay period (pay slips)."* No standalone universal payslip statute was found. |
| 2 | Is there a prescribed payslip template or list of payslip fields? | **No.** Reg. 16(a) only says "in such form as may be approved by the Board"; no statutory form/template for payslips was located. The itemised, multi-section layout below is best practice, not a statutory template. |
| 3 | Is the PAYE Account Number distinct from the BIR File Number? | **Yes, distinct.** IRD: PAYE Account No. *"is different from the sole proprietor's Board of Inland Revenue file number (this number will be preceded by the letters PYE)."* IRD's "BIR Number" page lists PAYE Number as a separate type of BIR account number alongside Individual/Company File Number and VAT. Show both with different labels. |
| 4 | Is the NIS Employer Registration Number a separate number? | **Yes.** NIBTT issues a unique employer registration number; NI 184/187 call it "Employer's Registration Number" (NIBTT's online payment FAQ uses it as the Payee Account Number). It is separate from both IRD numbers. |
| 5 | How are monthly contribution weeks counted? | **By the number of Mondays in the calendar month** (National Insurance (Contribution) Regulations, reg. 3(2); NIBTT Employer's Guide). A NIS "week" runs from midnight Sunday to midnight the following Sunday (reg. 2). Show the number and the Monday dates for transparency; per-employee weeks can be lower for mid-month joiners/leavers (Track 2). |
| 6 | How long must payroll records be kept? | **NIS: 7 years or until audit, whichever is later** (NIS (Contribution) Regulations 5(1A)). **PAYE/Income Tax: at least 6 years from the year of income, or 3 years from the date the return is filed, whichever is later** (Income Tax Act s.116(3)). **Health Surcharge:** same 6-year rule via the HSA Schedule (ITA ss.110–125 apply) and an employer-held record the employee may inspect (HSA s.6). **Minimum Wages:** 3 years (Minimum Wages Act s.20). **Build for 7 years minimum.** |
| 7 | When are PAYE & Health Surcharge due? | **By the 15th of the month following the month of deduction** (Income Tax (Employment) Regulations reg. 9; Health Surcharge Act s.4(4); IRD PAYE page). |
| 8 | When is NIS due? | **On or before the last day of the contribution month**, with a grace period to the **15th of the following month**; a 25% penalty applies from the 16th (NIBTT). The common "NIS by the 15th" shorthand is the penalty deadline, not the legal due date. |
| 9 | Is a Health Surcharge employer contribution due? | **No.** It is an employee-only deduction remitted by the employer (HSA s.4(3); IRD). Employer NIS is the only employer statutory contribution shown on the payslip. |
| 10 | Does an "Employment Act" require payslips? | **No such Act was found.** T&T labour law is a set of statutes (Industrial Relations Act Chap. 88:01, Minimum Wages Act Chap. 88:04, Truck Act Chap. 88:07, Retrenchment and Severance Benefits Act Chap. 88:13, etc.). None reviewed prescribes payslip content. The payslip duty is tax-driven. |

---

## 2. Legal framework and primary sources

| Instrument | Key provisions | Relevance |
|---|---|---|
| **Income Tax Act, Chap. 75:01** | s.99 (deduction of tax from emoluments); s.116 (records and 6-year retention); s.125 (regulations) | PAYE duty; record-keeping duty. |
| **Income Tax (Employment) Regulations** (LN 177/1957, as amended; subsidiary to Chap. 75:01) | reg. 3 (employer registration within 30 days); reg. 4 (deduction per tax tables); reg. 9 (pay tax by 15th of next month); reg. 10 (return with payment); reg. 12 (annual TD4 certificate); reg. 13 (cessation certificate); **reg. 16 (payslip statement)**; reg. 17 (record of emoluments); reg. 22 (produce records to the Board) | Source of the payslip duty and PAYE record rules. |
| **Health Surcharge Act, Chap. 75:05** (R.L.O. 1/2023; amended by Act No. 10 of 2021) | s.3 (charge, exemptions, rates); s.4(3)–(4) (employer deducts; deposit by 15th of next month); s.5 (offences/penalty); **s.6 (employee may examine health surcharge record retained by employer)**; s.9 (annual certificate by last day of February); Schedule | Health Surcharge deduction, record and annual certificate. |
| **National Insurance Act, Chap. 32:01** and **National Insurance (Contribution) Regulations** | regs. 2 ("week"), 3(2) (Mondays), **5(1)/(1A)/(2)/(3) (employer pay records; 7 years; inspection; penalty)**, 6 (monthly contribution data) | NIS pay records, contribution weeks and inspection rights. |
| **NIBTT Employer's Guide** | Employer obligations; "What Are Earnings"; pay records; payment/penalties; Termination Certificate; Class Z | Practical NIBTT guidance; not an authoritative statement of law (its own disclaimer). |
| **NIBTT forms NI 184 and NI 187** | NI 184: employer trade name, registration number, service centre code, address, phone, contribution period, number of weeks, employee NIS no., salary, weekly contribution; NI 187: summary remittance | Shows which identifiers/period fields the NIBTT expects; useful design anchors. |
| **Minimum Wages Act, Chap. 88:04** and **Minimum Wages Order** (LN 390/2023, $20.50/hr from 1 Jan 2024) | s.20 (records for 3 years); s.21–22 (inspection of records/paysheets); Order clauses on normal hours and overtime | Justifies showing rate, hours, overtime and gross earnings breakdown. |
| **Industrial Relations Act, Chap. 88:01** | Agency-shop/union deductions (ss.73–74), dispute procedures | Not a payslip-content statute; relevant to voluntary deductions (union dues). |
| **Truck Act, Chap. 88:07** | Wages payable in money; limits on deductions from wages | Wages must be paid in money; third-party deductions need lawful authority (statute, order, contract/consent). |
| **Retrenchment and Severance Benefits Act, Chap. 88:13** | Severance benefits on retrenchment (s.18) | If final pay includes severance, show separately; NIS guide says severance is not "earnings" for NIS. |

**URLs:** see Section 12. Primary text was extracted from the IRD's 2024 consolidation of the Income Tax Act, the RGD consolidated PDFs of Chap. 75:05 / 32:01 / 88.01 / 88.04 / 88.07 / 88.13, IRD web pages, and NIBTT web pages/forms. The Health Surcharge Act was verified against the R.L.O. 1/2023 text (sections unchanged; Act 10 of 2021 only inserted "103A" into the Schedule) — direct download from laws.gov.tt returned 503 during research, so re-check before go-live (see Section 11).

---

## 3. Is a payslip legally mandated in T&T? (the precise answer)

### 3.1 The statutory trigger

**Income Tax (Employment) Regulations, reg. 16(a):**

> "When an employer makes any payment of emoluments to an employee or the holder of an office from whom tax is deducted as required by these Regulations, he shall furnish to the employee or office holder particulars of the payment including particulars of the gross emoluments for the pay period and of the amount of tax deducted therefrom, in such form as may be approved by the Board."

Reg. 16(b) lets the Board exempt employers in writing for classes of employees, and revoke the exemption.

The IRD's official PAYE page reproduces this as an employer responsibility:

> "**Issue Pay slips** — The PAYE Regulations require the employer to give a statement of emoluments paid and the taxes deducted for each pay period (pay slips)."

### 3.2 What is actually mandatory on the payslip

For an employer deducting PAYE, reg. 16(a) requires, at each payment:
1. **Particulars of the payment**;
2. **Gross emoluments for the pay period**;
3. **The amount of PAYE tax deducted**.

That is the statutory floor. It does **not** expressly prescribe:
- a template, title, logo, employer phone/email, or payslip number;
- itemisation of every allowance or deduction;
- showing NIS, Health Surcharge, employer NIS, YTD totals, bank details, or a remittance note;
- paper versus electronic delivery.

Those are best practice, and the recommended layout in Section 7 includes all of them.

### 3.3 Important scope nuances

- **No PAYE deducted?** Reg. 16(a) is triggered only where tax is deducted. A low earner with zero PAYE falls outside the literal trigger (and reg. 16(b) allows exemptions). **Product policy: still issue a payslip every pay period** — the employee needs the NIS/HS statement and it is the universal norm. Do not make the app condition payslip issuance on PAYE > 0.
- **NIS has no separate payslip rule, but has record and inspection rights.** Reg. 5(1) lists the pay-record particulars (full name, NIS number, salary/wage and period, weekly contribution, total contribution); reg. 5(3) lets the employee inspect their own contribution records during normal working hours.
- **Health Surcharge is not expressly named in reg. 16(a)**, and the Health Surcharge Act Schedule applies regs. 2(3), 17, 22 and 25 (not reg. 16) of the Income Tax (Employment) Regulations to HS. But the employer must deduct HS at payment (HSA s.4(3)) and retain a HS record the employee may examine (HSA s.6); the IRD's TD4 and monthly return cover HS. **Show it on every payslip** as part of a complete statement of deductions.
- **The annual TD4 is a separate document.** The payslip does not replace the TD4 certificate (reg. 12; HSA s.9). IRD requires TD4s by the last day of February; the TD4 header must not be altered. The app should treat payslips and TD4s as distinct exports.
- **No general labour statute prescribes payslips.** T&T has no "Employment Act" of the kind found in some jurisdictions; the reviewed labour statutes (Industrial Relations Act, Minimum Wages Act, Truck Act, Retrenchment and Severance Benefits Act) do not impose a payslip template or itemisation requirement. Contractual pay frequency and payday are governed by the contract/industrial practice, not by a general statutory payslip rule found here.

### 3.4 Inspection and penalty backdrop

- **IRD PAYE:** keep records of employees' earnings and tax deducted and make them available for inspection by the Board. IRD's PAYE page states a penalty for non-compliance of **$15,000 and/or 2 years' imprisonment**.
- **NIS:** employee may inspect their contribution records (reg. 5(3)); employer record offences carry a fine and up to 3 months' imprisonment (reg. 5(2); see Section 4).
- **Health Surcharge:** employee may examine the HS record **once a month, on the employer's premises** (s.6(2)); failure to deduct/deposit carries 25% plus 20% p.a. interest (s.5(2)).

---

## 4. Record-keeping, retention and penalties

| Regime | What must be kept | Retention | Employee access | Key penalty / consequence | Source |
|---|---|---|---|---|---|
| **NIS / NIBTT** | Record at place of business for each employed person/unpaid apprentice: (a) full name; (b) NIS number; (c) salary/wage and period; (d) contribution paid for each week of that period; (e) total contributions paid for that period; available for inspection during normal working hours. | **7 years or until audit by the Board, whichever is later** (reg. 5(1A)). | Employee, unpaid apprentice or their written nominee may inspect their own records during normal working hours (reg. 5(3)). | Contravention of reg. 5(1)/(1A): fine **$5,000** and **3 months' imprisonment** on summary conviction (reg. 5(2)). Keep stamped copies of NI 184/NI 187 as proof (NIBTT guide). | NIS (Contribution) Regs 5, 5(1A), 5(2), 5(3); NIBTT Employer's Guide. |
| **PAYE / IRD** | Record of emoluments paid to each employee and tax deducted/withheld on each payment (reg. 17); produce wages sheets and all related documents/records to the Board on request (reg. 22). Also keep copies of each TD4 certificate, TD4 Summary, IT76 Supplementary/Summary (IRD guidance). | **At least 6 years from the year of income, or 3 years from the date the tax return is filed, whichever is later**; longer if the Board requires in writing (ITA s.116(3)). | No express general employee inspection right in the PAYE regs; the payslip is the employee's statement. | IRD PAYE page: **$15,000 and/or 2 years' imprisonment** for failure to keep records/make them available. Failure to keep records is an offence under ITA s.116(4). | ITA s.116; Employment Regs 17, 22; IRD PAYE page. |
| **Health Surcharge / IRD** | HS record in the prescribed form retained by the employer (s.6(1)); the HSA Schedule applies ITA ss.110–125 (including s.116 record retention) and Employment Regs 17, 22 and 25 mutatis mutandis to HS. | Same as PAYE: **6 years from year of income or 3 years from filing, whichever is later** (ITA s.116(3), applied by Schedule). | Employee (alone or with another person) may examine their HS record **once per month, only on the employer's premises** (s.6). | Failure to deduct or deposit: 25% of the amount plus 20% p.a. interest (s.5(2)); record-keeping offence via ITA s.116(4). | HSA ss.3, 4, 6, 9, Schedule; ITA s.116. |
| **Minimum Wages** | Such records per worker as are necessary to show whether the Minimum Wages Order is being complied with (e.g., hours, rate, overtime, pay); paysheets may be inspected. | **3 years** (unless seized by an authorised officer). | Ministry authorised officers inspect records/paysheets (s.21–22). | Contravention of s.20: Industrial Court; s.24 provides a $15,000 fine for breaches including s.20. | Minimum Wages Act ss.20–22, 24; Minimum Wages Order (LN 390/2023). |
| **Annual TD4 / HS certificate** | TD4 certificate to employee (and copy to IRD) with name/address, identifying number, total emoluments, total deductions, total PAYE, commencement date; HS certificate with name/address, total emoluments, total HS, start/cease dates. Keep copies. | Due **on or before the last day of February** following the year (IRD annual return due last working day of February). | Copy to employee; copies to IRD. | Non-compliance with reg. 12 / HSA s.9; IRD enforcement. | Employment Regs 12, 13; HSA s.9; IRD PAYE Annual Return page. |
| **NIS Termination Certificate** | Certificate on termination showing total insurable earnings for the contribution year, total contributions deducted, total contributions paid to NIBTT, number of contribution weeks; copy to NIBTT same day. | Issue **within 30 days of termination**. | Given to employee; copy to NIBTT. | NIBTT guide: fine **$4,000** and **6 months' imprisonment** for failure to issue/forward. | NIBTT Employer's Guide, "Termination of Employment". |

**Practical retention policy for the app:** keep payslips, payroll registers, TD1/TD4 copies, NI 184/187 copies, remittance receipts and backup exports for **at least 7 years after the end of the tax year** (the longest of the statutory periods; NIS 7 years or until audit, whichever is later). Archive in a tamper-evident, immutable snapshot (see Track 11). Note: IRD's e-Tax FAQ says "at least four years"; that is inconsistent with ITA s.116(3)'s six-year rule and should not be followed. Use the statute.

---

## 5. Remittance and annual deadlines (what the payslip data feeds)

| Obligation | Deadline | Source |
|---|---|---|
| Register as NIS employer (NI 1) | Within **14 days** of hiring first employee | NIBTT Employer's Guide |
| Register for PAYE with IRD | Within **30 days** of commencing trade/business (and before employing staff) | Employment Regs reg. 3; Ministry of Finance / IRD |
| Deduct PAYE | At each payment of emoluments | Employment Regs reg. 4; IRD |
| Remit PAYE to IRD | **On or before the 15th** of the month next after the month of payment | Employment Regs reg. 9; IRD PAYE page |
| Remit Health Surcharge | **On or before the 15th** of the month following the month of deduction | HSA s.4(4) |
| PAYE / Health Surcharge Monthly Return | With the remittance, by the **15th** of the following month | IRD PAYE page; Employment Regs reg. 10 |
| NIS contributions | **Due on or before the last day of the month**; grace to the **15th of the following month**; 25% penalty from the 16th; 15% p.a. interest from the 16th of the second month | NIBTT "Contributions" and "Penalties and Interest" pages; NIBTT Employer's Guide |
| NI 184 + NI 187 contribution data | Submit with payment; data due by last day of the month, **no later than the 15th of the following month**; $1,000 penalty + $20/day for late data; up to $1,000 for inaccurate/incomplete | NIBTT NI 184 form; NIBTT guide; NIBTT penalties page |
| Issue TD4 certificates to employees | **On or before the last day of February** following the year | Employment Regs reg. 12; IRD PAYE page |
| Furnish TD4 copies and TD4 Summary / PAYE Annual Return to IRD | **By the last day of February** (IRD: last working day) | Employment Regs reg. 12; IRD PAYE Annual Return page |
| Health Surcharge annual certificate (s.9) | **On or before the last day of February** | HSA s.9 |
| IRD cessation certificate (employee leaves) | **Not later than the day of the last payment**; give to employee and send two copies to IRD the same day | Employment Regs reg. 13 |
| NIS Termination Certificate | Within **30 days** of termination; copy to NIBTT same day | NIBTT Employer's Guide |

**Remittance note wording for the payslip (optional; see Section 6.10):**
- PAYE + HS: "PAYE & Health Surcharge for {month} are due to IRD by **15 {next month}**."
- NIS: "NIS for {month} is due **{last day of month}**; penalty-free grace to **15 {next month}**."
- Avoid the misleading shorthand "all statutory remittances due on the 15th" if the note is meant as a legal statement; use the two-line version above.

---

## 6. Field-by-field specification

**Status legend:**
- **L** = legally required content under reg. 16(a) for PAYE-deducting employers.
- **L†** = not in reg. 16(a) itself, but required/directly supported by another statutory record/inspection rule and therefore treated as core.
- **R** = strongly recommended best practice (not expressly mandated).
- **C** = conditional: show only when applicable.
- **O** = optional.
- **I** = internal/derived only — store or compute it, **never print it on the employee payslip**.

> Reminder: the only express statutory payslip content is **gross emoluments for the pay period + PAYE deducted + particulars of payment**. Everything marked R/O is design choice or derived from NIS/HS record rules.

### 6.1 Employer fields (header)

| Field | Key | Status | Label / handling | Why / source |
|---|---|---|---|---|
| Legal name | `legalName` | **R** (core identity) | Bold, top of payslip. Registered company name, or sole proprietor's legal name. | NI 184 uses "Employer's Trade Name"; NIS Form N.I. 1 asks "Name of Business or Company"; Employment Regs reg. 3(1)(a) requires employer name and address on IRD registration. |
| Trading name | `tradingName` | **C** | Show as "t/a {tradingName}" under legal name when different. | NI 184 "Employer's Trade Name"; NIS registration; reg. 3(1)(c) (trade/business name). |
| Business address | `address` | **R** | Registered/business address incl. "Trinidad & Tobago". Multi-line. | Employer registration under reg. 3; NI 184 "ADDRESS"; TD4. |
| Phone | `phone` | **R** | "(868) 555-0100" | NI 184/187 both ask for Telephone No.; employee query route. |
| Email | `email` | **O** | Payroll/HR contact email. | Best practice; not on NI 184/187. |
| Logo | `logoDataUrl` / file ref | **O** | Top-left, max height ~18 mm; raster/PNG/JPEG/WebP; rasterise or sanitize SVG (Track 14). | No legal requirement; brand/professionalism. |
| BIR File Number | `birFileNumber` | **R** | e.g. "BIR File No.: XXXXXXXXXX". Show on payslip header. | IRD requires BIR number on returns/statements and correspondence; employer must be identifiable on TD4/PAYE annual return. Not expressly a payslip field. |
| PAYE Account Number | `payeAccountNumber` | **R** | e.g. "PAYE A/C No.: PYE-XXXXXX". **Distinct from BIR File No.** | IRD: PAYE Account No. is a separate number, prefixed by letters "PYE", used to remit PAYE & Health Surcharge. Keep separately in settings. |
| NIS Employer Registration Number | `nisEmployerRegistrationNumber` | **R** | e.g. "NIS Employer Reg. No.: XXXXXX". **Distinct from IRD numbers.** | NI 184/187 "Employer's Registration Number"; used as payee account number for online NIS payments. |
| NIS Service Centre Code | `nisServiceCentreCode` | **I** | Only needed on NI 184; do not print on payslip. | NI 184 header. |
| Payslip reference | `payslipNumber` | **R** | e.g. "PS-2026-01-014". Unique per employee per pay period. | Audit/reissue control; not statutory. |
| Currency | `currency` | **R** | Always display "TT$" / "TTD". | Avoids ambiguity with other dollar currencies. |

**Key distinction to build into the data model:** three independent employer identifiers — `birFileNumber`, `payeAccountNumber`, `nisEmployerRegistrationNumber`. Do not validate them as one field, and do not label the PAYE number as "BIR No." on the payslip.

### 6.2 Employee fields (employee block)

| Field | Key | Status | Label / handling | Why / source |
|---|---|---|---|---|
| Full legal name | `legalName` (first + last, or full) | **L** (identity) | Bold; match ID/TD1/TD4. Optional `preferredName` in parentheses? Prefer legal name for statutory consistency. | NIS record requires full name (reg. 5(1)(a)); TD4 name/address. |
| Employee ID | `employeeNumber` | **R** | Employer-assigned staff number. | Reg. 12(1)(b) TD4 includes "any number used to identify the employee". |
| Job title | `jobTitle` | **R** | e.g. "Accounts Clerk". | Best practice/HR clarity; not statutory on payslip. |
| Department | `department` | **O** | e.g. "Finance". | Best practice; useful for larger employers. |
| NIS Number | `nisNumber` | **L†** (core) | Show as printed; monospace. | NIS pay record reg. 5(1)(b) requires NIS number; NI 184 warns it is an offence not to show the correct NIS number. |
| BIR Number / TIN | `birFileNumber` | **L†** (core) | Label "BIR No." or "BIR No. / TIN". | Every employee MUST have a BIR Number (IRD Small Business page); TD4 identifying number; IRD PAYE page requires employees to give BIR file number to employer. TIN = BIR number. |
| Pay frequency | `payFrequency` | **R** (core context) | Monthly / fortnightly / weekly. | Needed to read the payslip correctly; IRD describes deductions each payment weekly/fortnightly/monthly. |
| Start date | `startDate` | **R** | e.g. "03 Mar 2023". | TD4 reg. 12(1)(g) requires commencement date if joined during the year; NIS/HS annual certificate s.9 if employment commenced during year. Important for YTD context. |
| Bank name | `bankName` | **O** | Only with employee consent; e.g. "Republic Bank". | Payment transparency; privacy. |
| Bank account last 4 | `bankAccountLast4` | **O** | Mask: "a/c ****4821". **Never print full account number.** | Privacy/minimisation; not statutory. |
| Payment method | `paymentMethod` | **R** | "Bank transfer", "Cheque", "Cash", "Other". | Explains how net pay was paid; for cash, see acknowledgement note. |
| Date of birth | `dateOfBirth` | **I** | Used to determine NIS Class Z eligibility and HS age exemption; **do not print**. | NIS/HS age rules (Track 1/3); DOB on NIS record/registration. |
| Home address | `address` | **I** | Needed for TD4 certificate; **not normally printed on payslip**. | Employment Regs reg. 12(1)(a); HSA s.9(a). |
| TD1 / tax declaration | `td1` (internal) | **I** | Used by PAYE engine; do not print tax credits/declaration details on payslip. | PAYE engine; employee privacy. |

**Privacy note:** a payslip is personal data. Print only what the employee needs to verify pay; keep DOB, address, TD1 elections and full bank account off the printed page. Use last-4 masking. If the payslip is emailed, attach a password-protected PDF or deliver through a secure portal.

### 6.3 Pay period fields

| Field | Key | Status | Label / handling | Why / source |
|---|---|---|---|---|
| Period month/year label | `period.label` | **R** | "January 2026" (or "Week 5 2026"). | Human-readable period. |
| Period start | `period.startDate` | **L** (part of "particulars") | e.g. 01 Jan 2026. | TD4/NI 184/NI 187 all identify a contribution/pay period. |
| Period end | `period.endDate` | **L** (part of "particulars") | e.g. 31 Jan 2026. | Same. |
| Pay date | `period.payDate` | **R** (core) | e.g. 30 Jan 2026. | Payslip is given "when payment is made" (reg. 16(a)); payment date clarifies which month's deductions. |
| Pay frequency | `period.frequency` | **R** | Monthly / fortnightly / weekly. | IRD deductions are weekly/fortnightly/monthly. |
| Number of contribution weeks | `period.contributionWeeks` (per employee `weeks`) | **R** | "Contribution weeks: 4 (Mondays in January 2026)". For mid-month joiners/leavers use the employee's actual weeks paid. | NIS reg. 3(2): number of weeks in a month = number of Mondays. NIBTT guide confirms. |
| Monday dates list | `period.mondayDates` | **R** | e.g. "Mondays: 5, 12, 19, 26 Jan 2026" or "Mondays: 2, 9, 16, 23, 30 Mar 2026". | Derived from reg. 3(2); gives transparency and lets employees verify 4 vs 5-week months. |
| Tax year | `period.taxYear` | **I** (derived) | Calendar year of the income year; display in YTD heading. | T&T income year is the calendar year; TD4 covers calendar year. |

**Examples to use in UI/tests:** February 2026 has **4** Mondays (2, 9, 16, 23); March 2026 has **5** (2, 9, 16, 23, 30); November 2026 has **5** (2, 9, 16, 23, 30). If an employee joins on 16 March, only the Mondays from 16 March onward count as weeks paid for that employee (Track 2 governs the exact pro-ration).

### 6.4 Earnings section (itemised)

| Field | Key | Status | Label / handling | Why / source |
|---|---|---|---|---|
| Basic salary / wages | `earningsLine` category `basic` | **L** (part of gross) | "Basic Salary" or "Basic Wages"; for hourly: show hours × rate. | Gross emoluments (reg. 16). Minimum Wages Order compliance for hourly staff. |
| Overtime | category `overtime` | **C** | Show hours, rate and multiplier if available; else amount. | Overtime is NIS earnings (NIBTT guide); Minimum Wages Order overtime terms. |
| Allowances (each itemised) | category `allowance` | **C** | One row per allowance: e.g. "Acting Allowance", "Housing Allowance", "Travelling Allowance", "Shift Allowance". | NIBTT list of earnings includes acting, housing, cost of living, commission, production/efficiency bonus, danger/dirt money, standby, dependants. Use Track 6 taxability flags. |
| Bonus / commission | category `bonus` / `commission` | **C** | Separate row. | NIS earnings; PAYE emoluments (bonus, commission). |
| Arrears / retroactive pay | category `arrears` | **C** | Separate row; note period if practical. | NIBTT guide: retroactive increases adjust in week/month paid. |
| Other earnings | category `other` | **C** | Named clearly; never a mystery "other" lump. | Completeness. |
| **Gross Emoluments** | `totals.grossEmoluments` | **L** | Bold subtotal: "Gross Emoluments (this period)". | Reg. 16(a) expressly requires gross emoluments for the pay period. |

Notes:
- For **final pay** (termination), add separate lines: accrued vacation pay, notice pay, severance, gratuity (C). Severance is not NIS "earnings" per NIBTT guide; tax treatment per Track 6. Show the termination date and use the final-payslip variant.
- Earnings should be itemised so the employee can trace gross pay; "gross" alone meets the literal rule but not best practice.

### 6.5 Statutory deductions (employee)

| Field | Key | Status | Label / handling | Why / source |
|---|---|---|---|---|
| NIS employee contribution | `statutory.nis` | **R** (core) | "NIS Contribution — Employee"; show basis line: "Class {I–XVI} · {n} weeks × TT${weekly rate}" (or "Class Z — employee $0.00" / "Exempt"). | NIS reg. 5 records weekly contribution + total; NI 184 records class/weeks; employee inspection right reg. 5(3). |
| Health Surcharge | `statutory.healthSurcharge` | **R** (core) | "Health Surcharge"; basis line: "Higher rate $8.25/wk × {n} weeks" or "Lower rate $4.80/wk × {n} weeks"; or "Exempt — under 16 / age 60+". | HSA s.4(3) deduction; s.6 employee may examine HS record; rates s.3(4). Employee-only. |
| PAYE Income Tax | `statutory.paye` | **L** | "PAYE Income Tax" (or "Income Tax (PAYE) — TD1 applied"). | Reg. 16(a) expressly requires amount of tax deducted; reg. 4. |
| Total statutory deductions | `totals.totalStatutoryDeductions` | **R** | Subtotal row. | Clarity; reconciles net pay. |

All three lines should **always appear**, even when `$0.00` (e.g., zero PAYE, HS exemption, Class Z), so the employee sees that the deduction was considered and why. For HS exemption and Class Z, show a short reason.

### 6.6 Voluntary / other deductions

| Field | Key | Status | Label / handling | Why / source |
|---|---|---|---|---|
| Other deductions (itemised) | `deductions[]` category `voluntary`/`other` | **C/R** | One row each: e.g. "Credit Union Savings", "Credit Union Loan", "Union Dues", "Medical Insurance", "Staff Loan Repayment", "Salary Advance", "Pension Contribution", "Other". | No statutory form, but transparency and authority. Deductions from wages need lawful authority (statute, court/agency-shop order, contract/consent); Truck Act Chap. 88:07; IRA agency-shop orders. |
| Total other deductions | `totals.totalOtherDeductions` | **R** | Subtotal. | Clarity. |

- Keep the **authority for each voluntary deduction on file** (signed consent/authorisation, court order, union agency-shop order, loan agreement). The payslip itself needs only the label and amount; the internal `authorityRef` should never be printed.
- Do not label NIS as "pre-tax" or "post-tax" on the payslip; it is a statutory deduction, and its PAYE relief (70% rule) is handled in the PAYE computation (Tracks 4–5). If a deduction is a genuine pre-tax payroll deduction, label it clearly and keep it in a separate subsection — otherwise put it under "Other deductions (after tax)".

### 6.7 Net pay

| Field | Key | Status | Label / handling | Why / source |
|---|---|---|---|---|
| Net pay | `totals.netPay` | **L†** (the payment particulars) | **Largest type on page**, e.g. "NET PAY — TT$ 2,345.67". Right-aligned / boxed. | Reg. 16(a) "particulars of the payment"; employees need net figure. |
| Net pay formula | derived | **R** | Small caption: "Gross Emoluments − Total Deductions". | Transparency. |
| Payment method + bank last-4 + pay date | `payment.*` | **R** | e.g. "Paid 30 Jan 2026 by bank transfer to Republic Bank a/c ****4821". | Confirms payment; privacy-safe. |
| Net pay in words | optional | **O** | Optional; "Two thousand three hundred forty-five dollars and sixty-seven cents". | Nice-to-have; not statutory. |
| Employee acknowledgement (cash) | `payment.cashAcknowledged` | **C** | Optional signature line for cash-paid employees: "Received by: ____ Date: ____". | IRD Small Business guidance: where salary is paid in cash, employees should certify in a salary record book or pay sheet that they received the emoluments. |

### 6.8 Employer statutory contributions (separate panel)

| Field | Key | Status | Label / handling | Why / source |
|---|---|---|---|---|
| NIS employer contribution | `statutory.nis.employerAmount` | **R** | "NIS Employer Contribution — Class {X} · {n} weeks × TT${weekly rate}". | Employer share; NIBTT guide; NI 184 total contributions. |
| Class Z employer contribution | `statutory.nis` when class = Z | **C** | "NIS Employer — Class Z (employment injury only) · {n} weeks × TT${Class Z rate}"; employee NIS shows $0.00. | NIBTT guide: Class Z for under 16, 60–64 retired and returned to work, 65+; employer-only. |
| Total employer statutory contributions | `totals.employerTotalStatutory` | **R** | Subtotal. | Employer cost transparency. |
| Prominent label | — | **R** | Heading: **"Employer Contributions — For Information Only. Not deducted from your pay."** Panel visually separated (grey background / dashed border / lock icon). | Prevents the classic payslip confusion where employer NIS is mistaken for an employee deduction. |
| Employer cost (optional) | derived | **O** | "Total employer cost: Gross + Employer NIS". | Optional; label very clearly. |

There is **no employer Health Surcharge**. Do not show a matching HS employer line.

### 6.9 Year-to-date (YTD) summary

| YTD row | Key | Status | Notes |
|---|---|---|---|
| Gross Emoluments | `ytd.grossEmoluments` | **R** (core) | Calendar-year total up to and including this pay period. |
| NIS Employee | `ytd.nisEmployee` | **R** (core) | Total employee NIS deducted YTD. |
| Health Surcharge | `ytd.healthSurcharge` | **R** (core) | Total HS deducted YTD. |
| PAYE Income Tax | `ytd.paye` | **R** (core) | Total PAYE deducted YTD. |
| Net Pay | `ytd.netPay` | **R** | Total net pay paid YTD. |
| Other deductions | `ytd.otherDeductions` | **O** | Optional extra row if room. |
| Employer NIS YTD | `ytd.employerNis` | **O** | Optional; if shown, keep in the employer panel style. |
| Heading | `ytd.taxYear`, from/to | **R** | "Year to date: 01 Jan 2026 – 31 Jan 2026 (2026 tax year)". |

Why YTD matters: the TD4 annual certificate (reg. 12) reports total emoluments, total deductions and total PAYE for the calendar year; the IRD's TD1 guidance asks employees with multiple income sources to attach a recent payslip (not older than 3 months) showing **year-to-date Salary, NIS and PAYE figures**. YTD figures must be **inclusive of the current period**, stored as a snapshot on each payslip (never recomputed later from mutable data), and reset on 1 January. YTD for a new employee starts at their start date. The "this period" column can mirror the current-period figures for easy comparison.

### 6.10 Footer, notes and internal metadata

| Item | Key | Status | Notes |
|---|---|---|---|
| Optional payroll remittance note | `remittanceNote` | **O** | Off by default for employee copies; intended for employer/internal copy or small-business owner's file copy. Example: "PAYE & Health Surcharge for January 2026 — due to IRD by 15 February 2026. NIS for January 2026 — due 31 January 2026 (penalty-free grace to 15 February 2026)." |
| TD4 reminder | `td4Note` | **O** | e.g. "Your TD4 certificate for 2026 will be issued on or before 28 February 2027." |
| Confidentiality / issue line | `footer` | **R** | "Private and confidential — issued to {employee full name}." |
| Page numbering | `page` / `pageCount` | **R** | "Page 1 of 1"; if multi-page, repeat employer name, employee name, period and page x of y on every page. |
| Generated timestamp | `generatedAt` | **I/R** | "Generated 28 Jan 2026 14:05" optional in tiny footer; internal timestamp always stored. |
| Rate table/version snapshot | `ratesSnapshot.*` | **I** (must store) | NIS table version, HS rate version, PAYE parameters version. Not printed; essential for historical reproducibility. |
| Disclaimer / source note | `disclaimer` | **O** | E.g., "Prepared using published NIBTT and IRD rates; employer remains responsible for statutory remittances and filings." If shown, keep tiny in footer; do not present the payslip as an official IRD/NIBTT form. |
| Final-pay marker | `finalPay` | **C** | "FINAL PAYSLIP — employment ended {date}" and termination date. |

### 6.11 Coverage matrix vs. the research brief

| Brief item | Covered? | Status |
|---|---|---|
| Employer: legal name, trading name, address, phone, email, logo | Yes | R/O (6.1) |
| Employer: BIR File Number, PAYE Account Number, NIS Employer Registration Number | Yes | R; PAYE distinct from BIR verified |
| Employee: full name, employee ID, job title, department, NIS Number, BIR Number/TIN, pay frequency, bank name/last-4, start date | Yes | L/R/O (6.2) |
| Pay period: month/year, start–end, pay date, contribution weeks (Mondays) + Monday dates list | Yes | R, derived from reg. 3(2) |
| Earnings (itemised), statutory deductions (NIS Employee, Health Surcharge, PAYE), voluntary/other deductions, net pay prominent | Yes | (6.4–6.7) |
| Employer statutory contributions (NIS Employer / Class Z), clearly separated | Yes | (6.8) |
| YTD summary (Gross, NIS Employee, HS, PAYE, Net Pay) | Yes | (6.9) |
| Optional remittance note (NIBTT & IRD deadlines) | Yes | (6.10, Section 5) |

---

## 7. Recommended payslip layout and order

### 7.1 Visual order (top → bottom)

1. **Header band** — logo + employer legal name + trading name + address + phone/email; right side: "PAYSLIP", period label, pay date, payslip ref; thin identifier line: PAYE A/C No., BIR File No., NIS Employer Reg. No.
2. **Employee block** — name, employee ID, job title, department, NIS No., BIR No., pay frequency, start date, payment method/bank last-4.
3. **Pay period strip** — period start–end, pay date, contribution weeks and Monday dates; short explanatory caption: "NIS and Health Surcharge are calculated on the Mondays in the period."
4. **Earnings & Deductions** — two columns on A4 portrait:
   - Left: Earnings (itemised) → **Gross Emoluments**.
   - Right: Deductions (Statutory first: NIS Employee, Health Surcharge, PAYE; then Other deductions itemised) → **Total Deductions**.
5. **Net Pay banner** — full-width, high contrast; "NET PAY TT$ X,XXX.XX"; payment line.
6. **Employer statutory contributions panel** — visually distinct, clearly labelled "not deducted from your pay"; NIS Employer / Class Z; total.
7. **YTD summary** — compact table (This Period | Year to Date) for Gross, NIS Employee, HS, PAYE, Net Pay.
8. **Footer** — optional remittance note (internal/owner copy), optional TD4 note, confidentiality line, page numbering.

This order matches money flow (what was earned → what was deducted → what was paid), keeps statutory deductions grouped, and makes it impossible to mistake employer NIS for an employee deduction.

### 7.2 Wireframe (A4 portrait, single page target)

```text
[ HEADER ]
  Left:  [LOGO]  ACME TRADING LTD  t/a Acme Hardware
                 12 Main Street, Port of Spain, Trinidad & Tobago
                 Tel: (868) 555-0100 · payroll@acme.tt
  Right: PAYSLIP · January 2026 · Ref: PS-2026-01-014
  IDs:   PAYE A/C: PYE-XXXXXX · BIR File: XXXXXXXXXX · NIS Employer Reg. No.: XXXXXX
──────────────────────────────────────────────────────────────────────────────
[ EMPLOYEE ]
  Jane A. Doe · Employee ID: EMP-014 · Accounts Clerk · Finance
  NIS No.: XXXXXXXXX · BIR No.: XXXXXXXXXX · Pay frequency: Monthly
  Start date: 03 Mar 2023 · Paid by bank transfer · Republic Bank · a/c ****4821
──────────────────────────────────────────────────────────────────────────────
[ PAY PERIOD ]
  01–31 Jan 2026 · Pay date: 30 Jan 2026
  Contribution weeks: 4 Mondays (5, 12, 19, 26 Jan 2026)
──────────────────────────────────────────────────────────────────────────────
[ EARNINGS ]                                  | [ DEDUCTIONS ]
  Basic Salary                       2,500.00 | STATUTORY
  Overtime (4 hrs × TT$25.00 × 1.5)    150.00 |   NIS Employee (Class X, 4 wks)   XXX.XX
  Acting Allowance                     200.00 |   Health Surcharge (4 wks)         XX.XX
                                              |   PAYE Income Tax                  XXX.XX
                                              |   Total Statutory                   XXX.XX
                                              | OTHER
                                              |   Credit Union Savings               XX.XX
                                              |   Union Dues                         XX.XX
                                              |   Total Other                        XX.XX
  GROSS EMOLUMENTS                   2,850.00 | TOTAL DEDUCTIONS                   XXX.XX
──────────────────────────────────────────────────────────────────────────────
[ NET PAY ]  TT$ 2,345.67
  Paid 30 Jan 2026 by bank transfer to Republic Bank a/c ****4821
──────────────────────────────────────────────────────────────────────────────
[ EMPLOYER STATUTORY CONTRIBUTIONS — FOR INFORMATION ONLY ]
  NIS Employer (Class X, 4 wks): TT$ XXX.XX
  Total employer contributions: TT$ XXX.XX   (not deducted from your pay)
──────────────────────────────────────────────────────────────────────────────
[ YEAR TO DATE ] 01 Jan 2026 – 31 Jan 2026        This Period    Year to Date
  Gross Emoluments                                    2,850.00       2,850.00
  NIS Employee                                          XXX.XX         XXX.XX
  Health Surcharge                                       XX.XX          XX.XX
  PAYE Income Tax                                        XXX.XX         XXX.XX
  Net Pay                                             2,345.67       2,345.67
──────────────────────────────────────────────────────────────────────────────
[ OPTIONAL — employer/internal copy ] Remittance note: PAYE & Health
  Surcharge for January 2026 due to IRD by 15 Feb 2026. NIS for January
  2026 due 31 Jan 2026; penalty-free grace to 15 Feb 2026.
Private and confidential — issued to Jane A. Doe · Page 1 of 1
```

*(The illustration uses placeholder amounts; actual NIS/HS/PAYE figures come from the calculation engine in Tracks 1–7 and 9.)*

### 7.3 Layout and typography rules

- **Paper/format:** A4 portrait primary; US Letter also supported. Single page is the goal; paginate gracefully when there are >8 earnings/deduction lines. On page 2+, repeat employer name, employee name, period and "Page X of Y", and repeat table headers.
- **Currency:** `TT$ 1,234.56` (or `$1,234.56` with "TTD" in header). Thousands separators, 2 decimals always. Right-align all amounts, use tabular figures; keep decimal points aligned. Use parentheses or minus sign for negatives; never rely on red alone.
- **Hierarchy:** Employer/employee 9–10 pt; section headings 9 pt uppercase, letterspaced; line items 9–10 pt; **Gross and Total Deductions bold**; **Net Pay largest (18–22 pt)** in a tinted banner.
- **Two-column balance:** Left earnings / right deductions. Within deductions, a sub-header "Statutory" and a divider before "Other". If voluntary deductions are numerous, stack full-width below the two columns instead.
- **Employer contributions:** shaded panel or dashed rule, lock/info icon, heading includes "For information only — not deducted from your pay". Never place employer NIS inside the Deductions column or subtract it from net pay.
- **Exemptions/Class Z:** show `$0.00` plus a short reason tag: "Class Z — employer pays only" or "Exempt (age 60+)". Do not silently hide the line.
- **Zero lines:** always show NIS, Health Surcharge and PAYE lines, even if zero; hide optional earnings/deduction headings when empty.
- **Line labels:** plain language, title case, stable names; include basis in muted small text for statutory lines (class/tier + weeks) and for hourly/overtime lines (hours × rate). No payroll codes as the only label.
- **Colour/accessibility:** dark navy/charcoal on white; one accent colour for net pay and headers; contrast ≥ 4.5:1; test in grayscale print. Logo monochrome-safe; max height 18 mm; do not let it crowd the header.
- **File naming (PDF export):** `Payslip_{YYYY-MM}_{employeeNumber}_{Surname}.pdf`, e.g. `Payslip_2026-01_EMP-014_Doe.pdf`; PDF title metadata "Payslip — {Employee} — {Month Year}".
- **Versioning:** issued payslips immutable. Corrections = void + reissue with new payslipNumber and a "Reissue of PS-..." note (internal trace; optional visible).
- **Electronic delivery:** PDF is the primary format; `mailto:` workflow hands the PDF to the employer to attach (Track 13). Keep a delivery log (date/method/recipient email) for records.

---

## 8. Recommended data model (TypeScript-ish)

> Amounts are always integer **cents** (`Cents`) to avoid float drift (Track 14). Dates are `YYYY-MM-DD`. The snapshot interfaces are what gets saved on an issued payslip so later rate/employee/company edits never mutate history (Track 11). Payroll calculation parameters (NIS table, HS rates, PAYE bands) are owned by Tracks 1, 3, 4 and 5; this model only carries the printed/snapshot fields.

```ts
export type ISODate = string;          // 'YYYY-MM-DD' (local Trinidad date, no time)
export type Cents = number;            // integer minor units: 123456 = TT$1,234.56
export type CurrencyCode = 'TTD';

export type PayFrequency = 'monthly' | 'weekly' | 'fortnightly' | 'other';

export type NisClass =
  | 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI' | 'VII' | 'VIII'
  | 'IX' | 'X' | 'XI' | 'XII' | 'XIII' | 'XIV' | 'XV' | 'XVI';

/** 'contributing' = Classes I–XVI; 'class_z' = employer-only employment injury; 'exempt' = no NIS. */
export type NisStatus = 'contributing' | 'class_z' | 'exempt';

export type HealthSurchargeStatus =
  | 'standard'        // weekly rate applied (higher or lower tier)
  | 'exempt_age'      // under 16 or 60+
  | 'exempt_other';   // any other exemption reason, if applicable

export type HealthSurchargeTier = 'higher_8_25' | 'lower_4_80'; // verify amounts in Track 3

// ─────────────────────────────────────────────────────────────────────────────
// Employer master (settings) + snapshot printed in the payslip header
// ─────────────────────────────────────────────────────────────────────────────

export interface EmployerAddress {
  line1: string;
  line2?: string;
  city?: string;
  region?: string;
  country: string;        // default 'Trinidad & Tobago'
}

export interface CompanyProfile {
  id: string;                         // singleton profile id
  legalName: string;                  // registered name / sole proprietor's legal name
  tradingName?: string;               // 't/a ...' when different
  address: EmployerAddress;
  phone?: string;
  email?: string;
  logoDataUrl?: string;               // compressed PNG/JPEG/WebP; rasterise/sanitise SVG
  currency: CurrencyCode;             // 'TTD'

  // Three DIFFERENT identifiers — do not merge:
  birFileNumber?: string;             // employer BIR File No. (e.g. 10 digits)
  payeAccountNumber?: string;         // PAYE Account No., usually 'PYE' prefix — distinct from BIR
  nisEmployerRegistrationNumber?: string; // NIBTT Employer Registration Number
  nisServiceCentreCode?: string;      // internal only: NI 184 header, never print on payslip

  defaultPayFrequency: PayFrequency;
  payslips: {
    showRemittanceNoteDefault: boolean; // default false on employee copies
    footerNote?: string;
  };
}

// Fields frozen into each payslip (so a later profile edit does not change history)
export interface PayslipCompanyBlock {
  legalName: string;
  tradingName?: string;
  address: EmployerAddress;
  phone?: string;
  email?: string;
  logoDataUrl?: string;
  birFileNumber?: string;
  payeAccountNumber?: string;
  nisEmployerRegistrationNumber?: string;
  currency: CurrencyCode;
}

// ─────────────────────────────────────────────────────────────────────────────
// Employee master (with internal-only fields marked) + payslip employee block
// ─────────────────────────────────────────────────────────────────────────────

export interface Employee {
  id: string;
  employeeNumber?: string;            // printed as 'Employee ID'
  legalFirstName: string;
  legalSurname: string;
  preferredName?: string;

  jobTitle?: string;
  department?: string;

  nisNumber: string;                 // NIS no. as printed; required for pay records
  birFileNumber: string;             // BIR File No. / TIN; all employees must have one

  payFrequency: PayFrequency;
  startDate: ISODate;
  endDate?: ISODate;                 // for final pay / YTD boundaries

  // Internal only — not printed on the payslip:
  dateOfBirth: ISODate;              // drives Class Z and HS age exemption
  address: EmployerAddress;          // needed for TD4 / HS annual certificate
  td1?: {
    onFile: boolean;
    effectiveDate?: ISODate;
    // tax credit / allowance elections are payroll-engine inputs, not payslip text
  };

  // Payment details (optional on payslip; store consent):
  paymentMethod?: 'bank_transfer' | 'cheque' | 'cash' | 'other';
  bankName?: string;
  bankAccountLast4?: string;         // last 4 only; never store/print full account on payslip
}

export interface PayslipEmployeeBlock {
  fullName: string;                  // legal name (first + surname)
  employeeNumber?: string;
  jobTitle?: string;
  department?: string;
  nisNumber: string;
  birFileNumber: string;
  payFrequency: PayFrequency;
  startDate?: ISODate;
  bankName?: string;
  bankAccountLast4?: string;
  paymentMethod?: 'bank_transfer' | 'cheque' | 'cash' | 'other';
}

// ─────────────────────────────────────────────────────────────────────────────
// Pay period (Mondays rule)
// ─────────────────────────────────────────────────────────────────────────────

export interface PayPeriod {
  taxYear: number;                   // calendar year (1 Jan – 31 Dec)
  label: string;                     // 'January 2026' or 'Week 5 2026'
  startDate: ISODate;
  endDate: ISODate;
  payDate: ISODate;
  frequency: PayFrequency;

  /** All Mondays within [startDate, endDate], ascending. Derived by calendar rule. */
  mondayDates: ISODate[];
  /** Period-level contribution week count = mondayDates.length. Per-employee weeks may be lower. */
  contributionWeeks: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Lines
// ─────────────────────────────────────────────────────────────────────────────

export type EarningCategory =
  | 'basic' | 'overtime' | 'allowance' | 'bonus' | 'commission'
  | 'arrears' | 'vacation' | 'notice' | 'severance' | 'gratuity' | 'other';

export interface EarningsLine {
  id: string;
  label: string;                     // printed label, e.g. 'Acting Allowance'
  category: EarningCategory;
  amount: Cents;                     // rounded line amount
  // Optional basis display for hourly/paid-by-quantity lines:
  hours?: number;
  rate?: Cents;                      // hourly rate in cents
  multiplier?: number;               // e.g. 1.5 overtime

  // Internal payroll-engine flags (not printed; Track 6):
  taxable?: boolean;                 // included in PAYE emoluments
  insurable?: boolean;               // included in NIS earnings
  hsIncluded?: boolean;              // included in Health Surcharge emoluments

  note?: string;
}

export type StatutoryCode = 'nis_employee' | 'health_surcharge' | 'paye';

export interface DeductionLine {
  id: string;
  label: string;                     // printed label
  category: 'statutory' | 'voluntary' | 'other';
  amount: Cents;
  statutoryCode?: StatutoryCode;     // required when category === 'statutory'
  basisText?: string;                // printed muted basis, e.g. 'Class X · 4 weeks × TT$xx.xx'
  authorityRef?: string;             // INTERNAL only: consent/order/loan ref; never print
  preTax?: boolean;                  // internal only; if true, show under a clear pre-tax heading
  note?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Statutory breakdown (printed basis + frozen rates)
// ─────────────────────────────────────────────────────────────────────────────

export interface NisBreakdown {
  status: NisStatus;
  earningsClass?: NisClass;          // I–XVI for contributing; undefined for class_z/exempt
  weeks: number;                     // per-employee contribution weeks paid in this period
  weeklyEmployeeRate: Cents;         // 0 for class_z/exempt
  weeklyEmployerRate: Cents;         // employer share per week; Class Z rate when status='class_z'
  employeeAmount: Cents;             // = weeklyEmployeeRate × weeks (0 for class_z/exempt)
  employerAmount: Cents;             // = weeklyEmployerRate × weeks
  classificationReason?: string;     // e.g. 'Class Z: attained age 65', 'Class Z: age 60–64 retired and returned'
}

export interface HealthSurchargeBreakdown {
  status: HealthSurchargeStatus;
  tier?: HealthSurchargeTier;        // when status='standard'
  weeklyRate?: Cents;                // 825 or 480 (cents)
  weeks: number;                     // usually equals NIS weeks (same Monday count; Track 3)
  amount: Cents;                     // employee deduction; 0 when exempt
  exemptionReason?: string;          // printed tag, e.g. 'Exempt — under 16', 'Exempt — age 60+'
}

export interface PayeBreakdown {
  taxDeducted: Cents;                // the reg. 16 amount
  // Internal engine inputs / audit trail only — not printed:
  taxableEmoluments?: Cents;
  chargeableIncome?: Cents;
  ytdChargeableIncome?: Cents;
  method?: 'annualised' | 'cumulative' | 'ird_table' | 'custom';
}

export interface StatutoryBreakdown {
  nis: NisBreakdown;
  healthSurcharge: HealthSurchargeBreakdown;
  paye: PayeBreakdown;
}

// ─────────────────────────────────────────────────────────────────────────────
// YTD summary (calendar year, inclusive of this period; frozen on the payslip)
// ─────────────────────────────────────────────────────────────────────────────

export interface YtdSummary {
  taxYear: number;
  fromDate: ISODate;                 // Jan 1 (or employee start date if later)
  toDate: ISODate;                   // period pay date / period end
  grossEmoluments: Cents;
  nisEmployee: Cents;
  healthSurcharge: Cents;
  paye: Cents;
  otherDeductions?: Cents;
  netPay: Cents;
  employerNis?: Cents;               // optional, informational
}

// ─────────────────────────────────────────────────────────────────────────────
// Payslip snapshot (immutable once issued)
// ─────────────────────────────────────────────────────────────────────────────

export interface PayslipTotals {
  grossEmoluments: Cents;            // = Σ earnings[].amount
  totalStatutoryDeductions: Cents;   // = NIS employee + HS + PAYE
  totalOtherDeductions: Cents;       // = Σ non-statutory deductions[].amount
  totalDeductions: Cents;            // = totalStatutoryDeductions + totalOtherDeductions
  netPay: Cents;                     // = grossEmoluments − totalDeductions
  employerNis: Cents;                // = statutory.nis.employerAmount
  employerTotalStatutory: Cents;     // = employer NIS (+ any other lawful employer contribution; normally just NIS)
}

export interface PaymentInfo {
  method: 'bank_transfer' | 'cheque' | 'cash' | 'other';
  bankName?: string;
  accountLast4?: string;
  reference?: string;                // cheque no. / txn ref (optional)
  cashAcknowledgement?: {            // for cash-paid employees (optional)
    acknowledged: boolean;
    acknowledgedOn?: ISODate;
  };
}

export interface RemittanceInfo {
  payeHealthSurchargeDueDate: ISODate; // 15th of month following deduction month
  nisDueDate: ISODate;                 // last day of contribution month
  nisGraceDate: ISODate;               // 15th of following month (penalty deadline)
  showOnPayslip: boolean;              // default false for employee copies
}

export interface PayslipSnapshot {
  id: string;
  payslipNumber: string;             // e.g. 'PS-2026-01-014'
  status: 'draft' | 'issued' | 'void' | 'reissued';
  replacesPayslipId?: string;        // for reissues

  employeeId: string;
  company: PayslipCompanyBlock;      // frozen header at issue time
  employee: PayslipEmployeeBlock;    // frozen employee block
  period: PayPeriod;                 // frozen period + Monday list

  earnings: EarningsLine[];
  deductions: DeductionLine[];       // includes statutory NIS/HS/PAYE lines + other deductions
  statutory: StatutoryBreakdown;     // detailed basis + rates + amounts

  totals: PayslipTotals;
  ytd: YtdSummary;
  payment: PaymentInfo;

  // Frozen calculation provenance (not printed):
  ratesSnapshot: {
    nisTableVersion: string;         // e.g. 'NIBTT-2026-01-05'
    healthSurchargeRateVersion: string;
    payeParametersVersion: string;
    nisEmployeeRate?: number;        // rate used for this snapshot (see Track 1)
    nisEmployerRate?: number;
    // engine details that the calculation audit needs (Track 5/11)
  };

  remittance?: RemittanceInfo;
  finalPay?: {
    isFinal: boolean;
    terminationDate?: ISODate;
    // severance, notice, vacation, gratuity are represented as separate EarningsLines
  };

  generatedAt: string;               // ISO timestamp
  issuedAt?: string;                 // when delivered/emailed
  delivery?: { channel: 'print' | 'pdf' | 'email' | 'portal'; note?: string };
  footerNote?: string;
  /** Optional user-facing disclaimers; keep out of the statutory blocks. */
  disclaimer?: string;
}
```

### 8.1 Field provenance summary

| Field group | Legal driver(s) | Snapshot? |
|---|---|---|
| Employer name/address/phone/PAYE/NIS numbers | Employment Regs reg. 3; NI 184; TD4; IRD PAYE/HS returns | Yes — `PayslipCompanyBlock` |
| Employee name, NIS no., BIR no. | NIS reg. 5(1)(a),(b); IRD PAYE page; TD4 reg. 12(1)(a),(b) | Yes — `PayslipEmployeeBlock` |
| Period, start/end, pay date, Mondays, weeks | Reg. 16(a) particulars; NIS reg. 3(2); NI 184/187 | Yes — `PayPeriod` |
| Earnings lines / gross | Reg. 16(a) gross emoluments; NIS reg. 5(1)(c); TD4 | Yes — `earnings[]`, `totals.grossEmoluments` |
| NIS employee/employer breakdown | NIS reg. 5(1)(d),(e); NI 184; Track 1 | Yes — `statutory.nis` |
| Health Surcharge breakdown | HSA ss.3(4), 4(3), 6; Track 3 | Yes — `statutory.healthSurcharge` |
| PAYE deducted | Reg. 16(a); reg. 4; Tracks 4–5 | Yes — `statutory.paye.taxDeducted` |
| Other deductions | Contract/consent/order (Truck Act, IRA); no statutory form | Yes — `deductions[]` (non-statutory) |
| Net pay | Reg. 16(a) particulars of payment | Yes — `totals.netPay` |
| YTD | TD1 guidance (YTD salary/NIS/PAYE); TD4 annual totals | Yes — `ytd` |
| Remittance note | IRD PAYE page; Employment Regs reg. 9; HSA s.4(4); NIBTT guidance | Yes — `remittance` |

---

## 9. Validation rules and invariants

| # | Rule | Severity / action |
|---|---|---|
| V1 | `period.mondayDates` = all dates in `[startDate, endDate]` where weekday is Monday; `period.contributionWeeks = mondayDates.length`. | Hard invariant. Feb 2026 = 4; Mar 2026 = 5; Nov 2026 = 5. |
| V2 | `earnings[].amount` each ≥ 0; `totals.grossEmoluments = Σ earnings[].amount`. | Hard block on issue. |
| V3 | `totals.totalStatutoryDeductions = nis.employeeAmount + healthSurcharge.amount + paye.taxDeducted`, and equals the three statutory `deductions[]` lines. | Hard invariant; prevents double-count or mismatch between breakdown and table. |
| V4 | `totals.totalOtherDeductions = Σ non-statutory deductions[].amount`; `totalDeductions = totalStatutory + totalOther`; `netPay = gross − totalDeductions`. | Hard invariant. |
| V5 | `netPay ≥ 0`. If negative, block issue and show warning ("deductions exceed gross pay"). | Hard block; Track 14. |
| V6 | NIS: if `status === 'contributing'`, `earningsClass` must be I–XVI and `employeeAmount = weeklyEmployeeRate × weeks`; if `status === 'class_z'`, employee amount = 0 and employer amount = Class Z weekly rate × weeks; if `status === 'exempt'`, both 0. `weeks` ∈ [0, period.contributionWeeks] (mid-month joiners/leavers per Track 2). | Hard invariant; warnings if weeks ≠ period weeks with no join/leave reason. |
| V7 | HS: if `status === 'standard'`, `tier` + `weeklyRate` must match (825 = higher; 480 = lower) and `amount = weeklyRate × weeks`; if exempt, amount = 0 and `exemptionReason` is set. `weeks` normally equals NIS weeks (same Monday count) unless Track 3/2 says otherwise for a partial period. | Hard invariant; show exemption tag. |
| V8 | PAYE `taxDeducted` ≥ 0; engine inputs (`taxableEmoluments`, `chargeableIncome`) are stored for audit but never printed. | Hard block on negative; warning if TD1 missing (PAYE computed without TD1). |
| V9 | YTD continuity: for the employee's k-th payslip in the tax year, each YTD component = previous issued payslip YTD + current-period component (0 at first payslip of the year or employee start). YTD is inclusive of the current period. | Hard check on issue; reset each 1 January. |
| V10 | Required identifiers before issue: employee legal name, NIS number, BIR number, pay period, start/end, pay date, gross, PAYE (even if 0). Company legal name, PAYE Account No., NIS Employer Reg. No. — warn if missing, allow with explicit override (small/new employers may be awaiting numbers). | Block only on truly empty name/period/gross; warnings for missing identifiers. |
| V11 | Identifier sanity (soft): BIR File Number strip spaces/dashes → expect 10 digits (IRD CRS guidance); PAYE number strip spaces → expect leading `PYE` (case-insensitive); NIS number accept as printed (no fixed length enforcement). | Warning only; never block a valid legacy format. |
| V12 | Date sanity: `startDate <= endDate`; `payDate >= startDate` (warn if payDate is before periodEnd — allowed for pay-in-advance or month-end pay at period end; block only if clearly invalid). | Warning; hard block for start > end. |
| V13 | Privacy: printed payslip must not include `dateOfBirth`, full address (unless company elects), full bank account number, TD1 elections, or internal `authorityRef`. Bank prints only last 4. | Hard check on PDF payload. |
| V14 | Immutability: once `status === 'issued'`, snapshot is read-only. Corrections via `void` + `reissued` with a new payslipNumber and `replacesPayslipId`. | Hard rule. |
| V15 | Currency: always TTD; amounts rounded to cents at the line level before summing; no `-0.00`. | Hard invariant (Track 14). |

---

## 10. Checklists

### 10.1 Legal minimum (must have before issuing any payslip where PAYE is deducted)

- [ ] Employee's full name.
- [ ] Pay period covered (start–end, or month).
- [ ] Gross emoluments for the pay period (from itemised earnings total).
- [ ] PAYE tax deducted for the period.
- [ ] Payslip furnished to the employee at/for each pay period in which emoluments are paid and tax deducted.
- [ ] Copies/records retained and reproducible on demand (reg. 17; ITA s.116; NIS reg. 5).
- [ ] Even if PAYE = $0: app policy issues the payslip anyway, showing NIS/HS and zero PAYE.

### 10.2 T&T best-practice comprehensive payslip

**Header**
- [ ] Legal employer name (and trading name if different).
- [ ] Business address; phone; email (optional).
- [ ] Logo (optional; optimized, rasterized/sanitized).
- [ ] BIR File Number.
- [ ] PAYE Account Number (separate from BIR File Number; PYE prefix).
- [ ] NIS Employer Registration Number.
- [ ] Payslip number/reference; "PAYSLIP" title; period label; pay date.

**Employee**
- [ ] Full legal name.
- [ ] Employee ID.
- [ ] Job title (optional); department (optional).
- [ ] NIS Number.
- [ ] BIR Number / TIN.
- [ ] Pay frequency.
- [ ] Start date (optional but useful).
- [ ] Payment method + bank name + last-4 (optional; masked).

**Period**
- [ ] Period start–end.
- [ ] Pay date.
- [ ] Number of contribution weeks (Mondays) — per employee if joined/left mid-month.
- [ ] Monday dates list.
- [ ] Caption explaining the Mondays rule.

**Earnings**
- [ ] Itemised: basic wage/salary, overtime (hours × rate), allowances (each named), bonus/commission, arrears, other.
- [ ] **Gross Emoluments** bold subtotal.
- [ ] Final pay: vacation, notice, severance/gratuity shown separately; termination date noted.

**Deductions**
- [ ] Statutory group first: NIS Employee (class, weeks × weekly rate), Health Surcharge (tier/rate, weeks, or exemption reason), PAYE Income Tax.
- [ ] Total statutory deductions.
- [ ] Other deductions itemised, each with a lawful authority on file; total other deductions.
- [ ] **Total Deductions** bold.

**Net pay**
- [ ] **NET PAY** prominent in TT$ with 2 decimals; formula caption.
- [ ] Payment line: pay date, method, bank last-4.
- [ ] Optional cash acknowledgement signature line (cash-paid employees).

**Employer contributions**
- [ ] Separate visually distinct panel.
- [ ] NIS Employer (Class and weeks × rate) / Class Z.
- [ ] "For information only — not deducted from your pay."
- [ ] No employer Health Surcharge line.

**YTD**
- [ ] Calendar-year heading with from–to dates.
- [ ] Gross Emoluments, NIS Employee, Health Surcharge, PAYE Income Tax, Net Pay (This Period | Year to Date).
- [ ] Inclusive of current period; snapshot stored; resets 1 January.

**Footer / notes**
- [ ] Optional remittance note (off by default on employee copies) with correct IRD and NIBTT dates.
- [ ] Optional TD4 reminder (by last day of February).
- [ ] Confidentiality/issue line; page x of y; generated timestamp; rate version stored internally.

### 10.3 Year-end and life-event checklist

- [ ] **TD4 certificate** to each employee by the last day of February; include name/address, identifying number, total emoluments, total allowable deductions, total PAYE, commencement date; use IRD's current approved TD4 form without altering the header; keep copies.
- [ ] **TD4 Summary / PAYE Annual Return** to IRD by the last day of February (IRD e-Tax; last working day).
- [ ] **Health Surcharge annual certificate** (HSA s.9) by the last day of February: name/address, total emoluments, total HS deducted, start/cease dates.
- [ ] **NIBTT Termination Certificate** within 30 days of termination; copy to NIBTT same day.
- [ ] **IRD cessation certificate** (Employment Regs reg. 13) if the employee leaves: deliver to the employee no later than the day of the last payment; send two copies to IRD the same day.
- [ ] Final payslip variant: termination date, final earnings, accrued vacation/notice/severance/gratuity as separate lines, final YTD, NIBTT/IRD references.
- [ ] Reconcile YTD per employee to PAYE/HS monthly returns, TD4 totals and NI 184/NI 187 data.
- [ ] Retain stamped NI 184/NI 187 copies and IRD remittance receipts.

### 10.4 Records, retention and security checklist

- [ ] Keep payroll records and payslips for **at least 7 years after the end of the tax year** (NIS 7 years or until audit; ITA 6 years/3 years from filing; MWA 3 years).
- [ ] Keep TD1 forms/Certificates of Approval on file; keep TD4 copies; keep HS records; keep NIS pay records with the five reg. 5(1) particulars.
- [ ] Available for inspection: NIS records during normal working hours (reg. 5(3)); HS record once a month on employer premises (HSA s.6(2)); IRD records on request (reg. 22).
- [ ] Export/backup includes payslips, employee records, company profile, rates versions and remittance receipts; backup encrypted and access-controlled.
- [ ] Printed payslips avoid DOB, full address, full bank account, TD1 details; mailed/emailed PDFs securely delivered.
- [ ] Issued payslips immutable; corrections logged with reason and reissue reference.

---

## 11. Ambiguities, gaps and open questions

1. **Payslip obligation is PAYE-triggered, not universal.** Reg. 16(a) applies only where tax is deducted; no general labour statute requires payslips for every worker. *Recommendation:* issue payslips to every employee every pay period; don't gate on PAYE > 0. Flag in the app's help text that the legal statement is the reg. 16 statement.
2. **No prescribed payslip template.** Reg. 16(a) says "in such form as may be approved by the Board"; no public payslip template was found. The IRD's TD4 template is for the annual certificate only — the payslip is not a TD4 and should not copy its protected header. *Recommendation:* use our own clearly branded "Payslip" document.
3. **Health Surcharge is not expressly named in reg. 16(a)**, and the HSA Schedule applies regs. 2(3), 17, 22, 25 (not reg. 16) of the Employment Regulations to HS. HSA s.6 still requires a HS record the employee may examine. *Recommendation:* always show HS on the payslip; describe it as part of a complete statement, not as an express reg. 16 item.
4. **Electronic payslips.** No explicit statutory rule or IRD e-payslip approval process was found; reg. 16(a) leaves the form to Board approval. PDFs and e-delivery are market practice. *Recommendation:* PDF + delivery log; offer printed copy on request; keep open question with IRD/legal counsel if the product wants to state "legally compliant e-payslip".
5. **Retention discrepancy.** ITA s.116(3) says at least 6 years from year of income or 3 years from filing, whichever is later; IRD's e-Tax FAQ says "at least four years". The statute prevails. *Recommendation:* 7-year retention aligned to NIS 7 years / audit.
6. **NIS due date vs. "15th" shorthand.** NIBTT says contributions due on or before the last day of the month, with grace to the 15th of the following month (25% penalty from the 16th). Many secondary sources (and the brief) say "NIBTT by the 15th". *Recommendation:* remittance note states both due date and grace/penalty date. Verify the NIBTT wording again before publishing copy.
7. **Health Surcharge Act revision access.** R.L.O. 1/2023 text and Act 10 of 2021 s.16 show only the Schedule insertion ("103A") and no changes to ss.3–9; direct download from laws.gov.tt returned 503 during research. *Action:* re-check the current authorised version and any 2026 Finance Act amendments before go-live.
8. **NIS record penalty discrepancy.** NIBTT Employer's Guide says a $500 fine/3 months for pay-record contravention; the current NIS (Contribution) Regulations reg. 5(2) say $5,000 and 3 months. Use the current regulation; the guide appears outdated (2008).
9. **BIR number format.** IRD's CRS guidance describes the TIN/BIR number as 10 digits (digits only), but real-world documents vary in formatting. *Recommendation:* normalize spaces/dashes for matching; soft warning only; never silently reject. NIS number formatting should be accepted "as printed".
10. **"Employment Act" / pay frequency.** No T&T Employment Act or general statutory pay-frequency/payslip-template rule was found; pay frequency is contractual/industry practice. If the master spec references an "Employment Act", correct it to the actual instruments in Section 2.
11. **Employee age classification edge cases** (turning 16 or 60 mid-month; Class Z eligibility for 60–64 retirees receiving Retirement Benefit) are calculation questions (Tracks 1–3). The payslip should snapshot the classification and show a reason tag; do not recompute historical classification when DOB or rates change.
12. **Which YTD figures to show.** IRD's TD1 guidance references recent payslips showing "year-to-date, Salary, NIS and PAYE figures"; Health Surcharge and Net Pay are sensible additions. If space is tight, never drop Gross/Salary, NIS and PAYE; HS is strongly recommended because it is a statutory deduction.
13. **Remittance note audience.** The note is employer-facing; printing NIBTT/IRD deadlines on employee payslips can confuse employees or disclose internal payment timing. *Recommendation:* off by default on employee copies; optional on the employer's copy/export. If enabled, keep it in a detached footer labelled "Employer payroll note".

---

## 12. Sources and URLs

All URLs accessed **23 December 2026**.

### Primary legislation

| Ref | Source | URL | Used for |
|---|---|---|---|
| S1 | Income Tax Act, Chap. 75:01 (2024 consolidation, IRD) | https://www.ird.gov.tt/Media/Default/IRDLegislation/Ch2024_75.01-Income-Tax-Act--2024.pdf | s.99 (PAYE duty); s.116 (records; 6-year retention); Income Tax (Employment) Regulations full text (regs. 3, 4, 9, 12, 13, 16, 17, 22). |
| S2 | Income Tax Act, Chap. 75:01 (RGD consolidated) | https://rgd.legalaffairs.gov.tt/laws2/alphabetical_list/lawspdfs/75.01.pdf | Cross-check of the Employment Regulations text. |
| S3 | Health Surcharge Act, Chap. 75:05 (RGD consolidated; updated to 31 Dec 2016) | https://rgd.legalaffairs.gov.tt/laws2/alphabetical_list/lawspdfs/75.05.pdf | ss.3, 4, 5, 6, 9; Schedule. |
| S4 | Health Surcharge Act, R.L.O. 1/2023 (including Act 10 of 2021 amendments) | https://laws.gov.tt/ttdll-web/revision/download/117262?type=amendment | Confirms current sections and Schedule ("Regulations 2(3), 17, 22 and 25"). Direct access returned 503; text verified via search-indexed copy. |
| S5 | Finance Act 2021 (Act No. 10 of 2021), s.16 | https://www.printery.gov.tt/e-gazette/2021/Acts/Act%20No.%2010%20of%202021-Finance%20Act,%202021.pdf | Shows only amendment to HSA Schedule ("103A") deemed effective 5 July 2021. |
| S6 | National Insurance Act, Chap. 32:01 (consolidated with Contribution Regulations) | https://www.finance.gov.tt/wp-content/uploads/2019/07/The-National-Insurance-Act.pdf ; https://rgd.legalaffairs.gov.tt/laws2/alphabetical_list/lawspdfs/32.01.pdf | Regs. 2 ("week"), 3(2) (Mondays), 5 (records; 7 years; inspection; penalty), 6 (monthly data). |
| S7 | Minimum Wages Act, Chap. 88:04; Minimum Wages Order (LN 390/2023) | https://rgd.legalaffairs.gov.tt/laws2/alphabetical_list/lawspdfs/88.04.pdf ; https://www.labour.gov.tt/images/minimum_wage_act_chapter_88.04.pdf | s.20 (3-year records), ss.21–22 (inspection); $20.50/hr and overtime context. |
| S8 | Industrial Relations Act, Chap. 88:01 | https://rgd.legalaffairs.gov.tt/laws2/alphabetical_list/lawspdfs/88.01.pdf | Labour law landscape; agency-shop/union deductions. |
| S9 | Truck Act, Chap. 88:07 | https://rgd.legalaffairs.gov.tt/laws2/alphabetical_list/lawspdfs/88.07.pdf | Wages paid in money; deduction limits. |
| S10 | Retrenchment and Severance Benefits Act, Chap. 88:13 | https://rgd.legalaffairs.gov.tt/laws2/alphabetical_list/lawspdfs/88.13.pdf | Severance context for final pay. |

### NIBTT guidance and forms

| Ref | Source | URL | Used for |
|---|---|---|---|
| N1 | NIBTT Employer's Guide | https://www.nibtt.net/Downloads/employer_guide.pdf | Employer obligations; pay records (five particulars); monthly Mondays rule; payments/penalties; Termination Certificate; Class Z; "What Are Earnings". |
| N2 | NIBTT — Contributions | https://www.nibtt.net/Registration_09/emp_contribution_2.html | Due date (last day of month) and grace period to the 15th of following month; Mondays rule; deduction timing. |
| N3 | NIBTT — Penalties and Interest | https://www.nibtt.net/Registration_09/emp_penalties_interest.html | 25% penalty from the 16th; 15% p.a. interest; $1,000 + $20/day late/inaccurate data; 100% penalty for 5+ years. |
| N4 | NIBTT — NI 184 form | https://nibtt.net/NI_Forms/NI184.pdf | Employer's trade name, registration number, service centre code, address, phone, period, weeks, NIS no., salary, weekly contribution. |
| N5 | NIBTT — NI 187 form | https://nibtt.net/NI_Forms/NI%20187.pdf | Employer trade name, address, telephone, employer registration no., pay period, contributions due, payment details. |
| N6 | NIBTT online payment FAQ | https://www.nibtt.net/NI_Payment_Registration/FAQs.html | NI Employer Registration Number used as Payee Account Number. |

### IRD / Ministry of Finance guidance

| Ref | Source | URL | Used for |
|---|---|---|---|
| I1 | IRD — Pay-As-You-Earn (PAYE) | https://www.ird.gov.tt/PAYE | Employer duties; payslip statement; 15th remittance; TD4 obligations; records/penalty $15,000 &/or 2 years. |
| I2 | IRD — Health Surcharge | https://www.ird.gov.tt/health-surcharge | Exemptions and rates; employee-only deduction; remittance context. |
| I3 | IRD — Small Business Person | https://www.ird.gov.tt/small-business-person | PAYE Account No. distinct from BIR file number (PYE prefix); all employees must have BIR number; Wages and Salaries Book (record of Income Tax, Health Surcharge and NIS deductions; TD1s on file; cash certification). |
| I4 | Ministry of Finance — Applying for a BIR File Number and PAYE Number | https://www.finance.gov.tt/services/income-tax/applying-for-bir-file-and-paye-number | BIR number required for all; PAYE number required for all companies and sole traders who hire employees. |
| I5 | IRD — Board of Inland Revenue (BIR) Number | https://www.ird.gov.tt/BIR_number | Types of BIR numbers (Individual, Company, PAYE, VAT); uses on returns/statements. |
| I6 | IRD — PAYE Annual Return | https://www.ird.gov.tt/PAYE/AnnualReturn | TD4 certificates by last day of February; TD4 Summary/PAYE Annual Return; header/form rules; employee copies. |
| I7 | IRD — e-Tax FAQs | https://www.ird.gov.tt/etax/faqs | "Keep all tax records and documents at least four years" (noted inconsistency with ITA s.116(3)). |
| I8 | IRD — Form TD1 (2023) notes | https://www.ird.gov.tt/Media/Default/IRDForms/F-TD1--2023.pdf | Recent payslip (≤3 months) showing YTD Salary, NIS and PAYE for multi-source income cases; employee TD1 obligations. |
| I9 | IRD — TD4 Supplementary template | https://www.ird.gov.tt/Media/Default/IRDForms/PAYE/F-TD4_Supplementary--2020.pdf | Annual certificate layout (not a payslip template); header must not be modified. |
| I10 | IRD — CRS Registration Guide (TIN = BIR number, 10 digits) | https://www.ird.gov.tt/Media/Default/CRS/CRS-FI-Registration-Guide--2026.pdf | BIR number/TIN format guidance (10 digits, no symbols). |

### Secondary / background (not relied on for legal conclusions)

- IRD PAYE Booklet (2011 text as mirrored at idoc.tips / pdfcoffee) — confirms the reg. 16 payslip language and record-keeping guidance; primary regulation (S1) is authoritative.
- OECD — TIN structure for Trinidad & Tobago (BIR file number, 10 digits): https://www.oecd.org/tax/automatic-exchange/crs-implementation-and-assistance/tax-identification-numbers/Trinidad-and-Tobago-TIN.pdf
- Activpayroll, "Our guide to Payroll in Trinidad & Tobago"; TaxDash, "Health Surcharge in Trinidad and Tobago" — background/commercial cross-checks only.

---

*End of Track 8 report. Prepared for the TT Payslip master synthesis (research/SUMMARY.md).*

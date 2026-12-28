# Research Track 2 — NIBTT Rules for Monthly-Paid Employees

**Scope:** How National Insurance (NIS) contributions are computed for monthly-paid employees in Trinidad & Tobago: contribution-week counting, the monthly contribution formula, conversion of monthly salary to an NIBTT earnings class, boundary behaviour, and mid-month / age / unpaid-leave / variable-pay edge cases.

**Prepared:** 23 December 2026
**Applies to:** 2026 schedule (effective 5 January 2026, 16.2%) and 2027 schedule (effective 4 January 2027, 19.2%), with notes for earlier/later years.
**Companion tracks:** Track 1 (rate tables), Track 3 (Health Surcharge), Track 5 (70% NIS tax deductibility), Track 6 (benefits matrix), Track 9 (test matrix).

**Confidence legend used throughout**

| Tag | Meaning |
| --- | --- |
| **[CONFIRMED]** | Stated in NIBTT publications, the National Insurance Act/Regulations, or the gazetted schedule. |
| **[REASONED]** | Direct inference from confirmed statute/NIBTT wording, but not spelled out in a worked NIBTT example. |
| **[ASSUMPTION]** | NIBTT does not publish the rule. This is the recommended deterministic default; expose it as a setting and flag it on the calculation breakdown. |

---

## 1. Executive summary (what the app must implement)

1. **NIS is a weekly flat contribution, not a percentage.** Each employee is placed in one of 16 earnings classes (I–XVI), and each class carries fixed weekly amounts for the employee and employer. **[CONFIRMED]**
2. **For monthly-paid employees, the number of contribution weeks in a calendar month = the number of Mondays in that month** (4 or 5; 52 in most years, 53 in a few). This is statutory: *National Insurance (Contribution) Regulations*, reg. 3(1)–(2). **[CONFIRMED]**
3. **Monthly employee NIS = employee weekly contribution for the class × number of Mondays in the month.** **Monthly employer NIS = employer weekly contribution for the class × number of Mondays.** For Class Z status, employer NIS = Class Z weekly amount for the class × number of Mondays; employee NIS = $0. **[CONFIRMED]**
4. **Class selection for a monthly-paid employee uses the published “Monthly Earnings” column of the NIBTT table — never `monthly salary × 12 / 52`.** The monthly bands are separately published values, not a rounded conversion. **[CONFIRMED]**
5. **Boundary behaviour:** lower bound inclusive, upper bound inclusive (ends in `.99`). So exactly **$1,472.99 → Class I**, **$1,473.00 → Class II**; exactly **$13,599.99 → Class XV**, **$13,600.00 → Class XVI**. **$867.00 → Class I**; below $867.00/month the employment is uninsurable (no NIS) unless a legacy pre-5-Sep-2016 exception applies. **[CONFIRMED for boundaries; legacy exception from the Act]**
6. **Trap #1 — do not use the “Monthly Contribution” column in the NIBTT PDF for monthly-paid staff.** That column belongs to the **Voluntary Contributions** table and equals `weekly × 52/12` (e.g., 2026 Class I: $189.80). A monthly-paid Class I employee pays $14.60 × 4 = $58.40 or × 5 = $73.00 (employee share). **[CONFIRMED]**
7. **Trap #2 — do not convert monthly salary to weekly earnings to find the class.** Across 2026, 569 distinct monthly salary values from $867.00 to $13,599.99 fall in a different class under `monthly × 12/52` than under the published monthly column (e.g., $1,473.00 → Class II by the monthly column, but $339.92/week → Class I by conversion). **[CONFIRMED by comparison of the published table]**
8. **Variable pay (overtime, commission, production/efficiency bonus, acting/housing/COLA allowances, etc.) is included in the month's insurable earnings and can move the employee up one or more classes for that month only.** The class drops back the next month if earnings drop. At Class XVI (≥ $13,600/month) extra pay adds no NIS. Retroactive increases adjust the class only from the month in which the increase is paid. **[CONFIRMED — NIBTT “Earnings” and “Retroactive Salary Increases” guidance]**
9. **No split-rate month in January 2026 or January 2027.** The 2026 table starts on Monday 5 January 2026 and the 2027 table starts on Monday 4 January 2027; every Monday of those months is under the new table. Still, the robust algorithm selects the table **per Monday date**. **[CONFIRMED by calendar]**
10. **Three mid-period edge cases are not published by NIBTT:** (a) counting contribution weeks for mid-month joiners/leavers, (b) the earnings class to use for a partial month, and (c) which contribution week is the first one at age 16 or 65. This report gives a recommended deterministic default for each (see §7–§9), flags them as assumptions, and recommends configurable alternatives plus an NIBTT confirmation request (§10).
11. **Payslip output:** show the class, the weekly employee and employer amounts, the number of contribution weeks with the actual Monday dates, and the multiplication — NIS changes from month to month purely because the number of Mondays changes. Because a month can straddle an age transition, the calculation should be shown **per Monday** internally even if the payslip summarises it.

---

## 2. Sources and evidence quality

| # | Source | What it establishes | Status |
| --- | --- | --- | --- |
| S1 | NIBTT, *Registration – Contributions*, “When Are Contributions Due?” — https://www.nibtt.net/Registration_09/emp_contribution_2.html | “Contributions are due in respect of each week or part of a week that an employee works… Where salaries are paid in respect of a fortnight or calendar month, the number of contributions due are based on the number of Mondays in the said fortnight or month.” | Official; current page |
| S2 | NIBTT, *An Employer's Guide to NIS* (PDF) — https://www.nibtt.net/Downloads/emp-guide-rev.pdf (pp. 14–17) | Same Monday rule; “A week for National Insurance purposes is a period from midnight on Sunday… to midnight of the following Sunday and includes any part of a week”; exceptions (under 16, over 65, 60–64 pensioner); earnings/not-earnings lists; retroactive increases; benefit credits. Booklet notes it “must not be treated as an authoritative statement of the Law”. Last updated 2008 (rates in it are obsolete). | Official guidance; **use for procedural wording only, not rates** |
| S3 | NIBTT, *Earnings Classes and Contributions from 05 January 2026* (PDF) — https://nibtt.net/Contribution_Rates/NISContributions_20260105.pdf | 2026 16.2% schedule: weekly & monthly earnings bands, employee/employer/total weekly contributions, Class Z weekly amounts (p. 1); separate **Voluntary Contributions** table with weekly/monthly/quarterly contributions (p. 2). | Official primary schedule |
| S4 | NIBTT, *Earnings Classes and Contributions from 4th January 2027* (PDF) — https://www.nibtt.net/Contribution_Rates/NISContributions20270104.pdf | 2027 19.2% schedule, same bands, same structure (p. 1); voluntary contributions table (p. 2). | Official primary schedule |
| S5 | *Legal Notice No. 487 of 2025*, National Insurance (Contribution) (Amendment) Regulations, 2025 — https://www.printery.gov.tt/e-gazette/2025/Legal%20Notices/Legal_Notice_No._487_of_2025.pdf | Gazetted 2026 and 2027 **voluntary contribution** tables (weekly/monthly/quarterly). Confirms the “Monthly Contribution” column is a voluntary-contributor construct (weekly × 52/12). Does not state a separate monthly-paid monthly amount. | Official gazette |
| S6 | *National Insurance (Contribution) Regulations* (GN 63/1972, as amended), reg. 3(1)–(2), definition of “week” (regs. 1/2), reg. 14 — consolidated text via https://laws.gov.tt/ttdll-web/revision/download/106056?type=act and https://laws.gov.tt/ttdll-web/revision/download/51413?type=act | Reg. 3(1): employer pays contribution “for each week that that person… is in his employ”; reg. 3(2): “the number of weeks in a month shall be calculated according to the number of Mondays in that month.” Reg. 14: no contribution for weeks in receipt of sickness/maternity/invalidity/injury benefit (credited as if paid). | Statute/regulations (primary) |
| S7 | *National Insurance Act*, Chap. 32:01 — s.29(2)(a)(iv) and s.29(2)(b) (uninsurable employment below $200/week from 5 Sep 2016; legacy savings), s.36(2), s.37(2), s.38(1)–(3), s.38A (termination certificate), s.39B (penalties/interest). Consolidated texts via laws.gov.tt; summary in NIBTT *Tenth Actuarial Review* (https://nibtt.net/Actuarial_Review/Tenth%20Actuarial%20Review_NIS_Final%20Report.pdf), Appendix A1.2 and footnote 11. | Legal basis for Class Z, insurability floor, employee/employer split, termination certificate. | Statute (primary) |
| S8 | NIBTT, *Registration – Contributions* (what are contributions; exceptions/Class Z) — https://www.nibtt.net/Registration_09/emp_contribution.html | Contributions are weekly payments fixed by class; employer-only Class Z for under-16, age 65+, and 60–64 retirees receiving retirement benefit who returned to work; unpaid apprentice $1.00/week. | Official |
| S9 | NIBTT, *Earnings Classes, Contribution Rates and Benefit Rates* — https://www.nibtt.net/Contribution_Rates/rates.html | Links to schedules; note: “Contributions payable by an employer in respect of employment injury coverage for an employed person who has not yet attained the age of 16 years or who is in receipt of retirement pension or who has attained the age of 65 years shall be as set out in Class Z…”. | Official |
| S10 | NIBTT, *Registration – Employee Earnings* — https://www.nibtt.net/Registration_09/emp_earnings.html | Earnings includes acting allowances, overtime, stipends, housing allowance, COLA, commission on sales, production/efficiency bonuses, danger/dirt money, standby duty, dependants' allowances; not earnings: pensions for past services, severance benefits, private health insurance payments, dividends. | Official (note: page still shows an old $10,000/month ceiling — stale rate content, wording usable) |
| S11 | NIBTT, *Registration – Method of Payments* — https://www.nibtt.net/Registration_09/emp_payments.html | Retroactive increases: “adjustment of contribution class should be made only from the week/fortnight/month in which the increase was paid.” Regular/intermittent employment, termination certificate. | Official |
| S12 | NIBTT, *Contributions FAQs* — https://nibtt.net/faq/cont_FAQs_all.html | Class Z for persons over 60 receiving a retirement pension and re-employed on/after 1 March 2004; penalty 25% from the 16th of the following month. | Official |
| S13 | NIBTT, *Retirement Benefit II* — https://nibtt.net/benefits_09/ben_retirement_II.html | “Payment of Retirement Pension will start from the Monday of the week in which Retirement Age was reached…”. Supports the age-transition week convention (§7.5). | Official |
| S14 | NIBTT forms: *NI 184* (https://www.nibtt.net/NI_Forms/NI184-rev.pdf) and *NI 187* (https://www.nibtt.net/NI_Forms/NI%20187.pdf); *Completing the NI 184* guide (https://www.nibtt.net/Downloads/Employer_Guide_184_187.pdf); *Online NI Payment — Guidelines* (https://www.nibtt.net/NI_Payment_Registration/Instructions-2-Online%20Payment.html) | NI 184 has “No. of Weeks in Period”, columns WK 1–WK 5, “Salary for Period”, date employed, last date worked. Online template fields include `SalaryForPeriod`, `Week1`…`Week5`. Confirms 4-or-5-week reporting per month. | Official forms/instructions |
| S15 | *Tenth Actuarial Review of the National Insurance System as of 30 June 2016* — https://nibtt.net/Actuarial_Review/Tenth%20Actuarial%20Review_NIS_Final%20Report.pdf (Appendix A1.2; footnote 11) | Coverage ages 16–64; insurable employment excludes < $200/week; footnote cites regs. 1 and 3: “the number of weeks in a month shall be calculated according to the number of Mondays in that month.” | Official actuarial report |
| S16 | *Legal Notice No. 45 of 2013* / *Legal Notice No. 20 of 2008* (amendments to Contribution Regs.) — e.g. https://www.printery.gov.tt/e-gazette/2013/Legal%20Notice/Legal%20Notice%20No.%2045%20of%202013.pdf | Confirm reg. 3(1)–(2) text persists (2008 amended only reg. 3(3) “local office” → “service centre”; 2013 amended reg. 10). | Official gazette |
| S17 | Secondary/professional: PwC Worldwide Tax Summaries — Trinidad & Tobago, Corporate Other Taxes (https://taxsummaries.pwc.com/trinidad-and-tobago/corporate/other-taxes; reviewed 2 June 2026) | Describes social security as varying rates, maximum TT$508.50/week at ≥ TT$13,600/month, split TT$339.00 employer / TT$169.50 employee — consistent with the weekly table. | Reputable secondary |
| S18 | Secondary: TriblockHR, “A raise that crosses an NIS class boundary” (26 Oct 2026) — https://triblockhr.com/trinidad-tobago-nis-class-change-raise/ and “Reconciling the NIS contribution schedule to the run” (26 Oct 2026) — https://triblockhr.com/trinidad-tobago-nis-contribution-schedule/ | States monthly bands are tested against monthly earnings and weekly against weekly, “neither is converted into the other”; explicitly says how contributions are counted for a mid-month starter or monthly-paid employee is **not set out** in NIBTT sources. | Independent commentary; used only to confirm the gap |
| S19 | Secondary calculators with worked 4/5-Monday outputs (e.g., TT Paysheet, Activ Services, Ascensio, TaxDash; all checked Nov 2026) | Consistent with Monday multiplication (e.g., $10,000 → Class XII → $488.00 / $610.00 employee; $12,000 → Class XIV → $599.60 / $749.50; $15,000 → Class XVI → $678.00 / $847.50). | Cross-check only |

**Currency/staleness warnings**

- Several NIBTT pages still display pre-2016 ceilings ($10,000/month, $2,308/week, $120/week registration threshold). Ignore those numbers; use only the current schedule PDFs (S3, S4) and the Act's current thresholds (S7).
- The Employer's Guide (S2) says “last updated January 2008” and shows 2008-era rates. Its procedural statements (Mondays, week definition, Class Z, earnings list) still match the current website (S1, S8, S10) and current regulations (S6); its dollar amounts must not be used.
- NIBTT does **not** publish a monthly-paid contribution table (a dollar column per class per month). Only the weekly amounts plus the “Monthly Earnings” band column are published for monthly-paid staff.

---

## 3. Statutory and NIBTT basis for the weekly / Monday rule

### 3.1 The law

*National Insurance (Contribution) Regulations* (made under s.44 of the National Insurance Act, Chap. 32:01):

- **Reg. 3(1):** “Subject to section 38 of the Act, an employer shall pay contribution in respect of an employed person and an unpaid apprentice registered or eligible to be registered under Part II of the Act, **for each week that that person or apprentice is in his employ**.” (S6)
- **Reg. 3(2):** “For the purposes of subregulation (1), **the number of weeks in a month shall be calculated according to the number of Mondays in that month**.” (S6)
- **Reg. 3(3):** contributions are paid on or before the last day of the calendar month (later amended to allow payment at a service centre; NIBTT adds a grace period to the 15th of the following month with a 25% penalty after that). (S6, S1, S12)
- **“Week”** is defined as “the period from midnight on Sunday to midnight the following Sunday and includes any part of a week.” (S6)

*National Insurance Act*:

- **s.38(1):** for an employed person who has attained 16 but not yet attained 65, contributions are paid partly by the employee and partly by the employer. (S7)
- **s.37(2):** the contribution for employment injury benefit is payable wholly by the employer. (S7)
- **s.36(2):** a person who has not yet attained 16, or who has attained 65, is insured only against employment injury. (S7)
- **s.29(2)(a)(iv):** from 5 September 2016, employment with remuneration **less than $200 per week** is uninsurable (not registered). **s.29(2)(b):** a person already employed and covered below a previous threshold who continued in that employment keeps coverage (placed in Class 1) — a legacy saving, relevant only to long-serving low-paid staff. (S7, S15)

### 3.2 NIBTT's public statements

- “Contributions are due in respect of each week or part of a week that an employee works with an employer… Where salaries are paid in respect of a fortnight or calendar month, the number of contributions due are based on the number of Mondays in the said fortnight or month.” (S1)
- “A week for National Insurance purposes is a period from midnight on Sunday of one week to midnight of the following Sunday and includes any part of a week.” (S2)
- “Contributions are: 1) weekly payments fixed in relation to the wages/salaries of the insured person. 2) structured into 16 earnings classes.” (S8)
- The NI 184 form has an explicit **“No. of Weeks in Period”** box and **WK 1…WK 5** contribution columns (S14), and the online data template carries `SalaryForPeriod` + `Week1`…`Week5` (S14). This mirrors the 4-or-5 Mondays reality.

### 3.3 What this means for a monthly-paid employee (2026/2027)

For a monthly-paid employee in a full calendar month with no excluded weeks:

```
employeeNIS = employeeWeekly[class]  × numberOfMondaysInMonth
employerNIS = employerWeekly[class]  × numberOfMondaysInMonth
totalNIS    = employeeNIS + employerNIS
```

- The weekly amounts come from the table in force (S3/S4).
- `numberOfMondaysInMonth` is the count of dates in that calendar month whose weekday is Monday.
- **No rounding is required:** amounts are fixed to the cent and multiplied by an integer. Sum in integer cents.
- For an age/pensioner **Class Z** employee: `employeeNIS = 0`, `employerNIS = classZWeekly[class] × numberOfMondaysInMonth`. (The Class Z amount is itself tiered by earnings class — see §5.4.)

**Mondays per month**

| Month | 2026 Mondays | 2027 Mondays |
| --- | --- | --- |
| January | 4 (5, 12, 19, 26) | 4 (4, 11, 18, 25) |
| February | 4 (2, 9, 16, 23) | 4 (1, 8, 15, 22) |
| March | **5** (2, 9, 16, 23, 30) | **5** (1, 8, 15, 22, 29) |
| April | 4 (6, 13, 20, 27) | 4 (5, 12, 19, 26) |
| May | 4 (4, 11, 18, 25) | **5** (3, 10, 17, 24, 31) |
| June | **5** (1, 8, 15, 22, 29) | 4 (7, 14, 21, 28) |
| July | 4 (6, 13, 20, 27) | 4 (5, 12, 19, 26) |
| August | **5** (3, 10, 17, 24, 31) | **5** (2, 9, 16, 23, 30) |
| September | 4 (7, 14, 21, 28) | 4 (6, 13, 20, 27) |
| October | 4 (5, 12, 19, 26) | 4 (4, 11, 18, 25) |
| November | **5** (2, 9, 16, 23, 30) | **5** (1, 8, 15, 22, 29) |
| December | 4 (7, 14, 21, 28) | 4 (6, 13, 20, 27) |
| **Year total** | **52** | **52** |

- 2026 five-Monday months: **March, June, August, November**. 2027: **March, May, August, November**.
- Adjacent years for testing: 2025 has 5 Mondays in Mar, Jun, Sep, Dec; 2028 in Jan, May, Jul, Oct; **2029 and 2035 are 53-Monday years** (2029: Jan, Apr, Jul, Oct, Dec; 2035: Jan, Apr, Jul, Oct, Dec). The algorithm must not assume 52.
- The **contribution year** runs from the first Monday in July to the Sunday before the first Monday in July of the next year (52 or 53 weeks) — relevant to the Termination Certificate (s.38A) but not to the monthly payslip itself.

### 3.4 Rate-change months

| Schedule | Effective from | First Monday covered | Mondays in that January | Split month? |
| --- | --- | --- | --- | --- |
| 13.2% (2016) table | 5 Sep 2016 | — | — | December 2025 uses the 2016 table |
| 16.2% (2026) table | 5 Jan 2026 | Mon 5 Jan 2026 | 5, 12, 19, 26 (4) | **No** |
| 19.2% (2027) table | 4 Jan 2027 | Mon 4 Jan 2027 | 4, 11, 18, 25 (4) | **No** |

Both effective dates are Mondays and are the first Monday of January. Every Monday of January 2026/2027 therefore falls under the new table, and December of the previous year falls entirely under the old table. **Even so, implement the schedule lookup per Monday date** (`effectiveFrom ≤ monday ≤ effectiveTo`). That is robust if a future schedule starts mid-month and is required anyway once age transitions are handled per Monday.

### 3.5 Worked examples of the Monday multiplier (2026 table)

| Monthly earnings | Class | Employee weekly | Employer weekly | 4-Monday month (emp / er / total) | 5-Monday month (emp / er / total) |
| --- | --- | --- | --- | --- | --- |
| $867.00 | I | $14.60 | $29.20 | $58.40 / $116.80 / $175.20 | $73.00 / $146.00 / $219.00 |
| $4,000.00 | V | $45.60 | $91.20 | $182.40 / $364.80 / $547.20 | $228.00 / $456.00 / $684.00 |
| $8,000.00 | X | $97.70 | $195.40 | $390.80 / $781.60 / $1,172.40 | $488.50 / $977.00 / $1,465.50 |
| $10,000.00 | XII | $122.00 | $244.00 | $488.00 / $976.00 / $1,464.00 | $610.00 / $1,220.00 / $1,830.00 |
| $12,000.00 | XIV | $149.90 | $299.80 | $599.60 / $1,199.20 / $1,798.80 | $749.50 / $1,499.00 / $2,248.50 |
| $15,000.00 | XVI | $169.50 | $339.00 | $678.00 / $1,356.00 / $2,034.00 | $847.50 / $1,695.00 / $2,542.50 |

**Annual check ($10,000/month, 2026):** 8 four-Monday months + 4 five-Monday months = 52 weeks → employee $122.00 × 52 = **$6,344.00**; employer $244.00 × 52 = **$12,688.00**. (The 52-week total equals `weekly × 52`; the monthly amounts simply do not divide evenly.)

**2027 comparison ($10,000/month → Class XII, $144.60 / $289.20 weekly):** 4 Mondays = $578.40 / $1,156.80; 5 Mondays = $723.00 / $1,446.00. ($13,600 → Class XVI, $200.80 / $401.60: 4 Mondays = $803.20 / $1,606.40; 5 Mondays = $1,004.00 / $2,008.00.)

---

## 4. How a monthly salary is converted to an earnings class

### 4.1 The published monthly bands are the authority

The NIBTT schedule (S3, S4) publishes **both** a weekly earnings band and a monthly earnings band for each class. For a monthly-paid employee, compare the **monthly** insurable earnings for the pay period to the **Monthly Earnings** column. Do not convert the salary to a weekly figure and do not convert the weekly band to a monthly figure. **[CONFIRMED — the table itself; S18 confirms the same conclusion]**

### 4.2 2026 schedule — Earnings Classes and Contributions from 5 January 2026 (16.2%)

Source: S3, p. 1 (reproduced verbatim; all amounts TT$).

| Class | Weekly earnings | Monthly earnings | Assumed avg weekly | Employee weekly | Employer weekly | Total weekly | Class Z weekly |
| --- | --- | --- | --- | --- | --- | --- | --- |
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

### 4.3 2027 schedule — Earnings Classes and Contributions from 4 January 2027 (19.2%)

Source: S4, p. 1. Bands are unchanged; weekly amounts change.

| Class | Weekly earnings | Monthly earnings | Employee weekly | Employer weekly | Total weekly | Class Z weekly |
| --- | --- | --- | --- | --- | --- | --- |
| I | 200 – 339.99 | 867 – 1,472.99 | 17.30 | 34.60 | 51.90 | 2.60 |
| II | 340 – 449.99 | 1,473 – 1,949.99 | 25.30 | 50.60 | 75.90 | 3.80 |
| III | 450 – 609.99 | 1,950 – 2,642.99 | 33.90 | 67.80 | 101.70 | 5.09 |
| IV | 610 – 759.99 | 2,643 – 3,292.99 | 43.80 | 87.60 | 131.40 | 6.58 |
| V | 760 – 929.99 | 3,293 – 4,029.99 | 54.10 | 108.20 | 162.30 | 8.12 |
| VI | 930 – 1,119.99 | 4,030 – 4,852.99 | 65.60 | 131.20 | 196.80 | 9.85 |
| VII | 1,120 – 1,299.99 | 4,853 – 5,632.99 | 77.40 | 154.80 | 232.20 | 11.61 |
| VIII | 1,300 – 1,489.99 | 5,633 – 6,456.99 | 89.30 | 178.60 | 267.90 | 13.40 |
| IX | 1,490 – 1,709.99 | 6,457 – 7,409.99 | 102.40 | 204.80 | 307.20 | 15.36 |
| X | 1,710 – 1,909.99 | 7,410 – 8,276.99 | 115.80 | 231.60 | 347.40 | 17.37 |
| XI | 1,910 – 2,139.99 | 8,277 – 9,272.99 | 129.60 | 259.20 | 388.80 | 19.45 |
| XII | 2,140 – 2,379.99 | 9,273 – 10,312.99 | 144.60 | 289.20 | 433.80 | 21.69 |
| XIII | 2,380 – 2,629.99 | 10,313 – 11,396.99 | 160.30 | 320.60 | 480.90 | 24.05 |
| XIV | 2,630 – 2,919.99 | 11,397 – 12,652.99 | 177.60 | 355.20 | 532.80 | 26.65 |
| XV | 2,920 – 3,137.99 | 12,653 – 13,599.99 | 193.90 | 387.80 | 581.70 | 29.09 |
| XVI | 3,138 and over | 13,600 and over | 200.80 | 401.60 | 602.40 | 30.13 |

### 4.4 How the published monthly bands relate to the weekly bands

Checking every class lower bound against `weeklyLower × 52 / 12`:

- For classes I–XV, the published monthly lower bound is the weekly lower bound × 52/12 **rounded to the nearest dollar** (e.g., 200 × 52/12 = 866.67 → 867; 340 × 52/12 = 1,473.33 → 1,473; 1,490 × 52/12 = 6,456.67 → 6,457).
- For **Class XVI**, the published monthly threshold is **$13,600**, not the rounded conversion (3,138 × 52/12 = 13,598.00).
- Each class upper bound is the next class's lower bound minus $0.01 (…`.99`).

**Consequence:** recomputing the monthly bands from the weekly bands does not reproduce the table. Store the published Monthly Earnings bands verbatim in the rate schedule; the app must not derive them.

### 4.5 Why conversion gives the wrong class

If the app instead computed `weeklyEquivalent = monthly × 12 / 52` and looked that up in the Weekly Earnings column, it would disagree with the published monthly column for **569 distinct monthly salary values (to the cent) between $867.00 and $13,599.99**.

Examples of disagreement:

| Monthly earnings | Correct class (published monthly column) | `× 12/52` weekly equivalent | Weekly-column lookup | Effect on employee weekly (2026) |
| --- | --- | --- | --- | --- |
| $1,473.00 | **II** (21.30) | $339.92 | I | Under-deducts by $6.70/wk |
| $1,949.99 | **II** (21.30) | $450.00 | III | Over-deducts by $7.30/wk |
| $2,643.00 | **IV** (37.00) | $609.92 | III | Under-deducts by $8.40/wk |
| $6,456.99 | **VIII** (75.30) | $1,490.07 | IX | Under-deducts by $11.10/wk |
| $8,276.99 | **X** (97.70) | $1,910.07 | XI | Under-deducts by $11.70/wk |
| $11,396.99 | **XIII** (135.30) | $2,630.07 | XIV | Under-deducts by $14.60/wk |
| $13,597.98–$13,599.99 | **XV** (163.60) | ≥ $3,138.00 | XVI | Under-deducts by $5.90/wk |
| $13,600.00 | **XVI** (169.50) | $3,138.46 | XVI | Same |

**Rule for the app:** monthly-paid employees are classified only against the Monthly Earnings column of the table in force. Weekly-paid employees are classified only against the Weekly Earnings column (using the weekly earnings for that week). Never mix.

### 4.6 Exact boundary behaviour (2026; same bands in 2027)

Bands are expressed in whole dollars at the lower end and two-decimal `.99` at the upper end. In integer cents:

| Monthly insurable earnings | Result |
| --- | --- |
| $866.99 and below | **No class** — below the Class I floor ($867.00 / $200.00 per week). Treat as uninsurable: employee $0, employer $0. (Legacy exception: an employee already covered before 5 Sep 2016 — see §7.8.) |
| $867.00 | Class I (lower bound inclusive) |
| $1,472.99 | Class I (upper bound inclusive) |
| $1,473.00 | Class II (next class lower bound inclusive) |
| $1,949.99 | Class II |
| $1,950.00 | Class III |
| $2,642.99 / $2,643.00 | III / IV |
| $3,292.99 / $3,293.00 | IV / V |
| $4,029.99 / $4,030.00 | V / VI |
| $4,852.99 / $4,853.00 | VI / VII |
| $5,632.99 / $5,633.00 | VII / VIII |
| $6,456.99 / $6,457.00 | VIII / IX |
| $7,409.99 / $7,410.00 | IX / X |
| $8,276.99 / $8,277.00 | X / XI |
| $9,272.99 / $9,273.00 | XI / XII |
| $10,312.99 / $10,313.00 | XII / XIII |
| $11,396.99 / $11,397.00 | XIII / XIV |
| $12,652.99 / $12,653.00 | XIV / XV |
| $13,599.99 / $13,600.00 | XV / XVI |
| $13,600.00 and above | Class XVI (top class; no upper limit) |

Recommended implementation: integer-cent comparisons —

```ts
// inclusive on both ends; rows sorted ascending by monthlyMinCents
const row = schedule.rows.find(r =>
  earningsCents >= r.monthlyMinCents &&
  (r.monthlyMaxCents === null || earningsCents <= r.monthlyMaxCents)
);
// row undefined => earningsCents < 86700 => below floor
```

Do not use `Math.floor(monthly / 100)` indexing on the raw table without handling the `.99` ranges; using inclusive integer-cent bounds avoids off-by-one errors at every boundary.

### 4.7 “Monthly earnings” for the class test

**What goes into the monthly earnings figure (NIBTT definition of earnings):** [CONFIRMED — S10, S2]

- Basic salary/wages
- Acting allowances
- Overtime payments
- Stipends
- Housing allowance
- Cost of living allowance
- Commission on sales
- Production or efficiency bonuses
- Danger or dirt money
- Payments for standby duty
- Allowances for dependents

**Explicitly not earnings:** [CONFIRMED — S10, S2]

- Pensions for past services
- Severance benefits
- Payments under private health insurance plans
- Dividends from investments

For other items (travelling, meal, uniform, telephone, gratuity, Christmas bonus, payment in lieu of notice, reimbursements, etc.) NIBTT does not give a complete list; see Track 6 for the benefit-by-benefit matrix. The app should carry an `insurable` flag per earnings component and compute `monthlyInsurableEarnings = sum(insurable components paid in the month)`.

**Which month's earnings drive the class?** NIBTT: earnings are included “in determining the earnings class of the employee **for the particular pay period**” (S10); a retroactive increase adjusts the class “only from the week/fortnight/month in which the increase was paid” (S11). Therefore:

- Class is determined **month by month** from that month's total insurable earnings (base salary + variable insurable extras paid in that month).
- A bonus/overtime/commission month can move the employee up one or several classes **for that month only**; the next month reverts to the class for that month's earnings.
- Arrears from a retroactive raise are included in the month **paid**, not spread back over prior months.
- The class is **not** smoothed, averaged over the year, or fixed for the year.

**Worked examples (2026 table):**

| Monthly pay | Extra in month | Monthly insurable earnings | Class | Employee weekly | 4-Monday employee NIS (before → after) | Extra employee NIS |
| --- | --- | --- | --- | --- | --- | --- |
| $8,000 | $3,000 bonus | $11,000 | X → XIII | 97.70 → 135.30 | $390.80 → $541.20 | +$150.40 |
| $8,000 | $5,000 bonus | $13,000 | X → XV | 97.70 → 163.60 | $390.80 → $654.40 | +$263.60 |
| $10,000 | $3,000 bonus | $13,000 | XII → XV | 122.00 → 163.60 | $488.00 → $654.40 | +$166.40 |
| $15,000 | $10,000 bonus | $25,000 | XVI → XVI | 169.50 → 169.50 | $678.00 → $678.00 | $0.00 |

Employer extra NIS in each case is twice the employee extra (because employer weekly = 2 × employee weekly in this schedule): e.g., $8,000 + $3,000 bonus in a 4-Monday month → employer $781.60 → $1,082.40 (+$300.80). In a 5-Monday month, scale the extra by 5 instead of 4 (e.g., $8,000 + $3,000 in June 2026: employee $488.50 → $676.50, +$188.00).

### 4.8 Trap: the “Monthly Contribution” column is for voluntary contributions only

NIBTT's 2026 and 2027 PDFs have a second page headed **“Earnings Classes and Contributions for Voluntary Contributions”** with columns Weekly Contribution, **Monthly Contribution**, Quarterly Contribution (S3 p. 2, S4 p. 2; gazetted in LN 487/2025, S5). Those figures are:

- `Monthly Contribution = Weekly contribution × 52 / 12` (e.g., Class I total: 43.80 × 52/12 = 189.80)
- `Quarterly Contribution = Weekly contribution × 13` (43.80 × 13 = 569.40)

They are **not** the amount a monthly-paid employee contributes. They are an averaged monthly instalment for voluntary contributors (unemployed/self-employed persons holding a certificate of voluntary insurance).

| 2026 class | Weekly total contribution | Voluntary “Monthly” column | Actual monthly-paid total, 4 Mondays | Actual monthly-paid total, 5 Mondays |
| --- | --- | --- | --- | --- |
| I | $43.80 | $189.80 | $175.20 | $219.00 |
| XII | $366.00 | $1,586.00 | $1,464.00 | $1,830.00 |
| XVI | $508.50 | $2,203.50 | $2,034.00 | $2,542.50 |

Some third-party blogs/calculators quote “monthly NIS = weekly × 52/12” as a planning average (and the term “monthly average” appears in PAYE/Health Surcharge contexts). That is acceptable for annual budgeting or for tax projection, but **the payslip and remittance must use weekly × Mondays in the month**.

---

## 5. Class Z, age and pensioner status

### 5.1 Who is Class Z [CONFIRMED]

Per NIBTT (S8, S9, S12, S2) and the Act (s.36(2), s.37(2)):

- Employees **under 16**;
- Employees **aged 65 or over** (attained 65);
- Employees **aged 60 to under 65** who have **retired**, are **in receipt of a Retirement Benefit (pension or grant)**, and **returned to work on or after 1 March 2004** (FAQ wording: “once you are over 60 years, receiving a retirement pension and have been re-employed on or after March 01, 2004”);
- Unpaid apprentices contribute **$1.00 per week** (employer only) — separate flat rule, not the Class Z table.

For all Class Z categories: **no deduction from the employee's wages**; the employer alone pays a Class Z contribution for employment injury coverage. (NIBTT: “The following are instances in which no deductions are made from the employees wages/salaries and in which the employer only pays a contribution…” — S8.)

### 5.2 Amount

Class Z is **not a single flat amount** — it is a column of weekly amounts per earnings class, e.g. 2026: Class I $2.20, Class XII $18.30, Class XVI $25.43 (S3); 2027: Class I $2.60, Class XVI $30.13 (S4). So the app still needs the employee's earnings class (from their monthly earnings) to pick the Class Z weekly amount, then multiply by the number of contribution weeks (Mondays).

```
employeeNIS = 0
employerNIS = classZWeekly[class] × countedMondays
```

Examples (2026, 5-Monday month): Class XII Class Z → $18.30 × 5 = $91.50; Class XVI → $25.43 × 5 = $127.15. (4-Monday: $73.20 and $101.72.) The employer does **not** pay the normal employer weekly amount for a Class Z employee.

### 5.3 “Pensioner” is a flag, not an age formula

An employee aged 60–64 is Class Z only if they are actually in receipt of a Retirement Benefit and returned to work (and the return was on/after 1 March 2004). Age 60 alone is not enough. Store:

- `dateOfBirth`
- `retirementBenefitRecipient: boolean` (the app can label this “Receiving NIBTT retirement pension/grant and returned to work”)
- `returnedToWorkDate` (only relevant to the 60–64 rule)

An employee aged 65+ is Class Z regardless of whether they receive a pension.

### 5.4 Age transitions inside a month

The law tests age per contribution week (contribution payable for each week in employment; s.38(1) “has attained the age of sixteen… has not yet attained the age of sixty-five”). A birthday can fall mid-month, splitting the month between normal status and Class Z. NIBTT does **not** publish which Monday starts the new status. Recommended convention (see §7.5):

- **Default (`weekOfBirthday`):** the contribution week containing the birthday — Sunday-to-Saturday, labelled by its Monday — takes the **new** age status for the whole week. This mirrors NIBTT's retirement pension start rule (“from the Monday of the week in which Retirement Age was reached”, S13) and avoids splitting a contribution week.
- **Alternative (`asOfMonday`):** status is evaluated on each Monday (the contribution due date). The birthday must fall on or before the Monday for that week to take the new status; a birthday Tuesday–Sunday starts the new status the following Monday.
- Either way, calculate each Monday independently; a month can contain both standard and Class Z weeks. Show both lines on the payslip working.

Worked example — turning 65 on **Wednesday 17 June 2026**, salary $10,000 (Class XII; 5 Mondays: 1, 8, 15, 22, 29):

| Week (Monday) | Default `weekOfBirthday` | Alternative `asOfMonday` |
| --- | --- | --- |
| Mon 1 Jun | Standard: employee $122.00, employer $244.00 | Standard |
| Mon 8 Jun | Standard: $122.00 / $244.00 | Standard |
| Mon 15 Jun (week Sun 14 – Sat 20, contains birthday) | **Class Z**: employee $0, employer $18.30 | Standard: $122.00 / $244.00 |
| Mon 22 Jun | Class Z: $0 / $18.30 | **Class Z**: $0 / $18.30 |
| Mon 29 Jun | Class Z: $0 / $18.30 | **Class Z**: $0 / $18.30 |
| **Month total** | **employee $244.00; employer $542.90** | **employee $366.00; employer $768.60** |

Worked example — turning 16 on **Wednesday 17 June 2026**, salary $2,000 (Class III; employee $28.60, employer $57.20, Class Z $4.30):

| Week (Monday) | Default `weekOfBirthday` | Alternative `asOfMonday` |
| --- | --- | --- |
| Mon 1 Jun | Class Z: $0 employee / $4.30 employer | Class Z |
| Mon 8 Jun | Class Z: $0 / $4.30 | Class Z |
| Mon 15 Jun (birthday week) | **Standard**: $28.60 / $57.20 | Class Z: $0 / $4.30 |
| Mon 22 Jun | Standard: $28.60 / $57.20 | **Standard**: $28.60 / $57.20 |
| Mon 29 Jun | Standard: $28.60 / $57.20 | **Standard**: $28.60 / $57.20 |
| **Month total** | **employee $85.80; employer $180.20** | **employee $57.20; employer $127.30** |

For birthdays on a Sunday: under the default convention, the contribution week begins on the birthday, so the new status applies from that Sunday's week (e.g., birthday Sun 7 Jun 2026 → week labelled Mon 8 Jun is the first at the new status). Under the alternative, the Monday 8 Jun is on/after the birthday → same result. Birthdays on a Monday: both conventions start the new status that Monday.

---

## 6. Partial-month employment, unpaid leave and other edge cases

NIBTT publishes the full-month rule clearly but **not** the partial-month arithmetic. The following sections explain what is confirmed, what is inferred, and the recommended deterministic default. Each assumption has an ID (`A1`…`A7`) referenced in the rules table (§8) and in §10.

### 6.1 Definitions used below

- A **contribution week** is Sunday 00:00 to the following Sunday 00:00 (i.e., Sunday through Saturday), per the regulatory definition of “week” (S6, S2).
- Each contribution week is **labelled by the Monday inside it**. For a Monday `m`, its week is **W(m) = Sunday (m − 1 day) through Saturday (m + 5 days)**.
- The number of contribution weeks in a calendar month is calculated from the Mondays **in that month** (S6 reg. 3(2)); so a contribution week is attributed to the month containing its Monday. (This is also how the NI 184's WK 1–WK 5 columns line up with the month.)
- **Employment window for the month:** `[periodStart, periodEnd] = [max(startDate, 1st of month), min(endDate, last day of month)]`. If the employee is not employed on any day of the month, there are 0 weeks.
- **No pro-rating of weekly amounts:** a part of a week counts as a full week at the full weekly amount (Reg. 3(1) and the “includes any part of a week” definition; S1, S2, S6). Never multiply the weekly amount by a fraction of a week.

### 6.2 Joining mid-month

**Statute:** contributions are due “for each week that that person… is in his employ” and a week “includes any part of a week” (S6). NIBTT: “Contributions are due in respect of each week or part of a week that an employee works with an employer” and “due from the start of their employment, apprenticeship or probationary period” (S1, S2, S8). The employer must register the employee (NI 4 if no NIS number) and show the date employed on the NI 184 (S14).

**Recommended default — `overlap` counting [REASONED]:** count every Monday `m` in the month whose contribution week W(m) overlaps the employment window:

```
counted if  W(m).end >= periodStart  AND  W(m).start <= periodEnd
       ⇔  m >= periodStart − 5 days  AND  m <= periodEnd + 1 day
```

Why: this is the direct reading of “for each week or part of a week in employment” mapped onto the “weeks = Mondays in the month” rule. It counts the partial week in which the employee started (when that week's Monday lies in the same month).

**Alternative — `strictMondays` counting:** count Mondays `m` with `periodStart ≤ m ≤ periodEnd` (i.e., Mondays falling on or after the start date and on or before the last day). This is the simpler “count Mondays while employed” interpretation that some practitioners use. It is also what a literal “contribution due every Monday” reading suggests. **NIBTT has not published which one its Service Centres apply.**

**Default A1:** use `overlap`; expose `partialMonthWeekPolicy: 'overlap' | 'strictMondays'` in settings with `overlap` default, and display the Monday dates used on every payslip calculation breakdown.

**Example — June 2026 (Mondays 1, 8, 15, 22, 29; 5 Mondays), employee on $10,000/month (Class XII; $122.00 employee / $244.00 employer per week):**

| Start date | `overlap` weeks (Mondays) | Count | Employee NIS | Employer NIS | `strictMondays` count (employee NIS) |
| --- | --- | --- | --- | --- | --- |
| Mon 1 Jun | 1, 8, 15, 22, 29 | 5 | $610.00 | $1,220.00 | 5 ($610.00) |
| Wed 3 Jun | 1, 8, 15, 22, 29 | 5 | $610.00 | $1,220.00 | 4 ($488.00) |
| Sun 7 Jun | 8, 15, 22, 29 | 4 | $488.00 | $976.00 | 4 ($488.00) |
| Mon 15 Jun | 15, 22, 29 | 3 | $366.00 | $732.00 | 3 ($366.00) |
| Wed 17 Jun | 15, 22, 29 | 3 | $366.00 | $732.00 | 2 ($244.00) |
| Sat 20 Jun | 15, 22, 29 | 3 | $366.00 | $732.00 | 2 ($244.00) |
| Sun 21 Jun | 22, 29 | 2 | $244.00 | $488.00 | 2 ($244.00) |
| Wed 24 Jun | 22, 29 | 2 | $244.00 | $488.00 | 1 ($122.00) |
| Mon 29 Jun | 29 | 1 | $122.00 | $244.00 | 1 ($122.00) |
| Tue 30 Jun | 29 | 1 | $122.00 | $244.00 | 0 ($0.00) |

Note the month-boundary nuance: an employee starting **Tuesday 1 September 2026** (September Mondays: 7, 14, 21, 28) is counted for 7, 14, 21, 28 = 4 weeks under both policies; the partial week Sun 30 Aug – Sat 5 Sep is labelled by Monday 31 Aug, which lies in August and is outside September's Monday list. Because NIBTT counts the weeks of a month by the Mondays in that month (and an NI 187/NI 184 period must not exceed one month), the app should count only Mondays belonging to the month being paid. The same applies to a leaver whose final partial week has its Monday in the following month. Flag this boundary behaviour in the help text (it follows from reg. 3(2); no NIBTT worked example exists).

**Earnings class for a joiner — A2 [ASSUMPTION, strongly recommended]:** determine the class from the employee's **full monthly contractual insurable earnings** (monthly salary + regular insurable allowances) **plus any variable insurable extras paid in the month**; do **not** classify on the reduced part-month payout and do not prorate the monthly band threshold.

Reasoning:

- The monthly bands describe the employee's monthly earnings level. A full-time employee on $10,000/month is a Class XII employee in the month they join; paying 2 weeks of Class XII reflects their actual wage level.
- Classifying on a part-month payout would drop late-month joiners several classes (or below the $867 floor), understate their contribution record, and create absurd outcomes (e.g., a $10,000/month joiner on 24 June receiving ~$2,300 actual pay would be Class III at $28.60/week instead of Class XII at $122.00/week).
- NIBTT's NI 184 asks for “Salary for Period” mainly to record what was actually paid; the schedule's monthly column is defined by monthly earnings (the employee's monthly rate).
- **Alternative setting `partialMonthClassPolicy: 'actualPeriodEarnings'`:** compare actual insurable earnings paid for the part-month to the monthly bands. Some employers/consultants read “earnings class … for the particular pay period” literally this way. The app should support it but warn that it can drop a part-month joiner below the $867 floor. Flag whichever policy is used on the payslip working.
- **Hybrid not recommended:** weekly-equivalent of part-month pay (`partMonthPay ÷ countedMondays`) — this mirrors NIBTT's fortnightly intermittent example (S11) but has no published basis for monthly staff and makes the class depend on how many days were worked; avoid unless NIBTT instructs it.

Under either policy, the **insurability floor** should be tested against the full monthly rate (for `monthlyRate` policy) so a joiner is not treated as uninsurable merely because they joined late in the month.

### 6.3 Termination / leaving mid-month

- Same counting rule as joining: count Mondays `m` whose week W(m) overlaps the employment window ending on the **last date worked**.
- “Last date worked” is the date the employment actually ends (NIBTT definition of Termination of Employment: “the day on which the employment actually comes to an end whether such termination is in accordance with the contract or not or whether such employment is to be resumed at a later date” — S8 registration definitions).
- Because a week includes any part of a week, a leaver whose last day is a **Sunday** has a contribution for the week beginning that Sunday (it is labelled by the following Monday). Example: last day **Sunday 7 June 2026** → weeks 1 Jun and 8 Jun = 2 weeks under `overlap`; under `strictMondays` only 1 Jun = 1 week. Conversely, a leaver on Saturday 6 June → 1 week under both (week of 1 Jun).
- Final pay: deduct the employee's NIS for the counted weeks from the final pay (S1: “Contributions are to be deducted no later than when the payment of such earnings is made”). Severance pay is **not** insurable earnings (S10); payment in lieu of notice and accrued vacation pay are remuneration and would generally be insurable — confirm with NIBTT/Track 6.
- **Termination Certificate (s.38A):** within 30 days of termination the employer must issue the employee a certificate showing (a) total insurable wages for the **contribution year**, (b) total employee contributions deducted, (c) total contributions paid, and (d) the **number of contribution weeks** covered; a copy goes to NIBTT the same day. Failure: $4,000 fine and 6 months' imprisonment. (S7, S11.) The app should be able to produce these four figures at termination, using the contribution-year definition (first Monday of July to the Sunday before the first Monday of July).
- The final month's NI 184 must show the last date worked (S14).

**Example — June 2026 leavers on $10,000/month (Class XII, 5 Mondays):**

| Last date worked | `overlap` weeks (Mondays) | Count | Employee NIS | `strictMondays` count |
| --- | --- | --- | --- | --- |
| Fri 5 Jun | 1 | 1 | $122.00 | 1 |
| Sun 7 Jun | 1, 8 | 2 | $244.00 | 1 |
| Fri 12 Jun | 1, 8 | 2 | $244.00 | 2 |
| Sun 14 Jun | 1, 8, 15 | 3 | $366.00 | 2 |
| Fri 19 Jun | 1, 8, 15 | 3 | $366.00 | 3 |
| Sun 21 Jun | 1, 8, 15, 22 | 4 | $488.00 | 3 |
| Fri 26 Jun | 1, 8, 15, 22 | 4 | $488.00 | 4 |
| Sun 28 Jun | 1, 8, 15, 22, 29 | 5 | $610.00 | 4 |
| Tue 30 Jun | 1, 8, 15, 22, 29 | 5 | $610.00 | 5 |

### 6.4 Unpaid leave (“no-pay leave”)

**What is confirmed:**

- Contributions are due for each week or part of a week an employee **works** / is in employment (S1, S6). NIBTT's guide says “each week or part of a week that an employee works with an employer” (S2).
- No contributions are due for weeks in which the employee is in receipt of **NIBTT sickness, maternity, invalidity or injury benefit**; those weeks are credited as if paid (Reg. 14, S6; NIBTT Benefit Credits, S2).
- NIBTT's “Reinstatement of Pay” rule: if pay is reduced (e.g., suspension) and later reinstated, the employee is treated as if they did not lose earnings, and the employer must make adjustment payments for the underpaid contributions (S11, S2).
- Payroll practice in T&T: NIS and Health Surcharge are not deducted when an employee is on no-pay leave (e.g., Eve Caribbean payroll FAQ — secondary).

**Not published:** exactly how partial-month unpaid leave reduces the counted contribution weeks, and whether the earnings class is recomputed on the reduced pay. **A3/A4 are assumptions.**

**Recommended default:**

- **A3 — Whole-month unpaid leave:** if there is no pay and no work for the entire month (or all counted weeks are wholly unpaid), counted contribution weeks = 0; employee NIS = $0; employer NIS = $0; no NI 184 entry for that month (or a zero entry). Do not charge NIS on $0 earnings.
- **A4 — Partial unpaid leave:** exclude a contribution week W(m) **only if the employee has no paid working day in that week**. A week with at least one paid day (or a paid public holiday / paid annual leave day) still counts as a full contribution week. The simplest deterministic implementation is to accept a list of “unpaid weeks” (Mondays) from the leave module or derive it from the employee's work-week schedule (default Mon–Fri): W(m) is unpaid if every scheduled working day in W(m) is covered by unpaid leave.
  - Example: Mon–Fri employee, unpaid leave Mon 8 – Fri 19 June 2026 → weeks Mon 8 Jun and Mon 15 Jun excluded; counted Mondays = 1, 22, 29 (3 weeks) → Class XII employee $366.00, employer $732.00.
  - Example: unpaid leave Wed 10 – Fri 12 June 2026 → week of Mon 8 Jun still has paid Mon 9 and Tue 10? (10 is unpaid; Mon 8–Tue 9 paid) → all 5 weeks count.
  - Do not pro-rate a week's contribution for a few days of unpaid leave.
- **A4 (class):** keep the class based on the employee's full monthly contractual insurable earnings + extras paid in the month (policy A2). If the employer uses `actualPeriodEarnings`, the class would be computed on the reduced actual pay; the app should display which basis was used.
- **Return from unpaid leave / arrears:** if the employee returns and the employer later pays back-pay for the unpaid period, treat the back-pay as earnings in the month **paid** and apply the class for that month only (NIBTT retroactive rule, S11), unless NIBTT directs an adjustment. If the pay cut was a suspension later reversed, apply the “Reinstatement of Pay” rule (make adjustment contributions to cover the weeks treated as paid) (S11).

### 6.5 Paid leave, public holidays, NIBTT benefit periods

- **Paid vacation, paid public holidays, paid sick leave under the employer's contract:** normal employment; full contributions apply, and salary/paid leave pay is insurable earnings. NIBTT allows **payment in advance** for vacation pay (submit an NI 184 for each month of the period and one NI 187 for the whole period — S11). The payslip should still show the Monday count for the month the payment relates to.
- **Employee receiving NIBTT short-term benefits (sickness, maternity, injury):** no NIS deduction from the employee and no employer contribution for those contribution weeks; NIBTT credits them (Reg. 14; S2 “Benefit Credits”; S6). Show a payslip note (“NIBTT benefit credit — no NIS deducted for w/c …”) and exclude those Mondays from the contribution count. Note that Health Surcharge treatment of benefit periods is a separate question (Track 3).

### 6.6 Bonus, commission, overtime and other variable pay

Covered in §4.7. Summary of rules:

- Include all insurable variable pay **in the month it is paid** when determining the month's class; multiply the resulting weekly amounts by that month's Monday count.
- The class can rise (or fall) for that month only; revert next month.
- If already in Class XVI ($13,600+/month), extra pay adds **no** NIS (weekly amount capped).
- A bonus paid in a **5-Monday** month costs more than the same bonus in a 4-Monday month because the weekly step is multiplied by 5 rather than 4.
- **Commission-only or irregular monthly earnings:** apply the same rule each month on actual earnings for that month. (If the employee is paid weekly, the weekly rules apply instead.)
- **Retroactive salary increase / arrears:** apply the class change only in the month the increase is paid (S11).
- **Severance:** not earnings (S10) — no NIS.
- **Other allowances:** see Track 6 for the benefit matrix; the app's component flags should follow NIBTT's earnings list (S10) and the Track 6 recommendations.

### 6.7 Rate-change months

Covered in §3.4. No split months for Jan 2026/Jan 2027. The per-Monday schedule lookup inherently handles any future split month. Note that the 2026/2027 schedules' **earnings bands are identical**; only the weekly amounts differ. If a future schedule changes the bands, classify against the schedule in force for the Monday being evaluated.

### 6.8 Below the floor, part-time and legacy low earners

- **Below $867.00/month (< $200/week):** employment is uninsurable under s.29(2)(a)(iv); no registration, no contribution. App default: class `null`, employee NIS $0, employer NIS $0, show an informational notice. **[CONFIRMED — Act s.29(2)(a)(iv), S7/S15; NIBTT registration FAQs say persons earning less than $200/week may not register]**
- **Legacy exception (s.29(2)(b)):** a person who was employed before the relevant threshold change (for the current $200 threshold: employed on 4 Sep 2016 and continued on/after 5 Sep 2016 earning less than $200/week) remains an insured person and contributes as **Class I**. This is unlikely for a new small-business payroll but could apply to a long-serving part-time worker. Provide an `legacyPreSep2016Insured` flag (default off); when on and monthly earnings < $867, treat as Class I. **[CONFIRMED — Act s.29(2)(b), S7; wording in the 2016 consolidated Act and actuarial review]**
- **Part-time employees paid monthly:** use their actual monthly insurable earnings; if ≥ $867 they are Class I or higher. Do not assume full-time salary.
- **Employee with multiple employers:** each employer deducts and remits on its own payroll; NIBTT later aggregates contributions for the year and places the employee in the highest class the total would permit (S11). The app should not try to aggregate; optionally note this in help text.

### 6.9 Unpaid apprentices

An unpaid apprentice (contract of apprenticeship/training with remuneration < $200/week) is not a monthly-paid employee for Class I–XVI purposes. The employer pays **$1.00 per week** for the apprentice (S8, S9). If the app ever supports apprentices, apply $1.00 × counted Mondays, employee $0. Out of scope for the monthly-paid employee flow but worth a note.

### 6.10 Employees under 16 / over 65 who earn below the floor

Class Z is the employer's employment-injury contribution for persons who are employed. If an under-16 or 65+ employee earns below $867/month, they are still outside insurable employment for ordinary purposes; NIBTT does not publish whether Class Z is still expected below the floor. Recommended: apply the same floor test (no contribution if below $867/month) and flag the case for NIBTT confirmation. **[ASSUMPTION A7 — low impact]**

---

## 7. Recommended deterministic algorithm

### 7.1 Data model (TypeScript-friendly)

```ts
type Cents = number;           // integer cents, e.g. 12200 = TT$122.00
type ISODate = string;         // 'YYYY-MM-DD'

interface NisClassRow {
  classNo: number;             // 1..16
  weeklyMinCents: Cents;       // inclusive,  20000 = $200.00
  weeklyMaxCents: Cents | null;// inclusive,  33999 = $339.99; null for XVI
  monthlyMinCents: Cents;      // inclusive,  86700 = $867.00
  monthlyMaxCents: Cents | null;// inclusive, 147299 = $1,472.99; null for XVI
  assumedAverageWeeklyCents: Cents;
  employeeWeeklyCents: Cents;  // 2026 XII = 12200
  employerWeeklyCents: Cents;  // 2026 XII = 24400
  classZWeeklyCents: Cents;    // 2026 XII = 1830
}

interface NisSchedule {
  id: string;                  // e.g. '2026-01-05'
  effectiveFrom: ISODate;      // first Monday covered by this schedule (5 Jan 2026 / 4 Jan 2027)
  effectiveTo: ISODate | null; // inclusive; null = open-ended
  rows: NisClassRow[];         // 16 rows, ascending by classNo
}

type PartialMonthWeekPolicy = 'overlap' | 'strictMondays';
type PartialMonthClassPolicy = 'monthlyRate' | 'actualPeriodEarnings';
type AgeTransitionPolicy      = 'weekOfBirthday' | 'asOfMonday';

interface Employment {
  startDate: ISODate;
  endDate: ISODate | null;     // last date worked; null = ongoing
  dateOfBirth: ISODate;
  retirementBenefitRecipient: boolean;    // 60-64 + pension + returned to work
  returnedToWorkDate?: ISODate;           // must be >= 2004-03-01 for Class Z
  legacyPreSep2016Insured?: boolean;      // s.29(2)(b) saving
  monthlyInsurableBaseCents: Cents;       // full-month contractual insurable salary + regular allowances
  actualPeriodInsurableBaseCents?: Cents; // only for partialMonthClassPolicy='actualPeriodEarnings'
  variableInsurablePayCents: Cents;       // for the month: bonus, overtime, commission, etc.
  unpaidLeave?: Array<{ start: ISODate; end: ISODate }>;
  workWeek?: number[];         // 0=Sun..6=Sat; default [1,2,3,4,5]
}

interface NisSettings {
  partialMonthWeekPolicy: PartialMonthWeekPolicy;   // default 'overlap'
  partialMonthClassPolicy: PartialMonthClassPolicy; // default 'monthlyRate'
  ageTransitionPolicy: AgeTransitionPolicy;         // default 'weekOfBirthday'
}
```

### 7.2 Date helpers (UTC, no timezone drift)

```ts
// All date arithmetic on calendar dates using UTC midnight.
const d = (iso: ISODate) => { const [y,m,day] = iso.split('-').map(Number); return new Date(Date.UTC(y, m-1, day)); };
const iso = (dt: Date) => dt.toISOString().slice(0, 10);
const addDays = (dt: Date, n: number) => new Date(dt.getTime() + n * 86400000);
const weekday = (dt: Date) => dt.getUTCDay(); // 0=Sun, 1=Mon, ... 6=Sat

function mondaysInMonth(year: number, month1to12: number): ISODate[] {
  const last = new Date(Date.UTC(year, month1to12, 0)); // last day of month
  const out: ISODate[] = [];
  for (let day = 1; day <= last.getUTCDate(); day++) {
    const dt = new Date(Date.UTC(year, month1to12 - 1, day));
    if (weekday(dt) === 1) out.push(iso(dt));
  }
  return out;
}
```

### 7.3 Age / status test per Monday

```ts
type AgeCategory = 'UNDER_16' | 'AGE_65_PLUS' | 'PENSIONER_60_64' | 'STANDARD';

function ageOn(date: Date, dob: Date): number {
  let age = date.getUTCFullYear() - dob.getUTCFullYear();
  const beforeBirthday =
    date.getUTCMonth() < dob.getUTCMonth() ||
    (date.getUTCMonth() === dob.getUTCMonth() && date.getUTCDate() < dob.getUTCDate());
  if (beforeBirthday) age--;
  return age;
}

function categoryForWeek(emp: Employment, monday: Date, policy: AgeTransitionPolicy): AgeCategory {
  // 'weekOfBirthday': age attained by the end of this contribution week (Saturday)
  // 'asOfMonday'   : age attained on the Monday (the contribution due date)
  const asOf = policy === 'weekOfBirthday' ? addDays(monday, 5) : monday;
  const age = ageOn(asOf, d(emp.dateOfBirth));
  if (age < 16) return 'UNDER_16';
  if (age >= 65) return 'AGE_65_PLUS';
  if (
    age >= 60 &&
    emp.retirementBenefitRecipient &&
    (!emp.returnedToWorkDate || emp.returnedToWorkDate >= '2004-03-01')
  ) return 'PENSIONER_60_64';
  return 'STANDARD';
}
```

> Check of the `weekOfBirthday` rule: for Monday 15 June 2026, `monday + 5 days` = Saturday 20 June. A 17 June birthday gives age 65 on 20 June → `AGE_65_PLUS` for the week of 15 June. A birthday on Sunday 21 June gives age 64 on 20 June → still standard; the week of 22 June starts the new status. Correct.

### 7.4 Counted contribution weeks for the month

```ts
function countedMondaysForMonth(
  year: number,
  month: number,
  emp: Employment,
  settings: NisSettings
): { counted: ISODate[]; excludedUnpaid: ISODate[] } {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const last = new Date(Date.UTC(year, month, 0));
  const start = d(emp.startDate);
  const end = emp.endDate ? d(emp.endDate) : null;
  if (start > last) return { counted: [], excludedUnpaid: [] };
  if (end && end < first) return { counted: [], excludedUnpaid: [] };

  const periodStart = start > first ? start : first;
  const periodEnd = end && end < last ? end : last;

  const mondays = mondaysInMonth(year, month);

  const inWindow = (mIso: ISODate): boolean => {
    const m = d(mIso);
    if (settings.partialMonthWeekPolicy === 'strictMondays') {
      return m >= periodStart && m <= periodEnd;
    }
    // 'overlap': W(m) = [m-1 day (Sunday), m+5 days (Saturday)] overlaps [periodStart, periodEnd]
    const weekStart = addDays(m, -1);
    const weekEnd = addDays(m, 5);
    return weekStart <= periodEnd && weekEnd >= periodStart;
  };

  const isWhollyUnpaidWeek = (mIso: ISODate): boolean => {
    if (!emp.unpaidLeave?.length) return false;
    const weekDays: Date[] = [];
    const m = d(mIso);
    for (let i = 0; i < 7; i++) {
      const day = addDays(addDays(m, -1), i);
      const wd = weekday(day);
      const scheduled = (emp.workWeek ?? [1, 2, 3, 4, 5]).includes(wd);
      // a paid public holiday would make the week paid; caller should pass
      // leave intervals net of paid days, or mark paidDays separately
      if (scheduled) weekDays.push(day);
    }
    if (weekDays.length === 0) return false;
    return weekDays.every(day => {
      const s = iso(day);
      return emp.unpaidLeave!.some(u => u.start <= s && s <= u.end);
    });
  };

  const inEmployment = mondays.filter(inWindow);
  const excludedUnpaid = inEmployment.filter(isWhollyUnpaidWeek);
  const counted = inEmployment.filter(m => !excludedUnpaid.includes(m));
  return { counted, excludedUnpaid };
}
```

Notes on the unpaid-week test:

- With the default Mon–Fri work week, unpaid leave Mon 8 – Fri 19 June 2026 excludes the weeks of 8 June and 15 June (each has zero paid working days) → counted Mondays 1, 22, 29.
- If unpaid leave covers only Wednesday–Friday of a week, Monday–Tuesday are paid working days, so the week counts.
- If the employer's work week includes Saturday/Sunday, pass the actual `workWeek`.
- Whole-month unpaid leave naturally yields `counted = []` (every week wholly unpaid) → zero contribution.

### 7.5 Earnings class for the month

```ts
function findClassRow(
  schedule: NisSchedule,
  monthlyEarningsCents: Cents
): NisClassRow | null {
  for (const r of schedule.rows) {
    if (
      monthlyEarningsCents >= r.monthlyMinCents &&
      (r.monthlyMaxCents === null || monthlyEarningsCents <= r.monthlyMaxCents)
    ) return r;
  }
  return null; // below the Class I floor (86700)
}

function scheduleForMonday(schedules: NisSchedule[], mondayIso: ISODate): NisSchedule {
  const s = schedules.find(
    x => x.effectiveFrom <= mondayIso && (x.effectiveTo === null || mondayIso <= x.effectiveTo)
  );
  if (!s) throw new Error(`No NIS schedule for ${mondayIso}`);
  return s;
}

function monthlyEarningsForClass(emp: Employment, settings: NisSettings): Cents {
  const base =
    settings.partialMonthClassPolicy === 'actualPeriodEarnings'
      ? (emp.actualPeriodInsurableBaseCents ?? 0) // caller supplies prorated base actually paid
      : emp.monthlyInsurableBaseCents;       // default: full contractual monthly rate
  return base + emp.variableInsurablePayCents;
}
```

### 7.6 Main calculation

```ts
interface WeekLine {
  monday: ISODate;
  scheduleId: string;
  classNo: number | null;
  category: AgeCategory;
  employeeCents: Cents;
  employerCents: Cents;
  classZCents: Cents;
}

const ROMAN = [null, 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII',
  'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI'] as const;

interface MonthlyNisResult {
  year: number; month: number;
  countedMondays: ISODate[];
  excludedUnpaidMondays: ISODate[];
  classNo: number | null;
  classLabel: string | null;        // 'I'..'XVI'
  monthlyEarningsForClassCents: Cents;
  belowFloor: boolean;
  employeeCents: Cents;
  employerCents: Cents;
  totalCents: Cents;
  weeks: WeekLine[];                // per-Monday audit trail (payslip working)
  warnings: string[];
}

function computeMonthlyNis(
  year: number,
  month: number,
  emp: Employment,
  schedules: NisSchedule[],
  settings: NisSettings
): MonthlyNisResult {
  const { counted, excludedUnpaid } = countedMondaysForMonth(year, month, emp, settings);
  const monthlyEarnings = monthlyEarningsForClass(emp, settings);

  // Class number is a property of the month's earnings. If bands ever differ between
  // schedules inside one month, evaluate per Monday (see loop).
  const weeks: WeekLine[] = [];
  let employee = 0, employer = 0;
  const warnings: string[] = [];
  let lastClassNo: number | null = null;
  let belowFloor = false;

  for (const mIso of counted) {
    const schedule = scheduleForMonday(schedules, mIso);
    let row = findClassRow(schedule, monthlyEarnings);
    if (!row && emp.legacyPreSep2016Insured) {
      // Legacy saving (s.29(2)(b)): covered before 5 Sep 2016 and still employed
      // below TT$200/week -> continues as Class I.
      row = schedule.rows[0]; // Class I
    }
    if (!row) { belowFloor = true; continue; }

    lastClassNo = row.classNo;
    const category = categoryForWeek(emp, d(mIso), settings.ageTransitionPolicy);

    let employeeCents = 0;
    let classZCents = 0;
    let employerCents = 0;
    if (category === 'STANDARD') {
      employeeCents = row.employeeWeeklyCents;
      employerCents = row.employerWeeklyCents;
    } else {
      employeeCents = 0;
      classZCents = row.classZWeeklyCents;
      employerCents = row.classZWeeklyCents;
    }

    employee += employeeCents;
    employer += employerCents;
    weeks.push({
      monday: mIso, scheduleId: schedule.id, classNo: row.classNo, category,
      employeeCents, employerCents, classZCents,
    });
  }

  if (belowFloor) {
    warnings.push('Monthly insurable earnings below TT$867.00 (Class I floor): no NIS contribution due.');
  }
  if (weeks.some(w => w.category !== 'STANDARD') && weeks.some(w => w.category === 'STANDARD')) {
    warnings.push('Age status changes within this month; contribution is split by week — show breakdown.');
  }

  return {
    year, month,
    countedMondays: counted,
    excludedUnpaidMondays: excludedUnpaid,
    classNo: lastClassNo,
    classLabel: lastClassNo ? ROMAN[lastClassNo] : null,
    monthlyEarningsForClassCents: monthlyEarnings,
    belowFloor,
    employeeCents: employee,
    employerCents: employer,
    totalCents: employee + employer,
    weeks,
    warnings,
  };
}
```

Implementation notes:

1. `ROMAN = [null,'I','II',...,'XVI']`.
2. If bands ever differ across schedules within a month and `partialMonthClassPolicy` is `monthlyRate`, the row lookup per Monday already handles it. If the class number is shown for the month, show it per line when it differs.
3. `actualPeriodInsurableBaseCents` must be supplied by the caller only when `partialMonthClassPolicy === 'actualPeriodEarnings'`; compute the same pro-rata basis used for gross pay (e.g., salary × paid days / working days in month), then add `variableInsurablePayCents`.
4. `employerCents` should come from `row.employerWeeklyCents` / `row.classZWeeklyCents` read from the table — **not** hard-coded `2 × employeeWeekly`. Although every 2026/2027 row has employer = 2 × employee, the schedule is the source of truth.
5. For Class Z categories, `classZCents` in the result equals the employer amount; display on the payslip as “Employer NIS (Class Z — employment injury only)”, separate from employee net pay.
6. All sums are integer cents. No rounding is required anywhere in the NIS calculation. (If a UI or integration layer passes decimal dollars, convert to cents with `Math.round(x * 100)` at the boundary.)
7. `weeks` is the audit trail: it directly lists the Monday dates, schedule, class, age category, and employee/employer amounts. This drives the “why NIS = $X” drawer (Track 13) and the Monday list on the payslip (Track 8).

### 7.7 What to display on the payslip / working drawer

For a standard full month:

> **NIS (Class XII):** Employee $122.00/week × 5 Mondays (2, 9, 16, 23, 30 Nov 2026) = **$610.00**
> **Employer NIS (Class XII):** $244.00/week × 5 = **$1,220.00**

For a partial month:

> **NIS (Class XII, $10,000/month):** 3 contribution weeks — Mondays 15, 22, 29 Jun 2026 (employment from 17 Jun 2026; week of 15 Jun counted in part) → $122.00 × 3 = **$366.00**
> Policy note: “Part-month weeks counted by contribution week overlap (default).”

For an age transition:

> 2 weeks standard Class XII: $122.00 × 2 = $244.00; 3 weeks Class Z (age 65 from w/c 15 Jun 2026): employee $0.00, employer $18.30 × 3 = $54.90. Total employee $244.00; employer $542.90.

For a below-floor employee:

> Monthly insurable earnings $800.00 is below the Class I floor of $867.00 (TT$200.00/week). No NIS contribution is due. (If this employee was already insured before 5 September 2016, enable the legacy low-earner exception — Class I.)

---

## 8. Edge-case rules table (implementation summary)

Legend: **Weeks** = counted contribution weeks (Mondays); **Class basis** = monthly insurable earnings used for band lookup; **Emp** = employee NIS; **Er** = employer NIS. “Default” = recommended app behaviour.

| # | Scenario | Weeks counted | Class basis | Employee NIS | Employer NIS | Confidence / rule |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Full calendar month; age 16–59; monthly insurable earnings $867.00–$13,599.99 | All Mondays in month (4 or 5) | Monthly insurable earnings → published Monthly Earnings band (inclusive ends) | `employeeWeekly[class] × count` | `employerWeekly[class] × count` | **[CONFIRMED]** Reg. 3, NIBTT schedule |
| 2 | Full month; earnings ≥ $13,600.00 | All Mondays | Class XVI | $169.50 × count (2026) / $200.80 (2027) | $339.00 × count (2026) / $401.60 (2027) | **[CONFIRMED]** top class, no upper limit |
| 3 | Full month; earnings < $867.00 (< $200/wk) | 0 | No class (uninsurable) | $0 | $0 | **[CONFIRMED]** s.29(2)(a)(iv). Legacy pre-5-Sep-2016 insured → Class I (flag) |
| 4 | Four-Monday vs five-Monday month | Monday count | Unchanged | Weekly × 4 vs × 5 | Weekly × 4 vs × 5 | **[CONFIRMED]** 2026 five-Monday months: Mar, Jun, Aug, Nov; 2027: Mar, May, Aug, Nov |
| 5 | Employee joins mid-month | Default `overlap`: Mondays whose Sun–Sat week overlaps employment (incl. partial start week). Alt `strictMondays`: Mondays on/after start date | Default `monthlyRate`: full monthly contractual insurable base + extras paid in month (A2). Alt `actualPeriodEarnings` | Weekly × counted weeks | Weekly × counted weeks | **[REASONED]** statute Reg. 3(1)+“includes any part of a week”; **NIBTT practice not published**. Default marked A1/A2 |
| 6 | Employee leaves mid-month (last date worked) | Same as #5, using last date worked; a Sunday last day counts that new week under `overlap` | As #5 (full monthly rate default) | Weekly × counted weeks; deduct from final pay | Weekly × counted weeks | **[REASONED]**; also s.38A Termination Certificate within 30 days (contribution-year totals + weeks) **[CONFIRMED]** |
| 7 | Unpaid leave — whole month | 0 | n/a (no earnings) | $0 | $0 | **[ASSUMPTION A3]** based on “week … that an employee works” / no pay = no NIS; NIBTT not explicit for no-pay leave |
| 8 | Unpaid leave — part of month | Exclude only weeks with **no paid working day**; other weeks count fully | Default: full monthly base + extras (A2/A4). Alt: actual reduced earnings | Weekly × remaining weeks | Weekly × remaining weeks | **[ASSUMPTION A4]** Whole-week granularity; do not pro-rate weekly amount |
| 9 | Paid vacation / paid public holiday / paid sick leave | All Mondays | Includes paid leave pay + extras | Normal | Normal | **[CONFIRMED]** paid leave is normal insurable employment |
| 10 | Employee receiving NIBTT sickness/maternity/injury benefit | Exclude weeks covered by benefit (credited) | Class from earnings otherwise payable | $0 for those weeks (no deduction) | $0 for those weeks (NIBTT credits) | **[CONFIRMED]** Reg. 14; S2 “Benefit Credits”; S6 |
| 11 | Bonus / commission / overtime / acting / housing / COLA etc. paid in month | All Mondays in that month | Monthly base **+ insurable extras paid that month** (can raise class for month only) | New class weekly × weeks | New class weekly × 2 × weeks (read table) | **[CONFIRMED]** NIBTT earnings list + “for the particular pay period”; S10, S11 |
| 12 | Retroactive salary increase / arrears paid in later month | All Mondays in the month **paid** | Include arrears in month paid; adjust class only from month paid | Class monthly × weeks | Class monthly × weeks | **[CONFIRMED guidance]** S11; spreading back is not stated |
| 13 | Severance pay | — | Not earnings | No NIS on severance | No NIS on severance | **[CONFIRMED]** S10 |
| 14 | Turns **16** mid-month | All Mondays remain counted | From birthday transition: standard class (class from monthly earnings) | Default: $0 for weeks before transition (Class Z), full employee share from birthday week (A5) | Class Z amount for pre-transition weeks, employer weekly from transition week | **[ASSUMPTION A5]** transition convention; **age bands confirmed** (under 16 = Class Z) |
| 15 | Turns **65** mid-month | All Mondays remain counted | Class from monthly earnings still needed for Class Z weekly amount | $0 from transition week onward; normal before | Class Z weekly × weeks from transition; employer weekly before | **[ASSUMPTION A5]**; age 65+ = Class Z confirmed |
| 16 | Age 60–64, in receipt of retirement benefit, returned to work on/after 1 Mar 2004 | All Mondays | Class from earnings (for Class Z amount) | $0 | Class Z weekly × weeks | **[CONFIRMED]** S8, S12; flag-based, not automatic at 60 |
| 17 | Age 60–64, **not** receiving a retirement benefit | All Mondays | Normal class | Normal | Normal | **[CONFIRMED]** 60 alone does not trigger Class Z |
| 18 | Under 16, not yet turned 16 | All Mondays | Class from earnings (for Class Z amount) | $0 | Class Z weekly × weeks | **[CONFIRMED]** S8, S9 |
| 19 | Under 16 or 65+ AND earnings < $867/month | 0 | Below floor | $0 | $0 (recommend same floor test) | **[ASSUMPTION A7]** NIBTT silent on Class Z below floor; flag for confirmation |
| 20 | January 2026 / January 2027 (rate change) | All Mondays in Jan (4) | New schedule for all Mondays | New weekly × 4 | New weekly × 4 | **[CONFIRMED]** effective dates 5 Jan 2026 and 4 Jan 2027 are first Mondays; still select schedule per Monday |
| 21 | 53-Monday calendar year (e.g., 2029, 2035) | Monthly counts sum to 53 | Unchanged | Weekly × 53 over the year | Weekly × 53 over the year | **[CONFIRMED by calendar]** do not hard-code 52 |
| 22 | Vacation pay paid in advance | Count Mondays in each month the advance covers (NI 184 per month) | Class for each month | Deduct per month | Remit per month | **[CONFIRMED]** S11 “Payment in Advance” |
| 23 | Suspension with pay reduced then reinstated | Treat as if no loss of earnings for the affected weeks; make adjustment contributions | Original class | Adjustment for underpaid weeks | Adjustment | **[CONFIRMED]** S11 “Reinstatement of Pay” |
| 24 | Multiple employments | Each employer counts its own Mondays and remits | Each employer independently | Each employer deducts | Each employer pays | **[CONFIRMED]** S11; NIBTT aggregates at year end; out of app scope |
| 25 | Unpaid apprentice | All Mondays | n/a | $0 | $1.00 × Mondays | **[CONFIRMED]** S8, S9; separate from Class Z table |
| 26 | Monthly-paid but earnings change (raise/pay cut) | All Mondays | New monthly earnings from the month the new pay is **paid** | New class weekly × weeks | New class weekly × weeks | **[CONFIRMED]** “class follows the earnings in the period” — S10/S11 |
| 27 | Partial-month joiner then bonus | Per #5 | Full monthly base + bonus paid (A2) | Class weekly × counted weeks | Class weekly × counted weeks | **[ASSUMPTION A2]** combined with confirmed bonus rule |
| 28 | Below-floor employee receives one-off bonus pushing month above $867 | All Mondays | Class I for that month if monthly insurable earnings ≥ $867 | $14.60 × Mondays | $29.20 × Mondays | **[REASONED / low confidence]** employment may be uninsurable at engagement; flag to NIBTT |

---

## 9. Worked reference calculations

All amounts TT$. “Er” = employer. 2026 schedule unless stated.

### 9.1 Full months

| Employee | Monthly earnings | Class | Weekly emp / er | 4 Mondays (emp / er) | 5 Mondays (emp / er) |
| --- | --- | --- | --- | --- | --- |
| Below floor | $800.00 | none | — | $0 / $0 | $0 / $0 |
| Floor | $867.00 | I | $14.60 / $29.20 | $58.40 / $116.80 | $73.00 / $146.00 |
| Class I upper | $1,472.99 | I | $14.60 / $29.20 | $58.40 / $116.80 | $73.00 / $146.00 |
| Class II lower | $1,473.00 | II | $21.30 / $42.60 | $85.20 / $170.40 | $106.50 / $213.00 |
| Class II upper | $1,949.99 | II | $21.30 / $42.60 | $85.20 / $170.40 | $106.50 / $213.00 |
| Class III lower | $1,950.00 | III | $28.60 / $57.20 | $114.40 / $228.80 | $143.00 / $286.00 |
| Mid | $8,000.00 | X | $97.70 / $195.40 | $390.80 / $781.60 | $488.50 / $977.00 |
| Mid | $10,000.00 | XII | $122.00 / $244.00 | $488.00 / $976.00 | $610.00 / $1,220.00 |
| Class XIV | $12,000.00 | XIV | $149.90 / $299.80 | $599.60 / $1,199.20 | $749.50 / $1,499.00 |
| Class XV upper | $13,599.99 | XV | $163.60 / $327.20 | $654.40 / $1,308.80 | $818.00 / $1,636.00 |
| Ceiling | $13,600.00 | XVI | $169.50 / $339.00 | $678.00 / $1,356.00 | $847.50 / $1,695.00 |
| Above ceiling | $20,000.00 | XVI | $169.50 / $339.00 | $678.00 / $1,356.00 | $847.50 / $1,695.00 |

### 9.2 Class Z (2026)

| Monthly earnings | Class | Class Z weekly | 4 Mondays (employer only) | 5 Mondays (employer only) |
| --- | --- | --- | --- | --- |
| $2,000.00 | III | $4.30 | $17.20 | $21.50 |
| $10,000.00 | XII | $18.30 | $73.20 | $91.50 |
| $15,000.00 | XVI | $25.43 | $101.72 | $127.15 |

Employee NIS = $0 in all Class Z cases.

### 9.3 Partial month (June 2026, 5 Mondays)

| Scenario ($10,000/month, Class XII) | Counted Mondays | Weeks | Employee NIS | Employer NIS |
| --- | --- | --- | --- | --- |
| Joins Wed 17 Jun (overlap default) | 15, 22, 29 | 3 | $366.00 | $732.00 |
| Joins Wed 17 Jun (`strictMondays`) | 22, 29 | 2 | $244.00 | $488.00 |
| Joins Wed 24 Jun (overlap default) | 22, 29 | 2 | $244.00 | $488.00 |
| Last day Fri 26 Jun (overlap default) | 1, 8, 15, 22 | 4 | $488.00 | $976.00 |
| Last day Sun 28 Jun (overlap default) | 1, 8, 15, 22, 29 | 5 | $610.00 | $1,220.00 |
| Unpaid leave Mon 8 – Fri 19 Jun | 1, 22, 29 | 3 | $366.00 | $732.00 |
| Whole-month unpaid leave | none | 0 | $0.00 | $0.00 |
| Turns 65 Wed 17 Jun (`weekOfBirthday`) | 1, 8 standard; 15, 22, 29 Class Z | 2 + 3 | $244.00 | $488.00 + $54.90 = $542.90 |
| Turns 65 Wed 17 Jun (`asOfMonday`) | 1, 8, 15 standard; 22, 29 Class Z | 3 + 2 | $366.00 | $732.00 + $36.60 = $768.60 |
| Bonus $3,000 paid in June (Class X → XV if base $8,000) | 1, 8, 15, 22, 29 | 5 | $818.00 (base $488.50) | $1,636.00 (base $977.00) |

### 9.4 2027 comparison ($10,000/month, Class XII)

| Month type | Employee weekly | Employer weekly | Employee NIS | Employer NIS |
| --- | --- | --- | --- | --- |
| 4 Mondays | $144.60 | $289.20 | $578.40 | $1,156.80 |
| 5 Mondays | $144.60 | $289.20 | $723.00 | $1,446.00 |

### 9.5 Bonus in a 4-Monday month (2026) — class jump table

| Base salary | Bonus | Monthly insurable earnings | Class change | Employee weekly change | 4-Monday employee NIS change | 4-Monday employer NIS change |
| --- | --- | --- | --- | --- | --- | --- |
| $8,000 | $3,000 | $11,000 | X → XIII | $97.70 → $135.30 | +$150.40 | +$300.80 |
| $8,000 | $5,000 | $13,000 | X → XV | $97.70 → $163.60 | +$263.60 | +$527.20 |
| $10,000 | $3,000 | $13,000 | XII → XV | $122.00 → $163.60 | +$166.40 | +$332.80 |
| $15,000 | $10,000 | $25,000 | XVI → XVI | no change | $0.00 | $0.00 |

---

## 10. Assumptions, open questions and NIBTT confirmation

### 10.1 Assumption register

| ID | Assumption (default) | Why it is an assumption | Alternative / setting | Risk if wrong |
| --- | --- | --- | --- | --- |
| **A1** | Partial-month weeks counted by **contribution-week overlap** (a Monday counts if its Sunday–Saturday week overlaps any day of employment in the month) | Reg. 3(1) and “includes any part of a week” support it, but NIBTT has no worked example for joiners/leavers | `strictMondays`: only Mondays on/after start date and on/before last date | ±1 contribution week (~$14.60–$169.50 employee; 2× employer) for joiners Tue–Sat and leavers on Sunday |
| **A2** | Partial-month class determined on **full monthly contractual insurable earnings + extras paid in the month** | NIBTT says class is “for the particular pay period” but does not say how a part-month payout maps to the monthly bands | `actualPeriodEarnings`: use actual insurable pay for the part-month | Large: a late-month joiner on $10,000 could be Class III instead of Class XII if actual pay is used |
| **A3** | Whole-month unpaid leave → 0 contribution weeks, $0 NIS | NIBTT says “each week … that an employee works”; no explicit no-pay-leave rule | None (conservative reading) | Low |
| **A4** | Partial unpaid leave → exclude only weeks with **no paid working day**; keep class on full monthly rate; no pro-rating of weekly amounts | Derived from “week or part of a week” and benefit-credit practice; NIBTT silent | Allow employer to select unpaid weeks manually; `actualPeriodEarnings` class option | Medium: 1 week per fully unpaid week |
| **A5** | Age 16 / 65 transition starts with the **contribution week containing the birthday** (default), matching NIBTT's pension-start “Monday of the week in which Retirement Age was reached” | NIBTT's pension payment rule is the closest published convention; contributions guidance is silent | `asOfMonday`: status as at each Monday (next Monday if birthday Tue–Sun) | At most 1 week difference at the transition; small dollar impact |
| **A6** | Employer weekly amounts are read from the table (not hard-coded 2 × employee) | 2026/2027 happen to be exactly 2×, but the table is the legal source | None | Future schedules might round employer amounts differently |
| **A7** | Below-floor under-16 / 65+ / pensioner employees → no Class Z contribution | s.29(2)(a) makes employment under $200/week uninsurable; Class Z is an employer contribution for employed persons; NIBTT does not address the overlap | Offer a “charge Class Z anyway” toggle | Low; confirm with NIBTT |
| **A8** | Part-month boundary: only Mondays whose date lies in the month being paid are counted (a partial week whose Monday falls in the prior/next month is not counted in this month) | Follows from reg. 3(2) “Mondays in that month” and the one-month NI 184 period, but NIBTT has no example | None (structural) | Could forgo/advance one week at the month edge for a joiner/leaver; document in help text |

### 10.2 Not-assumptions (explicitly confirmed)

- Monthly NIS = weekly amount × number of Mondays in the month.
- Full-month contribution weeks in 2026: Jan 4, Feb 4, Mar 5, Apr 4, May 4, Jun 5, Jul 4, Aug 5, Sep 4, Oct 4, Nov 5, Dec 4. 2027: Jan 4, Feb 4, Mar 5, Apr 4, May 5, Jun 4, Jul 4, Aug 5, Sep 4, Oct 4, Nov 5, Dec 4.
- Monthly-paid class uses the published Monthly Earnings column; boundaries are lower-inclusive and upper-inclusive at `.99`; $1,473.00 is Class II; $13,600.00 is Class XVI.
- Class Z = employer-only Class Z weekly amount by class; employee $0; no deduction from wages.
- Class Z eligibility: under 16; 65+; 60–64 recipient of Retirement Benefit who returned to work on/after 1 March 2004.
- The “Monthly Contribution” column in the NIBTT PDFs is for voluntary contributions (= weekly × 52/12) and must not be used for monthly-paid payroll.
- Bonus/commission/overtime/listed allowances are included in the month's earnings and can change the class for that month only; severance is not earnings; retroactive increases apply from the month paid.
- Sickness/maternity/injury benefit weeks: no NIS deduction, contributions credited.

### 10.3 Suggested questions for NIBTT (if the product owner wants written certainty)

Send to NIBTT Customer Care (`customercare@nibtt.net`) or the nearest Service Centre, quoting the employee's NIS number and the payroll month:

1. For a monthly-paid employee who starts on [date] (not a Monday), how many contribution weeks should be reported on the NI 184 for that month: the Mondays on/after the start date, or every Monday whose contribution week (Sunday–Saturday) includes a day of employment?
2. For a monthly-paid employee who resigns with a last date worked of [Sunday date], is the contribution week beginning that Sunday due?
3. For an employee who joins or leaves mid-month, is the earnings class determined from the full monthly salary (e.g., $10,000 → Class XII) or from the salary actually paid for the part-month?
4. For an employee who turns 16 or 65 on [mid-month date], is the first week at the new status the week containing the birthday or the first Monday after it?
5. For unpaid leave, which contribution weeks are excluded — only weeks with no pay at all, or proportionately by unpaid days?
6. Is a Class Z contribution due for an under-16 / 65+ employee whose earnings are below $200 per week?

Ask for the answer in writing (email or stamped letter) and record it; the app's settings already allow switching A1, A2 and A5 without code changes.

### 10.4 Items to align with other tracks

- **Track 1 (rate tables):** the schedule data model here expects each row to carry both weekly and monthly bands, employee/employer weekly, and Class Z weekly; 2026 and 2027 tables are reproduced in §4.
- **Track 3 (Health Surcharge):** the same Monday list drives Health Surcharge, but its age exemptions (under 16, 60+) and emolument thresholds are separate from NIS Class Z; do not share the age flag blindly.
- **Track 5 (tax deductibility):** the 70% employee NIS deduction is based on the employee NIS actually deducted for the year (52 weeks usually; 53 in 53-Monday years), not on 52/12 averages.
- **Track 6 (benefits matrix):** the `insurable` flag on each earnings component feeds the monthly class calculation.
- **Track 8 (payslip fields):** show class, weekly amounts, Monday count and Monday dates; employer NIS shown separately from net pay.
- **Track 9 (test matrix):** §9 supplies ready-made expected outputs for 4 vs 5 Mondays, boundaries ($867, $1,472.99/$1,473, $13,599.99/$13,600), mid-month joiners/leavers, and age transitions.
- **Track 11 (IndexedDB):** store the rate schedule table with effective dates, and snapshot the class, Monday dates, per-Monday breakdown and totals in each payslip record so historic payslips never recalculate.

---

## 11. References

1. NIBTT, *Registration – Contributions* — https://www.nibtt.net/Registration_09/emp_contribution_2.html (accessed 23 Dec 2026).
2. NIBTT, *An Employer's Guide to NIS* (PDF; “last updated January 2008”) — https://www.nibtt.net/Downloads/emp-guide-rev.pdf (accessed 23 Dec 2026).
3. NIBTT, *Earnings Classes and Contributions from 05 January 2026* (PDF) — https://nibtt.net/Contribution_Rates/NISContributions_20260105.pdf (accessed 23 Dec 2026).
4. NIBTT, *Earnings Classes and Contributions from 4th January 2027* (PDF) — https://www.nibtt.net/Contribution_Rates/NISContributions20270104.pdf (accessed 23 Dec 2026).
5. *Legal Notice No. 487 of 2025*, National Insurance (Contribution) (Amendment) Regulations, 2025, Trinidad & Tobago Gazette Vol. 64 No. 190, 31 Dec 2025 — https://www.printery.gov.tt/e-gazette/2025/Legal%20Notices/Legal_Notice_No._487_of_2025.pdf (accessed 23 Dec 2026).
6. *National Insurance Act*, Chap. 32:01 (consolidated unofficial versions via laws.gov.tt, rev. 106056 and related revisions) — e.g. https://laws.gov.tt/ttdll-web/revision/download/106056?type=act (accessed 23 Dec 2026).
7. *National Insurance (Contribution) Regulations* (GN 63/1972, as amended), consolidated in the Laws of Trinidad & Tobago — via https://laws.gov.tt/ttdll-web/revision/download/51413?type=act and https://www.printery.gov.tt/e-gazette/2013/Legal%20Notice/Legal%20Notice%20No.%2045%20of%202013.pdf (accessed 23 Dec 2026).
8. NIBTT, *Registration – Contributions* (what are contributions; exceptions/Class Z) — https://www.nibtt.net/Registration_09/emp_contribution.html.
9. NIBTT, *Earnings Classes, Contribution Rates and Benefit Rates* — https://www.nibtt.net/Contribution_Rates/rates.html.
10. NIBTT, *Registration – Employee Earnings* — https://www.nibtt.net/Registration_09/emp_earnings.html.
11. NIBTT, *Registration – Method of Payments* — https://www.nibtt.net/Registration_09/emp_payments.html.
12. NIBTT, *Contributions FAQs* — https://nibtt.net/faq/cont_FAQs_all.html.
13. NIBTT, *Retirement Benefit II* — https://nibtt.net/benefits_09/ben_retirement_II.html.
14. NIBTT forms and instructions: NI 184 — https://www.nibtt.net/NI_Forms/NI184-rev.pdf; NI 187 — https://www.nibtt.net/NI_Forms/NI%20187.pdf; *Completing the NI 184* — https://www.nibtt.net/Downloads/Employer_Guide_184_187.pdf; *Online NI Payment Guidelines* — https://www.nibtt.net/NI_Payment_Registration/Instructions-2-Online%20Payment.html.
15. NIBTT, *Tenth Actuarial Review of the National Insurance System as of 30 June 2016* — https://nibtt.net/Actuarial_Review/Tenth%20Actuarial%20Review_NIS_Final%20Report.pdf.
16. NIBTT, *Employers – Penalties and Interest* — https://www.nibtt.net/Registration_09/emp_penalties_interest.html.
17. PwC, *Worldwide Tax Summaries – Trinidad and Tobago: Corporate – Other taxes* (reviewed 2 June 2026) — https://taxsummaries.pwc.com/trinidad-and-tobago/corporate/other-taxes.
18. TriblockHR, *A raise that crosses an NIS class boundary* (26 Oct 2026) — https://triblockhr.com/trinidad-tobago-nis-class-change-raise/; *Reconciling the NIS contribution schedule to the run* — https://triblockhr.com/trinidad-tobago-nis-contribution-schedule/.
19. Cross-check calculators (secondary): TT Paysheet — https://ttpaysheet.com/articles/why-nis-changes-every-month-trinidad; Activ Services — https://activ-services.co/payroll-calculator; Ascensio — https://www.ascensiott.com/business-services/payroll-calculator.html; TaxDash — https://www.taxdash.app/blog/nis-contributions-trinidad.

---

*End of Track 2 report.*

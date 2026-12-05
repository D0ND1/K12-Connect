# Data integrity report

**Boston Public Schools hackathon dataset**
5 December 2026

This is an integrity audit of `data/schools/`, not a condition assessment and not Boston Public Schools policy. Simulated findings are synthetic. Public figures were checked against each other, not re-audited back to the publishing agency. Nothing in `data/` was changed.

## Summary

The building key is sound, and the simulated tables agree with each other on that key. The failures are in identity, units, and rows that repeat a total.

Five problems change a student count or a dollar figure if the files are used as printed.

| If you do this | The file gives you | The defensible figure |
|---|---|---|
| Sum `ENROLLMENT_SY2026` across buildings | 47,703 students | 44,416, the DESE SY2026 district total |
| Treat the FY27 “real anchor” as the BPS capital plan | 51 projects, $659,927,256 | 39 projects, $579,188,087 |
| Read `GHG_MTCO2E_2023` as metric tons | Adams Elementary emits 178,703 tons | About 176 metric tons. The stored number is kilograms. |
| Add the “Repair: Poor/Critical only” option | $1.25 billion at the midpoints | $728 million of condition-4 and condition-5 repairs in the systems table |
| Include every system in the repair backlog | $1.11 billion | $63.1 million of that sits on systems BuildBPS 2015 recorded as not present |

Grade counts, race shares, low-income percentages, BuildBPS building facts, BERDO 2023 fuel totals, facility condition index, and work-order keys all check out. The 30 condition reports mostly reproduce the systems table once their three rating scales are translated, and they also copy the bad school links. A priority list built from the master as printed counts two high-poverty schools twice and leaves six open schools off the list entirely. Handling rules are at the end.

## How this was checked

Queries were run read-only against `data/schools/schools.sqlite`, then checked back to the CSVs where a total depended on row shape (capital projects, enrollment, BERDO). School locations were compared with `PUBLIC_schools_directory.csv` (MassGIS) using straight-line distance. Greenhouse gas was compared with the gas and electricity already stored on the same building row. The 30 simulated condition reports and 12 subcommittee minutes were read from the PDFs and compared with the systems table and the master. Boston’s SY2026 school rows in the statewide enrollment file match the Boston file exactly: 105 schools, same codes, same totals.

A separate stress test in `checks/stress_test.py` (`checks/results.md`, summary in `checks/FINDINGS.md`) reaches the same five failures. This report is the packaged account of what those failures do to a total.

## 1. Buildings are tied to the 2015 school

`DERIVED_school_buildings.csv` joins a building to a school with the DOE id BuildBPS recorded in 2015-16, then copies that school’s SY2026 enrollment, name, and low-income share onto the building.

Wherever a code is present, the enrollment matches DESE exactly: 111 building rows, zero mismatches. The break is which building receives the code.

### A school that is not in the building

Ten buildings carry 3,713 student-records for a school whose current MassGIS address is somewhere else. On seven of them the building name and the school name are different schools. On three, the name still matches a school that has moved.

| Building | What the row counts | Students | Where that school is now |
|---|---|---:|---|
| BPS-051 UP Academy Boston | Murphy K-8 | 833 | 1 Worrell Street, 4.4 km |
| BPS-037 Kenny Elementary | Holland Elementary | 628 | 85 Olney Street, 2.7 km |
| BPS-110A Boston Community Leadership Academy | Ruth Batson Academy | 584 | 315 Mt Vernon Street, 8.7 km |
| BPS-025 Quincy Upper | Quincy Upper | 575 | 900 Washington Street, 419 m |
| BPS-008B Dorchester Academy | Harvard-Kent | 315 | 50 Bunker Hill Street, 8.4 km |
| BPS-074 Dearborn STEM Academy | Gardner Pilot Academy | 296 | 30 Athol Street, 5.8 km |
| BPS-045A Another Course to College | Another Course to College | 244 | 612 Metropolitan Avenue, 9.7 km |
| BPS-097 McKinley Middle | Melvin H. King South End Academy | 80 | 90 Warren Avenue, 2.8 km |
| BPS-131 McKinley Preparatory | Melvin H. King South End Academy | 80 | 90 Warren Avenue, 2.1 km |
| BPS-081A Horace Mann School for the Deaf | Horace Mann School for the Deaf | 78 | 28 Walker Street, 6.5 km |

Quincy Upper is the soft case: 419 metres can be a relocation onto the next block. The other nine are a different site.

BPS-106 is a rename, not a bad site. The building is still called Burke, and it now houses Albert D. Holland School of Technology (526 students) at the same address, 60 Washington Street.

### The current school is often missing

Six schools with SY2026 enrollment are attached to no building: 2,705 students, 6.1 percent of the district. Five of them sit on a master building that shows a different school, or none.

| School | Students | Distance to a master building | What that building shows |
|---|---:|---|---|
| Sarah Roberts Elementary | 684 | 45 m from BPS-005, 105 Cummins Highway | Irving Middle. No school. Status “Swing space”. |
| Mattahunt Elementary | 580 | 61 m from BPS-003, 100 Hebron Street | The Mattahunt building. No school. Status “Leased to partner”. |
| Dearborn STEM Academy | 565 | 10 m from BPS-074, 35 Greenville Street | Gardner Pilot’s 296 students. Status “Occupied - school”. |
| Kenny Elementary | 315 | 7 m from BPS-037, 19 Oakton Avenue | Holland’s 628 students. Status “Occupied - school”. |
| Boston Collaborative High | 282 | 19 m from BPS-051, 215 Dorchester Street | Murphy K-8’s 833 students. Status “Occupied - school”. |
| Dever Elementary | 279 | Not in the MassGIS directory | BPS-069 (Dever) has code `00075892`, no enrollment, status “Administrative/other use”. |

`BUILDING_STATUS_SIM` was derived from whether the master row has enrollment, so it agrees with the master and still mislabels these buildings. A rule that says “do not invest in buildings that are vacant, leased, or swing space” would pass over Mattahunt and Sarah Roberts, which enroll 1,264 students between them, and would treat Dearborn, Kenny, and the Dorchester Street building as occupied by the wrong school.

**Use this instead.** Re-link schools to buildings by address from `PUBLIC_schools_directory.csv` before any decision about who occupies a building. Until that is done, treat `DESE_SCHOOL_CODE`, `ENROLLMENT_SY2026`, `LOW_INCOME_PCT_SY2026`, and `BUILDING_STATUS_SIM` as unverified for the buildings in the two tables above.

## 2. Multi-building schools store the whole school on every building

Eleven DESE codes are spread across 23 buildings, and each building carries the school’s full SY2026 total.

| Way of counting | Students |
|---|---:|
| DESE district total, SY2026 | 44,416 |
| Each attached school code once | 41,711 |
| Sum of building rows | 47,703 |

The row sum is 5,992 above a once-per-school count. Of that, 3,760 is six schools that really do occupy two buildings and still should not be summed twice: Curley (955 extra), Eliot (779), Quincy Elementary (719), Warren-Prescott (544), Kilmer (391), Roosevelt (372). The other 2,232 is the wrong-code copies in section 1, the same students also counted on the building that has the school’s real address.

Against the district total, the row sum is high by 3,287 (7.4 percent), because the 5,992 extra copies are partly offset by the 2,705 students with no building.

**Use this instead.** Aggregate enrollment by `DESE_SCHOOL_CODE` before any per-student or per-building figure. Do not divide a school’s enrollment by one building’s floor area when the school has two buildings, and do not add the buildings.

## 3. The 2023 emissions column is kilograms

`GHG_MTCO2E_2023` is named as metric tons of CO2 equivalent. On 117 buildings the stored value matches a kilogram estimate from that row’s own gas and electricity, median ratio 1.02. Read as tons, it is about a thousand times too high.

Adams Elementary is the worked example: 41,336 square feet, gas 2,755,978 kBtu, electricity 408,756 kBtu, stored GHG 178,703. Those fuels imply about 176 metric tons.

The fuels themselves are consistent. Site EUI matches fuel use divided by the BERDO floor area within 15 percent on every linked building, and the 118 linked buildings reproduce the 2023 BERDO file exactly. The 2017–2022 BERDO files report greenhouse gas per square foot at a median near 0.0036. The 2023 file jumps to 4.34. The unit changed in the source year, and the derived column labeled the new figure as metric tons.

**Use this instead.** Divide `GHG_MTCO2E_2023` and the 2023 BERDO emissions field by 1,000 before any comparison with earlier years or with a ton-based factor.

Two related energy problems do not change the unit, and they do change which building the number belongs to.

- Nine BERDO addresses are attached to more than one building, so those buildings share one energy record. Pairs include 11 Charles Street, 20 Warren Street, 75 Malcolm X Boulevard, and 885 Washington Street.
- For 22 linked buildings the BERDO floor area is more than 25 percent off the BuildBPS floor area. Quincy’s modulars (BPS-126) are 16,960 square feet in BuildBPS and 212,079 in BERDO. Horace Mann (BPS-081A) is 34,220 versus 201,824.
- Twenty-three buildings have no BERDO row.

## 4. Capital budgets are copied once per map pin

The capital-plan files are map features, one row per location. When one project number covers several schools, every row carries the full project budget, and the copies are identical. Summing rows counts the project once per pin.

`SIMULATED_district_context.json` records this as the real anchor for the exercise: 51 BPS projects and $659,927,256. That is the FY27 row count and the FY27 row sum. The file has 39 project numbers. One budget per project number is $579,188,087. The anchor is high by $80,739,169 (13.9 percent).

The same structure in the earlier plans, department filtered to Boston Public Schools:

| Plan | Rows | Projects | Sum of rows | One budget per project | Overstatement |
|---|---:|---:|---:|---:|---:|
| FY24 | 152 | 54 | $2.669 billion | $895 million | $1.774 billion (198%) |
| FY25 | 81 | 72 | $1.458 billion | $1.280 billion | $178 million (14%) |
| FY26 | 73 | 47 | $2.001 billion | $1.150 billion | $851 million (74%) |
| FY27 | 51 | 39 | $660 million | $579 million | $81 million (14%) |

FY27 repeats include Bathroom Improvements at Various Schools (2 × $27,000,000), Renew Boston Trust Phase 3C (2 × $25,192,387), and Door Alarms Upgrades at 6 Schools (6 × $1,200,000).

**Use this instead.** Take one `total_budget` per `project_number`. For the anchor, use 39 projects and $579,188,087. Expended does not exceed budget on the FY27 BPS rows, and `total_budget` matches `total_budget_separate`, so the defect is the repeated row, not a second conflicting budget field.

## 5. The repair option and the systems table are different bills

Within the systems table the arithmetic holds. Facility condition index equals total repair cost divided by total replacement cost, maximum absolute error 0.0005 across 141 buildings. Repair never exceeds replacement. Condition, label, and urgency agree.

The cost-options file does not use that repair total. The option labeled “Repair: Poor/Critical systems only” has midpoint 1.67 times the summed repair cost of condition-4 and condition-5 systems (median). On 131 of 137 buildings with a Poor or Critical backlog, that backlog falls outside the option’s own low-to-high range. One building reaches 15.8 times. Summed across buildings, the option midpoints are $1.25 billion and the Poor/Critical system repairs are $728 million. The option sits closer to the whole 18-system backlog (median 1.13) than to the Poor/Critical slice it is named for. Four buildings have a priced repair option and no Poor or Critical systems.

On top of that, 122 system rows have basis “BuildBPS 2015: not present” and still carry condition 4 or 5 and $63,082,000 of repair cost, 5.7 percent of the $1.11 billion backlog. Fire sprinklers at BPS-031 are condition 4, $247,000, deficiency “Corrosion at dry-pipe valve,” on a system the 2015 source said was not in the building. For sprinklers, “not present” can be a real deficiency. For a roof or a ventilation system, the same basis more often means the 2015 survey did not rate it, and the deficiency text then describes a system the basis says is absent.

**Use this instead.** Rank condition from the systems table, and say which repair number you are using. Drop or separately flag the “not present” rows before a backlog total, except where absence itself is the deficiency you mean to fund.

## 6. The condition reports use three scales, and they inherit the bad links

Thirty simulated facility-condition assessments cover 30 of the 141 buildings, ten from each of three fictional firms. Each report rates the same 18 systems as the table. Year built, floor area, and the enrollment stored on the master match in all 30. That includes the wrong headcount. The Kenny report (BPS-037, Granite Peak, 9 September 2025) is titled Kenny Elementary and states 628 students, which is Holland’s enrollment. The UP Academy report (BPS-051) states 833, which is Murphy K-8. The Boston Community Leadership Academy report (BPS-110A) states 584, which is Ruth Batson Academy.

The three firms do not use the table’s 1-to-5 scale.

| Firm | Scale on the PDF | How it lines up with the systems table |
|---|---|---|
| Harborline (Consultant A) | 1 Excellent through 5 Critical | Same scale. 179 of 180 system ratings match. All 180 repair costs match. |
| Commonwealth (Consultant B) | Good / Fair / Poor / Failed | Maps to 2 / 3 / 4 / 5. 178 of 180 match. The other two are Excellent (1) in the table and Good on the PDF. B has no Excellent. |
| Granite Peak (Consultant C) | Percent of expected service life remaining | Does not determine the 1-to-5 score. A system at 0% life remaining is condition 2, 3, 4, or 5 (13, 23, 10, and 6 systems). “Not present” is only ever condition 4 or 5 (9 and 6). |

Consultant B prints one deferred-maintenance total per building, rounded to the nearest $0.1 million. On all 10 of B’s buildings that total is within 2 percent of the sum of all 18 repair costs, not the Poor/Critical subset. BPS-101 is the clear case: the PDF says $10.6 million, Poor and Critical repairs are $0, and all 18 systems sum to $10.6 million.

`ASSESSED_BY` does not say which PDF a row came from. Every one of the 30 buildings has its 18 systems split across all three firms in the table, while the PDF is a single firm covering all 18 systems, and the numbers still match the whole building.

One row disagrees. Harborline’s 17 October 2024 report on Boston Latin Academy (BPS-049) describes the roof as a 1998 membrane, rating 4, with active leaks, at a repair cost of $375,000. The systems table says that roof was replaced in 2016, condition Good, and the basis line says “replaced since 2016.” The repair cost is still $375,000. The narrative and the condition were not updated together.

**Use this instead.** Read Harborline ratings as the table’s 1-to-5 scores, and Commonwealth words as 2 through 5. Do not convert Granite Peak’s percent-remaining into a condition score. Do not filter the table to the firm named on the PDF. Treat the enrollment printed on a report as a copy of the master, with the same wrong schools.

## 7. The minutes name one building and describe another

Twelve simulated facilities-subcommittee minutes, January 2025 through November 2026. Five of them record parents from Quincy Elementary at 885 Washington Street saying classrooms are cold, the boiler must be broken, and, in two of those meetings, that the main entrance is not accessible.

BPS-123 is Quincy Elementary at 885 Washington Street. Its boiler is Good, with no deficiency. Heating distribution is Poor (“uneven heat in the cafeteria”). Accessibility is Good. The roof is Poor.

BPS-126 is the Quincy modulars, carried on the master as the same school’s second building. Its boiler is Poor (“past service life; frequent lockouts”). Accessibility is Fair (“main entrance has steps only”). The roof is Critical.

The comment is filed against the elementary school. The boiler failure and the stepped entrance are on the modulars. Uneven heat is on both, in different rooms. A search that joins the minutes to BPS-123 on the address will attach a failed boiler to a building whose boiler the systems table calls Good.

## 8. What that does to a priority list

The committee priorities in the district context say to favor the oldest buildings and the schools with the most low-income students, and to avoid buildings likely to close. Applied to the master as printed, “low-income students” is enrollment times low-income share, summed over buildings.

Occupied building rows sum to 31,709 low-income students. Counting each school code once sums to 28,405. The 3,304 difference is the same double count as in section 2, weighted by poverty share.

In the top 12 occupied buildings by that product, Murphy K-8 appears twice (BPS-001 and BPS-051, 554 low-income students each) and Holland Elementary appears twice (BPS-121 and BPS-037, 549 each). Four of the twelve slots are two schools. BPS-051 is the UP Academy building and BPS-037 is the Kenny building, so two buildings that do not house those schools sit in the priority list on the other school’s poverty count.

The six unattached schools are absent from every such list. Their low-income counts are Mattahunt 461, Dearborn STEM 461, Sarah Roberts 333, Dever 242, Boston Collaborative 236, and Kenny 185. Kenny’s 185 low-income students are the students actually at BPS-037. The list instead gives that building Holland’s 549.

**Use this instead.** Rank schools, then decide which of their buildings to touch. Drop `BUILDING_STATUS_SIM` as a closure filter until the school link is corrected. Mattahunt and Sarah Roberts are labeled leased and swing space and enroll 1,264 students between them.

## What is safe to use

- `BUILDING_ID` is unique: 141 rows, 141 ids, zero-padded (`BPS-031`). Every simulated table covers all 141 buildings. Systems are 18 per building, cost options are 4 per building, work orders have no orphan building. The README’s example `BPS-49` would not join.
- Enrollment history: on all 4,363 rows, pre-K through grade 12 plus ungraded equals `total_cnt`. For SY2026, race shares sum to 1 and female plus male sums to 1. Low-income percent on the master matches DESE for every linked school. The district row and the sum of school rows differ in 2 of 35 years (2002 and 2018, by 273 and 1 students). Summing the file without filtering `org_type` double-counts the district row.
- Projections cover all 105 SY2026 schools and no others. Grade-band actuals sum to the school total except for 13 schools, where the shortfall is exactly the ungraded SP students. There are 206 SP students in the district that year, and they sit in no grade band.
- Carried building facts (year, size, 2015 condition) match BuildBPS for all 141 buildings.
- Work orders: 18,969 tickets, 18,969 ids, opened between December 2021 and November 2026, none closed before opening, no negative hours or cost. Raw ticket counts track floor area (correlation about +0.75) and do not track condition. Per square foot, HVAC, roofing, and plumbing tickets correlate about +0.4 with the condition of those systems. Descriptions collapse to 100 templates once room numbers are removed. Of 909 tickets that are not closed, 463 were opened more than a year before the file ends.
- Energy Star scores on the master, where present, fall between 8 and 97.
- Statewide enrollment, Boston, SY2026: the same 105 schools and the same totals as `PUBLIC_enrollment_history.csv`.
- Harborline repair costs match the systems table on all 180 rated systems in that firm’s ten reports. Commonwealth’s building totals match the full repair sum within 2 percent.

## Handling rules

| File | Rule |
|---|---|
| `DERIVED_school_buildings.csv` | Building facts are usable. Re-link the school before using enrollment, low-income share, or occupancy. Divide `GHG_MTCO2E_2023` by 1,000. |
| `SIMULATED_building_attributes.csv` | Capacity and `FCI_SIM` are usable. Do not use `BUILDING_STATUS_SIM` to decide which buildings are empty. |
| `SIMULATED_building_systems.csv` | Usable. Decide explicitly what a “not present” row contributes to the backlog. |
| `SIMULATED_cost_options.csv` | Internally ordered, low never above high. Do not treat the repair option as the sum of Poor and Critical system costs. |
| `SIMULATED_work_orders.csv` | Usable per square foot. An open ticket from 2021 is not current workload. |
| `SIMULATED_enrollment_projection.csv`, `PUBLIC_enrollment_history.csv` | Usable at school level. Keep the district row out of any sum of schools. SP students are outside the grade bands. |
| `SIMULATED_district_context.json` | Replace the anchor with 39 projects and $579,188,087. The $180 million a year and the $900 million five-year capacity are stated arithmetic and were not re-derived from a source. |
| `PUBLIC_capital_plan_*.csv` | One budget per project number. |
| `PUBLIC_energy_monthly_bps.csv` | Drop exact duplicate invoices before a dollar total. Convert units before summing consumption. There is no building key; an address match shares bills across seven address pairs. |
| `energy_berdo/` | Rescale 2023 emissions before any multi-year trend. Do not assume one BERDO property is one school building. |
| `docs/SIMULATED_fca_reports/` | Translate Harborline as 1–5 and Commonwealth as Good=2 through Failed=5. Do not convert Granite Peak’s percent-remaining into a condition. The printed enrollment is the master’s, including the wrong school. |
| `docs/SIMULATED_meeting_minutes/` | A complaint naming Quincy Elementary matches the modulars’ boiler and entrance, not the elementary building’s boiler. |

## Traps that are real and do not, by themselves, change a finding above

- Every sqlite column is TEXT. Sort and compare with a numeric cast. An alphabetical compare reports cost-option lows above highs that are fine as numbers.
- The loader turned the text `N/A` into a blank. In BuildBPS, 112 renovation years were `N/A` in the CSV and are empty in sqlite. A blank is no longer distinguishable from a missing value.
- FY26 and FY27 capital CSVs repeat the headers `LAT` and `LON`. A dictionary-style reader keeps only the last pair. Sqlite stored the copies as `LAT.1` and `LON.1`. The pairs agree.
- BPS-022C has longitude +71.07. The Boston point is −71.07. One flipped sign plots the building in Asia.
- Five buildings have a DESE code that is not 8 digits (`004110305`, `00075892`, `004070405`, `004520505`, `004520504`) and match nothing in the enrollment history.
- Five buildings have no year built. They are flagged `YEAR_BUILT_IS_SIMULATED`, and no file holds the simulated year. Two buildings have no floor area (`BPS-024`, `BPS-022B`), so a per-square-foot figure cannot be computed for them.
- `DERIVED_msba_project_list.csv` was parsed from a PDF. District and school share one column, word order is scrambled in places (“Boston Day Boston Academy and Evening”), and the derived code is the district (`00350000` for all 46 Boston rows). It does not join to a school.
- The data dictionary’s row counts disagree with the loaded tables for several BERDO years and for BuildBPS. BuildBPS column names in the dictionary also differ from the file by trailing spaces.
- Utility invoices, as published: 4,933 rows repeat another invoice exactly (same account, fuel, dates, cost, and consumption) under a different `InvoiceID`, worth $19.5 million, 5.0 percent of $388.6 million billed, concentrated in 2019–2025. Natural gas is billed in therms, Mlbs, MMBTU, and blank. Water is billed in CF and CCF. 281 invoices end before they start. Two dates are in 1900. Credits total −$547 thousand. Account counts roughly double in 2019 and again in 2021–2024, when a second account-number format appears, so a per-account trend breaks in those years. 2026 stops in November.

The duplicate invoices look like a double load. The file alone does not prove it. Deduplicating on `InvoiceID` removes nothing, because the ids are unique.

## Limits

Public numbers were not checked back to DESE, BERDO, or the City of Boston beyond the comparisons above. The statewide enrollment check is the Boston SY2026 school rows only, not the full state file. The long-term facilities plan, the MSBA pipeline PDFs, and the two Vermont condition-assessment examples were not reconciled to the tables. Section 8 shows how the school-link errors move a low-income priority list. It does not rebuild that list under a corrected address join for all 141 buildings.

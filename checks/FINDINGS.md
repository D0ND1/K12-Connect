# Schools dataset: data-integrity findings

Run on 2026-12-05 against `data/schools/` with `python3 checks/stress_test.py`. 53 checks: **5 fail, 20 warn, 13 info, 15 pass.** Full output with example rows is in `checks/results.md`.

**Bottom line:** the simulated tables are internally sound and join cleanly on `BUILDING_ID`. The problems are in how buildings are tied to schools, and in three numbers that are wrong by a known factor. All five failures have a simple workaround, listed below. Nothing in `data/` was changed.

## The five failures

### 1. Some buildings carry the wrong school's enrollment (C4, B7)

The master table links a building to a school through the DOE ID that BuildBPS recorded in 2015-16. Checked against current MassGIS school locations, 10 buildings show the SY2026 enrollment of a school that is somewhere else (3,713 student-records):

| Building | Master says it holds | What is actually going on |
|---|---|---|
| BPS-074 Dearborn STEM Academy | Gardner Pilot Academy (296), 5.8 km away | Wrong ID in BuildBPS. The real Dearborn STEM Academy (565 students) is attached to no building. |
| BPS-037 Kenny Elementary | Holland Elementary (628), 2.7 km away | Wrong ID. The real Kenny Elementary (315) is at this address and attached to nothing. |
| BPS-008B Dorchester Academy | Harvard-Kent Elementary (315), 8.4 km away | Wrong ID. |
| BPS-051 UP Academy Boston | Murphy K-8 (833), 4.4 km away | Wrong ID. MassGIS puts Boston Collaborative High (282) at this address. |
| BPS-097, BPS-131 McKinley | Melvin H. King South End Academy (80 each) | Renamed school, housed 2-3 km away. |
| BPS-045A, BPS-110A, BPS-081A, BPS-025 | Another Course to College, Ruth Batson Academy, Horace Mann, Quincy Upper | School has moved since 2015; no master building is at its current address. |

The reverse problem: 6 open schools with 2,705 students (6.1% of the district) are attached to no building. Three of them sit in buildings the simulated status calls non-school: Mattahunt Elementary (580) in BPS-003 "Leased to partner", Sarah Roberts Elementary (684) in BPS-005 "Swing space", and Dever Elementary (279), whose building BPS-069 has a garbage code (`00075892`) and status "Administrative/other use".

**Why it matters:** `BUILDING_STATUS_SIM` was derived from whether enrollment is present, so it passes its own consistency check (D9) while being wrong for these buildings. An agent told to "avoid investing in buildings likely to close" would write off buildings holding 1,500+ students.

**Workaround:** treat `DESE_SCHOOL_CODE`, `ENROLLMENT_SY2026`, `LOW_INCOME_PCT_SY2026` and `BUILDING_STATUS_SIM` as unverified for the 13 buildings above, and re-link them by address using `PUBLIC_schools_directory.csv`.

### 2. Multi-building schools repeat their full enrollment on every building (B5)

11 school codes map to 23 buildings, and each building carries the whole school's count. Summing `ENROLLMENT_SY2026` over buildings gives 47,703; counting each school once gives 41,711. That is a 14.4% over-count, and students-per-building or dollars-per-student is inflated for those 23. Four of the 11 are the wrong-ID cases above rather than true second campuses.

**Workaround:** aggregate by `DESE_SCHOOL_CODE` before any per-student figure (the dashboard already does this for utilisation).

### 3. `GHG_MTCO2E_2023` is in kilograms, not metric tons (C7)

The values are about 1,000 times what each building's own gas and electricity use implies (median ratio 974 across 117 buildings). Adams Elementary, 41,336 sq ft, shows 178,703. The 2017-2022 BERDO files are in metric tons; 2023 switched units, so emissions per square foot jumps from 0.003 to 4.3 between 2022 and 2023.

**Workaround:** divide the master column and the 2023 BERDO file by 1,000.

### 4. The "real anchor" in the district context double-counts (C8, E6)

`SIMULATED_district_context.json` says 51 BPS projects worth $659,927,256. That reproduces from the FY27 capital plan, but the file is one row per location, and a project spanning several schools repeats its whole budget on every row ("Door Alarms Upgrades at 6 Schools" is $1.2M six times). There are 39 distinct projects worth **$579,188,087**. The anchor is $80.7M (13.9%) too high. The same trap is far worse in older plans: summing FY24 rows gives $2.67B against a true $895M.

**Workaround:** take one budget per `project_number` (the dashboard already does).

## Use with care

**Utility invoices (`PUBLIC_energy_monthly_bps.csv`)**
- 4,933 invoices exactly repeat another one (same account, fuel, dates, cost, consumption) under a different `InvoiceID`. They are worth $19.5M, 5.0% of all billed dollars, concentrated in 2019-2025. This looks like double-loading but I cannot prove it from the file alone.
- The number of distinct accounts doubles in 2019 and 2021-2024, when a second hyphenated account format appears. Per-account trends break there.
- Natural gas is billed in Therms, MMBTU, Mlbs and blank; water in CF and CCF. Consumption cannot be summed without converting.
- 281 invoices end before they start, 102 are negative (-$547K in total), and 2010 has only 349 invoices. 2026 stops in November.
- There is no building key. Address matching reaches 119 of 141 buildings and 83% of dollars; 7 address keys are shared by two buildings, which then receive identical bills.

**Energy fields in the master (BERDO 2023)**
- 9 BERDO addresses are attached to more than one building, repeating the same energy numbers.
- For 22 buildings the BERDO floor area is more than 25% off the BuildBPS floor area (up to 12.5 times), so the energy record covers a different or larger property.
- 23 buildings have no energy record.

**Simulated building systems and costs**
- 122 rows are based on "BuildBPS 2015: not present" yet carry a Poor or Critical rating and $63.1M of repair cost (5.7% of the $1.11B backlog). For sprinklers (85 rows) "not present" is a real deficiency. For 6 roofs and 8 ventilation systems it more likely means "not rated", and the deficiency text contradicts the basis.
- There are two different "cost to repair" figures per building. The option labelled "Repair: Poor/Critical systems only" sits at a median 1.67 times the summed repair cost of condition 4-5 systems, and up to 15.8 times. It tracks the whole 18-system backlog more closely (median 1.13). Four buildings have a priced repair option and no Poor/Critical systems.
- 224 systems have no install year; 16 were installed after the consultant assessment that rated them.
- 5 buildings are flagged `YEAR_BUILT_IS_SIMULATED` but no file holds the simulated year, and 2 buildings have no floor area.

**Work orders**
- Raw ticket counts measure building size, not condition: they correlate +0.75 with floor area and -0.13 with FCI. Per square foot, a real signal appears (+0.4 between HVAC, roofing or plumbing tickets and the condition of those systems). Use tickets per square foot.
- 463 of the 909 open tickets are more than a year old, including 86 "Emergency" ones dating back to 2021. Open-ticket count is not a measure of current workload.
- There are only 100 distinct description templates; text mining will not find more.
- Seasonality is realistic (heating tickets run about 4 times higher in winter).

**Loading traps**
- Every sqlite column is TEXT. Comparisons and sorting are alphabetical unless cast: an uncast `COST_LOW_USD > COST_HIGH_USD` reports 75 false violations; numerically there are none.
- The sqlite loader turned the text "N/A" into blank in two tables. Otherwise CSV and sqlite match row for row in all 22 tables.
- `PUBLIC_capital_plan_fy26/27.csv` have two `LAT` and two `LON` columns.
- 16 numeric columns contain text such as "Not Available" or " $-   ".
- One building (BPS-022C) has a positive longitude.
- 5 buildings have malformed DESE codes (four are 9 digits) and can never join.
- The README's example ID `BPS-49` is wrong; real IDs are zero-padded (`BPS-049`).
- The data dictionary's row counts are off for four tables.

## Safe to rely on

- `BUILDING_ID` is unique, and every simulated table covers all 141 buildings with no orphans: exactly 18 systems and 4 cost options each.
- `FCI_SIM` reproduces from the systems table (total repair cost over total replacement cost) to within 0.0005.
- Systems: condition, label and urgency always agree; repair never exceeds replacement; replacement cost per square foot is consistent within each system.
- Cost options: low never exceeds high, and the four options are always in ascending order.
- Work orders: unique IDs, valid dates, none closed before opening, status consistent with close date.
- Enrollment: the master, DESE history and projection file agree for all 122 school codes. Projections start from the real SY2026 figure with no jumps above 15%. Grade bands exclude 206 ungraded students, so band sums sit slightly below school totals.
- The master's building facts match raw BuildBPS, and its energy fields match the BERDO 2023 file exactly.

## Verdict by file

| File | Verdict |
|---|---|
| `SIMULATED_building_systems.csv`, `SIMULATED_building_attributes.csv` (FCI, capacity) | Safe. Decide how to treat the 122 "not present" rows. |
| `SIMULATED_cost_options.csv` | Safe internally. Do not mix its repair figure with the systems backlog. |
| `SIMULATED_work_orders.csv` | Safe if normalised per square foot. Ignore open-ticket age. |
| `SIMULATED_enrollment_projection.csv`, `PUBLIC_enrollment_history.csv` | Safe at school level. |
| `DERIVED_school_buildings.csv` | Building facts safe. School link, enrollment and GHG need the fixes above. |
| `SIMULATED_building_attributes.csv` (`BUILDING_STATUS_SIM`) | Do not use for closure or right-sizing decisions until the school links are fixed. |
| `SIMULATED_district_context.json` | Use $579M / 39 projects for the anchor. |
| `PUBLIC_capital_plan_*.csv` | One budget per project number, never a row sum. |
| `PUBLIC_energy_monthly_bps.csv` | Building-level totals only, after de-duplicating and converting units. |
| `energy_berdo/` | Rescale 2023 GHG before any multi-year trend. |

## How this was checked

- Fault injection: three faults planted in a scratch copy of the database (an orphan `BUILDING_ID`, a cost option with low above high, a work order closed before it opened) were all caught.
- Join-coverage numbers match what `dashboard/build.py` prints.
- The wrong-ID rows, the repeated capital-plan budgets and the duplicate invoices were re-derived from the raw CSVs independently of sqlite.

## Not covered

- Whether public figures are correct at source. They were only checked against each other.
- The PDFs (30 simulated FCA reports, 12 meeting minutes) were not compared with the tables.
- How much each finding changes a priority ranking was not measured.
- The statewide files were not checked beyond loading.

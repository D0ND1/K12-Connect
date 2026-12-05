# Stress test raw results (2026-12-05)

53 checks: 5 FAIL, 20 WARN, 13 INFO, 15 PASS

| | Check | Result |
|---|---|---|
| A1 | CSV and sqlite hold the same rows | WARN |
| A2 | sqlite column types | WARN |
| A3 | Numeric columns parse cleanly | WARN |
| A4 | Duplicate column names in CSV headers | WARN |
| A5 | Data dictionary matches the tables | WARN |
| B1 | BUILDING_ID is unique and well-formed in the master table | PASS |
| B2 | Every SIMULATED table joins to all 141 buildings | PASS |
| B3 | BuildBPS 2015-16 joins to the master via SMMA_Identifier | PASS |
| B4 | Buildings with no DESE school code | INFO |
| B5 | Schools that span several buildings repeat their enrollment | FAIL |
| B6 | Malformed DESE codes in the master | WARN |
| B7 | Open BPS schools attached to no building | FAIL |
| B8 | Utility bills to buildings (address match, as the dashboard does it) | WARN |
| B9 | Capital plan rows to buildings (map pin within 120 m) | INFO |
| B10 | Buildings whose 2015 school has since closed | INFO |
| C1 | SY2026 enrollment agrees across master, DESE history and projection file | PASS |
| C2 | Master building facts match raw BuildBPS | PASS |
| C3 | YEAR_BUILT_IS_SIMULATED flag vs missing years | WARN |
| C4 | Is the school the master assigns to a building actually at that building? | FAIL |
| C5 | Master 2023 energy fields match the BERDO 2023 file | PASS |
| C6 | BERDO link quality (one energy record per building?) | WARN |
| C7 | GHG_MTCO2E_2023 units | FAIL |
| C8 | District context 'real anchor' vs the FY27 capital plan | FAIL |
| C9 | Context arithmetic | PASS |
| C10 | Enrollment history: grade counts add up to the total | PASS |
| C11 | District row vs sum of schools | INFO |
| D1 | Building systems: hard rules | PASS |
| D2 | Building systems: plausibility | WARN |
| D3 | Systems BuildBPS recorded as 'not present' | WARN |
| D4 | Replacement cost per square foot is consistent within each system | INFO |
| D5 | FCI_SIM reproduces from the systems table | PASS |
| D6 | Cost options: hard rules | PASS |
| D7 | Cost options: ordering | WARN |
| D8 | Repair option vs the systems table's Poor/Critical backlog | WARN |
| D9 | Building status agrees with enrollment | PASS |
| D10 | Utilisation extremes (enrollment / simulated capacity, per school) | INFO |
| D11 | FCI_SIM in range | PASS |
| D12 | Work orders: hard rules | PASS |
| D13 | Open tickets that are years old | INFO |
| D14 | Do work orders carry signal about building condition? | WARN |
| D15 | Work-order seasonality | INFO |
| D16 | Work-order descriptions are templated | INFO |
| D17 | Vacant buildings still generate tickets | INFO |
| D18 | Enrollment projections: structure and continuity | PASS |
| D19 | Projection totals vs district | INFO |
| E1 | Utility invoices: row-level traps | WARN |
| E2 | Utility invoices: partial years | WARN |
| E3 | Utility invoices: mixed units within a fuel | WARN |
| E4 | Master coordinates | WARN |
| E6 | Capital plans: a project can appear on several rows | WARN |
| E7 | Capital plans: project numbers across FY24-FY27 | INFO |
| E8 | BERDO 2017-2023: column map and comparability | INFO |
| E9 | Utility invoices: likely duplicates | WARN |

## A1 CSV and sqlite hold the same rows: WARN

20 of 22 tables identical row-for-row; 2 differ only because the sqlite loader turned the text 'N/A' / '#N/A' into blank; 0 differ in substance

- `public_capital_plan_fy26: csv 453 rows, sqlite 453; 2 rows differ ["cabinet: csv='#N/A' sqlite=''"]`
- `public_schools_buildbps_2015-16: csv 141 rows, sqlite 141; 112 rows differ ["MSBA_Year_Reno: csv='N/A' sqlite=''"]`

## A2 sqlite column types: WARN

declared types: {'TEXT': 789}. With TEXT columns, comparisons and ORDER BY are alphabetical ('9000000' > '12000000') unless you CAST.


## A3 Numeric columns parse cleanly: WARN

16 mostly-numeric columns contain text values that a float() will choke on

- `public_schools_buildbps_2015-16. BPS_Total_Energy_Cost : 12 of 141 non-numeric, e.g. [(' $-   ', 12)]`
- `public_schools_buildbps_2015-16. BPS_Gas_Bill : 3 of 129 non-numeric, e.g. [(' $-   ', 3)]`
- `public_schools_buildbps_2015-16.MSBA_Year_Reno: 2 of 31 non-numeric, e.g. [('Additions in 1949, 1971', 2)]`
- `public_berdo_schools_2019.Site_Energy_Uses: 2 of 140 non-numeric, e.g. [('Not Available', 2)]`
- `public_berdo_schools_2019.Site_EUI: 2 of 140 non-numeric, e.g. [('Not Available', 2)]`

## A4 Duplicate column names in CSV headers: WARN

2 files repeat a header name; a dict-style CSV reader silently keeps only the last one

- `PUBLIC_capital_plan_fy26.csv: ['LAT', 'LON'] -> sqlite columns ['LAT', 'LON', 'LAT.1', 'LON.1']`
- `PUBLIC_capital_plan_fy27.csv: ['LAT', 'LON'] -> sqlite columns ['LAT', 'LON', 'LAT.1', 'LON.1']`

## A5 Data dictionary matches the tables: WARN

17 of 22 tables match on row count and column names

- `public_berdo_schools_2017: dictionary says 149 rows, sqlite has 147`
- `public_berdo_schools_2018: dictionary says 177 rows, sqlite has 170`
- `public_berdo_schools_2020: dictionary says 149 rows, sqlite has 147`
- `public_schools_buildbps_2015-16: dictionary says 145 rows, sqlite has 141`
- `public_schools_buildbps_2015-16: 5 undocumented columns [' BPS_Electric_Bill ', ' BPS_Gas_Bill ', ' BPS_Total_Energy_Cost ', ' BPS_Water_Bill '], 5 documented but absent ['BPS_Electric_Bill', 'BPS_Gas_Bill', 'BPS_Total_Energy_Cost', 'BPS_Water_Bill']`

## B1 BUILDING_ID is unique and well-formed in the master table: PASS

141 rows, 141 distinct, format BPS-NNN[A-Z] (zero-padded; README's example 'BPS-49' would not join)


## B2 Every SIMULATED table joins to all 141 buildings: PASS

attributes 1/building, systems 18/building, cost options 4/building, work orders for every building; no orphans


## B3 BuildBPS 2015-16 joins to the master via SMMA_Identifier: PASS

141 of 141 buildings match


## B4 Buildings with no DESE school code: INFO

7 buildings have no DESE_SCHOOL_CODE, so no enrollment history or projection; statuses: {'Vacant': 4, 'Swing space': 1, 'Administrative/other use': 2}

- `BPS-050 Dickerman Elementary (Vacant)`
- `BPS-024 Eliot, John K-8 (Upper School) - (In Construction) (Swing space)`
- `BPS-039 Endicott (Vacant)`
- `BPS-038 Hamilton, Alexander (Vacant)`
- `BPS-022B Snowden International School at Copley (Leased 1) (Administrative/other use)`

## B5 Schools that span several buildings repeat their enrollment: FAIL

11 DESE codes map to 23 buildings. Summing ENROLLMENT_SY2026 over buildings gives 47,703; counting each school once gives 41,711 (over-count 5,992, 14.4%). Per-building figures like students-per-building or $/student are inflated for these.

- `00350020 Curley K-8 School: ['BPS-083', 'BPS-090'] each carry enrollment [955, 955]`
- `00350096 Eliot K-8 Innovation School: ['BPS-028', 'BPS-103'] each carry enrollment [779, 779]`
- `00350116 Roosevelt K-8 School: ['BPS-065', 'BPS-130'] each carry enrollment [372, 372]`
- `00350167 Holland Elementary School: ['BPS-037', 'BPS-121'] each carry enrollment [628, 628]`
- `00350190 Kilmer K-8 School: ['BPS-072', 'BPS-018'] each carry enrollment [391, 391]`

## B6 Malformed DESE codes in the master: WARN

5 buildings carry a DESE_SCHOOL_CODE that is not 8 digits or matches nothing in the enrollment history, so they can never join

- `BPS-045B Boston Green Academy*: '004110305'`
- `BPS-069 Dever, Paul A. Elementary: '00075892'`
- `BPS-104 Dudley Street Neighborhood School: '004070405'`
- `BPS-010 Kennedy, Edward M. Academy for Health Careers 11-12: '004520505'`
- `BPS-002 Kennedy, Edward M. Academy for Health Careers 9-10: '004520504'`

## B7 Open BPS schools attached to no building: FAIL

6 schools with SY2026 enrollment (2,705 students, 6.1% of the district) are attached to none of the 141 buildings. Where MassGIS puts the school at a master building's address, that building is shown: it is carrying the wrong school or none.

- `00350016 Mattahunt Elementary School (580 students) at 123 Alabama Street = BPS-003 'Mattahunt Elementary', which the master links to no school (enrollment blank, status 'Leased to partner')`
- `00350017 Sarah Roberts Elementary School (684 students) at 105 Cummins Highway = BPS-005 'Irving, Washington Middle', which the master links to no school (enrollment blank, status 'Swing space')`
- `00350074 Dearborn STEM Academy (565 students) at 36 Winthrop Street = BPS-074 'Dearborn STEM Academy*', which the master links to Gardner Pilot Academy (enrollment 296, status 'Occupied - school')`
- `00350268 Dever Elementary School (279 students) not in MassGIS directory = no building found by address; by name, BPS-069 'Dever, Paul A. Elementary' (code '00075892', enrollment blank)`
- `00350328 Kenny Elementary School (315 students) at 19 Oakton Avenue = BPS-037 'Kenny, Thomas J. Elementary', which the master links to Holland Elementary School (enrollment 628, status 'Occupied - school')`
- `00350755 Boston Collaborative High School (282 students) at 215 Dorchester St = BPS-051 'UP Academy Boston', which the master links to Murphy K-8 School (enrollment 833, status 'Occupied - school')`

## B8 Utility bills to buildings (address match, as the dashboard does it): WARN

119 of 141 buildings find bills; 83.3% of billed dollars ($323,601,423 of $388,579,957) land on a building. 7 address keys are shared by more than one building, so those buildings receive the same bills.

- `11 charles: ['BPS-008B', 'BPS-008A']`
- `1205 vfw: ['BPS-011B', 'BPS-011A']`
- `20 child: ['BPS-040B', 'BPS-040A']`
- `20 warren: ['BPS-045B', 'BPS-045A']`
- `200 heath: ['BPS-047B', 'BPS-047A']`

## B9 Capital plan rows to buildings (map pin within 120 m): INFO

No shared key; many BPS lines are district-wide programs with no location, so budget cannot be fully allocated to buildings

- `FY24: 152 BPS rows, 152 with a map pin, 146 within 120 m of a master building, 6 unattached`
- `FY25: 81 BPS rows, 54 with a map pin, 52 within 120 m of a master building, 29 unattached`
- `FY26: 73 BPS rows, 54 with a map pin, 53 within 120 m of a master building, 20 unattached`
- `FY27: 51 BPS rows, 35 with a map pin, 34 within 120 m of a master building, 17 unattached`

## B10 Buildings whose 2015 school has since closed: INFO

18 master codes have enrollment history but no SY2026 row (school closed or merged; last year on record shown). These buildings have blank ENROLLMENT_SY2026 and no projection. 99 of 122 codes have a projection.

- `00350006: ['BPS-047B West Zone Early Learning Center*'] last enrolled SY2025`
- `00350013: ['BPS-081B Jackson/Mann K-8*'] last enrolled SY2022`
- `00350052: ['BPS-020 Sumner, Charles Elementary'] last enrolled SY2025`
- `00350054: ['BPS-006 Taylor, Charles H. Elementary'] last enrolled SY2024`
- `00350085: ['BPS-042 Boston Day & Evening Academy'] last enrolled SY1998`

## C1 SY2026 enrollment agrees across master, DESE history and projection file: PASS

All 122 of 122 school codes agree. For 13 schools the projection file's grade bands sum to less than the school total, exactly by the ungraded 'SP' students, who are in no band.


## C2 Master building facts match raw BuildBPS: PASS

6 carried-over fields compared for 141 buildings


## C3 YEAR_BUILT_IS_SIMULATED flag vs missing years: WARN

5 buildings have a blank YEAR_BUILT in the master; 5 are flagged YEAR_BUILT_IS_SIMULATED (5 overlap). The flag says a year was simulated, but no file holds that simulated year: age-based logic has nothing to use for these buildings.

- `BPS-010 Kennedy, Edward M. Academy for Health Careers 11-12 (ERA='1940-1959')`
- `BPS-022B Snowden International School at Copley (Leased 1) (ERA=None)`
- `BPS-022C Snowden International School at Copley (Leased 2) (ERA=None)`
- `BPS-038 Hamilton, Alexander (ERA='1900-1939')`
- `BPS-096B Warren/Prescott K-8 Upper (ERA=None)`

## C4 Is the school the master assigns to a building actually at that building?: FAIL

The master links buildings to schools through the 2015 BuildBPS DOE_ID. Checked against current MassGIS school locations, 13 buildings carry SY2026 enrollment for a school MassGIS places more than 300 m away: {'school has moved: no master building is at its current address': 4, 'building name does not match the school: wrong ID in BuildBPS, or a renamed school': 6, 'second campus of a multi-building school (see B5)': 3}. Leaving aside second campuses, 10 buildings (3,713 student-records) show the enrollment, utilisation and low-income share of a school that is somewhere else.

- `[building name does not match the school] BPS-008B 'Dorchester Academy*' (11 Charles St. Dorchester) carries 315 students of Harvard-Kent Elementary School, which MassGIS places 8,436 m away at 50 Bunker Hill Street`
- `[building name does not match the school] BPS-074 'Dearborn STEM Academy*' (35 Greenville Street Roxbury) carries 296 students of Gardner Pilot Academy, which MassGIS places 5,820 m away at 30 Athol Street`
- `[building name does not match the school] BPS-051 'UP Academy Boston' (215 Dorchester St South Boston) carries 833 students of Murphy K-8 School, which MassGIS places 4,389 m away at 1 Worrell Street`
- `[building name does not match the school] BPS-097 'McKinley Middle' (50 St Mary St Boston) carries 80 students of Melvin H. King South End Academy, which MassGIS places 2,763 m away at 90 Warren Avenue`
- `[building name does not match the school] BPS-037 'Kenny, Thomas J. Elementary' (19 Oakton Ave Dorchester) carries 628 students of Holland Elementary School, which MassGIS places 2,723 m away at 85 Olney Street`
- `[building name does not match the school] BPS-131 'McKinley, Wm. Preparatory High ' (97 Peterborough St Boston) carries 80 students of Melvin H. King South End Academy, which MassGIS places 2,106 m away at 90 Warren Avenue`
- `[school has moved] BPS-045A 'Another Course to College*' (20 Warren Street Brighton) carries 244 students of Another Course To College, which MassGIS places 9,747 m away at 612 Metropolitan Avenue`
- `[school has moved] BPS-110A 'Boston Community Leadership Academy*' (655 Metropolitan Av Hyde Park) carries 584 students of Ruth Batson Academy, which MassGIS places 8,693 m away at 315 Mt Vernon Street`
- `[school has moved] BPS-081A 'Horace Mann School for the Deaf and Hard of Hearing*' (40 Armington St Allston) carries 78 students of Horace Mann School for the Deaf Hard of Hearing, which MassGIS places 6,534 m away at 28 Walker Street`
- `[school has moved] BPS-025 'Quincy, Josiah Upper School' (152 Arlington St Boston) carries 575 students of Quincy Upper School, which MassGIS places 419 m away at 900 Washington Street`
- `[second campus of a multi-building school] BPS-018 'Kilmer, Joyce K-8 (Upper School)' (140 Russett Rd West Roxbury) carries 391 students of Kilmer K-8 School, which MassGIS places 2,454 m away at 35 Baker Street`
- `[second campus of a multi-building school] BPS-065 'Roosevelt, Franklin D. K-8 (Lower School)' (30 Millstone Road) carries 372 students of Roosevelt K-8 School, which MassGIS places 1,255 m away at 95 Needham Road`
- `[second campus of a multi-building school] BPS-103 'Eliot, John K-8 (Upper School)' (585 Commercial Street Boston) carries 779 students of Eliot K-8 Innovation School, which MassGIS places 414 m away at 16 Charter Street`

## C5 Master 2023 energy fields match the BERDO 2023 file: PASS

118 buildings carry BERDO fields; 118 reproduce exactly from the 2023 file


## C6 BERDO link quality (one energy record per building?): WARN

9 BERDO addresses are attached to more than one building (same energy numbers repeated); 22 linked buildings have a BERDO floor area more than 25% off the BuildBPS floor area, a sign the energy record covers a different or larger property. 23 buildings have no energy record at all.

- `11 charles st: ['BPS-008A', 'BPS-008B']`
- `1205 vfw pkwy: ['BPS-011A', 'BPS-011B']`
- `BPS-126 Quincy, Josiah Upper (Modulars): BuildBPS 16,960 sf vs BERDO 212,079 sf (x12.50), link: same street, nearby number`
- `BPS-081A Horace Mann School for the Deaf and Hard of Hearing*: BuildBPS 34,220 sf vs BERDO 201,824 sf (x5.90), link: exact address`
- `BPS-120 Greater Egleston Community High: BuildBPS 11,400 sf vs BERDO 59,330 sf (x5.20), link: same street, nearby number`

## C7 GHG_MTCO2E_2023 units: FAIL

Column name says metric tons, but values are about 974x what the building's own gas and electricity imply in metric tons (median over 117 buildings), i.e. the numbers are kilograms. Read as tons, one elementary school would emit more than a small city. Divide by 1,000.

- `BPS-031 Adams, Samuel Elementary: GHG_MTCO2E_2023=178,703 for 41,336 sf`
- `BPS-078 Alighieri, Dante Montessori School: GHG_MTCO2E_2023=89,115 for 16,948 sf`
- `BPS-045A Another Course to College*: GHG_MTCO2E_2023=475,960 for 28,021 sf`

## C8 District context 'real anchor' vs the FY27 capital plan: FAIL

context says 51 projects / $659,927,256. The file has 51 BPS rows summing to $659,927,256, so the anchor reproduces, but those rows are only 39 distinct projects: multi-school projects repeat on one row per school, each row carrying the whole project budget (identical within every project: True). Counting each project once gives $579,188,087. The anchor overstates the BPS plan by $80,739,169 (13.9%).

- `CPS25306 x2 rows, each $27,000,000`
- `CPS25319 x2 rows, each $25,192,387`
- `CPS25398 x2 rows, each $10,961,779`
- `CPS25396 x2 rows, each $6,422,119`

## C9 Context arithmetic: PASS

5 x $180,000,000 = $900,000,000 stated


## C10 Enrollment history: grade counts add up to the total: PASS

0 of 4,363 rows where pk+k+g1..g12+sp differs from total_cnt


## C11 District row vs sum of schools: INFO

2 of 35 years where the District row differs from the sum of School rows. Summing the whole file double-counts: filter org_type. District total is blank for [1992, 1993].

- `2002: district 62,414 vs schools 62,141`
- `2018: district 52,665 vs schools 52,664`

## D1 Building systems: hard rules: PASS

2538 system rows: condition 1-5 matches label and urgency; costs present; repair <= replacement; install year not in the future and not before the building


## D2 Building systems: plausibility: WARN

soft rule hits out of 2538 rows: {'no install year': 224, 'installed after the assessment that rated it': 16, '3 years old or newer but Poor/Critical': 1}

- `no install year: ['BPS-031 Fire sprinklers (basis: BuildBPS 2015: not present)', 'BPS-031 Accessibility (entrances, toilets, routes) (basis: BuildBPS 2015: not present)']`
- `installed after the assessment that rated it: ['BPS-080 Exterior walls & masonry: installed 2025, Consultant B (2024)', 'BPS-026 Secure entry: installed 2025, Consultant B (2024)']`
- `3 years old or newer but Poor/Critical: ['BPS-058 Accessibility (entrances, toilets, routes): installed 2024, condition 4']`

## D3 Systems BuildBPS recorded as 'not present': WARN

122 rows have basis 'BuildBPS 2015: not present' yet carry a condition {4: 87, 5: 35} and $63,082,000 of repair cost (5.7% of the $1,112,542,000 backlog). Check what a rating on an absent system means before ranking on it.

- `BPS-031 Fire sprinklers: condition 4, repair $247,000, deficiency 'Corrosion at dry-pipe valve'`
- `BPS-031 Accessibility (entrances, toilets, routes): condition 5, repair $432,000, deficiency 'Ramps exceed allowed slope'`
- `BPS-045A Fire sprinklers: condition 4, repair $149,000, deficiency 'Building not sprinklered'`
- `BPS-012 Roof: condition 5, repair $597,000, deficiency 'Active leaks at the gym; ceiling tiles stained below'`

## D4 Replacement cost per square foot is consistent within each system: INFO

18 of 18 systems have replacement $/sf within a 3x band across buildings; 2 buildings have no TOTAL_GSF to scale by ['BPS-024', 'BPS-022B']


## D5 FCI_SIM reproduces from the systems table: PASS

best formula: total repair / sum of system replacement costs, max abs error 0.0005, median 0.0002. FCI and the systems table tell the same story.


## D6 Cost options: hard rules: PASS

4 options per building, low <= high (compared as numbers), durations ordered


## D7 Cost options: ordering: WARN

repair < renovate < addition/renovation < replace for every building

- `repair option priced but no Poor/Critical systems: 4, e.g. ['BPS-024: $1,330,000-$2,000,000', 'BPS-025: $1,310,000-$1,960,000', 'BPS-074: $3,340,000-$5,010,000']`

## D8 Repair option vs the systems table's Poor/Critical backlog: WARN

The option is labelled 'Repair: Poor/Critical systems only'. For 131 of 137 buildings the summed repair cost of condition 4-5 systems falls outside the option's low-high range; option midpoint / systems backlog has median 1.67, range 1.17 to 15.76; against the building's whole backlog (all 18 systems) the median is 1.13. Two different 'cost to repair' numbers exist per building.

- `BPS-058: option $4,030,000-$6,040,000 vs systems $4,297,000`
- `BPS-120: option $1,780,000-$2,670,000 vs systems $1,862,000`
- `BPS-063: option $6,120,000-$9,180,000 vs systems $773,000`
- `BPS-127: option $5,810,000-$8,720,000 vs systems $461,000`

## D9 Building status agrees with enrollment: PASS

0 buildings where BUILDING_STATUS_SIM contradicts the real SY2026 enrollment in the master table


## D10 Utilisation extremes (enrollment / simulated capacity, per school): INFO

18 schools above 130%, 10 below 40%, of 99 schools

- `00350655 Lyon High School: 27 students / 310 seats = 9%`
- `00350522 Excel High School: 90 students / 1020 seats = 9%`
- `00350542 New Mission High School: 739 students / 370 seats = 200%`
- `00350690 Snowden International High School: 435 students / 190 seats = 229%`
- `00350014 Shaw-Taylor Elementary School: 469 students / 200 seats = 235%`

## D11 FCI_SIM in range: PASS

range 0.046 to 0.577, median 0.259


## D12 Work orders: hard rules: PASS

18,969 tickets: unique IDs, valid dates inside the stated window, closed on or after opened, status consistent with DATE_CLOSED, non-negative hours and cost


## D13 Open tickets that are years old: INFO

909 tickets are not Closed; 463 of them were opened more than a year before the data ends, including 86 Emergency tickets. Open tickets are spread across the whole five years rather than bunched at the end, so 'open ticket count' is not a measure of current workload.

- `WO-S-015496 BPS-123 opened 2021-12-04 Emergency Waiting on parts: Boiler lockout - reset needed`
- `WO-S-014602 BPS-070 opened 2021-12-26 Emergency Open: Exit sign out at stair 2`
- `WO-S-012928 BPS-097 opened 2022-01-12 Emergency Open: No heat in room 195`

## D14 Do work orders carry signal about building condition?: WARN

Raw ticket counts mostly measure building size: total tickets vs floor area rho +0.75, vs FCI_SIM rho -0.13, and per building they range 1 to 1262 (median 69). Divided by floor area, a real signal appears: 5 of 8 trades correlate at +0.3 or better with the condition of the matching systems (positive = worse systems, more tickets). Use tickets per square foot, never raw counts.

- `HVAC tickets vs HVAC condition: rho -0.01 raw, +0.41 per sq ft`
- `Roofing tickets vs Roof condition: rho +0.07 raw, +0.39 per sq ft`
- `Plumbing tickets vs Plumbing condition: rho +0.07 raw, +0.42 per sq ft`
- `Electrical tickets vs Electrical condition: rho +0.00 raw, +0.25 per sq ft`
- `Elevator tickets vs Conveying condition: rho +0.21 raw, +0.24 per sq ft`
- `Life safety tickets vs Life safety condition: rho +0.03 raw, +0.06 per sq ft`
- `Carpentry tickets vs Envelope condition: rho -0.06 raw, +0.36 per sq ft`
- `Grounds tickets vs Site condition: rho +0.23 raw, +0.44 per sq ft`

## D15 Work-order seasonality: INFO

HVAC tickets: 3070 in Dec-Feb vs 762 in Jun-Aug; heating-worded tickets (no heat/radiator/boiler/cold): 1720 winter vs 472 summer. Seasonal pattern present.

- `HVAC by month Jan..Dec: [1117, 1047, 1040, 235, 223, 239, 257, 266, 245, 235, 1048, 906]`
- `heating-worded by month: [644, 570, 579, 174, 141, 152, 169, 151, 164, 159, 612, 506]`

## D16 Work-order descriptions are templated: INFO

100 distinct description templates across 18,969 tickets once room numbers are masked; free-text mining will find these 100 phrases and nothing else.

- `'Room # too hot, valve stuck open' x1126`
- `'Radiator leaking in room #' x1091`
- `'No heat in room #' x1088`
- `'Unit ventilator noisy in room #' x1085`

## D17 Vacant buildings still generate tickets: INFO

9 Vacant buildings average 24 tickets each vs 164 for occupied schools


## D18 Enrollment projections: structure and continuity: PASS

190 school-band series, 10 years each, starting from the real SY2026 figure


## D19 Projection totals vs district: INFO

Projected schools held 44,416 students in SY2026 (district row: 44,416). Projection sums to 43,797 in SY2027 and 41,719 in SY2036 (-6.1% change). The 'SP' (special, ungraded) count of 206 students is in no grade band, so band sums sit below school totals by that amount.


## E1 Utility invoices: row-level traps: WARN

150,912 invoices. ToDate before FromDate: 281; no unit of measure: 195; billing period longer than 100 days: 135; negative TotalCost (credits/reversals): 102; negative consumption: 45; FromDate outside 2010-2026: 2; ToDate outside 2010-2026: 2. Negative invoices total $-546,982.

- `InvoiceID 21423168: FromDate=1900-01-01`
- `InvoiceID 22687548: FromDate=1900-01-01`
- `InvoiceID 21423168: ToDate=1900-01-01`
- `InvoiceID 22687548: ToDate=1900-01-01`

## E2 Utility invoices: partial years: WARN

invoices per year: {2010: 349, 2011: 8616, 2012: 8794, 2013: 8774, 2014: 8644, 2015: 8206, 2016: 8047, 2017: 8522, 2018: 8512, 2019: 12302, 2020: 9465, 2021: 13379, 2022: 11801, 2023: 11236, 2024: 8698, 2025: 9349, 2026: 6218}. Years well below the median (8698) are partial: {2010: 349}; 2026 stops in November. Distinct account numbers per year: {2010: 226, 2011: 563, 2012: 566, 2013: 568, 2014: 564, 2015: 567, 2016: 569, 2017: 575, 2018: 558, 2019: 1137, 2020: 765, 2021: 989, 2022: 974, 2023: 984, 2024: 987, 2025: 579, 2026: 570}: the count roughly doubles in 2019 and 2021-2024, when a second, hyphenated account-number format appears, so per-account trends break there.


## E3 Utility invoices: mixed units within a fuel: WARN

3 fuel types are billed in more than one unit; summing TotalConsumption without converting is wrong

- `Natural Gas: {'(blank)': 195, 'MMBTU': 34, 'Mlbs': 181, 'Therms': 46272}`
- `Water: {'CCF': 267, 'CF': 4024}`
- `Water & Sewer: {'CCF': 3, 'CF': 24490}`

## E4 Master coordinates: WARN

1 buildings have a positive longitude (plots in Kyrgyzstan unless the sign is flipped); 0 fall outside a Boston bounding box even after flipping

- `BPS-022C: LON=71.074564`

## E6 Capital plans: a project can appear on several rows: WARN

Rows are map features, one per location; where a project number repeats, each row carries the full project budget

- `FY24: 152 BPS rows, 54 project numbers, 13 repeated; sum of rows $2,668,782,525 vs one-per-project $894,962,323 (over-count $1,773,820,202)`
- `FY25: 81 BPS rows, 72 project numbers, 4 repeated; sum of rows $1,458,124,067 vs one-per-project $1,279,893,904 (over-count $178,230,163)`
- `FY26: 73 BPS rows, 47 project numbers, 6 repeated; sum of rows $2,001,190,842 vs one-per-project $1,150,492,317 (over-count $850,698,525)`
- `FY27: 51 BPS rows, 39 project numbers, 7 repeated; sum of rows $659,927,256 vs one-per-project $579,188,087 (over-count $80,739,169)`

## E7 Capital plans: project numbers across FY24-FY27: INFO

94 BPS project numbers overall; 25 appear in only one year; 5 keep their number but change title. Tracking 'slipped or dropped' by number works, but check retitled ones by hand.

- `CPS25252: {'FY24': 'BCLA / McCormack School Phase 2 Renovation', 'FY25': 'BCLA / McCormack School Phase 2 Renovation', 'FY26': 'Ruth Batson Academy', 'FY27': 'Ruth Batson Academy'}`
- `CPS24973: {'FY24': 'Horace Mann School Relocation', 'FY25': 'Curley K-8 School'}`
- `CPS25046: {'FY24': 'Irving School Renovations', 'FY25': 'Philbrick-Sumner Merger at Irving Building', 'FY26': 'Philbrick-Sumner Merger at Irving Building'}`

## E8 BERDO 2017-2023: column map and comparability: INFO

Five core fields located in every year despite the renames. Compare the 'GHG per sq ft' medians: a jump of about 1,000x between years means the unit changed (metric tons vs kilograms), so a multi-year emissions trend needs rescaling.

- `2017: 147 rows, 120 master buildings by address; EUI numeric in 145 (median 59.4); GHG per sq ft median 0.0036 [Address, Gross_Sq_Ft, Site_EUI, EnergyStar_Score, GHG_Emissions]`
- `2018: 170 rows, 117 master buildings by address; EUI numeric in 167 (median 62.7); GHG per sq ft median 0.0038 [FIRST_Addr, FIRST_Gros, FIRST_Site, FIRST_Ener, FIRST_GHG_]`
- `2019: 140 rows, 120 master buildings by address; EUI numeric in 138 (median 65.35); GHG per sq ft median 0.0038 [Address, Gross_Sq_Ft, Site_EUI, EnergyStar_Score, GHG_Emissions]`
- `2020: 147 rows, 114 master buildings by address; EUI numeric in 132 (median 62.75); GHG per sq ft median 0.0036 [Address, GrossArea_sf, SiteEUI_kBTU_sf, EnergyStarScore, GHGEmissions_MTCO2e]`
- `2021: 163 rows, 116 master buildings by address; EUI numeric in 137 (median 53); GHG per sq ft median 0.0031 [Address, Gross_Area_sf, Site_EUI_kBtuft2, ENERGY_STAR_Score, GHG_Emissions_MTCO2e]`
- `2022: 211 rows, 72 master buildings by address; EUI numeric in 114 (median 52.3); GHG per sq ft median 0.0029 [addr1, Gross_Ar_1, Site_EUI_k, ENERGY_STA, GHG_Emissi]`
- `2023: 160 rows, 110 master buildings by address; EUI numeric in 156 (median 72.35); GHG per sq ft median 4.3406 [Building_Address, Reported_Gross_Floor_Area__Sq_F, Site_EUI__Energy_Use_Intensity_, Energy_Star_Score, Estimated_Total_GHG_Emissions__]`

## E9 Utility invoices: likely duplicates: WARN

4,933 invoices repeat another invoice exactly (same account, fuel, invoice date, period, cost and consumption) under a different InvoiceID, worth $19,461,547 (5.0% of all billed dollars) and concentrated in 2019-2025. InvoiceID is unique, so de-duplicating on it does nothing. Likely double-loaded; not proven.

- `2019: 646 extra rows, $2,492,169`
- `2020: 444 extra rows, $443,549`
- `2021: 939 extra rows, $2,692,779`
- `2022: 566 extra rows, $508,297`
- `2023: 628 extra rows, $5,485,164`
- `2024: 241 extra rows, $1,864,686`
- `2025: 1260 extra rows, $5,903,887`

## Appendix: all columns with non-numeric values (A3)

- `public_schools_buildbps_2015-16. BPS_Total_Energy_Cost : 12 of 141 non-numeric, e.g. [(' $-   ', 12)]`
- `public_schools_buildbps_2015-16. BPS_Gas_Bill : 3 of 129 non-numeric, e.g. [(' $-   ', 3)]`
- `public_schools_buildbps_2015-16.MSBA_Year_Reno: 2 of 31 non-numeric, e.g. [('Additions in 1949, 1971', 2)]`
- `public_berdo_schools_2019.Site_Energy_Uses: 2 of 140 non-numeric, e.g. [('Not Available', 2)]`
- `public_berdo_schools_2019.Site_EUI: 2 of 140 non-numeric, e.g. [('Not Available', 2)]`
- `public_berdo_schools_2019.GHG_Intensity: 2 of 140 non-numeric, e.g. [('Not Available', 2)]`
- `public_berdo_schools_2019.GHG_Emissions: 2 of 140 non-numeric, e.g. [('Not Available', 2)]`
- `public_berdo_schools_2018.FIRST_Site: 2 of 169 non-numeric, e.g. [('Not Available', 2)]`
- `public_berdo_schools_2018.FIRST_Si_1: 2 of 169 non-numeric, e.g. [('Not Available', 2)]`
- `public_berdo_schools_2018.FIRST_GHG_: 2 of 169 non-numeric, e.g. [('Not Available', 2)]`
- `public_berdo_schools_2018.FIRST_GHG1: 2 of 169 non-numeric, e.g. [('Not Available', 2)]`
- `public_berdo_schools_2017.Site_EUI: 2 of 147 non-numeric, e.g. [('Not Available', 2)]`
- `derived_school_buildings.MSBA_YEAR_RENOVATED: 2 of 31 non-numeric, e.g. [('Additions in 1949, 1971', 2)]`
- `public_schools_buildbps_2015-16.BPS_Year_Founded : 1 of 124 non-numeric, e.g. [('2003, 2009', 1)]`
- `public_schools_buildbps_2015-16. BPS_Water_Bill : 1 of 129 non-numeric, e.g. [(' $-   ', 1)]`
- `public_berdo_schools_2018.FIRST_En_1: 1 of 169 non-numeric, e.g. [('2018, 2017, 2016', 1)]`

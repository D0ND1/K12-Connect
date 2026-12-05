# K12-Connect integrity scorecard

App `http://localhost:3847`, checked against `schools.sqlite`. Read-only. A fact counts only if it could be re-derived from the database; figures with no source in the data are listed at the end, unscored.

## Headline: claim fidelity

**79 of 107 facts on the desk hold (74%).** Weakest kind: desk total matches its source, 0 of 2.

| Kind of fact | Holds | Score |
|---|---:|---:|
| Desk total matches its source | 0 of 2 | 0% |
| Budget change is one project | 9 of 18 | 50% |
| Student count matches DESE | 25 of 37 | 68% |
| Meter count is this address only | 6 of 8 | 75% |
| “Finished” project was in construction | 6 of 8 | 75% |
| Condition score uses the building's record | 33 of 34 | 97% |

## Supporting scores

| Score | Measure | Value |
|---|---|---:|
| Roster placement | Occupied buildings carrying the school that is actually there | 101 of 111 (91%) |
| Roster condition | Buildings whose severity matches their BuildBPS record | 127 of 141 (90%) |
| Student placement | Students on a building their school is actually at | 40,230 of 44,416 (91%) |
| Enrollment reconciliation | DESE total ÷ sum of building rows | 44,416 ÷ 47,703 (93%) |
| FY27 capital reconciliation | One budget per project ÷ sum of map rows | $579.2M ÷ $659.9M (88%) |
| Energy coverage | Buildings with a 2023 site energy figure | 118 of 141 (84%) |
| Condition coverage | Buildings with any BuildBPS air, boiler or ventilation rating | 134 of 141 (95%) |

## Facts that do not hold

**Student count matches DESE**

- frontier: Melvin H. King South End Academy — desk 80, DESE 80 for Melvin H. King South End Academy; that school is 2.8 km from BPS-097
- collapse: Mel King Academy Design — desk 240, DESE 80 for Melvin H. King South End Academy; that school is 2.8 km from BPS-097
- collapse: West Roxbury Education Complex — desk 1581, DESE 524 for Lyndon K-8 School
- collapse: Allston Elementary School Design — desk 618, DESE 296 for Gardner Pilot Academy
- collapse: Ruth Batson Academy — desk 584, DESE 584 for Ruth Batson Academy; that school is 8.7 km from BPS-110A
- grow: Brighton High School — desk 1564, DESE 609 for Brighton High School
- debt: Melvin H. King South End Academy — desk 240, DESE 80 for Melvin H. King South End Academy; that school is 2.8 km from BPS-097
- debt: Murphy K-8 School — desk 833, DESE 833 for Murphy K-8 School; that school is 4.4 km from BPS-051
- meter_hold: Murphy K-8 School — desk 833, DESE 833 for Murphy K-8 School; that school is 4.4 km from BPS-051
- Charlestown High — closure transition: desk 400, DESE 646
- Greater Egleston — closure transition: desk 250, DESE 53
- East Boston EEC — closure transition: desk 188, DESE 139

**Condition score uses the building's record**

- collapse: Ruth Batson Academy (BPS-110A) — desk severity 1, BuildBPS gives 2

**Budget change is one project**

- collapse: “Building Envelope Repairs at Various Schools” compared with “BPS Building Reprogramming” (FY25 $54.0M → FY27 $10.0M (-81.5%))
- collapse: “Dorchester Field House Site Improvements” compared with “UP Academy Dorchester” (FY25 $4.60M → FY27 $2.00M (-56.5%))
- grow: “Madison Park Technical Vocational High School Design” compared with “Madison Park Fire Pumps” (FY25 $2.77M → FY27 $100.0M (+3516.6%))
- grow: “Bathroom Improvements at Various Schools” compared with “Accessibility Improvements” (FY25 $950k → FY27 $27.0M (+2742.1%))
- grow: “Renew Boston Trust Phase 3C” compared with “East Boston School Study” (FY25 $500k → FY27 $25.2M (+4938.5%))
- grow: “Roof Repairs at Various Schools” compared with “Mendell School Roof” (FY25 $50k → FY27 $10.0M (+19900%))
- grow: “Pool Upgrades and Repairs at Various Schools” compared with “Holland School Pool” (FY25 $2.00M → FY27 $10.0M (+400%))
- grow: “Building Envelope Repairs at Various Schools” compared with “Cleveland Building Renovation” (FY25 $2.15M → FY27 $10.0M (+365.1%))
- grow: “School Yard Improvements” compared with “O'Donnell School Yard Improvements” (FY25 $700k → FY27 $6.00M (+757.1%))

**Meter count is this address only**

- Condon K-8 School (200 D St South Boston): desk gas=0 utility=0; at number 200: gas=0 utility=0
- Murphy K-8 School (215 Dorchester St South Boston): desk gas=16 utility=34; at number 215: gas=6 utility=12

**“Finished” project was in construction**

- Exterior Grounds Improvements: last status “Annual Program”
- Long-term Facilities Improvements: last status “New Project”

**Desk total matches its source**

- students: desk 47,703, DESE district 44,416
- FY27 school capital: app $611,659,398, one budget per BPS project number $579,188,087

## Not scored

- The unnamed facilities line, $664,650,000, is cited to an adopted-budget PDF that is not in the dataset, so it cannot be re-derived here.
- Calendar urgency and the Pareto shortlist rest on hand-entered events. They were reviewed by hand, not by this script.

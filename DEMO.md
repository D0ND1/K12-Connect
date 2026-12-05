# K12-Connect demo + judge answers

## Opening (20s)

“**K12-Connect** opens on Roland’s school-health UX — live Boston data behind the hero stars — then the capital desk for the whole district.”

## Spine (~3 min)

| Time | Move | Say |
| --- | --- | --- |
| 0:00 | School health UX | `/prototype/index.html` — pick any BPS school; stars use Roland’s 40/25/20/15 weights on live ledgers. |
| 0:40 | Fixes + surplus | Capital slips feed “Fixes in progress”; surplus vote = unnamed-line attention slice. |
| 1:10 | Capital desk | `/desk` — collapses, grows, debt, meter HOLDs, transitions, neighborhoods. |
| 1:45 | Collapse board | Blackstone, West Roxbury, Shaw/Taylor, Allston, Batson, Mel King. |
| 2:15 | Meter HOLDs | TechBoston / Blackstone — don’t invent boilers from bills. |
| 2:35 | Transitions | Charlestown / Egleston / East Boston EEC. |

## 90 seconds

District desk → collapse board → neighborhood pressure → stop.

## Hard questions

**“Isn’t this just Mel King?”**  
No. Mel King is one collapse + frontier case. The product is the multi-lane desk: Blackstone, West Roxbury, Shaw/Taylor, Allston, Batson, Madison Park, Brighton, closures, meter HOLDs.

**“Why not only student-hours?”**  
`/api/audit` — hours-alone misses the collapse calendar. Pareto + slips keep the shortlist honest.

**“Energy proves the boiler.”**  
`/api/desk?lane=meter_hold` — multi-account HOLDs.

**“Where’s the backend?”**  
SQLite + `/api/desk|/neighborhoods|/audit|/pareto|/debt|/fuse`. `npm run verify`.

## Closing

“Rankers sort one list. K12-Connect runs a multi-lane desk across the district.”

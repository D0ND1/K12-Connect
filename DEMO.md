# K12-Connect demo + judge answers

## Opening (20s)

“Most teams will rank one school. **K12-Connect** is a **district capital desk** — collapses, grows, promise-debt, meter HOLDs, and closure seats across Boston — not a Mel King slideshow.”

## Spine (~3 min)

| Time | Move | Say |
| --- | --- | --- |
| 0:00 | District desk | `/api/desk` — 8 collapses, 10 grows, meter HOLDs, Pareto frontier, neighborhoods. |
| 0:35 | Collapse board | Blackstone, West Roxbury Complex, Shaw/Taylor, Allston, Batson, Mel King — same engine. |
| 1:05 | Neighborhoods | Dorchester / Roxbury / East Boston pressure — kids × severity × slips. |
| 1:30 | Promise debt | Softmax attention over `$664.65M` across many schools — portfolio, not one award. |
| 1:55 | Grows | Madison Park $100M, Brighton High, roofs — delivery risk lane. |
| 2:15 | Meter HOLDs | TechBoston / Blackstone multi-account — don’t invent boilers from bills. |
| 2:35 | Transitions | Charlestown / Egleston / East Boston EEC — seats, not renovations. |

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

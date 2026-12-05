# K12-Connect demo + judge answers

## Opening (20s)

“Most teams will rank buildings. Ranking assumes the record is complete and one score is enough. **K12-Connect** runs three live ledgers — Promise, Kids, Meter — then proves why every single-axis sort fails Mel King.”

## Spine (~3 min)

| Time | Move | Say |
| --- | --- | --- |
| 0:00 | `/api/audit` | Hours-alone buries Mel King outside top-10 while the MSBA window is live. That is the ranker failure. |
| 0:35 | Mel King brief | Pareto + calendar + fused need + promise-debt attention — not a fake score. |
| 1:10 | `/api/pareto` | Frontier shortlist: schools nobody dominates on hours × equity × calendar. |
| 1:40 | `/api/debt` | Softmax attention over `$664.65M` — portfolio debt under uncertainty, not an award. |
| 2:10 | Blackstone / meter | High EUI only after account map. |
| 2:35 | Optional trap | TechBoston / Peacevale — multi-account HOLD. |

## 90 seconds

Audit verdict → Mel King fused need → Latin hours board → stop.

## Hard questions

**“Isn’t this just naming the money?”**  
No. `$664.65M` is promise-debt mass under uncertainty. The product is the anti-ranker stack that keeps Mel King visible when hours-alone hides it.

**“Why not only student-hours?”**  
Hit `/api/audit`. Mel King’s hours rank is outside a top-10 shortlist. Calendar + equity keep it on the Pareto frontier.

**“Energy proves the boiler.”**  
Hit `/api/meter?address=Peacevale`. Multiple gas accounts. Fuse mutes low-reliability meter channels.

**“Where’s the backend?”**  
SQLite + `/api/audit|/pareto|/debt|/fuse` + claim IDs. `npm run verify` checks the evidence claims.

## Closing

“Rankers sort the record. K12-Connect checks the promise, weights the kids, and reads the meter.”

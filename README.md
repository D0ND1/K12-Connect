# NAMED

**Every other team will rank Boston’s schools.**  
**We make the money name a school.**

NAMED is the Schools entry for K12-Connect. It is a case file over Boston’s own capital plan, enrollment, and MSBA pipeline — not a chatbot, not a dashboard, not another priority list.

Judges score **owner impact, real data, creativity & execution, and government adoptability**. This product is built against those four weights, not against a slide deck.

---

## Why this beats a ranker

MassDOT-style and BPS-style tooling already ranks assets. Ranking assumes the record is honest.

In this dataset the record fails in public:

| What a ranker sees | What NAMED surfaces |
| --- | --- |
| Event map education total ≈ **$579M** (deduped) | Adopted plan has a **$664,650,000** line — *Implementation of Long-Term Facilities Plan at Several Schools* — with **no school named**, all spend in **FY28–31**, **$0 through FY27**. The event map drops the row. Add it → ≈ **$1.24B**, matching the city’s published BPS capital share. |
| Mel King: **$500k**, To Be Scheduled | **80** students, **91.3%** low income, SOI already voted by School Committee + City Council, **MSBA answer due this December**, construction **2031** if invited — still no published share of the $664.65M. |
| TechBoston (simulated FCI **0.136**): among the **13 healthiest** of 141 | Planted boiler “Good” with **126** tickets vs median ~**4**. Useful as a trap. Fatal if you open with it or with a gas bill. |

Every capital plan, MSBA ask, committee vote, and every other team’s agent inherits that gap. Fix the naming once; everything downstream gets smarter.

---

## What it is (and isn’t)

**Is**

1. **Ledger** — need / promise / money (adopted plan vs event map vs history)  
2. **Kids** — students still enrolled, sortable (not a condition score)  
3. **Meter** — funding-path rules (ARP = roofs, windows/doors, heat pumps — not boilers); full utility scan later  
4. **Who** — mayor, Skipper, School Committee, Council, capital planning, PFD, or MSBA  

Each case ends in one **question** a real person can answer, with sources. Copy exports a memo-ready brief.

**Isn’t**

- A building ranker  
- A fake approve/reject workflow  
- A claim that capital was “cut in half” or that finished schools “disappeared”  
- An energy-bill gotcha on multi-account addresses  

---

## How it hits the scoreboard

| Criterion | Weight | How NAMED earns it |
| --- | --- | --- |
| Owner impact | 30% | City of Boston / BPS live inside the $664.65M gap, Mel King’s December MSBA window, and Dec 2 closures. Output is an ask to a named desk, not a score. |
| Works on real data | 25% | Lead cases use the adopted FY27 plan, event `PUBLIC_*` files, enrollment, and public MSBA/Council records. Simulated stays behind **Planted trap**. |
| Creativity & execution | 25% | The product is the opposite of what everyone else will build. Live demo: sort **By named $** and watch the biggest real line fall to the bottom. |
| Adoptable in government | 20% | Every case names who can still act, cites sources, and exports a copyable brief. No black-box ranking. Privacy: no student PII; public capital + enrollment aggregates. |

---

## Three-minute demo

1. Open the **$664.65M** card. Say the map dropped it.  
2. Sort **By named $**. Show the ranking trap.  
3. Open **Mel King**. December decision. $500k placeholder vs Core path.  
4. Open **Already settled** → P.J. Kennedy / Carter / Sarah Roberts. Missing ≠ cut. Kennedy Academy ≠ P.J. Kennedy.  
5. Optional 15s: **Planted trap** → TechBoston FCI vs 126 tickets. Then stop.

Full script + hard questions: [`DEMO.md`](./DEMO.md).

---

## Do not say this in the room

| Tempting | Reality |
| --- | --- |
| “$225M facilities money vanished” | It grew into the $664.65M line |
| “School capital was halved” | BPS ≈ $1.2B / ~28–30% of the city plan |
| “Batson / Shaw-Taylor were cut” | Design lines are real; construction sits in the unnamed reserve until published |
| “P.J. Kennedy was cancelled” | Finished (also Carter, Sarah Roberts) |
| “TechBoston’s gas bill proves the boiler” | Multi-account address; tickets are simulated; ARP doesn’t fund boilers |
| “$0 spent means stalled” | Adams has a $20.2M appropriation (12–0) — ask PFD about invoices |

---

## Run

```bash
npm install
npm run dev
```

Dev server on port **3847**. Dataset: `data/schools/` (already in this repo).

Edit cases in `lib/cases.ts`. UI: `components/desk.tsx`.

---

## Closing line

> Every other team will build on the record. We make the money name a school.

Checked against City of Boston FY27 capital documents and this repo’s public files · December 5, 2026.

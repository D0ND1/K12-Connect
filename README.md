# K12-Connect

**Connect the promise, the kids, and the meter — before anyone ranks a building.**

K12-Connect is the Schools product. It blends three ideas that are thin alone and decisive together:

1. **Promise Ledger** — what Boston already assessed, voted, or budgeted vs what still has a name and a year  
2. **Student-Hours** — enrollment × documented 2016 system severity  
3. **Bills-as-Sensor** — BERDO / utility signals only after the account map is honest  

The pin case is **Mel King**: collapsed capital line, 80 students at ~91% low income with a December MSBA window, and a Core SOI that already claims obsolete systems.

This is not a chatbot and not another priority list. The UI is a brief desk. The **backend computes** from `data/schools/schools.sqlite`.

---

## Why this wins

| Criterion | How K12-Connect earns it |
| --- | --- |
| Owner impact | Mel King’s December MSBA window, the $664.65M unnamed line, Dec 2 closures — each case ends in an ask a named desk can answer |
| Real data | Live SQL over PUBLIC/DERIVED tables. Simulated stays labeled Trap |
| Creativity | Anti-ranker stack: Pareto shortlist, counterfactual audit, promise-debt soft allocation, reliability-weighted fusion |
| Government adoptability | Copyable brief + claim IDs + explicit who/window. No single black-box score |

---

## Backend architecture

Built like a facilities **master-data hub** with an anti-ranker decision layer:

| Layer | What it does |
| --- | --- |
| **Entity hub** | Stable `BPS-*` IDs + aliases (McKinley → Mel King). Names/addresses are aliases, never keys. |
| **Capital slip detector** | Matches schoolish titles across FY24–27 with token jaccard/containment. Classifies collapse / grow / vanish / status / unnamed. Probabilistic match **never invents a cut**. |
| **Account map** | DOE-style meter↔asset matching with confidence tiers. Multi-account / shared-site → **HOLD**. `autoMergeAllowed: false` always. |
| **Decision calendar** | MSBA / FY28 / closure windows as a first-class urgency axis — not a footnote. |
| **Pareto frontier** | Non-domination on (student-hours ↑, equity-hours ↑, calendar ↑). Frontier = shortlist, **not a rank**. |
| **Counterfactual audit** | Re-sorts under hours / severity / equity / EUI / income and proves who each naive sort funds — and who it misses. |
| **Promise-debt** | Softmax attention mass over the unnamed `$664.65M` line. Portfolio debt under uncertainty — **not an appropriation**. |
| **Evidence fusion** | Reliability-weighted Bayesian-lite posterior. Meter reliability = account-map confidence. Value-of-information flag when mapping would move the fused need. |
| **Evidence claims** | Every slip/meter/debt/fuse finding gets `claimId` + sourceClass + table + rule (sha1). |
| **Warehouse** | Materializes `k12_buildings`, `k12_slips`, `k12_account_maps` into `k12_warehouse.sqlite`. |

Research anchors: multi-objective school infrastructure frameworks (Pareto / DEA-style non-domination), equity+condition capital methods, Bayesian fusion under conflicting evidence, UK DfE estates property model, DOE Energy Data Management Guide, MDM (meaningless keys; never auto-merge).

## Backend (real)

| Endpoint | What it does |
| --- | --- |
| `GET /api/health` | DB ping + building count |
| `GET /api/overview` | District snapshot + anti-ranker summary (frontier, audit, debt, fused need) |
| `GET /api/audit` | Counterfactual shortlists under five naive sorts + verdict |
| `GET /api/pareto` | 3-objective Pareto frontier (`?buildingId=` explains one school) |
| `GET /api/debt` | Softmax promise-debt attention over the unnamed line |
| `GET /api/fuse?buildingId=` | Reliability-weighted fused need + VoI on account map |
| `GET /api/student-hours` | Ranked board: enrollment × severity |
| `GET /api/promise` | Mel King trajectory FY25→FY27, unnamed line, Blackstone placeholder, finished filter |
| `GET /api/meter?buildingId=` | BERDO EUI + live account cluster confidence |
| `GET /api/meter?address=` | Raw multi-account probe (try `Peacevale`) |
| `GET /api/buildings` | Full roster with student-hours |
| `GET /api/buildings/:id` | One building + meter + capital hits |
| `GET /api/briefs` | Curated Mel King–led briefs **computed** from the engines |
| `GET /api/briefs/:id` | Single brief |
| `GET /api/slips` | Capital slip detector output (+ `?kind=collapse`) |
| `GET /api/entities` | Entity hub (`?q=mckinley` alias search) |
| `GET /api/entities/:id` | One entity + capital + scored meter |
| `GET /api/evidence?claimId=` | Resolve a claim / evidence id |
| `GET/POST /api/rebuild` | Rematerialize warehouse |

Engine code: `lib/backend/*`. Source DB: `data/schools/schools.sqlite`. Warehouse: `data/schools/k12_warehouse.sqlite` (generated).

---

## Demo (3 minutes)

1. **Why rankers fail** — `/api/audit` shows Mel King outside hours top-10 while the MSBA window is live  
2. Mel King blend — Pareto + calendar + fused need + promise-debt mass  
3. Student-hours board / Latin — useful math that still does not lead  
4. Blackstone — meter + $500k placeholder  
5. Optional trap: TechBoston / Peacevale multi-account HOLD  

Script: [`DEMO.md`](./DEMO.md).

---

## Do not say

| Tempting | Reality |
| --- | --- |
| “Capital was cut in half” | Design line collapsed; Core path live; construction dollars unnamed |
| “The $664.65M is the product” | One district Promise case |
| “TechBoston gas proves the boiler” | Multiple gas accounts on 9 Peacevale — API will say so |
| “Finished schools were cancelled” | Completions stay Holds |
| “Just rank by student-hours” | Then Mel King loses to Latin. Blend lead ≠ one number |

---

## Run

```bash
npm install
npm run dev          # http://0.0.0.0:3847
npm run verify       # asserts Latin #1, Mel King collapse, Peacevale multi-account, unnamed absence
```

Optional: regenerate static signals snapshot  
`python3 scripts/rebuild-signals.py` → `lib/data/signals.json` (UI no longer depends on it; APIs read sqlite).

---

## Closing

> Rankers sort the record. K12-Connect checks the promise, weights the kids, and reads the meter.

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
| Creativity | Opposite of a ranker: three lenses, account-map discipline, finished≠cut filter |
| Government adoptability | Copyable brief + source citations + explicit who/window. No black-box score |

---

## Backend architecture

Built like a facilities **master-data hub**, not a slideshow:

| Layer | What it does |
| --- | --- |
| **Entity hub** | Stable `BPS-*` IDs + aliases (McKinley → Mel King). Names/addresses are aliases, never keys. |
| **Capital slip detector** | Matches schoolish titles across FY24–27 with token jaccard/containment. Classifies collapse / grow / vanish / status / unnamed. Probabilistic match **never invents a cut**. |
| **Account map** | DOE-style meter↔asset matching with confidence tiers. Multi-account / shared-site → **HOLD**. `autoMergeAllowed: false` always. |
| **Evidence claims** | Every slip/meter finding gets `claimId` + sourceClass + table + rule (sha1). Resolve via `/api/evidence?claimId=`. |
| **Warehouse** | Materializes `k12_buildings`, `k12_slips`, `k12_account_maps` into `k12_warehouse.sqlite` (`GET/POST /api/rebuild`). |

Research anchors: UK DfE education estates property model (site/building IDs), DOE Energy Data Management Guide (meter-to-asset + shared-meter flags), MDM practice (meaningless keys; never auto-merge ambiguous matches).

## Backend (real)

| Endpoint | What it does |
| --- | --- |
| `GET /api/health` | DB ping + building count |
| `GET /api/overview` | District snapshot + top hours + promise gap ids |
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

1. Mel King (Blend lead) — Promise → Kids → Meter  
2. Student-hours board / Latin — math without burying Mel King  
3. Blackstone — meter + $500k placeholder  
4. `$664.65M` — district promise support  
5. Optional trap: TechBoston / Peacevale multi-account  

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

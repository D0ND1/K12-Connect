# K12-Connect

**A district capital desk — promise slips, kids pressure, and honest meters across Boston schools.**

K12-Connect is not a single-school pin. It runs a **multi-lane desk** over the whole portfolio:

1. **Promise slips** — collapses, grows, vanished/finished, unnamed `$664.65M`
2. **Kids pressure** — student-hours + neighborhood heat + closure transitions
3. **Honest meters** — account-map HOLDs before any EUI story

Cases include Blackstone, West Roxbury Education Complex, Shaw/Taylor, Allston Elementary, Ruth Batson, Madison Park, Brighton High, TechBoston meter HOLD, Dec 2 closures — and Mel King as one MSBA-window collapse among them.

The UI is the desk. The **backend computes** from `data/schools/schools.sqlite`.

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
| **Warehouse** | Schema v4: buildings, slips, energy accounts/maps/yearly, enrollment/EUI series, BuildBPS systems, MSBA links, neighborhood capital, building pulse, claims index. |
| **Explain** | Leave-one-out fusion attribution + Theil–Sen enrollment/EUI trends + BuildBPS/MSBA context — real PUBLIC/DERIVED only. |

Research anchors: multi-objective school infrastructure frameworks (Pareto / DEA-style non-domination), equity+condition capital methods, Bayesian fusion under conflicting evidence, UK DfE estates property model, DOE Energy Data Management Guide, MDM (meaningless keys; never auto-merge).

## Backend (real)

| Endpoint | What it does |
| --- | --- |
| `GET /api/health` | DB ping + building count |
| `GET /api/overview` | District snapshot + anti-ranker summary |
| `GET /api/desk` | Multi-lane capital desk (frontier · collapse · grow · debt · meter_hold · transition · finished) |
| `GET /api/desk?lane=` | One lane |
| `GET /api/neighborhoods` | Neighborhood pressure board |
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
| `POST /api/rebuild` | Rematerialize warehouse — requires `REBUILD_TOKEN` (GET returns meta only) |
| `GET /api/lineage` | Provenance census + warehouse freshness |
| `GET /api/glossary` | Terms explained plain / desk / technical |
| `GET /api/explain?buildingId=&audience=` | Multi-audience building explain (omit audience for full pack) |

## Deploy (GitHub Pages only)

Public site: **https://d0nd1.github.io/K12-Connect/**  
Push to `main` → `.github/workflows/pages.yml` runs `npm run build:pages` and force-publishes `site/` to `gh-pages`. **Not Vercel** — see **[DEPLOY.md](./DEPLOY.md)**.

| `GET /api/explain?buildingId=` | Decision-grade explanation (attribution + trends + ask) |
| `GET /api/signals` | District signal board (`?buildingId=`, `?msba=1`) |
| `GET /api/msba` | Boston MSBA portfolio linked to BPS buildings |

Engine code: `lib/backend/*`. Source DB: `data/schools/schools.sqlite`. Warehouse: `data/schools/k12_warehouse.sqlite` (generated).

---

## Demo (3 minutes)

1. **District desk** — `/api/desk` multi-lane queue (collapses, grows, debt, meters, transitions)  
2. **Collapse board** — Blackstone, West Roxbury, Shaw/Taylor, Allston, Batson, Mel King  
3. **Neighborhoods** — Dorchester / Roxbury / East Boston pressure  
4. **Promise debt** — attention across many schools on the unnamed line  
5. **Meter HOLDs + closures** — TechBoston / Peacevale; Charlestown / Egleston / EB EEC  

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

## Surfaces

| URL | What it is |
| --- | --- |
| `/` → `/prototype/index.html` | **Roland’s school-health UX** (Nunito hero, fixes, surplus vote) live-wired to `/api/*` |
| `/desk` | District capital desk (multi-lane queue) |
| `/api/desk` · `/api/buildings` · `/api/fuse` · … | Live SQLite engines |

School picker loads every enrolled BPS campus. Health stars use Roland’s 40/25/20/15 weights on live BuildBPS air, student-hours, plant/vent, and enrollment. “Fixes in progress” and surplus choices come from capital slips + promise-debt.

## Run

```bash
npm install
npm run dev          # http://0.0.0.0:3847
npm run verify       # SQL evidence + warehouse integrity (maps==buildings, FKs, desk/meter smoke)
```

Optional: regenerate static signals snapshot  
`python3 scripts/rebuild-signals.py` → `lib/data/signals.json` (UI no longer depends on it; APIs read sqlite).

---

## Closing

> Rankers sort one list. K12-Connect runs a multi-lane desk across the district.

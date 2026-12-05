# K12-Connect API contracts (backend)

Additive changes only unless noted. All JSON. Warehouse cold-starts via `ensureWarehouse()`.

## Ops

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/health` | `ok`, `warehouse`, `integrity` (+ `quickCheck`), `schemaVersion`, FK pragmas; errors sanitized |
| GET | `/api/lineage` | Provenance census (PUBLIC/DERIVED/SIMULATED + warehouse) + freshness |
| GET | `/api/rebuild` | Read-only warehouse meta (does **not** rebuild) |
| POST | `/api/rebuild` | Rematerialize schema **v4**; **requires** `REBUILD_TOKEN` via `x-rebuild-token` (default-deny); cooldown + busy lock; `x-rebuild-force: 1` skips cooldown |

## District desk

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/overview` | Snapshot + anti-ranker + **signals.pressureTop** + integrity |
| GET | `/api/desk` | Multi-lane queue; items may include **pulse** |
| GET | `/api/desk?lane=` | One lane |
| GET | `/api/neighborhoods` | Neighborhood pressure board |
| GET | `/api/briefs` | Auto briefs |
| GET | `/api/briefs/:id` | One brief |

## Anti-ranker

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/audit` | Counterfactual sorts |
| GET | `/api/pareto` | Frontier; `?buildingId=` |
| GET | `/api/debt` | Promise-debt softmax |
| GET | `/api/fuse?buildingId=` | Reliability-weighted fusion + VoI |

## Entities / capital / meters

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/buildings` | Roster |
| GET | `/api/buildings/:id` | Building + meter + capital + **signals** + **explain** |
| GET | `/api/entities` | Entity hub |
| GET | `/api/entities/:id` | Entity + meter + capital + **signals** + **explain** + **pulse** |
| GET | `/api/student-hours` | Hours board |
| GET | `/api/promise` | Promise lens pack |
| GET | `/api/slips` | Capital slips (`?kind=`) |
| GET | `/api/meter` | High-EUI board |
| GET | `/api/meter?buildingId=` | Account map + **euiTrend** + **energyYearly** + pulse |
| GET | `/api/meter?address=` | Address probe + energy yearly |
| GET | `/api/meter?board=multi` | Multi-account board from warehouse |

## Signals / explain (schema v3–v4)

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/explain?buildingId=` | Full pack + **layers** (plain/desk/technical); `?audience=` returns one view |
| GET | `/api/explain` | District signal board (rows include `plain` one-liner) |
| GET | `/api/signals` | Same board; `?buildingId=`; `?msba=1` |
| GET | `/api/msba` | Boston MSBA portfolio + BPS links |
| GET | `/api/evidence?claimId=` | Claim + **layers**; `?audience=` optional |
| GET | `/api/glossary` | Multi-audience term glossary (`?term=`) |
| GET | `/api/fuse?buildingId=` | Fusion + **layers**; `?audience=` optional |
| GET | `/api/pareto?buildingId=` | Pareto explain + **layers** |

## Warehouse tables (v4)

`k12_buildings`, `k12_slips`, `k12_energy_accounts`, `k12_account_maps`, `k12_enrollment_series`, `k12_eui_series`, `k12_buildbps_systems`, `k12_msba_links`, `k12_energy_yearly`, `k12_neighborhood_capital`, `k12_building_pulse`, `k12_claims`, `meta`.

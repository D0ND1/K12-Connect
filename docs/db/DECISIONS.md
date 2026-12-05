# Database decisions — K12-Connect

## Current state (2026-12-05)

| Item | Value |
| --- | --- |
| Engine | **SQLite 3.54.1** via Node.js `node:sqlite` (`DatabaseSync`) |
| Runtime | Node **v22.23.5** (experimental sqlite warning) |
| Framework | Next.js **16.5.0** Route Handlers under `app/api/*` |
| ORM / migrations | **None** — raw SQL; warehouse DDL versioned via `WAREHOUSE_SCHEMA_VERSION` in `lib/backend/warehouse.ts` |
| Schema version | **4** (stored in `meta.schema_version`; mismatch → rebuild) |
| Pooler | N/A (single-process `DatabaseSync` handles) |
| Source DB (read-only) | `data/schools/schools.sqlite` (~38 MB) — PUBLIC/DERIVED/SIMULATED tables |
| Warehouse DB (read/write) | `data/schools/k12_warehouse.sqlite` (WAL, `foreign_keys=ON`, `busy_timeout=5000`) |
| Warehouse tables | v4: buildings, slips, energy accounts/maps/yearly, enrollment/EUI series, BuildBPS systems, MSBA links, neighborhood capital, building pulse, claims index, meta |
| Contracts | `docs/db/CONTRACTS.md` |
| Hot volumes | `public_energy_monthly_bps` **150,912** → aggregated **1,417** account×street rows; buildings **141**; slips **88**; account maps **141** (full roster) |
| Tests | `npm run verify` → `verify-engine.mjs` + `verify-warehouse.mjs` |

### Key invariants (enforced today vs aspirational)

| Invariant | Where enforced today |
| --- | --- |
| Source ledgers are immutable during API serving | `getSource()` opens `readOnly: true` |
| Warehouse is rebuildable from source | `materializeWarehouse()` / `POST /api/rebuild` (GET meta-only); **REBUILD_TOKEN required** (default-deny); cooldown + in-flight lock; cold start via `ensureWarehouse()` |
| Every building has an account map row | Full-roster insert; FK `k12_account_maps.building_id → k12_buildings(id)` |
| Account maps never auto-merge | `autoMergeAllowed: false` in account-map engine |
| Claims carry evidence ids | `lib/backend/evidence.ts` sha1 claim/evidence ids |
| SIMULATED tables labeled, not mixed into promise claims as public | Engine / brief copy; not DB constraints |
| FK integrity on source tables | **Not enforced by schema** — CSVs imported as flat tables; intentional |
| Meter board / desk meter holds | Read warehouse maps only (`multiAccountBoardFromWarehouse`, `meterHoldMapsFromWarehouse`) |

### Known risks

| Risk | Severity | Notes |
| --- | --- | --- |
| `node:sqlite` experimental | Medium | API may change across Node minors; pin Node 22 |
| One writer on warehouse | Medium | SQLite single-writer; fine for desk rebuilds |
| Ephemeral / publish hosting | Medium | Warehouse rebuilds on cold start; source sqlite must ship |
| Street-fragment LIKE matching | Medium | Shared streets → multi-account HOLDs (correct caution); false merges blocked by policy |
| No Postgres / hosted DB yet | Info | Specialist rules are Postgres-deep; stay on SQLite until multi-writer/RLS needed |

### Work in progress

- Backend schema v4 complete. Publish of `k12-connect` awaits user confirm + terms in Grok Build (frontend/UX out of specialist scope).

### API contract notes (additive)

| Endpoint | Change |
| --- | --- |
| `GET /api/health` | Adds `integrity` (WarehouseIntegrity), `schemaVersion`, `sourceForeignKeys`, `warehouseForeignKeys`. `ok` is now false when integrity fails. Prior fields kept. |
| `POST /api/rebuild` | Rematerialize only with matching `REBUILD_TOKEN`; 401 when unset/wrong; 429 cooldown; 409 if busy. |
| `GET /api/lineage` | Source-class table census + warehouse freshness (no paths / exception text). |
| Query limits | `clampLimit` caps board sizes (explain/signals ≤50, debt ≤60, student-hours ≤141). |
| Multi-audience explain | ATRS/ICO-style layers: plain / desk / technical share one claimId and numbers; `?audience=` selects a view. Glossary at `/api/glossary`. |
| `GET /api/explain?buildingId=` | Decision-grade explanation: leave-one-out fusion attribution + Theil–Sen trends + ask/who/window. |
| `GET /api/signals` | District signal board; `?buildingId=` one campus; `?msba=1` Boston MSBA list. |
| `GET /api/msba` | Derived MSBA Boston portfolio + BPS fuzzy links. |
| `GET /api/buildings/:id` | Adds `signals` + `explain` (additive). |

---

## Decision log

### 2026-12-05 — Schema v4 ops layers (pulse, claims, energy yearly)

- **Decision:** Add `k12_energy_yearly`, `k12_neighborhood_capital`, `k12_building_pulse`, `k12_claims`. Evidence API resolves from the claims index. Desk/overview/entities carry pulse annotations.
- **Why:** Finish the backend loop — every claim resolvable, every desk item explainable from PUBLIC trends, yearly meter context without scanning 150k rows live.
- **Rollback:** Drop ops materialization; set schema version to 3.

### 2026-12-05 — Schema v3 signals + explain (real ledgers only)

- **Decision:** Materialize enrollment series (PUBLIC DESE), BERDO EUI trajectories (PUBLIC + derived 2023), BuildBPS multi-system scores (PUBLIC), Boston MSBA links (DERIVED). Explain API uses Theil–Sen trends + leave-one-out fusion attribution. SIMULATED FCI/work-orders appear only as a labeled Trap overlay.
- **Options:** (a) keep spotlight engines only, (b) invent synthetic series, (c) pull unused PUBLIC/DERIVED into warehouse + explain.
- **Why:** (c) — the sqlite already held the depth; the product was under-using it. No fake rows.
- **Rollback:** Set `WAREHOUSE_SCHEMA_VERSION` back to 2 and drop signal table materialization; APIs become unused.

### 2026-12-05 — Empty meter match ≠ HOLD; SIMULATED cannot back promise claims

- **Decision:** Address fragments with zero utility rows are `tier=medium` (gap), not `low` HOLD. Meter-hold lane requires `utility_accounts > 1`. `cite()` coerces table-prefix source class; `citePublic()` / promise-kind `claim()` refuse SIMULATED evidence.
- **Why:** Empty maps were polluting the meter_hold desk lane; SIMULATED tables exist in source SQLite and must stay labeled Trap.
- **Rollback:** Revert evidence/source-class + account-map empty-tier branch; rebuild warehouse.

### 2026-12-05 — Full-roster account-map materialization (schema v2)

- **Decision:** Materialize `k12_account_maps` for **all** buildings (not spotlight-only). Add `k12_energy_accounts` (one-pass aggregate of monthly BPS energy). Desk meter holds and `/api/meter?board=multi` read the warehouse.
- **Options:** (a) spotlight 15–20 maps + live fallback, (b) full roster via N LIKE scans, (c) full roster via one aggregate pass then in-memory match.
- **Why:** (c) removes the 19/141 skew that biased meter lanes, keeps rebuild ~1–2s, and makes multi-account board O(maps) not O(energy×buildings).
- **Rollback:** Set `WAREHOUSE_SCHEMA_VERSION` aside and restore spotlight loop; or `POST /api/rebuild` after revert. Warehouse is disposable.

### 2026-12-05 — Warehouse schema versioning without a migration runner

- **Decision:** Bump `WAREHOUSE_SCHEMA_VERSION` in TypeScript; `ensureWarehouse()` rebuilds when meta schema mismatches or required tables are missing. Expand→replace via DROP+CREATE on rebuild (warehouse is derived).
- **Options:** (a) ad hoc DROP/CREATE forever, (b) numbered version + auto-rebuild, (c) formal migration files.
- **Why:** (b) fits a disposable derived warehouse; (c) is overkill until the warehouse holds non-rebuildable state.
- **Rollback:** Delete warehouse file; next request rebuilds.

### 2026-12-05 — Adopt Backend & Database Specialist rules

- **Decision:** Load `.grok/rules/backend-db-specialist.md` for every session; keep project memory in this file.
- **Options:** (a) rules only in chat, (b) AGENTS.md only, (c) `.grok/rules/` + DECISIONS.md.
- **Why:** (c) survives context limits and matches the specialist doc’s HOW TO USE.
- **Rollback:** Delete the rules file / revert this doc; no runtime impact.

### 2026-12-05 — Stay on SQLite source + warehouse (do not swap engines yet)

- **Decision:** Keep read-only `schools.sqlite` + writable `k12_warehouse.sqlite`. Do **not** migrate to Postgres unless product needs multi-writer, RLS, or managed hosting that requires it.
- **Options:** (a) SQLite as now, (b) Postgres for warehouse only, (c) full Postgres cutover.
- **Why:** Dataset is local/public CSV-backed; access pattern is analytical desk rebuilds + API reads. SQLite WAL covers current concurrency. Engine swap is high risk and out of scope without an explicit ask.
- **Rollback:** N/A (status quo). If Postgres is chosen later: expand warehouse behind a driver interface first, dual-run, then cut reads.

### 2026-12-05 — Source immutable; warehouse derived

- **Decision:** Never write to `schools.sqlite` from the app. All derived products go to warehouse or API responses.
- **Why:** Sacred PUBLIC/DERIVED ledgers; rebuildability; publish size control (source ships, warehouse regenerates).
- **Rollback:** Would require explicit approval — do not open source read-write without it.

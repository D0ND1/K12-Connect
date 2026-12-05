# Database decisions — K12-Connect

## Current state (2026-12-05)

| Item | Value |
| --- | --- |
| Engine | **SQLite 3.54.1** via Node.js `node:sqlite` (`DatabaseSync`) |
| Runtime | Node **v22.23.5** (experimental sqlite warning) |
| Framework | Next.js **16.5.0** Route Handlers under `app/api/*` |
| ORM / migrations | **None** — raw SQL; warehouse DDL versioned via `WAREHOUSE_SCHEMA_VERSION` in `lib/backend/warehouse.ts` |
| Schema version | **2** (stored in `meta.schema_version`; mismatch → rebuild) |
| Pooler | N/A (single-process `DatabaseSync` handles) |
| Source DB (read-only) | `data/schools/schools.sqlite` (~38 MB) — PUBLIC/DERIVED/SIMULATED tables |
| Warehouse DB (read/write) | `data/schools/k12_warehouse.sqlite` (WAL, `foreign_keys=ON`, `busy_timeout=5000`) |
| Warehouse tables | `k12_buildings`, `k12_slips`, `k12_energy_accounts`, `k12_account_maps`, `meta` |
| Hot volumes | `public_energy_monthly_bps` **150,912** → aggregated **1,417** account×street rows; buildings **141**; slips **88**; account maps **141** (full roster) |
| Tests | `npm run verify` → `verify-engine.mjs` + `verify-warehouse.mjs` |

### Key invariants (enforced today vs aspirational)

| Invariant | Where enforced today |
| --- | --- |
| Source ledgers are immutable during API serving | `getSource()` opens `readOnly: true` |
| Warehouse is rebuildable from source | `materializeWarehouse()` / `GET|POST /api/rebuild`; cold start via `ensureWarehouse()` |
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

- None for warehouse v2 materialization (complete).
- Frontend/UX owned elsewhere; backend contract changes must be documented without editing UI files under specialist rules.

---

## Decision log

### 2026-12-05 — Full-roster account-map materialization (schema v2)

- **Decision:** Materialize `k12_account_maps` for **all** buildings (not spotlight-only). Add `k12_energy_accounts` (one-pass aggregate of monthly BPS energy). Desk meter holds and `/api/meter?board=multi` read the warehouse.
- **Options:** (a) spotlight 15–20 maps + live fallback, (b) full roster via N LIKE scans, (c) full roster via one aggregate pass then in-memory match.
- **Why:** (c) removes the 19/141 skew that biased meter lanes, keeps rebuild ~1–2s, and makes multi-account board O(maps) not O(energy×buildings).
- **Rollback:** Set `WAREHOUSE_SCHEMA_VERSION` aside and restore spotlight loop; or `GET /api/rebuild` after revert. Warehouse is disposable.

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

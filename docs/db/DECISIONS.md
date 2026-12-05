# Database decisions — K12-Connect

## Current state (2026-12-05)

| Item | Value |
| --- | --- |
| Engine | **SQLite 3.54.1** via Node.js `node:sqlite` (`DatabaseSync`) |
| Runtime | Node **v22.23.5** (experimental sqlite warning) |
| Framework | Next.js **16.5.0** Route Handlers under `app/api/*` |
| ORM / migrations | **None** — raw SQL; warehouse tables created in `lib/backend/warehouse.ts` |
| Pooler | N/A (single-process `DatabaseSync` handles) |
| Source DB (read-only) | `data/schools/schools.sqlite` (~38 MB) — PUBLIC/DERIVED/SIMULATED tables |
| Warehouse DB (read/write) | `data/schools/k12_warehouse.sqlite` (WAL) — materialized `k12_buildings`, `k12_slips`, `k12_account_maps`, `meta` |
| Hot volumes | `public_energy_monthly_bps` **150,912** rows; buildings **141**; capital FY27 **361**; slips **88** |
| Tests | `npm run verify` → `scripts/verify-engine.mjs` (+ live API smoke when server up) |

### Key invariants (enforced today vs aspirational)

| Invariant | Where enforced today |
| --- | --- |
| Source ledgers are immutable during API serving | `getSource()` opens `readOnly: true` |
| Warehouse is rebuildable from source | `materializeWarehouse()` / `POST /api/rebuild` |
| Account maps never auto-merge | `autoMergeAllowed: false` in account-map engine |
| Claims carry evidence ids | `lib/backend/evidence.ts` sha1 claim/evidence ids |
| SIMULATED tables labeled, not mixed into promise claims as public | Engine / brief copy; not DB constraints |
| FK integrity on source tables | **Not enforced by schema** — CSVs imported as flat tables; `PRAGMA foreign_keys` may report on, but no FK DDL observed |

### Known risks

| Risk | Severity | Notes |
| --- | --- | --- |
| No migration tool / versioned warehouse DDL | High | Schema lives in TypeScript `exec` strings; expand/contract discipline missing |
| `node:sqlite` experimental | Medium | API may change across Node minors |
| Account-map materialization incomplete | Medium | Warehouse held **19** account maps vs **141** buildings (probe/partial path) |
| One writer on warehouse | Medium | SQLite single-writer; fine for desk rebuilds, not for concurrent writers |
| Ephemeral / publish hosting | Medium | Warehouse must rebuild on cold start; source sqlite must ship with deploy |
| No Postgres / hosted DB yet | Info | Specialist rules are Postgres-deep; this repo is SQLite until a deliberate move |

### Work in progress

- Specialist operating rules installed at `.grok/rules/backend-db-specialist.md`.
- Frontend/UX owned elsewhere; backend contract changes must be documented without editing UI files under these rules.

---

## Decision log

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

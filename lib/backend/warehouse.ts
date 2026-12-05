import { createHash } from "node:crypto";
import {
  getWarehouse,
  getSource,
  closeWarehouse,
  sourcePath,
  warehousePath,
} from "@/lib/backend/db";
import {
  invalidateEntities,
  listEntities,
  medianEui,
  districtStudents,
  normalizeBuildingId,
} from "@/lib/backend/entities";
import { detectSlips, educationMapDeduped } from "@/lib/backend/capital-slip";
import {
  loadEnergyAccountAggregate,
  mapAccountsForBuilding,
  type AccountMapResult,
  type MultiAccountBoardRow,
} from "@/lib/backend/account-map";
import { materializeSignalTables } from "@/lib/backend/signals";
import { materializeOpsLayers } from "@/lib/backend/ops-layer";

/** Bump when warehouse DDL changes. ensureWarehouse rebuilds on mismatch. */
export const WAREHOUSE_SCHEMA_VERSION = 4;

export type WarehouseMeta = {
  builtAt: string;
  sourcePath: string;
  warehousePath: string;
  buildingCount: number;
  slipCount: number;
  accountMapCount: number;
  energyAccountCount: number;
  schemaVersion: number;
  version: string;
  medianEui: number;
  districtStudents: number;
  educationMapDeduped: number;
  buildDurationMs: number;
  enrollmentSeriesRows: number;
  euiSeriesRows: number;
  systemRows: number;
  msbaRows: number;
  energyYearlyRows: number;
  neighborhoodRows: number;
  pulseRows: number;
  claimRows: number;
};

export type WarehouseIntegrity = {
  ok: boolean;
  schemaVersion: number;
  expectedSchemaVersion: number;
  buildings: number;
  accountMaps: number;
  slips: number;
  energyAccounts: number;
  mapsMatchBuildings: boolean;
  orphanMaps: number;
  multiAccountMaps: number;
  foreignKeys: number;
  /** Result of PRAGMA quick_check (`ok` when healthy). */
  quickCheck: string;
  issues: string[];
};

let warm = false;
let metaCache: WarehouseMeta | null = null;
/** Sync re-entrancy guard — Node is single-threaded but rebuild can nest via ensureWarehouse. */
let rebuilding = false;

export function isWarm(): boolean {
  return warm;
}

export function isRebuilding(): boolean {
  return rebuilding;
}

export function getMeta(): WarehouseMeta | null {
  return metaCache;
}

export function materializeWarehouse(): WarehouseMeta {
  if (rebuilding) {
    if (metaCache) return metaCache;
    throw new Error("warehouse rebuild already in progress");
  }
  rebuilding = true;
  const started = Date.now();
  try {
    return materializeWarehouseInner(started);
  } finally {
    rebuilding = false;
  }
}

function materializeWarehouseInner(started: number): WarehouseMeta {
  invalidateEntities();
  warm = false;
  metaCache = null;
  // Fresh handle — avoids nested-tx errors after a failed rebuild on the singleton.
  closeWarehouse();

  const entities = listEntities();
  const slips = detectSlips();
  const energyRows = loadEnergyAccountAggregate();
  const wh = getWarehouse();

  const runDdl = () => {
    wh.exec(`PRAGMA foreign_keys = OFF`);
    wh.exec(`DROP TABLE IF EXISTS k12_claims`);
    wh.exec(`DROP TABLE IF EXISTS k12_building_pulse`);
    wh.exec(`DROP TABLE IF EXISTS k12_neighborhood_capital`);
    wh.exec(`DROP TABLE IF EXISTS k12_energy_yearly`);
    wh.exec(`DROP TABLE IF EXISTS k12_msba_links`);
    wh.exec(`DROP TABLE IF EXISTS k12_buildbps_systems`);
    wh.exec(`DROP TABLE IF EXISTS k12_eui_series`);
    wh.exec(`DROP TABLE IF EXISTS k12_enrollment_series`);
    wh.exec(`DROP TABLE IF EXISTS k12_account_maps`);
    wh.exec(`DROP TABLE IF EXISTS k12_energy_accounts`);
    wh.exec(`DROP TABLE IF EXISTS k12_slips`);
    wh.exec(`DROP TABLE IF EXISTS k12_buildings`);
    wh.exec(`PRAGMA foreign_keys = ON`);

    wh.exec(`
      CREATE TABLE k12_buildings (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        historical_name TEXT,
        address TEXT,
        students INTEGER NOT NULL DEFAULT 0,
        low_income_pct REAL,
        severity INTEGER NOT NULL DEFAULT 1 CHECK (severity BETWEEN 1 AND 4),
        student_hours INTEGER NOT NULL DEFAULT 0,
        equity_hours INTEGER NOT NULL DEFAULT 0,
        site_eui REAL,
        energy_star REAL,
        boilers TEXT,
        air TEXT,
        vent TEXT,
        payload_json TEXT NOT NULL
      )`);
    wh.exec(
      `CREATE INDEX IF NOT EXISTS idx_k12_buildings_hours ON k12_buildings(student_hours DESC)`,
    );
    wh.exec(
      `CREATE INDEX IF NOT EXISTS idx_k12_buildings_equity ON k12_buildings(equity_hours DESC)`,
    );

    wh.exec(`
      CREATE TABLE k12_slips (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        title TEXT NOT NULL,
        from_year TEXT,
        to_year TEXT,
        from_budget REAL,
        to_budget REAL,
        delta_pct REAL,
        payload_json TEXT NOT NULL
      )`);
    wh.exec(`CREATE INDEX IF NOT EXISTS idx_k12_slips_kind ON k12_slips(kind)`);

    wh.exec(`
      CREATE TABLE k12_energy_accounts (
        account_number TEXT NOT NULL,
        site_name TEXT,
        energy_type TEXT NOT NULL,
        street_address TEXT NOT NULL,
        consumption REAL NOT NULL DEFAULT 0,
        gas_2021 REAL NOT NULL DEFAULT 0,
        PRIMARY KEY (account_number, energy_type, street_address)
      )`);
    wh.exec(
      `CREATE INDEX IF NOT EXISTS idx_k12_energy_street ON k12_energy_accounts(street_address)`,
    );

    wh.exec(`
      CREATE TABLE k12_account_maps (
        building_id TEXT PRIMARY KEY REFERENCES k12_buildings(id),
        confidence REAL NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
        tier TEXT NOT NULL CHECK (tier IN ('high', 'medium', 'low')),
        gas_accounts INTEGER NOT NULL DEFAULT 0 CHECK (gas_accounts >= 0),
        utility_accounts INTEGER NOT NULL DEFAULT 0 CHECK (utility_accounts >= 0),
        payload_json TEXT NOT NULL
      )`);
    wh.exec(
      `CREATE INDEX IF NOT EXISTS idx_k12_account_maps_utility ON k12_account_maps(utility_accounts DESC)`,
    );
    wh.exec(
      `CREATE INDEX IF NOT EXISTS idx_k12_account_maps_tier ON k12_account_maps(tier) WHERE utility_accounts > 1 OR tier = 'low'`,
    );
  };

  try {
    runDdl();
  } catch (err) {
    closeWarehouse();
    throw err;
  }

  const insertB = wh.prepare(
    `INSERT INTO k12_buildings(
      id, name, historical_name, address, students, low_income_pct, severity,
      student_hours, equity_hours, site_eui, energy_star, boilers, air, vent, payload_json
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  );
  const insertS = wh.prepare(
    `INSERT INTO k12_slips(id, kind, title, from_year, to_year, from_budget, to_budget, delta_pct, payload_json)
     VALUES (?,?,?,?,?,?,?,?,?)`,
  );
  const insertE = wh.prepare(
    `INSERT INTO k12_energy_accounts(
      account_number, site_name, energy_type, street_address, consumption, gas_2021
    ) VALUES (?,?,?,?,?,?)`,
  );
  const insertA = wh.prepare(
    `INSERT INTO k12_account_maps(building_id, confidence, tier, gas_accounts, utility_accounts, payload_json)
     VALUES (?,?,?,?,?,?)`,
  );

  try {
    wh.exec("BEGIN IMMEDIATE");
    for (const e of entities) {
      insertB.run(
        e.id,
        e.name,
        e.historicalName,
        e.address,
        e.students2026,
        e.lowIncomePct,
        e.severity,
        e.studentHours,
        e.equityHours,
        e.siteEui2023,
        e.energyStar2023,
        e.boilers2016,
        e.airQuality2016,
        e.ventilation2016,
        JSON.stringify(e),
      );
    }
    for (const s of slips) {
      insertS.run(
        s.id,
        s.kind,
        s.title,
        s.fromYear ?? null,
        s.toYear ?? null,
        s.fromBudget ?? null,
        s.toBudget ?? null,
        s.deltaPct ?? null,
        JSON.stringify(s),
      );
    }
    for (const row of energyRows) {
      insertE.run(
        row.accountNumber,
        row.siteName,
        row.energyType,
        row.streetAddress,
        row.consumption,
        row.gas2021,
      );
    }

    // Full roster: every building gets a persisted account map (incl. empty/low).
    for (const e of entities) {
      const m = mapAccountsForBuilding(e.id, energyRows);
      insertA.run(
        e.id,
        m.confidence,
        m.tier,
        m.gasAccounts,
        m.utilityAccounts,
        JSON.stringify(m),
      );
    }
    wh.exec("COMMIT");
  } catch (err) {
    try {
      wh.exec("ROLLBACK");
    } catch {
      /* ignore */
    }
    closeWarehouse();
    throw err;
  }

  // Prove source readability for cold-start ops.
  getSource().prepare("SELECT COUNT(*) as n FROM derived_school_buildings").get();

  // Schema v3 signals + v4 ops layers (pulse, claims, energy yearly, neighborhoods).
  const signalStats = materializeSignalTables();
  const opsStats = materializeOpsLayers();

  const version = createHash("sha1")
    .update(
      [
        WAREHOUSE_SCHEMA_VERSION,
        entities.length,
        slips.length,
        energyRows.length,
        signalStats.enrollmentRows,
        opsStats.claimRows,
        Date.now(),
      ].join("|"),
    )
    .digest("hex")
    .slice(0, 10);

  const meta: WarehouseMeta = {
    builtAt: new Date().toISOString(),
    sourcePath: sourcePath(),
    warehousePath: warehousePath(),
    buildingCount: entities.length,
    slipCount: slips.length,
    accountMapCount: entities.length,
    energyAccountCount: energyRows.length,
    schemaVersion: WAREHOUSE_SCHEMA_VERSION,
    version,
    medianEui: medianEui(),
    districtStudents: districtStudents(),
    educationMapDeduped: educationMapDeduped(),
    buildDurationMs: Date.now() - started,
    enrollmentSeriesRows: signalStats.enrollmentRows,
    euiSeriesRows: signalStats.euiRows,
    systemRows: signalStats.systemRows,
    msbaRows: signalStats.msbaRows,
    energyYearlyRows: opsStats.energyYearlyRows,
    neighborhoodRows: opsStats.neighborhoodRows,
    pulseRows: opsStats.pulseRows,
    claimRows: opsStats.claimRows,
  };

  wh.prepare(
    `INSERT INTO meta(key, value) VALUES('last', ?)
     ON CONFLICT(key) DO UPDATE SET value=excluded.value`,
  ).run(JSON.stringify(meta));
  wh.prepare(
    `INSERT INTO meta(key, value) VALUES('schema_version', ?)
     ON CONFLICT(key) DO UPDATE SET value=excluded.value`,
  ).run(String(WAREHOUSE_SCHEMA_VERSION));

  warm = true;
  metaCache = meta;
  return meta;
}

function schemaVersionOk(meta: WarehouseMeta): boolean {
  if (meta.schemaVersion !== WAREHOUSE_SCHEMA_VERSION) return false;
  const wh = getWarehouse();
  const tables = wh
    .prepare(
      `SELECT name FROM sqlite_master
       WHERE type='table' AND name IN (
         'k12_buildings','k12_slips','k12_account_maps','k12_energy_accounts',
         'k12_enrollment_series','k12_eui_series','k12_buildbps_systems','k12_msba_links',
         'k12_energy_yearly','k12_neighborhood_capital','k12_building_pulse','k12_claims'
       )`,
    )
    .all() as { name: string }[];
  if (tables.length !== 12) return false;
  // Refuse stale meta after a partial ops-layer failure (empty pulse/claims).
  try {
    const buildings = Number(
      (wh.prepare(`SELECT COUNT(*) as c FROM k12_buildings`).get() as { c: number })?.c || 0,
    );
    const maps = Number(
      (wh.prepare(`SELECT COUNT(*) as c FROM k12_account_maps`).get() as { c: number })?.c || 0,
    );
    const pulse = Number(
      (wh.prepare(`SELECT COUNT(*) as c FROM k12_building_pulse`).get() as { c: number })?.c || 0,
    );
    const yearly = Number(
      (wh.prepare(`SELECT COUNT(*) as c FROM k12_energy_yearly`).get() as { c: number })?.c || 0,
    );
    if (buildings < 100) return false;
    if (maps !== buildings) return false;
    if (pulse !== buildings) return false;
    if (yearly < 1000) return false;
  } catch {
    return false;
  }
  return true;
}

export function ensureWarehouse(): WarehouseMeta {
  if (metaCache && warm && schemaVersionOk(metaCache)) return metaCache;
  const wh = getWarehouse();
  const row = wh.prepare(`SELECT value FROM meta WHERE key='last'`).get() as
    | { value: string }
    | undefined;
  if (row?.value) {
    try {
      const parsed = JSON.parse(row.value) as WarehouseMeta;
      if (schemaVersionOk(parsed)) {
        metaCache = parsed;
        warm = true;
        listEntities();
        return metaCache;
      }
    } catch {
      /* rebuild */
    }
  }
  return materializeWarehouse();
}

export function studentHoursFromWarehouse(limit = 25, sort: "hours" | "equity" = "hours") {
  ensureWarehouse();
  const col = sort === "equity" ? "equity_hours" : "student_hours";
  const wh = getWarehouse();
  const rows = wh
    .prepare(
      `SELECT payload_json as j FROM k12_buildings ORDER BY ${col} DESC LIMIT ?`,
    )
    .all(limit) as { j: string }[];
  return rows.map((r) => JSON.parse(r.j));
}

export function slipsFromWarehouse() {
  ensureWarehouse();
  const wh = getWarehouse();
  const rows = wh
    .prepare(`SELECT payload_json as j FROM k12_slips`)
    .all() as { j: string }[];
  return rows.map((r) => JSON.parse(r.j));
}

export function accountMapFromWarehouse(buildingId: string): AccountMapResult {
  ensureWarehouse();
  const id = normalizeBuildingId(buildingId);
  const wh = getWarehouse();
  const row = wh
    .prepare(`SELECT payload_json as j FROM k12_account_maps WHERE building_id=?`)
    .get(id) as { j: string } | undefined;
  if (row?.j) return JSON.parse(row.j) as AccountMapResult;
  // Should not happen after full materialize — live fallback for safety.
  return mapAccountsForBuilding(id);
}

/** Multi-account / shared-meter board from warehouse — O(maps), not O(energy×buildings). */
export function multiAccountBoardFromWarehouse(limit = 20): MultiAccountBoardRow[] {
  ensureWarehouse();
  const wh = getWarehouse();
  const rows = wh
    .prepare(
      `SELECT b.id, b.name, b.address, a.payload_json as j
       FROM k12_account_maps a
       JOIN k12_buildings b ON b.id = a.building_id
       WHERE a.utility_accounts > 1
       ORDER BY a.utility_accounts DESC, a.gas_accounts DESC
       LIMIT ?`,
    )
    .all(limit) as { id: string; name: string; address: string; j: string }[];

  return rows.map((r) => {
    const m = JSON.parse(r.j) as AccountMapResult;
    return {
      id: r.id,
      name: r.name,
      address: r.address || "",
      gasAccounts: m.gasAccounts,
      utilityAccounts: m.utilityAccounts,
      siteNames: m.siteNames,
      confidence: m.confidence,
      tier: m.tier,
      warning: m.warning,
    };
  });
}

/**
 * Meter-hold candidates: shared-meter / multi-account only.
 * Empty address matches are gaps (tier medium), not HOLDs.
 */
export function meterHoldMapsFromWarehouse(limit = 40): MultiAccountBoardRow[] {
  ensureWarehouse();
  const wh = getWarehouse();
  const rows = wh
    .prepare(
      `SELECT b.id, b.name, b.address, a.payload_json as j
       FROM k12_account_maps a
       JOIN k12_buildings b ON b.id = a.building_id
       WHERE a.utility_accounts > 1
       ORDER BY a.utility_accounts DESC, a.gas_accounts DESC, a.confidence ASC
       LIMIT ?`,
    )
    .all(limit) as {
    id: string;
    name: string;
    address: string;
    j: string;
  }[];

  return rows.map((r) => {
    const m = JSON.parse(r.j) as AccountMapResult;
    return {
      id: r.id,
      name: r.name,
      address: r.address || "",
      gasAccounts: m.gasAccounts,
      utilityAccounts: m.utilityAccounts,
      siteNames: m.siteNames,
      confidence: m.confidence,
      tier: m.tier,
      warning: m.warning,
    };
  });
}

/** Read-only integrity snapshot for health / ops. */
export function warehouseIntegrity(): WarehouseIntegrity {
  ensureWarehouse();
  const wh = getWarehouse();
  const buildings = Number(
    (wh.prepare(`SELECT COUNT(*) as c FROM k12_buildings`).get() as { c: number })?.c || 0,
  );
  const accountMaps = Number(
    (wh.prepare(`SELECT COUNT(*) as c FROM k12_account_maps`).get() as { c: number })?.c || 0,
  );
  const slips = Number(
    (wh.prepare(`SELECT COUNT(*) as c FROM k12_slips`).get() as { c: number })?.c || 0,
  );
  const energyAccounts = Number(
    (wh.prepare(`SELECT COUNT(*) as c FROM k12_energy_accounts`).get() as { c: number })
      ?.c || 0,
  );
  const orphanMaps = Number(
    (
      wh
        .prepare(
          `SELECT COUNT(*) as c FROM k12_account_maps a
           LEFT JOIN k12_buildings b ON b.id = a.building_id
           WHERE b.id IS NULL`,
        )
        .get() as { c: number }
    )?.c || 0,
  );
  const multiAccountMaps = Number(
    (
      wh
        .prepare(`SELECT COUNT(*) as c FROM k12_account_maps WHERE utility_accounts > 1`)
        .get() as { c: number }
    )?.c || 0,
  );
  const foreignKeys = Number(
    (wh.prepare(`PRAGMA foreign_keys`).get() as { foreign_keys: number })?.foreign_keys || 0,
  );
  const schemaRow = wh
    .prepare(`SELECT value FROM meta WHERE key='schema_version'`)
    .get() as { value: string } | undefined;
  const schemaVersion = Number(schemaRow?.value || 0);
  const mapsMatchBuildings = accountMaps === buildings && buildings > 0;
  const issues: string[] = [];
  if (schemaVersion !== WAREHOUSE_SCHEMA_VERSION) {
    issues.push(
      `schema_version ${schemaVersion} != expected ${WAREHOUSE_SCHEMA_VERSION}`,
    );
  }
  if (!mapsMatchBuildings) {
    issues.push(`account_maps ${accountMaps} != buildings ${buildings}`);
  }
  if (orphanMaps > 0) issues.push(`${orphanMaps} orphan account map(s)`);
  if (foreignKeys !== 1) issues.push("foreign_keys pragma is OFF");
  if (energyAccounts < 1) issues.push("k12_energy_accounts empty");
  if (slips < 1) issues.push("k12_slips empty");
  const signalTables = wh
    .prepare(
      `SELECT COUNT(*) as c FROM sqlite_master WHERE type='table' AND name IN (
         'k12_enrollment_series','k12_eui_series','k12_buildbps_systems','k12_msba_links',
         'k12_energy_yearly','k12_neighborhood_capital','k12_building_pulse','k12_claims'
       )`,
    )
    .get() as { c: number };
  if (Number(signalTables?.c) < 8) issues.push("ops/signal tables missing (schema v4)");
  const pulse = Number(
    (wh.prepare(`SELECT COUNT(*) as c FROM k12_building_pulse`).get() as { c: number })?.c || 0,
  );
  const yearly = Number(
    (wh.prepare(`SELECT COUNT(*) as c FROM k12_energy_yearly`).get() as { c: number })?.c || 0,
  );
  const claims = Number(
    (wh.prepare(`SELECT COUNT(*) as c FROM k12_claims`).get() as { c: number })?.c || 0,
  );
  if (pulse !== buildings) issues.push(`pulse ${pulse} != buildings ${buildings}`);
  if (yearly < 1000) issues.push("k12_energy_yearly thin");
  if (claims < 100) issues.push("k12_claims thin");

  // Lightweight SQLite self-check (not full integrity_check — that is too heavy for health).
  let quickCheck = "unknown";
  try {
    const qc = wh.prepare(`PRAGMA quick_check`).get() as { quick_check?: string } | undefined;
    // node:sqlite may return the string under the pragma name or as first column.
    const val =
      (qc as { quick_check?: string } | undefined)?.quick_check ??
      (qc ? String(Object.values(qc)[0] ?? "") : "");
    quickCheck = val || "unknown";
    if (quickCheck && quickCheck !== "ok") issues.push("warehouse quick_check failed");
  } catch {
    quickCheck = "unavailable";
  }

  return {
    ok: issues.length === 0,
    schemaVersion,
    expectedSchemaVersion: WAREHOUSE_SCHEMA_VERSION,
    buildings,
    accountMaps,
    slips,
    energyAccounts,
    mapsMatchBuildings,
    orphanMaps,
    multiAccountMaps,
    foreignKeys,
    quickCheck,
    issues,
  };
}

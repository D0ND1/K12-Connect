import { createHash } from "node:crypto";
import { getWarehouse, getSource, sourcePath, warehousePath } from "@/lib/backend/db";
import { invalidateEntities, listEntities, medianEui, districtStudents } from "@/lib/backend/entities";
import { detectSlips, educationMapDeduped } from "@/lib/backend/capital-slip";
import { mapAccountsForBuilding } from "@/lib/backend/account-map";

export type WarehouseMeta = {
  builtAt: string;
  sourcePath: string;
  warehousePath: string;
  buildingCount: number;
  slipCount: number;
  version: string;
  medianEui: number;
  districtStudents: number;
  educationMapDeduped: number;
};

let warm = false;
let metaCache: WarehouseMeta | null = null;

export function isWarm(): boolean {
  return warm;
}

export function getMeta(): WarehouseMeta | null {
  return metaCache;
}

export function materializeWarehouse(): WarehouseMeta {
  invalidateEntities();
  const entities = listEntities();
  const slips = detectSlips();
  const wh = getWarehouse();

  wh.exec(`
    DROP TABLE IF EXISTS k12_buildings;
    DROP TABLE IF EXISTS k12_slips;
    DROP TABLE IF EXISTS k12_account_maps;
    CREATE TABLE k12_buildings (
      id TEXT PRIMARY KEY,
      name TEXT,
      historical_name TEXT,
      address TEXT,
      students INTEGER,
      low_income_pct REAL,
      severity INTEGER,
      student_hours INTEGER,
      equity_hours INTEGER,
      site_eui REAL,
      energy_star REAL,
      boilers TEXT,
      air TEXT,
      vent TEXT,
      payload_json TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_k12_buildings_hours ON k12_buildings(student_hours DESC);
    CREATE INDEX IF NOT EXISTS idx_k12_buildings_equity ON k12_buildings(equity_hours DESC);
    CREATE TABLE k12_slips (
      id TEXT PRIMARY KEY,
      kind TEXT,
      title TEXT,
      from_year TEXT,
      to_year TEXT,
      from_budget REAL,
      to_budget REAL,
      delta_pct REAL,
      payload_json TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_k12_slips_kind ON k12_slips(kind);
    CREATE TABLE k12_account_maps (
      building_id TEXT PRIMARY KEY,
      confidence REAL,
      tier TEXT,
      gas_accounts INTEGER,
      utility_accounts INTEGER,
      payload_json TEXT NOT NULL
    );
  `);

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
  const insertA = wh.prepare(
    `INSERT INTO k12_account_maps(building_id, confidence, tier, gas_accounts, utility_accounts, payload_json)
     VALUES (?,?,?,?,?,?)`,
  );

  wh.exec("BEGIN");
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

  // Precompute account maps for spotlight buildings only (cost control)
  const spotlight = new Set(
    [
      ...entities
        .slice()
        .sort((a, b) => b.studentHours - a.studentHours)
        .slice(0, 15)
        .map((e) => e.id),
      ...entities
        .filter((e) =>
          /techboston|blackstone|melvin|mckinley|latin school/i.test(
            `${e.name} ${e.historicalName}`,
          ),
        )
        .map((e) => e.id),
    ],
  );
  for (const id of spotlight) {
    const m = mapAccountsForBuilding(id);
    insertA.run(
      id,
      m.confidence,
      m.tier,
      m.gasAccounts,
      m.utilityAccounts,
      JSON.stringify(m),
    );
  }
  wh.exec("COMMIT");

  // Touch source to prove readability / index advice on ephemeral session
  getSource().prepare("SELECT COUNT(*) as n FROM derived_school_buildings").get();

  const version = createHash("sha1")
    .update(String(entities.length) + String(slips.length) + String(Date.now()))
    .digest("hex")
    .slice(0, 10);

  const meta: WarehouseMeta = {
    builtAt: new Date().toISOString(),
    sourcePath: sourcePath(),
    warehousePath: warehousePath(),
    buildingCount: entities.length,
    slipCount: slips.length,
    version,
    medianEui: medianEui(),
    districtStudents: districtStudents(),
    educationMapDeduped: educationMapDeduped(),
  };

  wh.prepare(
    `INSERT INTO meta(key, value) VALUES('last', ?)
     ON CONFLICT(key) DO UPDATE SET value=excluded.value`,
  ).run(JSON.stringify(meta));

  warm = true;
  metaCache = meta;
  return meta;
}

export function ensureWarehouse(): WarehouseMeta {
  if (metaCache && warm) return metaCache;
  const wh = getWarehouse();
  const row = wh.prepare(`SELECT value FROM meta WHERE key='last'`).get() as
    | { value: string }
    | undefined;
  if (row?.value) {
    try {
      metaCache = JSON.parse(row.value) as WarehouseMeta;
      warm = true;
      // Ensure entities cache filled
      listEntities();
      return metaCache;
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

export function accountMapFromWarehouse(buildingId: string) {
  ensureWarehouse();
  const wh = getWarehouse();
  const row = wh
    .prepare(`SELECT payload_json as j FROM k12_account_maps WHERE building_id=?`)
    .get(buildingId) as { j: string } | undefined;
  if (row?.j) return JSON.parse(row.j);
  return mapAccountsForBuilding(buildingId);
}

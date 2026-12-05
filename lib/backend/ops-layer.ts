import { getSource, getWarehouse, num } from "@/lib/backend/db";
import { listEntities, normalizeBuildingId } from "@/lib/backend/entities";
import { detectSlips } from "@/lib/backend/capital-slip";
import {
  enrollmentTrendForBuilding,
  euiTrendForBuilding,
  buildbpsSystemsForBuilding,
  msbaForBuilding,
  neighborhoodCapitalFy27,
} from "@/lib/backend/signals";

export type BuildingPulse = {
  buildingId: string;
  name: string;
  neighborhood: string | null;
  enrollmentPctChange: number | null;
  enrollmentDirection: string;
  euiPctChange: number | null;
  euiDirection: string;
  deficientSystems: number;
  msbaLinks: number;
  utilityAccounts: number;
  gasAccounts: number;
  meterTier: string;
  studentHours: number;
};

/**
 * Schema v4 ops layers: energy yearly, neighborhood capital, building pulse, claim index.
 * Requires k12_buildings + k12_account_maps + signal tables already present.
 */
export function materializeOpsLayers(): {
  energyYearlyRows: number;
  neighborhoodRows: number;
  pulseRows: number;
  claimRows: number;
} {
  const wh = getWarehouse();
  const src = getSource();

  wh.exec(`PRAGMA foreign_keys = OFF`);
  wh.exec(`DROP TABLE IF EXISTS k12_claims`);
  wh.exec(`DROP TABLE IF EXISTS k12_building_pulse`);
  wh.exec(`DROP TABLE IF EXISTS k12_neighborhood_capital`);
  wh.exec(`DROP TABLE IF EXISTS k12_energy_yearly`);
  wh.exec(`PRAGMA foreign_keys = ON`);

  wh.exec(`
    CREATE TABLE k12_energy_yearly (
      account_number TEXT NOT NULL,
      street_address TEXT NOT NULL,
      energy_type TEXT NOT NULL,
      year INTEGER NOT NULL,
      consumption REAL NOT NULL DEFAULT 0,
      cost REAL NOT NULL DEFAULT 0,
      PRIMARY KEY (account_number, street_address, energy_type, year)
    )`);
  wh.exec(
    `CREATE INDEX IF NOT EXISTS idx_k12_energy_yearly_street_year
     ON k12_energy_yearly(street_address, year)`,
  );

  wh.exec(`
    CREATE TABLE k12_neighborhood_capital (
      neighborhood TEXT PRIMARY KEY,
      education_budget_fy27 REAL NOT NULL DEFAULT 0,
      project_count INTEGER NOT NULL DEFAULT 0,
      buildings INTEGER NOT NULL DEFAULT 0,
      students INTEGER NOT NULL DEFAULT 0,
      student_hours INTEGER NOT NULL DEFAULT 0
    )`);

  wh.exec(`
    CREATE TABLE k12_building_pulse (
      building_id TEXT PRIMARY KEY REFERENCES k12_buildings(id),
      enrollment_pct_change REAL,
      enrollment_direction TEXT NOT NULL,
      eui_pct_change REAL,
      eui_direction TEXT NOT NULL,
      deficient_systems INTEGER NOT NULL DEFAULT 0,
      msba_links INTEGER NOT NULL DEFAULT 0,
      utility_accounts INTEGER NOT NULL DEFAULT 0,
      gas_accounts INTEGER NOT NULL DEFAULT 0,
      meter_tier TEXT NOT NULL,
      payload_json TEXT NOT NULL
    )`);

  wh.exec(`
    CREATE TABLE k12_claims (
      claim_id TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      building_id TEXT,
      ref_kind TEXT NOT NULL,
      payload_json TEXT NOT NULL
    )`);
  wh.exec(`CREATE INDEX IF NOT EXISTS idx_k12_claims_building ON k12_claims(building_id)`);

  const insY = wh.prepare(
    `INSERT INTO k12_energy_yearly(account_number, street_address, energy_type, year, consumption, cost)
     VALUES (?,?,?,?,?,?)`,
  );
  const insN = wh.prepare(
    `INSERT INTO k12_neighborhood_capital(
       neighborhood, education_budget_fy27, project_count, buildings, students, student_hours
     ) VALUES (?,?,?,?,?,?)`,
  );
  const insP = wh.prepare(
    `INSERT INTO k12_building_pulse(
       building_id, enrollment_pct_change, enrollment_direction, eui_pct_change, eui_direction,
       deficient_systems, msba_links, utility_accounts, gas_accounts, meter_tier, payload_json
     ) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
  );
  const insC = wh.prepare(
    `INSERT OR REPLACE INTO k12_claims(claim_id, kind, building_id, ref_kind, payload_json)
     VALUES (?,?,?,?,?)`,
  );

  const yearly = src
    .prepare(
      `SELECT AccountNumber as acct,
              StreetAddress as street,
              EnergyTypeName as typ,
              CAST(substr(InvoiceDate, 1, 4) AS INTEGER) as year,
              SUM(CAST(TotalConsumption AS REAL)) as cons,
              SUM(CAST(TotalCost AS REAL)) as cost
       FROM public_energy_monthly_bps
       WHERE InvoiceDate IS NOT NULL AND length(InvoiceDate) >= 4
         AND AccountNumber IS NOT NULL AND TRIM(AccountNumber) != ''
         AND StreetAddress IS NOT NULL AND TRIM(StreetAddress) != ''
         AND CAST(substr(InvoiceDate, 1, 4) AS INTEGER) BETWEEN 2010 AND 2026
       GROUP BY AccountNumber, StreetAddress, EnergyTypeName,
                CAST(substr(InvoiceDate, 1, 4) AS INTEGER)`,
    )
    .all() as {
    acct: string;
    street: string;
    typ: string;
    year: number;
    cons: number;
    cost: number;
  }[];

  let energyYearlyRows = 0;
  let neighborhoodRows = 0;
  let pulseRows = 0;
  let claimRows = 0;

  wh.exec("BEGIN IMMEDIATE");
  try {
    for (const r of yearly) {
      insY.run(
        String(r.acct),
        String(r.street),
        String(r.typ || ""),
        Number(r.year),
        num(r.cons),
        num(r.cost),
      );
      energyYearlyRows++;
    }

    const hoodMap = new Map<
      string,
      { buildings: number; students: number; studentHours: number }
    >();
    for (const e of listEntities().filter((x) => x.students2026 > 0)) {
      const n = e.neighborhood || "Unknown";
      const cur = hoodMap.get(n) || { buildings: 0, students: 0, studentHours: 0 };
      cur.buildings += 1;
      cur.students += e.students2026;
      cur.studentHours += e.studentHours;
      hoodMap.set(n, cur);
    }
    for (const [neighborhood, stats] of hoodMap) {
      const cap = neighborhoodCapitalFy27(neighborhood);
      insN.run(
        neighborhood,
        cap?.educationBudget ?? 0,
        cap?.projectCount ?? 0,
        stats.buildings,
        stats.students,
        stats.studentHours,
      );
      neighborhoodRows++;
    }

    const mapRows = wh
      .prepare(
        `SELECT building_id, tier, gas_accounts, utility_accounts, payload_json
         FROM k12_account_maps`,
      )
      .all() as {
      building_id: string;
      tier: string;
      gas_accounts: number;
      utility_accounts: number;
      payload_json: string;
    }[];
    const mapById = new Map(mapRows.map((r) => [r.building_id, r]));

    for (const e of listEntities()) {
      const enr = enrollmentTrendForBuilding(e.id);
      const eui = euiTrendForBuilding(e.id);
      const systems = buildbpsSystemsForBuilding(e.id);
      const msba = msbaForBuilding(e.id);
      const map = mapById.get(e.id);
      const pulse: BuildingPulse = {
        buildingId: e.id,
        name: e.name,
        neighborhood: e.neighborhood,
        enrollmentPctChange: enr?.pctChange ?? null,
        enrollmentDirection: enr?.direction ?? "unknown",
        euiPctChange: eui?.pctChange ?? null,
        euiDirection: eui?.direction ?? "unknown",
        deficientSystems: systems.filter((s) => s.severity >= 3).length,
        msbaLinks: msba.length,
        utilityAccounts: map?.utility_accounts ?? 0,
        gasAccounts: map?.gas_accounts ?? 0,
        meterTier: map?.tier ?? "medium",
        studentHours: e.studentHours,
      };
      insP.run(
        e.id,
        pulse.enrollmentPctChange,
        pulse.enrollmentDirection,
        pulse.euiPctChange,
        pulse.euiDirection,
        pulse.deficientSystems,
        pulse.msbaLinks,
        pulse.utilityAccounts,
        pulse.gasAccounts,
        pulse.meterTier,
        JSON.stringify(pulse),
      );
      pulseRows++;

      if (map?.payload_json) {
        try {
          const parsed = JSON.parse(map.payload_json) as {
            claim?: { claimId: string; kind: string; evidence?: { id: string }[] };
          };
          if (parsed.claim?.claimId) {
            insC.run(
              parsed.claim.claimId,
              parsed.claim.kind || "meter.account_map",
              e.id,
              "account-map",
              map.payload_json,
            );
            claimRows++;
            for (const ev of parsed.claim.evidence || []) {
              if (ev.id) {
                insC.run(
                  ev.id,
                  "evidence",
                  e.id,
                  "account-map-evidence",
                  JSON.stringify(ev),
                );
                claimRows++;
              }
            }
          }
        } catch {
          /* skip bad payload */
        }
      }
      if (enr?.claim?.claimId) {
        insC.run(
          enr.claim.claimId,
          enr.claim.kind,
          e.id,
          "enrollment-trend",
          JSON.stringify(enr.claim),
        );
        claimRows++;
      }
      if (eui?.claim?.claimId) {
        insC.run(
          eui.claim.claimId,
          eui.claim.kind,
          e.id,
          "eui-trend",
          JSON.stringify(eui.claim),
        );
        claimRows++;
      }
    }

    for (const s of detectSlips()) {
      insC.run(
        s.claim.claimId,
        s.claim.kind,
        null,
        "capital-slip",
        JSON.stringify(s),
      );
      claimRows++;
      for (const ev of s.claim.evidence || []) {
        insC.run(ev.id, "evidence", null, "capital-slip-evidence", JSON.stringify(ev));
        claimRows++;
      }
    }

    wh.exec("COMMIT");
  } catch (err) {
    try {
      wh.exec("ROLLBACK");
    } catch {
      /* ignore */
    }
    throw err;
  }

  return { energyYearlyRows, neighborhoodRows, pulseRows, claimRows };
}

export function pulseFromWarehouse(buildingId: string): BuildingPulse | null {
  const wh = getWarehouse();
  const id = normalizeBuildingId(buildingId);
  const row = wh
    .prepare(`SELECT payload_json as j FROM k12_building_pulse WHERE building_id=?`)
    .get(id) as { j: string } | undefined;
  if (!row?.j) return null;
  return JSON.parse(row.j) as BuildingPulse;
}

export function listPulsesFromWarehouse(limit = 50): BuildingPulse[] {
  const wh = getWarehouse();
  const rows = wh
    .prepare(
      `SELECT payload_json as j FROM k12_building_pulse
       ORDER BY deficient_systems DESC, abs(COALESCE(enrollment_pct_change,0)) DESC
       LIMIT ?`,
    )
    .all(limit) as { j: string }[];
  return rows.map((r) => JSON.parse(r.j) as BuildingPulse);
}

export function neighborhoodsFromWarehouse() {
  const wh = getWarehouse();
  return wh
    .prepare(
      `SELECT neighborhood, education_budget_fy27 as educationBudget,
              project_count as projectCount, buildings, students, student_hours as studentHours
       FROM k12_neighborhood_capital
       ORDER BY student_hours DESC`,
    )
    .all() as {
    neighborhood: string;
    educationBudget: number;
    projectCount: number;
    buildings: number;
    students: number;
    studentHours: number;
  }[];
}

export function lookupClaim(claimId: string) {
  const wh = getWarehouse();
  const id = String(claimId || "").trim();
  if (!id) return null;
  let row = wh
    .prepare(
      `SELECT claim_id as claimId, kind, building_id as buildingId, ref_kind as refKind, payload_json as payload
       FROM k12_claims WHERE claim_id = ?`,
    )
    .get(id) as
    | {
        claimId: string;
        kind: string;
        buildingId: string | null;
        refKind: string;
        payload: string;
      }
    | undefined;
  // Prefix lookup when callers pass a short sha1 head (prefer claim kinds over evidence).
  if (!row && id.length >= 8 && id.length < 40) {
    row = wh
      .prepare(
        `SELECT claim_id as claimId, kind, building_id as buildingId, ref_kind as refKind, payload_json as payload
         FROM k12_claims
         WHERE claim_id LIKE ? AND ref_kind NOT LIKE '%evidence%'
         ORDER BY length(claim_id) ASC
         LIMIT 1`,
      )
      .get(`${id}%`) as typeof row;
    if (!row) {
      row = wh
        .prepare(
          `SELECT claim_id as claimId, kind, building_id as buildingId, ref_kind as refKind, payload_json as payload
           FROM k12_claims WHERE claim_id LIKE ? LIMIT 1`,
        )
        .get(`${id}%`) as typeof row;
    }
  }
  if (!row) return null;
  return {
    found: true as const,
    claimId: row.claimId,
    kind: row.kind,
    buildingId: row.buildingId,
    refKind: row.refKind,
    payload: JSON.parse(row.payload),
  };
}

export function energyYearlyForStreet(streetFragment: string, limit = 40) {
  const wh = getWarehouse();
  const safeLimit = Math.min(Math.max(1, Math.floor(Number(limit) || 40)), 48);
  return wh
    .prepare(
      `SELECT year, energy_type as energyType,
              SUM(consumption) as consumption, SUM(cost) as cost,
              COUNT(DISTINCT account_number) as accounts
       FROM k12_energy_yearly
       WHERE street_address LIKE ?
       GROUP BY year, energy_type
       ORDER BY year, energy_type
       LIMIT ?`,
    )
    .all(`%${streetFragment}%`, safeLimit) as {
    year: number;
    energyType: string;
    consumption: number;
    cost: number;
    accounts: number;
  }[];
}

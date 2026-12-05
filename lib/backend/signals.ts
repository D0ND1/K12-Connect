import { getSource, getWarehouse, num } from "@/lib/backend/db";
import { getEntity, listEntities, type BuildingEntity } from "@/lib/backend/entities";
import { tokenize, tokenSet, jaccard } from "@/lib/backend/normalize";
import { severityOf } from "@/lib/backend/severity";
import { citePublic, claim } from "@/lib/backend/evidence";
import { ols, theilSenSlope, pctChange, type Point } from "@/lib/backend/stats";
import { ensureWarehouse } from "@/lib/backend/warehouse";

export type SeriesPoint = { year: number; value: number; source: string };

export type TrendSignal = {
  series: SeriesPoint[];
  first: number | null;
  last: number | null;
  pctChange: number | null;
  theilSenPerYear: number | null;
  olsPerYear: number | null;
  olsR2: number | null;
  direction: "rising" | "falling" | "flat" | "unknown";
  explanation: string;
  claim: ReturnType<typeof claim>;
};

export type SystemScore = {
  system: string;
  label: string;
  severity: number;
  sourceTable: string;
};

export type MsbaLink = {
  msbaId: string;
  printedName: string;
  phase: string;
  projectType: string;
  scope: string;
  matchScore: number;
  buildingId: string | null;
  buildingName: string | null;
};

export type BuildingSignals = {
  buildingId: string;
  name: string;
  enrollment: TrendSignal | null;
  eui: TrendSignal | null;
  systems: SystemScore[];
  systemsDeficient: SystemScore[];
  msba: MsbaLink[];
  neighborhoodCapitalFy27: {
    neighborhood: string;
    educationBudget: number;
    projectCount: number;
  } | null;
  trap: {
    label: "SIMULATED";
    fci: number | null;
    openWorkOrders: number | null;
    note: string;
  };
};

const BUILD_BPS_SYSTEMS: { system: string; column: string }[] = [
  { system: "Boilers", column: "SMMA_FA_Boilers" },
  { system: "Roof", column: "SMMA_FA_Roof_Membrane" },
  { system: "Windows", column: "SMMA_FA_Windows" },
  { system: "Facade", column: "SMMA_FA_Facade" },
  { system: "Ventilation distribution", column: "SMMA_FA_Ventilation_Distribution_Systems" },
  { system: "Electrical service", column: "SMMA_FA_Electrical_Service" },
  { system: "Accessibility", column: "SMMA_FA_Accessibility" },
  { system: "Sprinklers", column: "SMMA_FA_FP_Sprinklers" },
  { system: "Overall building condition", column: "SMMA_FA_Overall_Building_Condition" },
  { system: "Air quality (educational)", column: "SMMA_EA_Building_Air_Quality" },
  { system: "Ventilation (educational)", column: "SMMA_EA_Building_Ventilation" },
  { system: "Daylighting", column: "SMMA_EA_Building_Natural_Daylighting" },
];

type BerdoYearSpec = {
  year: number;
  table: string;
  eui: string;
  name: string;
  address: string;
};

const BERDO_YEARS: BerdoYearSpec[] = [
  {
    year: 2017,
    table: "public_berdo_schools_2017",
    eui: "Site_EUI",
    name: "Property_Name",
    address: "Address",
  },
  {
    year: 2019,
    table: "public_berdo_schools_2019",
    eui: "Site_EUI",
    name: "Property_Name",
    address: "Address",
  },
  {
    year: 2020,
    table: "public_berdo_schools_2020",
    eui: "SiteEUI_kBTU_sf",
    name: "PropertyName",
    address: "Address",
  },
  {
    year: 2021,
    table: "public_berdo_schools_2021",
    eui: "Site_EUI_kBtuft2",
    name: "Property_Name",
    address: "Address",
  },
];

type BerdoCand = { eui: number; nm: string; addr: string };
let berdoYearCache: Map<number, BerdoCand[]> | null = null;

function berdoCandidates(spec: BerdoYearSpec): BerdoCand[] {
  if (!berdoYearCache) berdoYearCache = new Map();
  const hit = berdoYearCache.get(spec.year);
  if (hit) return hit;
  const db = getSource();
  try {
    const rows = db
      .prepare(
        `SELECT ${spec.eui} as eui, ${spec.name} as nm, ${spec.address} as addr
         FROM ${spec.table}
         WHERE ${spec.eui} IS NOT NULL AND TRIM(CAST(${spec.eui} AS TEXT)) != ''`,
      )
      .all() as { eui: string; nm: string; addr: string }[];
    const mapped = rows
      .map((c) => ({
        eui: num(c.eui),
        nm: String(c.nm || ""),
        addr: normalizeAddr(String(c.addr || "")),
      }))
      .filter((c) => c.eui > 0 && c.eui < 500);
    berdoYearCache.set(spec.year, mapped);
    return mapped;
  } catch {
    berdoYearCache.set(spec.year, []);
    return [];
  }
}

function directionFromSlope(slope: number | null, scale: number): TrendSignal["direction"] {
  if (slope == null) return "unknown";
  if (Math.abs(slope) < scale) return "flat";
  return slope > 0 ? "rising" : "falling";
}

function buildTrend(
  kind: string,
  series: SeriesPoint[],
  unit: string,
  rule: string,
): TrendSignal | null {
  if (series.length < 2) return null;
  const points: Point[] = series.map((s) => ({ x: s.year, y: s.value }));
  const ts = theilSenSlope(points);
  const fit = ols(points);
  const first = series[0].value;
  const last = series[series.length - 1].value;
  const change = pctChange(first, last);
  const slope = ts?.slope ?? fit?.slope ?? null;
  const dir = directionFromSlope(slope, unit === "students" ? 5 : 0.5);
  const explanation =
    dir === "unknown"
      ? `Insufficient ${kind} history to trend.`
      : `${kind} ${dir}: ${first.toFixed(unit === "students" ? 0 : 1)} → ${last.toFixed(unit === "students" ? 0 : 1)} ${unit} (${series[0].year}–${series[series.length - 1].year}` +
        (change != null ? `, ${change > 0 ? "+" : ""}${change}%` : "") +
        `). Theil–Sen slope ${slope != null ? slope.toFixed(2) : "—"} ${unit}/year` +
        (fit ? `; OLS R²=${fit.r2}` : "") +
        ".";

  return {
    series,
    first,
    last,
    pctChange: change,
    theilSenPerYear: slope != null ? Math.round(slope * 100) / 100 : null,
    olsPerYear: fit ? Math.round(fit.slope * 100) / 100 : null,
    olsR2: fit?.r2 ?? null,
    direction: dir,
    explanation,
    claim: claim(
      `signal.${kind.replace(/\s+/g, "_")}_trend`,
      {
        first,
        last,
        change,
        theilSen: slope,
        years: series.map((s) => s.year),
      },
      [
        citePublic({
          sourceClass: series[0].source.startsWith("derived") ? "derived" : "public",
          table: series[0].source,
          excerpt: explanation,
          rule,
        }),
      ],
      {
        confidence: Math.min(0.9, 0.45 + series.length * 0.05),
        state: dir === "falling" && unit === "students" ? "gap" : "check",
      },
    ),
  };
}

export function enrollmentTrendForBuilding(buildingId: string): TrendSignal | null {
  const e = getEntity(buildingId);
  if (!e?.deseCode) return null;
  const db = getSource();
  const rows = db
    .prepare(
      `SELECT sy, total_cnt
       FROM public_enrollment_history
       WHERE org_code = ? AND org_type = 'School'
         AND CAST(sy AS INTEGER) >= 2015
         AND total_cnt IS NOT NULL AND TRIM(total_cnt) != ''
       ORDER BY CAST(sy AS INTEGER)`,
    )
    .all(e.deseCode) as { sy: string; total_cnt: string }[];
  const series: SeriesPoint[] = rows
    .map((r) => ({
      year: Number(r.sy),
      value: num(r.total_cnt),
      source: "public_enrollment_history",
    }))
    .filter((s) => s.value > 0);
  return buildTrend(
    "Enrollment",
    series,
    "students",
    "Theil–Sen on PUBLIC DESE enrollment (sy≥2015); COVID years retained",
  );
}

function normalizeAddr(a: string): string {
  return a
    .toLowerCase()
    .replace(/[.'']/g, "")
    .replace(/\bstreet\b/g, "st")
    .replace(/\bavenue\b/g, "ave")
    .replace(/\broad\b/g, "rd")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function euiTrendForBuilding(buildingId: string): TrendSignal | null {
  const e = getEntity(buildingId);
  if (!e) return null;
  const db = getSource();
  const row = db
    .prepare(
      `SELECT BERDO_ADDRESS as berdoAddr, SITE_EUI_KBTU_SF_2023 as eui2023,
              SCHOOL_NAME_BUILDBPS as hist, DESE_SCHOOL_NAME_SY2026 as dese
       FROM derived_school_buildings WHERE BUILDING_ID = ?`,
    )
    .get(buildingId) as
    | { berdoAddr: string; eui2023: string; hist: string; dese: string }
    | undefined;

  const series: SeriesPoint[] = [];
  const addrNeedle = normalizeAddr(row?.berdoAddr || e.street.fragment || e.address);
  const nameTokens = tokenize(`${e.name} ${e.historicalName} ${row?.hist || ""}`);

  for (const spec of BERDO_YEARS) {
    const candidates = berdoCandidates(spec);
    let best: { eui: number; score: number } | null = null;
    for (const c of candidates) {
      let score = 0;
      if (addrNeedle && c.addr) {
        const needleParts = addrNeedle.split(" ");
        const numHit = Boolean(needleParts[0] && c.addr.startsWith(needleParts[0]));
        const fragHit = needleParts.slice(1, 3).every((p) => !p || c.addr.includes(p));
        if (numHit && fragHit) score += 3;
        else if (addrNeedle.length > 6 && c.addr.includes(addrNeedle.slice(0, 12))) score += 2;
      }
      score += jaccard(new Set(nameTokens), tokenSet(c.nm)) * 2;
      if (!best || score > best.score) best = { eui: c.eui, score };
    }
    if (best && best.score >= 1.2) {
      series.push({
        year: spec.year,
        value: best.eui,
        source: spec.table,
      });
    }
  }

  const eui2023 = num(row?.eui2023);
  if (eui2023 > 0) {
    series.push({
      year: 2023,
      value: eui2023,
      source: "derived_school_buildings",
    });
  }

  // Dedupe years (prefer derived 2023)
  const byYear = new Map<number, SeriesPoint>();
  for (const s of series.sort((a, b) => a.year - b.year)) byYear.set(s.year, s);
  const deduped = [...byYear.values()].sort((a, b) => a.year - b.year);

  return buildTrend(
    "Site EUI",
    deduped,
    "kBtu/sf",
    "Theil–Sen on BERDO annual Site EUI matched by address/name; 2023 from derived_school_buildings",
  );
}

export function buildbpsSystemsForBuilding(buildingId: string): SystemScore[] {
  const db = getSource();
  const cols = BUILD_BPS_SYSTEMS.map((s) => `${s.column} as "${s.system}"`).join(", ");
  const row = db
    .prepare(
      `SELECT ${cols}
       FROM "public_schools_buildbps_2015-16"
       WHERE printf('BPS-%03d', CAST(SMMA_Identifier AS INTEGER)) = ?`,
    )
    .get(buildingId) as Record<string, string> | undefined;
  if (!row) return [];
  return BUILD_BPS_SYSTEMS.map((s) => {
    const label = String(row[s.system] || "").trim() || "Unknown";
    return {
      system: s.system,
      label,
      severity: severityOf(label),
      sourceTable: "public_schools_buildbps_2015-16",
    };
  }).filter((s) => s.label && s.label !== "Unknown");
}

let msbaCache: MsbaLink[] | null = null;

export function bostonMsbaProjects(): MsbaLink[] {
  if (msbaCache) return msbaCache;
  const db = getSource();
  const entities = listEntities();
  const rows = db
    .prepare(
      `SELECT MSBA_ID as id,
              DISTRICT_AND_SCHOOL_AS_PRINTED as printed,
              Project_Phase as phase,
              Project_Type as typ,
              Project_Scope as scope
       FROM derived_msba_project_list
       WHERE DESE_DISTRICT_CODE_FROM_MSBA_ID LIKE '0035%'
          OR lower(DISTRICT_AND_SCHOOL_AS_PRINTED) LIKE 'boston %'
          OR lower(DISTRICT_AND_SCHOOL_AS_PRINTED) LIKE 'boston-%'
          OR lower(DISTRICT_AND_SCHOOL_AS_PRINTED) LIKE '% boston %'
          OR lower(DISTRICT_AND_SCHOOL_AS_PRINTED) LIKE 'albert d holland%'
          OR lower(DISTRICT_AND_SCHOOL_AS_PRINTED) LIKE 'henderson%'
          OR lower(DISTRICT_AND_SCHOOL_AS_PRINTED) LIKE 'techboston%'`,
    )
    .all() as {
    id: string;
    printed: string;
    phase: string;
    typ: string;
    scope: string;
  }[];

  msbaCache = rows.map((r) => {
    const tokens = tokenSet(r.printed.replace(/^boston\s+/i, ""));
    let best: { e: BuildingEntity; score: number } | null = null;
    for (const e of entities) {
      const score = jaccard(
        tokens,
        tokenSet(`${e.name} ${e.historicalName}`),
      );
      if (!best || score > best.score) best = { e, score };
    }
    const matched = best && best.score >= 0.35 ? best : null;
    return {
      msbaId: r.id,
      printedName: r.printed,
      phase: r.phase || "",
      projectType: r.typ || "",
      scope: r.scope || "",
      matchScore: matched ? Math.round(matched.score * 100) / 100 : 0,
      buildingId: matched?.e.id ?? null,
      buildingName: matched?.e.name ?? null,
    };
  });
  return msbaCache;
}

export function msbaForBuilding(buildingId: string): MsbaLink[] {
  return bostonMsbaProjects()
    .filter((m) => m.buildingId === buildingId)
    .sort((a, b) => b.matchScore - a.matchScore);
}

export function neighborhoodCapitalFy27(neighborhood: string | null) {
  if (!neighborhood) return null;
  const db = getSource();
  // Education capital rows with location/title mentioning neighborhood
  const rows = db
    .prepare(
      `SELECT total_budget as b, project_title as t, location as loc
       FROM public_capital_plan_fy27
       WHERE lower(COALESCE(department,'')) LIKE '%educat%'`,
    )
    .all() as { b: string; t: string; loc: string }[];
  const needle = neighborhood.toLowerCase();
  let educationBudget = 0;
  let projectCount = 0;
  for (const r of rows) {
    const blob = `${r.t || ""} ${r.loc || ""}`.toLowerCase();
    if (blob.includes(needle)) {
      educationBudget += num(r.b);
      projectCount += 1;
    }
  }
  return { neighborhood, educationBudget, projectCount };
}

function trapOverlay(buildingId: string): BuildingSignals["trap"] {
  const db = getSource();
  const fci = db
    .prepare(
      `SELECT FCI_SIM as fci FROM simulated_building_attributes WHERE BUILDING_ID = ?`,
    )
    .get(buildingId) as { fci: string } | undefined;
  const open = db
    .prepare(
      `SELECT COUNT(*) as c FROM simulated_work_orders
       WHERE BUILDING_ID = ? AND lower(COALESCE(STATUS,'')) NOT LIKE '%closed%'`,
    )
    .get(buildingId) as { c: number } | undefined;
  return {
    label: "SIMULATED",
    fci: fci?.fci != null ? num(fci.fci) : null,
    openWorkOrders: open?.c != null ? Number(open.c) : null,
    note: "Trap overlay only — synthetic stand-in for owner-internal CMMS/FCI. Never used as PUBLIC promise evidence.",
  };
}

export function buildingSignals(buildingId: string): BuildingSignals | null {
  const e = getEntity(buildingId);
  if (!e) return null;
  const systems = buildbpsSystemsForBuilding(buildingId);
  return {
    buildingId: e.id,
    name: e.name,
    enrollment: enrollmentTrendForBuilding(buildingId),
    eui: euiTrendForBuilding(buildingId),
    systems,
    systemsDeficient: systems.filter((s) => s.severity >= 3),
    msba: msbaForBuilding(buildingId),
    neighborhoodCapitalFy27: neighborhoodCapitalFy27(e.neighborhood),
    trap: trapOverlay(buildingId),
  };
}

/**
 * Persist signal rows into warehouse (schema v3).
 * Caller must already have k12_buildings committed (no ensureWarehouse — avoids cycles).
 */
export function materializeSignalTables(): {
  enrollmentRows: number;
  euiRows: number;
  systemRows: number;
  msbaRows: number;
} {
  berdoYearCache = null;
  msbaCache = null;
  const wh = getWarehouse();
  wh.exec(`PRAGMA foreign_keys = OFF`);
  wh.exec(`DROP TABLE IF EXISTS k12_enrollment_series`);
  wh.exec(`DROP TABLE IF EXISTS k12_eui_series`);
  wh.exec(`DROP TABLE IF EXISTS k12_buildbps_systems`);
  wh.exec(`DROP TABLE IF EXISTS k12_msba_links`);
  wh.exec(`PRAGMA foreign_keys = ON`);

  wh.exec(`
    CREATE TABLE k12_enrollment_series (
      building_id TEXT NOT NULL REFERENCES k12_buildings(id),
      year INTEGER NOT NULL,
      enrollment REAL NOT NULL,
      PRIMARY KEY (building_id, year)
    )`);
  wh.exec(`
    CREATE TABLE k12_eui_series (
      building_id TEXT NOT NULL REFERENCES k12_buildings(id),
      year INTEGER NOT NULL,
      site_eui REAL NOT NULL,
      source_table TEXT,
      PRIMARY KEY (building_id, year)
    )`);
  wh.exec(`
    CREATE TABLE k12_buildbps_systems (
      building_id TEXT NOT NULL REFERENCES k12_buildings(id),
      system TEXT NOT NULL,
      label TEXT NOT NULL,
      severity INTEGER NOT NULL,
      PRIMARY KEY (building_id, system)
    )`);
  wh.exec(`
    CREATE TABLE k12_msba_links (
      msba_id TEXT PRIMARY KEY,
      building_id TEXT REFERENCES k12_buildings(id),
      printed_name TEXT,
      phase TEXT,
      project_type TEXT,
      scope TEXT,
      match_score REAL
    )`);

  const insE = wh.prepare(
    `INSERT INTO k12_enrollment_series(building_id, year, enrollment) VALUES (?,?,?)`,
  );
  const insU = wh.prepare(
    `INSERT INTO k12_eui_series(building_id, year, site_eui, source_table) VALUES (?,?,?,?)`,
  );
  const insS = wh.prepare(
    `INSERT INTO k12_buildbps_systems(building_id, system, label, severity) VALUES (?,?,?,?)`,
  );
  const insM = wh.prepare(
    `INSERT INTO k12_msba_links(msba_id, building_id, printed_name, phase, project_type, scope, match_score)
     VALUES (?,?,?,?,?,?,?)`,
  );

  let enrollmentRows = 0;
  let euiRows = 0;
  let systemRows = 0;

  wh.exec("BEGIN IMMEDIATE");
  try {
    for (const e of listEntities()) {
      const enr = enrollmentTrendForBuilding(e.id);
      if (enr) {
        for (const p of enr.series) {
          insE.run(e.id, p.year, p.value);
          enrollmentRows++;
        }
      }
      const eui = euiTrendForBuilding(e.id);
      if (eui) {
        for (const p of eui.series) {
          insU.run(e.id, p.year, p.value, p.source);
          euiRows++;
        }
      }
      for (const s of buildbpsSystemsForBuilding(e.id)) {
        insS.run(e.id, s.system, s.label, s.severity);
        systemRows++;
      }
    }
    for (const m of bostonMsbaProjects()) {
      insM.run(
        m.msbaId,
        m.buildingId,
        m.printedName,
        m.phase,
        m.projectType,
        m.scope,
        m.matchScore,
      );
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

  return {
    enrollmentRows,
    euiRows,
    systemRows,
    msbaRows: bostonMsbaProjects().length,
  };
}

export function signalsFromWarehouse(buildingId: string): BuildingSignals | null {
  ensureWarehouse();
  // Prefer live computation for explanations; warehouse backs list endpoints.
  return buildingSignals(buildingId);
}

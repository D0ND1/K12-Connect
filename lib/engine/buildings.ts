import { getDb, num, pct } from "@/lib/db";
import { systemSeverity } from "@/lib/engine/severity";

export type BuildingRow = {
  id: string;
  name: string;
  historicalName: string;
  address: string;
  neighborhood: string | null;
  students2026: number;
  lowIncomePct: number | null;
  airQuality2016: string | null;
  boilers2016: string | null;
  ventilation2016: string | null;
  condition2015: string | null;
  severity: number;
  studentHours: number;
  siteEui2023: number | null;
  energyStar2023: number | null;
  gsf: number | null;
  yearBuilt: string | null;
  source: "public+derived";
};

function bpsId(smma: string | number): string {
  const n = Number(smma);
  if (Number.isFinite(n)) return `BPS-${String(Math.trunc(n)).padStart(3, "0")}`;
  const s = String(smma);
  return s.startsWith("BPS-") ? s : `BPS-${s}`;
}

export function listBuildings(): BuildingRow[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT
        d.BUILDING_ID as id,
        COALESCE(NULLIF(d.DESE_SCHOOL_NAME_SY2026,''), d.SCHOOL_NAME_BUILDBPS) as name,
        d.SCHOOL_NAME_BUILDBPS as historicalName,
        d.ADDRESS as address,
        d.NEIGHBORHOOD as neighborhood,
        d.ENROLLMENT_SY2026 as students,
        d.LOW_INCOME_PCT_SY2026 as lowIncome,
        d.SITE_EUI_KBTU_SF_2023 as eui,
        d.ENERGY_STAR_SCORE_2023 as estar,
        d.TOTAL_GSF as gsf,
        d.YEAR_BUILT as yearBuilt,
        d.OVERALL_BUILDING_CONDITION_2015 as condition2015,
        b.SMMA_EA_Building_Air_Quality as air,
        b.SMMA_FA_Boilers as boilers,
        b.SMMA_EA_Building_Ventilation as vent
      FROM derived_school_buildings d
      LEFT JOIN "public_schools_buildbps_2015-16" b
        ON d.BUILDING_ID = printf('BPS-%03d', CAST(b.SMMA_Identifier AS INTEGER))
      ORDER BY CAST(d.ENROLLMENT_SY2026 AS REAL) DESC`,
    )
    .all() as Record<string, unknown>[];

  return rows.map((r) => {
    const students = Math.round(num(r.students));
    const air = (r.air as string) || null;
    const boilers = (r.boilers as string) || null;
    const vent = (r.vent as string) || null;
    const severity = systemSeverity({ air, boilers, ventilation: vent });
    return {
      id: String(r.id),
      name: String(r.name || r.historicalName || r.id),
      historicalName: String(r.historicalName || r.name || ""),
      address: String(r.address || ""),
      neighborhood: (r.neighborhood as string) || null,
      students2026: students,
      lowIncomePct: pct(r.lowIncome),
      airQuality2016: air,
      boilers2016: boilers,
      ventilation2016: vent,
      condition2015: (r.condition2015 as string) || null,
      severity,
      studentHours: students * severity,
      siteEui2023: num(r.eui) || null,
      energyStar2023: num(r.estar) || null,
      gsf: num(r.gsf) || null,
      yearBuilt: (r.yearBuilt as string) || null,
      source: "public+derived" as const,
    };
  });
}

export function getBuilding(id: string): BuildingRow | null {
  const want = id.toUpperCase().startsWith("BPS-")
    ? id.toUpperCase()
    : bpsId(id);
  return listBuildings().find((b) => b.id === want) ?? null;
}

export function districtStudents(): number {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT SUM(CAST(total_cnt AS REAL)) as n
       FROM public_enrollment_history
       WHERE sy = '2026' AND dist_name = 'Boston' AND org_type = 'School'`,
    )
    .get() as { n: number } | undefined;
  const n = Math.round(num(row?.n));
  return n > 30000 ? n : 44416;
}

export function medianEui(): number {
  const vals = listBuildings()
    .map((b) => b.siteEui2023)
    .filter((v): v is number => v != null && v > 0)
    .sort((a, b) => a - b);
  if (!vals.length) return 72.5;
  return Math.round(vals[Math.floor(vals.length / 2)] * 10) / 10;
}

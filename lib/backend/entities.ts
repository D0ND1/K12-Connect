import { getSource, num, pct } from "@/lib/backend/db";
import { parseStreet, tokenize } from "@/lib/backend/normalize";
import { systemSeverity } from "@/lib/backend/severity";
import { cite, type Evidence } from "@/lib/backend/evidence";
import { rolandHealth, type RolandHealth } from "@/lib/backend/roland-health";

/** Known alias clusters — MDM-style aliases, never auto-merge utilities. */
const ALIAS_RULES: { id: string; aliases: string[] }[] = [
  {
    id: "mel-king",
    aliases: [
      "melvin h king",
      "mel king",
      "mckinley",
      "mckinley middle",
      "mckinley elementary",
      "mckinley preparatory",
    ],
  },
  {
    id: "kennedy-collision",
    aliases: ["patrick j kennedy", "p j kennedy", "kennedy academy", "john f kennedy school"],
  },
];

export type BuildingEntity = {
  id: string;
  name: string;
  historicalName: string;
  aliases: string[];
  address: string;
  street: ReturnType<typeof parseStreet>;
  neighborhood: string | null;
  lat: number | null;
  lon: number | null;
  grades: string | null;
  students2026: number;
  lowIncomePct: number | null;
  airQuality2016: string | null;
  boilers2016: string | null;
  ventilation2016: string | null;
  condition2015: string | null;
  severity: number;
  studentHours: number;
  /** Equity-weighted hours: students × severity × (0.5 + LI share). Secondary metric only. */
  equityHours: number;
  siteEui2023: number | null;
  energyStar2023: number | null;
  gsf: number | null;
  yearBuilt: string | null;
  deseCode: string | null;
  /** Roland face-pin / hero score — same formula as school.html. */
  health: RolandHealth;
  evidence: Evidence[];
};

let cache: BuildingEntity[] | null = null;

export function invalidateEntities(): void {
  cache = null;
}

export function listEntities(): BuildingEntity[] {
  if (cache) return cache;
  const db = getSource();
  const rows = db
    .prepare(
      `SELECT
        d.BUILDING_ID as id,
        COALESCE(NULLIF(d.DESE_SCHOOL_NAME_SY2026,''), d.SCHOOL_NAME_BUILDBPS) as name,
        d.SCHOOL_NAME_BUILDBPS as historicalName,
        d.ADDRESS as address,
        d.NEIGHBORHOOD as neighborhood,
        d.LAT as lat,
        d.LON as lon,
        d.GRADES_2015 as grades,
        d.ENROLLMENT_SY2026 as students,
        d.LOW_INCOME_PCT_SY2026 as lowIncome,
        d.SITE_EUI_KBTU_SF_2023 as eui,
        d.ENERGY_STAR_SCORE_2023 as estar,
        d.TOTAL_GSF as gsf,
        d.YEAR_BUILT as yearBuilt,
        d.DESE_SCHOOL_CODE as deseCode,
        d.OVERALL_BUILDING_CONDITION_2015 as condition2015,
        b.SMMA_EA_Building_Air_Quality as air,
        b.SMMA_FA_Boilers as boilers,
        b.SMMA_EA_Building_Ventilation as vent
      FROM derived_school_buildings d
      LEFT JOIN "public_schools_buildbps_2015-16" b
        ON d.BUILDING_ID = printf('BPS-%03d', CAST(b.SMMA_Identifier AS INTEGER))`,
    )
    .all() as Record<string, unknown>[];

  cache = rows.map((r) => {
    const students = Math.round(num(r.students));
    const air = (r.air as string) || null;
    const boilers = (r.boilers as string) || null;
    const vent = (r.vent as string) || null;
    const severity = systemSeverity({ air, boilers, ventilation: vent });
    const lowIncomePct = pct(r.lowIncome);
    const li = (lowIncomePct ?? 0) / 100;
    const studentHours = students * severity;
    const equityHours = Math.round(studentHours * (0.5 + li));
    const name = String(r.name || r.historicalName || r.id);
    const historicalName = String(r.historicalName || name);
    const address = String(r.address || "");
    const aliases = buildAliases(String(r.id), name, historicalName);

    return {
      id: String(r.id),
      name,
      historicalName,
      aliases,
      address,
      street: parseStreet(address),
      neighborhood: (r.neighborhood as string) || null,
      lat: num(r.lat) || null,
      lon: num(r.lon) || null,
      grades: (r.grades as string) || null,
      students2026: students,
      lowIncomePct,
      airQuality2016: air,
      boilers2016: boilers,
      ventilation2016: vent,
      condition2015: (r.condition2015 as string) || null,
      severity,
      studentHours,
      equityHours,
      siteEui2023: num(r.eui) || null,
      energyStar2023: num(r.estar) || null,
      gsf: num(r.gsf) || null,
      yearBuilt: (r.yearBuilt as string) || null,
      deseCode: (r.deseCode as string) || null,
      health: rolandHealth({
        airQuality2016: air,
        boilers2016: boilers,
        ventilation2016: vent,
        studentHours,
        severity,
        students2026: students,
      }),
      evidence: [
        cite({
          sourceClass: "derived",
          table: "derived_school_buildings",
          key: String(r.id),
          field: "ENROLLMENT_SY2026",
          excerpt: `${students} students SY2026`,
          asOf: "2026",
        }),
        cite({
          sourceClass: "public",
          table: "public_schools_buildbps_2015-16",
          key: String(r.id),
          field: "SMMA_FA_Boilers",
          excerpt: `boilers=${boilers}; air=${air}; vent=${vent}; severity=${severity}`,
          asOf: "2015-16",
          rule: "severity=max(air,boilers,vent) Replace/Deficient=4 Poor=3 Moderate/Fair=2 else 1",
        }),
      ],
    };
  });

  return cache;
}

function buildAliases(id: string, name: string, historical: string): string[] {
  const base = new Set<string>([
    ...tokenize(name),
    ...tokenize(historical),
    name.toLowerCase(),
    historical.toLowerCase(),
  ]);
  for (const rule of ALIAS_RULES) {
    const blob = `${name} ${historical}`.toLowerCase();
    if (rule.aliases.some((a) => blob.includes(a)) || rule.id === id) {
      for (const a of rule.aliases) base.add(a);
    }
  }
  return [...base];
}

/** Normalize any BPS id shape: `97`, `BPS-97`, `bps-097` → `BPS-097`. */
export function normalizeBuildingId(id: string): string {
  const raw = String(id || "").trim();
  if (!raw) return raw;
  const upper = raw.toUpperCase();
  if (upper.startsWith("BPS-")) {
    const rest = upper.slice(4);
    const n = Number(rest);
    if (Number.isFinite(n) && String(n) === String(parseInt(rest, 10))) {
      return `BPS-${String(n).padStart(3, "0")}`;
    }
    return `BPS-${rest}`;
  }
  const n = Number(raw);
  if (Number.isFinite(n) && String(n) === String(parseInt(raw, 10))) {
    return `BPS-${String(n).padStart(3, "0")}`;
  }
  return upper.startsWith("BPS") ? upper : `BPS-${upper}`;
}

export function getEntity(id: string): BuildingEntity | null {
  const want = normalizeBuildingId(id);
  return listEntities().find((e) => e.id === want) ?? null;
}

export function findEntitiesByAlias(query: string): BuildingEntity[] {
  const q = query.toLowerCase();
  const tokens = new Set(tokenize(query));
  return listEntities()
    .map((e) => {
      const blob = `${e.name} ${e.historicalName} ${e.aliases.join(" ")}`.toLowerCase();
      let score = 0;
      if (blob.includes(q)) score += 2;
      for (const t of tokens) if (blob.includes(t)) score += 1;
      return { e, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.e);
}

export function districtStudents(): number {
  const db = getSource();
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
  const vals = listEntities()
    .map((b) => b.siteEui2023)
    .filter((v): v is number => v != null && v > 0)
    .sort((a, b) => a - b);
  if (!vals.length) return 72.5;
  return Math.round(vals[Math.floor(vals.length / 2)] * 10) / 10;
}

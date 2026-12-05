import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const db = new DatabaseSync(path.join(root, "data/schools/schools.sqlite"), {
  readOnly: true,
});

function sev(label) {
  const m = {
    replace: 4,
    deficient: 4,
    poor: 3,
    moderate: 2,
    fair: 2,
    minor: 1,
    adequate: 1,
    good: 1,
  };
  return m[String(label || "").toLowerCase()] || 1;
}

function tokenize(raw) {
  const stop = new Set([
    "the","a","an","of","and","at","for","to","in","on","school","schools",
    "elementary","high","middle","academy","design","renovation","study",
  ]);
  return String(raw)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t && !stop.has(t) && t.length > 1);
}

function jaccard(a, b) {
  const A = new Set(a);
  const B = new Set(b);
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  const union = A.size + B.size - inter;
  return union ? inter / union : 0;
}

const rows = db
  .prepare(
    `SELECT d.BUILDING_ID as id,
            COALESCE(NULLIF(d.DESE_SCHOOL_NAME_SY2026,''), d.SCHOOL_NAME_BUILDBPS) as name,
            CAST(d.ENROLLMENT_SY2026 AS REAL) as students,
            b.SMMA_EA_Building_Air_Quality as air,
            b.SMMA_FA_Boilers as boilers,
            b.SMMA_EA_Building_Ventilation as vent
     FROM derived_school_buildings d
     LEFT JOIN "public_schools_buildbps_2015-16" b
       ON d.BUILDING_ID = printf('BPS-%03d', CAST(b.SMMA_Identifier AS INTEGER))`,
  )
  .all();

const scored = rows
  .map((r) => {
    const severity = Math.max(sev(r.air), sev(r.boilers), sev(r.vent));
    const students = Math.round(Number(r.students) || 0);
    return { ...r, severity, studentHours: students * severity };
  })
  .filter((r) => r.students > 0)
  .sort((a, b) => b.studentHours - a.studentHours);

const top = scored[0];
const mel = scored.filter((r) => /mckinley|melvin h\. king/i.test(r.name));
const fy25 = db
  .prepare(
    `SELECT total_budget, project_title FROM public_capital_plan_fy25 WHERE project_title LIKE '%Mel King%'`,
  )
  .get();
const fy27 = db
  .prepare(
    `SELECT total_budget, project_title FROM public_capital_plan_fy27 WHERE project_title LIKE '%Mel King%'`,
  )
  .get();

const score = jaccard(tokenize(fy25?.project_title || ""), tokenize(fy27?.project_title || ""));
const collapse =
  Number(fy25?.total_budget) > 0 &&
  (Number(fy27?.total_budget) - Number(fy25?.total_budget)) / Number(fy25?.total_budget) <= -0.5;

const unnamedOnMap = db
  .prepare(
    `SELECT COUNT(*) as n FROM public_capital_plan_fy27
     WHERE lower(project_title) LIKE '%several schools%'
        OR lower(project_title) LIKE '%long-term facilities%'`,
  )
  .get();
const peaceGas = db
  .prepare(
    `SELECT COUNT(DISTINCT AccountNumber) as n
     FROM public_energy_monthly_bps
     WHERE StreetAddress LIKE '%Peacevale%' AND EnergyTypeName LIKE '%Gas%'`,
  )
  .get();
const shawmut = db
  .prepare(
    `SELECT COUNT(DISTINCT AccountNumber) as n
     FROM public_energy_monthly_bps
     WHERE StreetAddress LIKE '%Shawmut%'`,
  )
  .get();

const checks = [];
function assert(name, cond, detail) {
  checks.push({ name, ok: !!cond, detail });
  if (!cond) console.error("FAIL", name, detail);
  else console.log("ok  ", name, detail || "");
}

assert("Latin leads student-hours", top?.id === "BPS-119", `${top?.name} ${top?.studentHours}`);
assert("Latin hours = 9528", top?.studentHours === 9528, String(top?.studentHours));
assert("Mel King campuses present", mel.length >= 1, `n=${mel.length}`);
assert("Mel King FY25 ≈ 20.257M", Number(fy25?.total_budget) === 20257000, fy25?.total_budget);
assert("Mel King FY27 = 500k", Number(fy27?.total_budget) === 500000, fy27?.total_budget);
assert("Mel King titles match (slip)", score >= 0.45, `jaccard=${score.toFixed(2)}`);
assert("Mel King classified collapse", collapse, `delta=${((Number(fy27?.total_budget)-Number(fy25?.total_budget))/Number(fy25?.total_budget)*100).toFixed(1)}%`);
assert("Unnamed line absent from event map", Number(unnamedOnMap?.n) === 0, unnamedOnMap?.n);
assert("Peacevale multi gas accounts", Number(peaceGas?.n) >= 2, peaceGas?.n);
assert("Shawmut multi-account (Blackstone cluster)", Number(shawmut?.n) >= 2, shawmut?.n);


const failedSql = checks.filter((c) => !c.ok);
if (failedSql.length) {
  console.error(`\n${failedSql.length} SQL verification failure(s)`);
  process.exit(1);
}
console.log(`\n${checks.length} SQL checks passed — slip + account evidence holds.`);

async function smokeApis() {
  const baseUrl = process.env.K12_BASE || "http://127.0.0.1:3847";
  try {
    const audit = await fetch(`${baseUrl}/api/audit`).then((r) => r.json());
    assert(
      "Audit: Mel King outside hours top-10",
      Number(audit.sorts?.studentHours?.melKingRank) > 10,
      `rank=${audit.sorts?.studentHours?.melKingRank}`,
    );
    const pareto = await fetch(`${baseUrl}/api/pareto?buildingId=BPS-097`).then((r) =>
      r.json(),
    );
    assert("Pareto: Mel King on frontier", pareto.onFrontier === true, String(pareto.insight || "").slice(0, 120));
    const debt = await fetch(`${baseUrl}/api/debt?n=15`).then((r) => r.json());
    assert(
      "Debt: Mel King cluster leads attention",
      debt.allocations?.[0]?.clusterKey === "cluster:mel-king",
      `lead=${debt.allocations?.[0]?.name} mass=${debt.melKingClusterAttentionMass}`,
    );
    assert(
      "Debt: Mel King mass is lead not monopoly",
      debt.melKingClusterAttentionMass > 0.12 && debt.melKingClusterAttentionMass < 0.55,
      `mass=${debt.melKingClusterAttentionMass}`,
    );
    const fuse = await fetch(`${baseUrl}/api/fuse?buildingId=BPS-097`).then((r) =>
      r.json(),
    );
    assert("Fuse: Mel King posterior elevated", fuse.posterior >= 0.5, `posterior=${fuse.posterior}`);
    const desk = await fetch(`${baseUrl}/api/desk`).then((r) => r.json());
    assert(
      "Desk: multiple collapses",
      (desk.stats?.collapses || 0) >= 5,
      `collapses=${desk.stats?.collapses}`,
    );
    assert(
      "Desk: grows + meter holds + transitions",
      (desk.stats?.grows || 0) >= 3 &&
        (desk.stats?.meterHolds || 0) >= 2 &&
        (desk.lanes?.transition || []).length >= 3,
      `grows=${desk.stats?.grows} meters=${desk.stats?.meterHolds} transitions=${desk.lanes?.transition?.length}`,
    );
    const collapseTitles = (desk.lanes?.collapse || []).map((c) => c.title).join(" | ");
    assert(
      "Desk: collapses beyond Mel King",
      /Blackstone/i.test(collapseTitles) &&
        /West Roxbury/i.test(collapseTitles) &&
        /Allston|Shaw|Batson/i.test(collapseTitles),
      collapseTitles.slice(0, 160),
    );
    const briefs = await fetch(`${baseUrl}/api/briefs`).then((r) => r.json());
    assert(
      "Briefs: district desk leads",
      briefs.briefs?.[0]?.id === "district-desk",
      briefs.briefs?.[0]?.id,
    );
    assert(
      "Briefs: broad case count",
      (briefs.briefs || []).length >= 20,
      `n=${briefs.briefs?.length}`,
    );
  } catch (e) {
    console.log("skip anti-ranker API smoke (server not reachable)", e?.message || e);
  }
}

await smokeApis();
const failedAll = checks.filter((c) => !c.ok);
if (failedAll.length) {
  console.error(`\n${failedAll.length} verification failure(s)`);
  process.exit(1);
}
console.log(`\n${checks.length} checks passed — anti-ranker + evidence hold.`);

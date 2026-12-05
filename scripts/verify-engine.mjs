import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { fileURLToPath } from "node:url";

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
const melKingCap = db
  .prepare(
    `SELECT total_budget FROM public_capital_plan_fy27 WHERE project_title LIKE '%Mel King%'`,
  )
  .get();
const fy25 = db
  .prepare(
    `SELECT total_budget FROM public_capital_plan_fy25 WHERE project_title LIKE '%Mel King%'`,
  )
  .get();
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
assert("Mel King FY27 = 500k", Number(melKingCap?.total_budget) === 500000, melKingCap?.total_budget);
assert("Unnamed line absent from event map", Number(unnamedOnMap?.n) === 0, unnamedOnMap?.n);
assert("Peacevale multi gas accounts", Number(peaceGas?.n) >= 2, peaceGas?.n);

const failed = checks.filter((c) => !c.ok);
if (failed.length) {
  console.error(`\n${failed.length} verification failure(s)`);
  process.exit(1);
}
console.log(`\n${checks.length} checks passed — K12-Connect engine evidence holds.`);

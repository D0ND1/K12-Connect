/**
 * Warehouse integrity checks against a real SQLite file.
 * Runs materialize in-process via dynamic import of compiled path is hard —
 * so this script uses node:sqlite + the same SQL contracts, then hits live APIs.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const whPath = path.join(root, "data/schools/k12_warehouse.sqlite");
const baseUrl = process.env.K12_BASE || "http://127.0.0.1:3847";
const rebuildToken = process.env.REBUILD_TOKEN || "local-dev";
const rebuildHeaders = {
  "x-rebuild-token": rebuildToken,
  "x-rebuild-force": "1",
};

const checks = [];
function assert(name, cond, detail) {
  checks.push({ name, ok: !!cond, detail });
  if (!cond) console.error("FAIL", name, detail ?? "");
  else console.log("ok  ", name, detail ?? "");
}

// Force rebuild through the running app so DDL matches TypeScript.
let rebuilt = false;
let firstMeta = null;
try {
  const res = await fetch(`${baseUrl}/api/rebuild`, { method: "POST", headers: rebuildHeaders });
  const body = await res.json();
  firstMeta = body?.meta || null;
  rebuilt = res.ok && body?.ok === true;
  assert(
    "Rebuild API succeeds",
    rebuilt,
    `status=${res.status} maps=${body?.meta?.accountMapCount} schema=${body?.meta?.schemaVersion}`,
  );
  assert(
    "Rebuild: account maps == buildings",
    body?.meta?.accountMapCount === body?.meta?.buildingCount &&
      body?.meta?.buildingCount >= 140,
    `buildings=${body?.meta?.buildingCount} maps=${body?.meta?.accountMapCount}`,
  );
  assert(
    "Rebuild: schema version 4",
    body?.meta?.schemaVersion === 4,
    String(body?.meta?.schemaVersion),
  );
  assert(
    "Rebuild: enrollment series rows",
    (body?.meta?.enrollmentSeriesRows || 0) >= 500,
    String(body?.meta?.enrollmentSeriesRows),
  );
  assert(
    "Rebuild: BuildBPS system rows",
    (body?.meta?.systemRows || 0) >= 500,
    String(body?.meta?.systemRows),
  );
  assert(
    "Rebuild: MSBA Boston links",
    (body?.meta?.msbaRows || 0) >= 20,
    String(body?.meta?.msbaRows),
  );
  assert(
    "Rebuild: energy yearly rows",
    (body?.meta?.energyYearlyRows || 0) >= 5000,
    String(body?.meta?.energyYearlyRows),
  );
  assert(
    "Rebuild: pulse rows == buildings",
    body?.meta?.pulseRows === body?.meta?.buildingCount,
    String(body?.meta?.pulseRows),
  );
  assert(
    "Rebuild: claims indexed",
    (body?.meta?.claimRows || 0) >= 200,
    String(body?.meta?.claimRows),
  );
  assert(
    "Rebuild: energy accounts materialized",
    (body?.meta?.energyAccountCount || 0) >= 1000,
    String(body?.meta?.energyAccountCount),
  );
  assert(
    "Rebuild: buildDurationMs recorded",
    typeof body?.meta?.buildDurationMs === "number" &&
      body.meta.buildDurationMs >= 0,
    String(body?.meta?.buildDurationMs),
  );
} catch (e) {
  assert("Rebuild API succeeds", false, e?.message || String(e));
}

const wh = new DatabaseSync(whPath);
wh.exec("PRAGMA foreign_keys = ON;");

const buildings = wh.prepare("SELECT COUNT(*) as c FROM k12_buildings").get();
const maps = wh.prepare("SELECT COUNT(*) as c FROM k12_account_maps").get();
const slips = wh.prepare("SELECT COUNT(*) as c FROM k12_slips").get();
const energy = wh.prepare("SELECT COUNT(*) as c FROM k12_energy_accounts").get();
const orphanMaps = wh
  .prepare(
    `SELECT COUNT(*) as c FROM k12_account_maps a
     LEFT JOIN k12_buildings b ON b.id = a.building_id
     WHERE b.id IS NULL`,
  )
  .get();
const multi = wh
  .prepare(
    `SELECT COUNT(*) as c FROM k12_account_maps WHERE utility_accounts > 1`,
  )
  .get();
const fk = wh.prepare("PRAGMA foreign_keys").get();
const schema = wh
  .prepare(`SELECT value FROM meta WHERE key='schema_version'`)
  .get();

assert("Warehouse buildings ≥ 140", Number(buildings?.c) >= 140, buildings?.c);
assert(
  "Warehouse maps == buildings",
  Number(maps?.c) === Number(buildings?.c),
  `maps=${maps?.c} buildings=${buildings?.c}`,
);
assert("Warehouse slips ≥ 50", Number(slips?.c) >= 50, slips?.c);
assert("Warehouse energy accounts ≥ 1000", Number(energy?.c) >= 1000, energy?.c);
assert("No orphan account maps", Number(orphanMaps?.c) === 0, orphanMaps?.c);
assert("Multi-account maps exist", Number(multi?.c) >= 5, multi?.c);
assert("foreign_keys ON", Number(fk?.foreign_keys) === 1, fk?.foreign_keys);
assert("meta schema_version=4", String(schema?.value) === "4", schema?.value);

const enrN = wh.prepare("SELECT COUNT(*) as c FROM k12_enrollment_series").get();
const euiN = wh.prepare("SELECT COUNT(*) as c FROM k12_eui_series").get();
const sysN = wh.prepare("SELECT COUNT(*) as c FROM k12_buildbps_systems").get();
const msbaN = wh.prepare("SELECT COUNT(*) as c FROM k12_msba_links").get();
assert("Enrollment series materialized", Number(enrN?.c) >= 500, enrN?.c);
assert("EUI series materialized", Number(euiN?.c) >= 100, euiN?.c);
assert("BuildBPS systems materialized", Number(sysN?.c) >= 500, sysN?.c);
assert("MSBA links materialized", Number(msbaN?.c) >= 20, msbaN?.c);

const yearlyN = wh.prepare("SELECT COUNT(*) as c FROM k12_energy_yearly").get();
const hoodN = wh.prepare("SELECT COUNT(*) as c FROM k12_neighborhood_capital").get();
const pulseN = wh.prepare("SELECT COUNT(*) as c FROM k12_building_pulse").get();
const claimN = wh.prepare("SELECT COUNT(*) as c FROM k12_claims").get();
assert("Energy yearly materialized", Number(yearlyN?.c) >= 5000, yearlyN?.c);
assert("Neighborhood capital materialized", Number(hoodN?.c) >= 10, hoodN?.c);
assert("Building pulse == buildings", Number(pulseN?.c) === Number(buildings?.c), pulseN?.c);
assert("Claims index populated", Number(claimN?.c) >= 200, claimN?.c);

// Known probes must still flag multi-account after full materialize
const peace = wh
  .prepare(
    `SELECT utility_accounts, gas_accounts, tier FROM k12_account_maps WHERE building_id='BPS-124'`,
  )
  .get();
const blackstone = wh
  .prepare(
    `SELECT utility_accounts, gas_accounts, tier FROM k12_account_maps WHERE building_id='BPS-079'`,
  )
  .get();
assert(
  "TechBoston (Peacevale) multi-utility map",
  Number(peace?.utility_accounts) >= 2,
  JSON.stringify(peace),
);
assert(
  "Blackstone (Shawmut) multi-utility map",
  Number(blackstone?.utility_accounts) >= 2,
  JSON.stringify(blackstone),
);

try {
  const board = await fetch(`${baseUrl}/api/meter?board=multi`).then((r) => r.json());
  assert(
    "Meter board from warehouse",
    Array.isArray(board.board) && board.board.length >= 5,
    `n=${board.board?.length}`,
  );
  const desk = await fetch(`${baseUrl}/api/desk`).then((r) => r.json());
assert(
    "Desk meter holds from full maps",
    (desk.stats?.meterHolds || 0) >= 2,
    `meterHolds=${desk.stats?.meterHolds}`,
  );
  assert(
    "Desk still multi-lane",
    (desk.stats?.collapses || 0) >= 5 && (desk.stats?.grows || 0) >= 3,
    `collapses=${desk.stats?.collapses} grows=${desk.stats?.grows}`,
  );
  const health = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
  assert("Health integrity ok", health.ok === true && health.integrity?.ok === true, JSON.stringify(health.integrity?.issues));
  assert(
    "Health foreign_keys on warehouse",
    health.warehouseForeignKeys === 1,
    String(health.warehouseForeignKeys),
  );
  assert(
    "Health maps match buildings",
    health.integrity?.mapsMatchBuildings === true,
    `maps=${health.integrity?.accountMaps} b=${health.integrity?.buildings}`,
  );

  // Idempotent rebuild: counts stable
  const again = await fetch(`${baseUrl}/api/rebuild`, { method: "POST", headers: rebuildHeaders }).then((r) => r.json());
  assert(
    "Rebuild idempotent counts",
    again?.meta?.buildingCount === firstMeta?.buildingCount &&
      again?.meta?.accountMapCount === firstMeta?.accountMapCount &&
      again?.meta?.energyAccountCount === firstMeta?.energyAccountCount,
    `first=${firstMeta?.accountMapCount} second=${again?.meta?.accountMapCount}`,
  );
} catch (e) {
  assert("Live API warehouse smoke", false, e?.message || String(e));
}

// Empty-match buildings must not be tier=low (HOLD pollution)
const emptyLow = wh
  .prepare(
    `SELECT COUNT(*) as c FROM k12_account_maps
     WHERE utility_accounts = 0 AND tier = 'low'`,
  )
  .get();
assert(
  "Empty maps are not HOLD-tier low",
  Number(emptyLow?.c) === 0,
  emptyLow?.c,
);

const failed = checks.filter((c) => !c.ok);
if (failed.length) {
  console.error(`\n${failed.length} warehouse verification failure(s)`);
  process.exit(1);
}
console.log(`\n${checks.length} warehouse checks passed.`);
wh.close?.();

/**
 * Build-time warehouse seed for Vercel / production.
 * Writes data/schools/k12_warehouse.seed.sqlite from schools.sqlite
 * using the same materialize path the API uses (via dynamic TS import).
 *
 * Usage: node --experimental-sqlite --import tsx scripts/build-warehouse.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const seed = path.join(root, "data", "schools", "k12_warehouse.seed.sqlite");
const live = path.join(root, "data", "schools", "k12_warehouse.sqlite");

// Force local (non-Vercel) paths during build.
delete process.env.VERCEL;
delete process.env.VERCEL_ENV;

const { materializeWarehouse } = await import(
  pathToFileURL(path.join(root, "lib/backend/warehouse.ts")).href
);
const { closeWarehouse } = await import(
  pathToFileURL(path.join(root, "lib/backend/db.ts")).href
);

console.log("materializing warehouse seed…");
const started = Date.now();
const meta = materializeWarehouse();
closeWarehouse();

// Copy live warehouse → seed artifact shipped in the function bundle.
if (!fs.existsSync(live)) {
  console.error("expected live warehouse at", live);
  process.exit(1);
}
fs.copyFileSync(live, seed);
// Drop WAL sidecars from the seed copy target dir if any
for (const ext of ["-wal", "-shm"]) {
  const p = seed + ext;
  if (fs.existsSync(p)) fs.unlinkSync(p);
}

console.log(
  JSON.stringify(
    {
      ok: true,
      seed: path.relative(root, seed),
      bytes: fs.statSync(seed).size,
      ms: Date.now() - started,
      buildings: meta.buildingCount,
      schemaVersion: meta.schemaVersion,
      version: meta.version,
    },
    null,
    2,
  ),
);

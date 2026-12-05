/**
 * Static site for GitHub Pages.
 * Pages cannot run SQLite, so this bakes the same API payloads the Roland UI reads.
 */
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { boardForUi, buildBriefs, productMeta } from "../lib/backend/briefs.ts";
import { buildDistrictDesk } from "../lib/backend/district.ts";
import { listEntities } from "../lib/backend/entities.ts";
import { fuseBuilding } from "../lib/backend/fuse.ts";
import { ensureWarehouse } from "../lib/backend/warehouse.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const site = join(root, "site");

function dump(value) {
  return JSON.stringify(value, (_key, v) => (typeof v === "bigint" ? Number(v) : v));
}

function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, dump(value));
}

rmSync(site, { recursive: true, force: true });
cpSync(join(root, "public", "prototype"), site, { recursive: true });
const favicon = join(root, "public", "favicon.ico");
try {
  cpSync(favicon, join(site, "favicon.ico"));
} catch {
  /* optional */
}

const meta = ensureWarehouse();
const buildings = listEntities();
writeJson(join(site, "data", "buildings.json"), {
  count: buildings.length,
  source: "entity hub",
  buildings,
});

const desk = buildDistrictDesk();
writeJson(join(site, "data", "desk.json"), desk);
writeJson(join(site, "data", "briefs.json"), {
  product: productMeta(desk),
  briefs: buildBriefs(),
  board: boardForUi(),
});

let fused = 0;
const fuseFailures = [];
for (const building of buildings) {
  try {
    writeJson(join(site, "data", "fuse", `${building.id}.json`), fuseBuilding(building.id));
    fused += 1;
  } catch (error) {
    fuseFailures.push(building.id);
    writeJson(join(site, "data", "fuse", `${building.id}.json`), {
      buildingId: building.id,
      error: "unavailable",
    });
  }
}

const indexPath = join(site, "index.html");
const index = readFileSync(indexPath, "utf8")
  .replace("<html lang=\"en\">", "<html lang=\"en\" data-static=\"./\">")
  .replaceAll('href="/prototype/index.html"', 'href="./"')
  .replaceAll('href="/desk"', 'href="./desk/"');
writeFileSync(indexPath, index);

mkdirSync(join(site, "desk"), { recursive: true });
cpSync(join(root, "pages-static", "desk.html"), join(site, "desk", "index.html"));
cpSync(join(root, "pages-static", "desk.css"), join(site, "desk", "desk.css"));
cpSync(join(root, "pages-static", "desk.js"), join(site, "desk", "desk.js"));
writeFileSync(join(site, ".nojekyll"), "");
writeFileSync(
  join(site, "404.html"),
  `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=./"><title>K12-Connect</title></head><body><p><a href="./">K12-Connect</a></p></body></html>\n`,
);

console.log(
  JSON.stringify({
    buildings: buildings.length,
    fused,
    fuseFailures,
    warehouse: meta.version,
    builtAt: meta.builtAt,
  }),
);

/**
 * Static site for GitHub Pages.
 * Pages cannot run SQLite, so this bakes the same API payloads the Roland UI reads.
 * Landing page is Roland's full-bleed map — school health is school.html.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

function patchHtml(html) {
  return html
    .replace("<html lang=\"en\">", "<html lang=\"en\" data-static=\"./\">")
    .replaceAll('href="/desk"', 'href="./desk/"')
    .replaceAll('href="/prototype/index.html"', 'href="./"')
    .replaceAll('href="/prototype/integrity.html"', 'href="./integrity.html"');
}

// Keep public/prototype in sync with prototype/ (Next serves public/).
cpSync(join(root, "prototype"), join(root, "public", "prototype"), { recursive: true });

rmSync(site, { recursive: true, force: true });
cpSync(join(root, "public", "prototype"), site, { recursive: true });
try {
  cpSync(join(root, "public", "favicon.ico"), join(site, "favicon.ico"));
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
  } catch {
    fuseFailures.push(building.id);
    writeJson(join(site, "data", "fuse", `${building.id}.json`), {
      buildingId: building.id,
      error: "unavailable",
    });
  }
}

for (const name of ["index.html", "school.html", "integrity.html"]) {
  const path = join(site, name);
  writeFileSync(path, patchHtml(readFileSync(path, "utf8")));
}

mkdirSync(join(site, "desk"), { recursive: true });
cpSync(join(root, "pages-static", "desk.html"), join(site, "desk", "index.html"));
cpSync(join(root, "pages-static", "desk.css"), join(site, "desk", "desk.css"));
cpSync(join(root, "pages-static", "desk.js"), join(site, "desk", "desk.js"));

const trailerSrc = join(root, "docs", "trailer", "k12-connect-trailer.mp4");
if (existsSync(trailerSrc)) {
  mkdirSync(join(site, "trailer"), { recursive: true });
  cpSync(trailerSrc, join(site, "trailer", "k12-connect-trailer.mp4"));
}

writeFileSync(join(site, ".nojekyll"), "");
const pagesBase = "/K12-Connect/";
writeFileSync(
  join(site, "404.html"),
  `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=${pagesBase}"><title>K12-Connect</title></head><body><p><a href="${pagesBase}">Back to the map</a></p></body></html>\n`,
);
// Old local paths people may still open — bounce to Roland map / integrity.
mkdirSync(join(site, "prototype"), { recursive: true });
writeFileSync(
  join(site, "prototype", "index.html"),
  `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=${pagesBase}"><title>K12-Connect</title></head><body><p><a href="${pagesBase}">Open the map</a></p></body></html>\n`,
);
writeFileSync(
  join(site, "prototype", "integrity.html"),
  `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=${pagesBase}integrity.html"><title>K12-Connect</title></head><body><p><a href="${pagesBase}integrity.html">Data integrity</a></p></body></html>\n`,
);

console.log(
  JSON.stringify({
    landing: "map (Roland index.html)",
    buildings: buildings.length,
    fused,
    fuseFailures: fuseFailures.length,
    warehouse: meta.version,
    builtAt: meta.builtAt,
  }),
);

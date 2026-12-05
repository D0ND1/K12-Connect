import { getSource, getWarehouse } from "@/lib/backend/db";
import {
  ensureWarehouse,
  getMeta,
  warehouseIntegrity,
  WAREHOUSE_SCHEMA_VERSION,
} from "@/lib/backend/warehouse";

type TableCensus = {
  name: string;
  sourceClass: "public" | "derived" | "simulated" | "warehouse" | "other";
  rows: number;
};

function classifyTable(name: string): TableCensus["sourceClass"] {
  const n = name.toLowerCase();
  if (n.startsWith("public_")) return "public";
  if (n.startsWith("derived_")) return "derived";
  if (n.startsWith("simulated_")) return "simulated";
  if (n.startsWith("k12_")) return "warehouse";
  return "other";
}

function censusDb(
  db: ReturnType<typeof getSource>,
  filter: (name: string) => boolean,
): TableCensus[] {
  const tables = db
    .prepare(
      `SELECT name FROM sqlite_master
       WHERE type='table' AND name NOT LIKE 'sqlite_%'
       ORDER BY name`,
    )
    .all() as { name: string }[];
  const out: TableCensus[] = [];
  for (const { name } of tables) {
    if (!filter(name)) continue;
    try {
      const row = db.prepare(`SELECT COUNT(*) as c FROM "${name}"`).get() as {
        c: number;
      };
      out.push({
        name,
        sourceClass: classifyTable(name),
        rows: Number(row?.c || 0),
      });
    } catch {
      out.push({ name, sourceClass: classifyTable(name), rows: -1 });
    }
  }
  return out;
}

/**
 * Provenance / freshness snapshot for the evidence desk.
 * No file paths, no exception text — counts + ages only.
 */
export function buildLineage() {
  const meta = ensureWarehouse();
  const integrity = warehouseIntegrity();
  const source = censusDb(getSource(), (n) =>
    /^(public_|derived_|simulated_)/i.test(n),
  );
  const warehouse = censusDb(getWarehouse(), (n) => /^k12_/i.test(n) || n === "meta");
  const builtAtMs = Date.parse(meta.builtAt);
  const ageMinutes =
    Number.isFinite(builtAtMs) ? Math.max(0, Math.round((Date.now() - builtAtMs) / 60000)) : null;

  const byClass = {
    public: source.filter((t) => t.sourceClass === "public").length,
    derived: source.filter((t) => t.sourceClass === "derived").length,
    simulated: source.filter((t) => t.sourceClass === "simulated").length,
    warehouse: warehouse.filter((t) => t.sourceClass === "warehouse").length,
  };

  return {
    product: "K12-Connect",
    method:
      "Source census of PUBLIC/DERIVED/SIMULATED tables + warehouse k12_* materialization meta. Trap overlays stay SIMULATED.",
    schemaVersion: WAREHOUSE_SCHEMA_VERSION,
    warehouseVersion: meta.version,
    builtAt: meta.builtAt,
    ageMinutes,
    freshness: {
      stale: ageMinutes != null && ageMinutes > 24 * 60,
      note:
        ageMinutes != null && ageMinutes > 24 * 60
          ? "Warehouse older than 24h — consider authorized rebuild"
          : "Warehouse within 24h freshness window",
    },
    integrity: {
      ok: integrity.ok,
      issueCount: integrity.issues.length,
    },
    tables: {
      byClass,
      source: source.map((t) => ({
        name: t.name,
        sourceClass: t.sourceClass,
        rows: t.rows,
      })),
      warehouse: warehouse.map((t) => ({
        name: t.name,
        rows: t.rows,
      })),
    },
    rebuild: {
      method: "POST",
      auth: "REBUILD_TOKEN via x-rebuild-token (default-deny when unset)",
      cooldownSeconds: 60,
    },
  };
}

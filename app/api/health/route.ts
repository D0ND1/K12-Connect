import { NextResponse } from "next/server";
import { getSource, getWarehouse, isVercelRuntime } from "@/lib/backend/db";
import {
  ensureWarehouse,
  getMeta,
  warehouseIntegrity,
  WAREHOUSE_SCHEMA_VERSION,
} from "@/lib/backend/warehouse";
import { safeErrorBody } from "@/lib/backend/api-guard";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * Contract (additive):
 * - ok, product, db, buildings, version (unchanged)
 * - warehouse: WarehouseMeta (may include buildDurationMs)
 * - integrity: WarehouseIntegrity snapshot
 * - sourceForeignKeys / warehouseForeignKeys: pragma values
 * Errors never echo raw exception / path text.
 */
export async function GET() {
  try {
    const db = getSource();
    const buildings = db
      .prepare("SELECT COUNT(*) as n FROM derived_school_buildings")
      .get() as { n: number };
    const sourceFk = db.prepare("PRAGMA foreign_keys").get() as {
      foreign_keys: number;
    };
    const meta = ensureWarehouse();
    const integrity = warehouseIntegrity();
    const whFk = getWarehouse().prepare("PRAGMA foreign_keys").get() as {
      foreign_keys: number;
    };
    return NextResponse.json({
      ok: integrity.ok,
      product: "K12-Connect",
      db: "data/schools/schools.sqlite",
      runtime: isVercelRuntime() ? "vercel" : "local",
      warehouse: getMeta() ?? meta,
      buildings: buildings.n,
      version: meta.version,
      schemaVersion: WAREHOUSE_SCHEMA_VERSION,
      integrity,
      sourceForeignKeys: Number(sourceFk?.foreign_keys || 0),
      warehouseForeignKeys: Number(whFk?.foreign_keys || 0),
    });
  } catch {
    return NextResponse.json(
      safeErrorBody("health_failed", "health check failed"),
      { status: 500 },
    );
  }
}

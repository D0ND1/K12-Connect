import { NextResponse } from "next/server";
import { getSource } from "@/lib/backend/db";
import { ensureWarehouse, getMeta } from "@/lib/backend/warehouse";

export async function GET() {
  try {
    const db = getSource();
    const buildings = db
      .prepare("SELECT COUNT(*) as n FROM derived_school_buildings")
      .get() as { n: number };
    const meta = ensureWarehouse();
    return NextResponse.json({
      ok: true,
      product: "K12-Connect",
      db: "data/schools/schools.sqlite",
      warehouse: getMeta(),
      buildings: buildings.n,
      version: meta.version,
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "db error" },
      { status: 500 },
    );
  }
}

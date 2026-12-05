import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";


export async function GET() {
  try {
    const db = getDb();
    const buildings = db
      .prepare("SELECT COUNT(*) as n FROM derived_school_buildings")
      .get() as { n: number };
    return NextResponse.json({
      ok: true,
      product: "K12-Connect",
      db: "data/schools/schools.sqlite",
      buildings: buildings.n,
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "db error" },
      { status: 500 },
    );
  }
}

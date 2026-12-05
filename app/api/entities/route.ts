import { NextResponse } from "next/server";
import { findEntitiesByAlias, listEntities } from "@/lib/backend/entities";
import { ensureWarehouse } from "@/lib/backend/warehouse";

export async function GET(request: Request) {
  ensureWarehouse();
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");
  if (q) {
    return NextResponse.json({
      query: q,
      matches: findEntitiesByAlias(q),
    });
  }
  const entities = listEntities();
  return NextResponse.json({
    count: entities.length,
    source: "entity hub ← derived_school_buildings ⨝ buildbps",
    entities,
  });
}

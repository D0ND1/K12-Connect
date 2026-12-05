import { NextResponse } from "next/server";
import { listEntities } from "@/lib/backend/entities";
import { ensureWarehouse } from "@/lib/backend/warehouse";

export async function GET() {
  ensureWarehouse();
  const buildings = listEntities();
  return NextResponse.json({
    count: buildings.length,
    source: "entity hub",
    buildings,
  });
}

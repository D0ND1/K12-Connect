import { NextResponse } from "next/server";
import { buildDistrictDesk } from "@/lib/backend/district";
import { ensureWarehouse } from "@/lib/backend/warehouse";

export async function GET() {
  ensureWarehouse();
  const desk = buildDistrictDesk();
  return NextResponse.json({
    method:
      "Neighborhood pressure = student-hours × equity × collapse signals. District map, not a single school.",
    neighborhoods: desk.neighborhoods,
    stats: desk.stats,
  });
}

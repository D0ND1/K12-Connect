import { NextResponse } from "next/server";
import { listBuildings } from "@/lib/engine/buildings";


export async function GET() {
  const buildings = listBuildings();
  return NextResponse.json({
    count: buildings.length,
    source: "public+derived",
    buildings,
  });
}

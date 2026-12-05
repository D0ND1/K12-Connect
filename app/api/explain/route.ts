import { NextResponse } from "next/server";
import { ensureWarehouse } from "@/lib/backend/warehouse";
import { explainBuilding, districtSignalBoard } from "@/lib/backend/explain";

export async function GET(request: Request) {
  ensureWarehouse();
  const { searchParams } = new URL(request.url);
  const buildingId = searchParams.get("buildingId");
  if (buildingId) {
    const expl = explainBuilding(buildingId.toUpperCase().startsWith("BPS-")
      ? buildingId.toUpperCase()
      : `BPS-${String(Number(buildingId) || buildingId).padStart(3, "0")}`);
    if (!expl) {
      return NextResponse.json({ error: "building not found" }, { status: 404 });
    }
    return NextResponse.json(expl);
  }
  return NextResponse.json(districtSignalBoard(Number(searchParams.get("limit") || 25)));
}

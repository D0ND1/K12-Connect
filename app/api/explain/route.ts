import { NextResponse } from "next/server";
import { ensureWarehouse } from "@/lib/backend/warehouse";
import { normalizeBuildingId } from "@/lib/backend/entities";
import { explainBuilding, districtSignalBoard } from "@/lib/backend/explain";
import { clampLimit, readBoardHeaders } from "@/lib/backend/api-guard";

export async function GET(request: Request) {
  ensureWarehouse();
  const { searchParams } = new URL(request.url);
  const buildingId = searchParams.get("buildingId");
  if (buildingId) {
    const expl = explainBuilding(normalizeBuildingId(buildingId));
    if (!expl) {
      return NextResponse.json({ error: "building not found" }, { status: 404 });
    }
    return NextResponse.json(expl, { headers: readBoardHeaders(60) });
  }
  const limit = clampLimit(searchParams.get("limit"), 25, 50);
  return NextResponse.json(districtSignalBoard(limit), {
    headers: readBoardHeaders(30),
  });
}

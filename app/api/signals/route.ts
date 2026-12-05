import { NextResponse } from "next/server";
import { ensureWarehouse } from "@/lib/backend/warehouse";
import { normalizeBuildingId } from "@/lib/backend/entities";
import { buildingSignals, bostonMsbaProjects } from "@/lib/backend/signals";
import { districtSignalBoard } from "@/lib/backend/explain";
import { clampLimit, readBoardHeaders } from "@/lib/backend/api-guard";

export async function GET(request: Request) {
  ensureWarehouse();
  const { searchParams } = new URL(request.url);
  const buildingId = searchParams.get("buildingId");
  if (buildingId) {
    const id = normalizeBuildingId(buildingId);
    const signals = buildingSignals(id);
    if (!signals) {
      return NextResponse.json({ error: "building not found" }, { status: 404 });
    }
    return NextResponse.json(
      {
        method:
          "PUBLIC enrollment Theil–Sen + BERDO EUI match + BuildBPS systems + MSBA fuzzy links. Trap = SIMULATED overlay only.",
        signals,
      },
      { headers: readBoardHeaders(60) },
    );
  }
  if (searchParams.get("msba") === "1") {
    const projects = bostonMsbaProjects();
    return NextResponse.json(
      {
        source: "derived_msba_project_list",
        count: projects.length,
        projects,
      },
      { headers: readBoardHeaders(120) },
    );
  }
  const limit = clampLimit(searchParams.get("limit"), 25, 50);
  return NextResponse.json(districtSignalBoard(limit), {
    headers: readBoardHeaders(30),
  });
}

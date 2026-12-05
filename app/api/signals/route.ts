import { NextResponse } from "next/server";
import { ensureWarehouse } from "@/lib/backend/warehouse";
import { buildingSignals, bostonMsbaProjects } from "@/lib/backend/signals";
import { districtSignalBoard } from "@/lib/backend/explain";

export async function GET(request: Request) {
  ensureWarehouse();
  const { searchParams } = new URL(request.url);
  const buildingId = searchParams.get("buildingId");
  if (buildingId) {
    const id = buildingId.toUpperCase().startsWith("BPS-")
      ? buildingId.toUpperCase()
      : `BPS-${String(Number(buildingId) || buildingId).padStart(3, "0")}`;
    const signals = buildingSignals(id);
    if (!signals) {
      return NextResponse.json({ error: "building not found" }, { status: 404 });
    }
    return NextResponse.json({
      method:
        "PUBLIC enrollment Theil–Sen + BERDO EUI match + BuildBPS systems + MSBA fuzzy links. Trap = SIMULATED overlay only.",
      signals,
    });
  }
  if (searchParams.get("msba") === "1") {
    return NextResponse.json({
      source: "derived_msba_project_list",
      count: bostonMsbaProjects().length,
      projects: bostonMsbaProjects(),
    });
  }
  return NextResponse.json(districtSignalBoard(Number(searchParams.get("limit") || 25)));
}

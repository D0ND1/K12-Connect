import { NextResponse } from "next/server";
import { ensureWarehouse } from "@/lib/backend/warehouse";
import { normalizeBuildingId } from "@/lib/backend/entities";
import { explainBuilding, districtSignalBoard } from "@/lib/backend/explain";
import { clampLimit, readBoardHeaders } from "@/lib/backend/api-guard";
import { selectAudience } from "@/lib/backend/multi-explain";

export async function GET(request: Request) {
  ensureWarehouse();
  const { searchParams } = new URL(request.url);
  const buildingId = searchParams.get("buildingId");
  const audience = searchParams.get("audience");
  if (buildingId) {
    const expl = explainBuilding(normalizeBuildingId(buildingId));
    if (!expl) {
      return NextResponse.json({ error: "building not found" }, { status: 404 });
    }
    if (audience) {
      return NextResponse.json(
        {
          buildingId: expl.buildingId,
          name: expl.name,
          audience,
          principle: expl.layers.principle,
          claimId: expl.layers.claimId,
          view: selectAudience(expl.layers, audience),
          whatWouldChange: expl.layers.whatWouldChange,
          missing: expl.layers.missing,
          // Full pack still linked for drill-down
          full: expl,
        },
        { headers: readBoardHeaders(60) },
      );
    }
    return NextResponse.json(expl, { headers: readBoardHeaders(60) });
  }
  const limit = clampLimit(searchParams.get("limit"), 25, 50);
  return NextResponse.json(districtSignalBoard(limit), {
    headers: readBoardHeaders(30),
  });
}

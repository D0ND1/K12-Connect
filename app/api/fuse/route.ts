import { NextResponse } from "next/server";
import { fuseBuilding } from "@/lib/backend/fuse";
import { ensureWarehouse } from "@/lib/backend/warehouse";
import { selectAudience } from "@/lib/backend/multi-explain";
import { readBoardHeaders } from "@/lib/backend/api-guard";

export async function GET(req: Request) {
  ensureWarehouse();
  const url = new URL(req.url);
  const id = url.searchParams.get("buildingId") || "BPS-097";
  const audience = url.searchParams.get("audience");
  const fused = fuseBuilding(id);
  if (!fused) {
    return NextResponse.json({ error: "building not found" }, { status: 404 });
  }
  if (audience && fused.layers) {
    return NextResponse.json(
      {
        buildingId: fused.buildingId,
        name: fused.name,
        audience,
        posterior: fused.posterior,
        view: selectAudience(fused.layers, audience),
        whatWouldChange: fused.layers.whatWouldChange,
        missing: fused.layers.missing,
        full: fused,
      },
      { headers: readBoardHeaders(60) },
    );
  }
  return NextResponse.json(fused, { headers: readBoardHeaders(60) });
}

import { NextResponse } from "next/server";
import { fuseBuilding } from "@/lib/backend/fuse";
import { ensureWarehouse } from "@/lib/backend/warehouse";

export async function GET(req: Request) {
  ensureWarehouse();
  const id = new URL(req.url).searchParams.get("buildingId") || "BPS-097";
  const fused = fuseBuilding(id);
  if (!fused) {
    return NextResponse.json({ error: "building not found" }, { status: 404 });
  }
  return NextResponse.json(fused);
}

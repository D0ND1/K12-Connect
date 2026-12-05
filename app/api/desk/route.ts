import { NextResponse } from "next/server";
import { buildDistrictDesk } from "@/lib/backend/district";
import { ensureWarehouse } from "@/lib/backend/warehouse";

export async function GET(req: Request) {
  ensureWarehouse();
  const lane = new URL(req.url).searchParams.get("lane");
  const desk = buildDistrictDesk();
  if (lane && lane in desk.lanes) {
    return NextResponse.json({
      method: desk.method,
      lane,
      items: desk.lanes[lane as keyof typeof desk.lanes],
      stats: desk.stats,
    });
  }
  return NextResponse.json(desk);
}

import { NextResponse } from "next/server";
import { explainPareto, paretoFrontier } from "@/lib/backend/pareto";
import { ensureWarehouse } from "@/lib/backend/warehouse";

export async function GET(req: Request) {
  ensureWarehouse();
  const id = new URL(req.url).searchParams.get("buildingId");
  if (id) {
    const explained = explainPareto(id);
    if (!explained) {
      return NextResponse.json({ error: "building not found" }, { status: 404 });
    }
    return NextResponse.json(explained);
  }
  const { method, frontier, points } = paretoFrontier();
  return NextResponse.json({
    method,
    frontierCount: frontier.length,
    frontier,
    dominatedCount: points.filter((p) => !p.onFrontier).length,
    sampleDominated: points.filter((p) => !p.onFrontier).slice(0, 12),
  });
}

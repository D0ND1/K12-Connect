import { NextResponse } from "next/server";
import { getEntity } from "@/lib/backend/entities";
import { searchCapital } from "@/lib/backend/capital-slip";
import { accountMapFromWarehouse, ensureWarehouse } from "@/lib/backend/warehouse";
import { buildingSignals } from "@/lib/backend/signals";
import { explainBuilding } from "@/lib/backend/explain";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  ensureWarehouse();
  const { id } = await context.params;
  const building = getEntity(id);
  if (!building) {
    return NextResponse.json({ error: "Building not found" }, { status: 404 });
  }
  return NextResponse.json({
    building,
    meter: accountMapFromWarehouse(building.id),
    capital: searchCapital(building.name.split(" ")[0] || building.historicalName),
    signals: buildingSignals(building.id),
    explain: explainBuilding(building.id),
  });
}

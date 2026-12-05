import { NextResponse } from "next/server";
import { getEntity, normalizeBuildingId } from "@/lib/backend/entities";
import { searchCapitalForBuilding } from "@/lib/backend/capital-slip";
import { accountMapFromWarehouse, ensureWarehouse } from "@/lib/backend/warehouse";
import { buildingSignals } from "@/lib/backend/signals";
import { explainBuilding } from "@/lib/backend/explain";
import { pulseFromWarehouse } from "@/lib/backend/ops-layer";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  ensureWarehouse();
  const { id } = await context.params;
  const building = getEntity(normalizeBuildingId(id));
  if (!building) {
    return NextResponse.json({ error: "Building not found" }, { status: 404 });
  }
  const meter = accountMapFromWarehouse(building.id);
  const pulse = pulseFromWarehouse(building.id);
  return NextResponse.json({
    building,
    meter,
    capital: searchCapitalForBuilding(building),
    signals: buildingSignals(building.id),
    explain: explainBuilding(building.id),
    pulse,
    lenses: {
      promise: "see capital + slips",
      kids: {
        studentHours: building.studentHours,
        enrollmentDirection: pulse?.enrollmentDirection ?? null,
        enrollmentPctChange: pulse?.enrollmentPctChange ?? null,
      },
      meter: {
        tier: meter.tier,
        confidence: meter.confidence,
        claimId: meter.claim.claimId,
        utilityAccounts: meter.utilityAccounts,
      },
    },
  });
}

import { NextResponse } from "next/server";
import { getEntity } from "@/lib/backend/entities";
import { searchCapital } from "@/lib/backend/capital-slip";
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
  const entity = getEntity(id);
  if (!entity) {
    return NextResponse.json({ error: "Entity not found" }, { status: 404 });
  }
  const capital = searchCapital(
    entity.name.split(/\s+/).slice(0, 2).join(" ") || entity.historicalName,
  );
  const meter = accountMapFromWarehouse(entity.id);
  const signals = buildingSignals(entity.id);
  const explain = explainBuilding(entity.id);
  const pulse = pulseFromWarehouse(entity.id);
  return NextResponse.json({
    entity,
    capital,
    meter,
    signals,
    explain,
    pulse,
    lenses: {
      promise: capital.length
        ? "capital hits found — see /api/slips for classification"
        : "no named capital title match",
      kids: {
        studentHours: entity.studentHours,
        equityHours: entity.equityHours,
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

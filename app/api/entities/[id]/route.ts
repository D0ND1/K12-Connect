import { NextResponse } from "next/server";
import { getEntity } from "@/lib/backend/entities";
import { searchCapital } from "@/lib/backend/capital-slip";
import { accountMapFromWarehouse, ensureWarehouse } from "@/lib/backend/warehouse";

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
  return NextResponse.json({
    entity,
    capital,
    meter,
    lenses: {
      promise: capital.length
        ? "capital hits found — see /api/slips for classification"
        : "no named capital title match",
      kids: {
        studentHours: entity.studentHours,
        equityHours: entity.equityHours,
      },
      meter: {
        tier: meter.tier,
        confidence: meter.confidence,
        claimId: meter.claim.claimId,
      },
    },
  });
}

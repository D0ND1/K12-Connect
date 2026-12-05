import { NextResponse } from "next/server";
import { getBuilding } from "@/lib/engine/buildings";
import { meterForBuilding } from "@/lib/engine/meter";
import { melKingTrajectory, blackstoneTrajectory } from "@/lib/engine/promise";


export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const building = getBuilding(id);
  if (!building) {
    return NextResponse.json({ error: "Building not found" }, { status: 404 });
  }
  const meter = meterForBuilding(building.id);
  const capital =
    /melvin|mckinley|mel king/i.test(`${building.name} ${building.historicalName}`)
      ? melKingTrajectory()
      : /blackstone/i.test(building.name)
        ? blackstoneTrajectory()
        : [];
  return NextResponse.json({
    building,
    meter,
    capital,
  });
}

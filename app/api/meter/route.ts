import { NextResponse } from "next/server";
import { highEuiBoard, meterForBuilding, accountCluster } from "@/lib/engine/meter";


export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const buildingId = searchParams.get("buildingId");
  const address = searchParams.get("address");

  if (buildingId) {
    return NextResponse.json(meterForBuilding(buildingId));
  }
  if (address) {
    return NextResponse.json(accountCluster(address));
  }
  return NextResponse.json({
    lens: "meter",
    rule: "Never attribute a multi-account address spike to one boiler.",
    arpRule:
      "ARP today co-funds roofs, windows/doors, and heat pumps — not boiler swaps from gas charts.",
    highEui: highEuiBoard(15),
  });
}

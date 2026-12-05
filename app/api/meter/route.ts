import { NextResponse } from "next/server";
import { mapAccounts } from "@/lib/backend/account-map";
import { getEntity, listEntities, medianEui, normalizeBuildingId } from "@/lib/backend/entities";
import {
  ensureWarehouse,
  accountMapFromWarehouse,
  multiAccountBoardFromWarehouse,
} from "@/lib/backend/warehouse";
import { energyYearlyForStreet, pulseFromWarehouse } from "@/lib/backend/ops-layer";
import { euiTrendForBuilding } from "@/lib/backend/signals";

export async function GET(request: Request) {
  ensureWarehouse();
  const { searchParams } = new URL(request.url);
  const buildingId = searchParams.get("buildingId");
  const address = searchParams.get("address");
  const board = searchParams.get("board");

  if (buildingId) {
    const id = normalizeBuildingId(buildingId);
    const building = getEntity(id);
    const map = accountMapFromWarehouse(id);
    const fragment =
      building?.street.fragment ||
      (address ? address : map.addressQuery) ||
      "";
    return NextResponse.json({
      ...map,
      building,
      medianSchoolEui: medianEui(),
      euiTrend: euiTrendForBuilding(id),
      pulse: pulseFromWarehouse(id),
      energyYearly: fragment ? energyYearlyForStreet(fragment, 48) : [],
      arpRule:
        "ARP today co-funds roofs, windows/doors, and heat pumps — not boiler swaps from gas charts.",
      autoMergePolicy: "never",
    });
  }
  if (address) {
    return NextResponse.json({
      ...mapAccounts(address),
      energyYearly: energyYearlyForStreet(address, 48),
    });
  }
  if (board === "multi") {
    return NextResponse.json({
      policy: "DOE shared-meter / multi-meter flags; MDM: never auto-merge",
      board: multiAccountBoardFromWarehouse(20),
    });
  }
  return NextResponse.json({
    lens: "meter",
    policy: "Scored account→building confidence. Multi-account → HOLD. Never auto-merge.",
    highEui: listEntities()
      .filter((b) => b.siteEui2023 != null && b.siteEui2023 >= medianEui() * 1.4)
      .sort((a, b) => (b.siteEui2023 ?? 0) - (a.siteEui2023 ?? 0))
      .slice(0, 15)
      .map((b) => ({
        id: b.id,
        name: b.name,
        siteEui2023: b.siteEui2023,
        energyStar2023: b.energyStar2023,
        euiRatio: b.siteEui2023
          ? Math.round((b.siteEui2023 / medianEui()) * 10) / 10
          : null,
        students2026: b.students2026,
      })),
  });
}

import { NextResponse } from "next/server";
import { studentHoursFromWarehouse, ensureWarehouse } from "@/lib/backend/warehouse";
import { clampLimit, readBoardHeaders } from "@/lib/backend/api-guard";

export async function GET(request: Request) {
  ensureWarehouse();
  const { searchParams } = new URL(request.url);
  const limit = clampLimit(searchParams.get("limit"), 25, 141);
  const sort = searchParams.get("sort") === "equity" ? "equity" : "hours";
  const board = studentHoursFromWarehouse(limit, sort);
  return NextResponse.json({
    formula: {
      hours: "enrollment_sy2026 × max(severity of air, boilers, ventilation)",
      equityHours:
        "studentHours × (0.5 + lowIncomePct) — secondary sort only; never replaces Mel King blend lead",
    },
    severityMap: {
      Replace: 4,
      Deficient: 4,
      Poor: 3,
      Moderate: 2,
      Fair: 2,
      Minor: 1,
      Adequate: 1,
      Good: 1,
    },
    sort,
    source: "k12_warehouse ← public+derived",
    count: board.length,
    board,
  }, { headers: readBoardHeaders(30) });
}

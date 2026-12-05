import { NextResponse } from "next/server";
import { detectSlips } from "@/lib/backend/capital-slip";
import { ensureWarehouse, slipsFromWarehouse } from "@/lib/backend/warehouse";

export async function GET(request: Request) {
  ensureWarehouse();
  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("kind");
  const slips = slipsFromWarehouse() as ReturnType<typeof detectSlips>;
  return NextResponse.json({
    method:
      "Capital slip detector: match schoolish project titles across FY24–27; classify collapse (≥50% drop), grow, vanish, status_change, unnamed_absent.",
    count: slips.length,
    slips: kind ? slips.filter((s) => s.kind === kind) : slips,
  });
}

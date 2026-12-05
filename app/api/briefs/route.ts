import { NextResponse } from "next/server";
import { boardForUi, buildBriefs, productMeta } from "@/lib/backend/briefs";
import { ensureWarehouse } from "@/lib/backend/warehouse";

export async function GET() {
  ensureWarehouse();
  return NextResponse.json({
    product: productMeta(),
    briefs: buildBriefs(),
    board: boardForUi(),
  });
}

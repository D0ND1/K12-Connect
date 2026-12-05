import { NextResponse } from "next/server";
import { boardForUi, buildBriefs, productMeta } from "@/lib/backend/briefs";
import { ensureWarehouse } from "@/lib/backend/warehouse";

export async function GET() {
  ensureWarehouse();
  // buildBriefs → desk cache; productMeta/boardForUi reuse the same minute cache
  const briefs = buildBriefs();
  return NextResponse.json({
    product: productMeta(),
    briefs,
    board: boardForUi(),
  });
}

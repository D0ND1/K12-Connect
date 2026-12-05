import { NextResponse } from "next/server";
import { productMeta } from "@/lib/backend/briefs";
import {
  ensureWarehouse,
  getMeta,
  slipsFromWarehouse,
  studentHoursFromWarehouse,
} from "@/lib/backend/warehouse";

export async function GET() {
  const meta = ensureWarehouse();
  const slips = slipsFromWarehouse() as { id: string; kind: string; title: string }[];
  return NextResponse.json({
    product: productMeta(),
    warehouse: meta,
    studentHoursTop: studentHoursFromWarehouse(5),
    equityHoursTop: studentHoursFromWarehouse(5, "equity"),
    promiseGaps: slips
      .filter((s) => s.kind === "collapse" || s.kind === "unnamed_absent")
      .slice(0, 8)
      .map((s) => ({ id: s.id, title: s.title, kind: s.kind })),
  });
}

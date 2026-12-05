import { NextResponse } from "next/server";
import { getBrief } from "@/lib/backend/briefs";
import { ensureWarehouse } from "@/lib/backend/warehouse";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  ensureWarehouse();
  const { id } = await context.params;
  const brief = getBrief(id);
  if (!brief) {
    return NextResponse.json({ error: "Brief not found" }, { status: 404 });
  }
  return NextResponse.json(brief);
}

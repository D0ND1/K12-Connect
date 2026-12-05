import { NextResponse } from "next/server";
import { buildLineage } from "@/lib/backend/lineage";
import { readBoardHeaders, safeErrorBody } from "@/lib/backend/api-guard";

/** Provenance + freshness for the evidence desk (safe, no paths / exception text). */
export async function GET() {
  try {
    return NextResponse.json(buildLineage(), { headers: readBoardHeaders(60) });
  } catch {
    return NextResponse.json(safeErrorBody("lineage_failed", "lineage unavailable"), {
      status: 500,
    });
  }
}

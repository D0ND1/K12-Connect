import { NextResponse } from "next/server";
import { allocatePromiseDebt } from "@/lib/backend/promise-debt";
import { ensureWarehouse } from "@/lib/backend/warehouse";
import { clampLimit, readBoardHeaders } from "@/lib/backend/api-guard";

export async function GET(req: Request) {
  ensureWarehouse();
  const n = clampLimit(new URL(req.url).searchParams.get("n"), 25, 60);
  return NextResponse.json(allocatePromiseDebt(Math.max(n, 5)), {
    headers: readBoardHeaders(30),
  });
}

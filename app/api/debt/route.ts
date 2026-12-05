import { NextResponse } from "next/server";
import { allocatePromiseDebt } from "@/lib/backend/promise-debt";
import { ensureWarehouse } from "@/lib/backend/warehouse";

export async function GET(req: Request) {
  ensureWarehouse();
  const n = Number(new URL(req.url).searchParams.get("n") || "25");
  return NextResponse.json(allocatePromiseDebt(Math.min(Math.max(n, 5), 60)));
}

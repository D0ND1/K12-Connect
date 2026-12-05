import { NextResponse } from "next/server";
import { runCounterfactualAudit } from "@/lib/backend/counterfactual";
import { ensureWarehouse } from "@/lib/backend/warehouse";

export async function GET() {
  ensureWarehouse();
  return NextResponse.json(runCounterfactualAudit());
}

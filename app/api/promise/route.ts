import { NextResponse } from "next/server";
import { detectSlips, educationMapDeduped, searchCapital } from "@/lib/backend/capital-slip";
import { ensureWarehouse } from "@/lib/backend/warehouse";

export async function GET(request: Request) {
  ensureWarehouse();
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");
  const slips = detectSlips();
  return NextResponse.json({
    product: "K12-Connect",
    lens: "promise",
    method:
      "FY24–27 schoolish capital titles matched by token jaccard/containment; classified collapse/grow/vanish/status/unnamed. Probabilistic match never invents a cut.",
    educationMapDeduped: educationMapDeduped(),
    search: q ? searchCapital(q) : undefined,
    slips,
    unnamed: slips.find((s) => s.kind === "unnamed_absent") ?? null,
  });
}

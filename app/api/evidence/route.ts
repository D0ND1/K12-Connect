import { NextResponse } from "next/server";
import { ensureWarehouse } from "@/lib/backend/warehouse";
import { lookupClaim } from "@/lib/backend/ops-layer";
import { buildBriefs } from "@/lib/backend/briefs";

export async function GET(request: Request) {
  ensureWarehouse();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("claimId");
  if (!id) {
    return NextResponse.json({
      usage: "GET /api/evidence?claimId=",
      note: "Claim IDs are sha1 prefixes indexed in k12_claims (slips, account maps, trends) plus brief claimIds.",
    });
  }

  const indexed = lookupClaim(id);
  if (indexed) {
    return NextResponse.json(indexed);
  }

  // Briefs are computed (not always warehouse-indexed).
  const needle = id.toLowerCase();
  for (const b of buildBriefs()) {
    const hit = (b.claimIds || []).find(
      (c) => c === id || c.toLowerCase().startsWith(needle),
    );
    if (hit || b.id === id || b.id.toLowerCase().startsWith(needle)) {
      return NextResponse.json({
        found: true,
        kind: "brief",
        refKind: "brief",
        claimId: hit || b.id,
        briefId: b.id,
        brief: b,
      });
    }
  }

  return NextResponse.json({ found: false, claimId: id }, { status: 404 });
}

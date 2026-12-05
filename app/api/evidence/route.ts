import { NextResponse } from "next/server";
import { detectSlips } from "@/lib/backend/capital-slip";
import { ensureWarehouse, accountMapFromWarehouse } from "@/lib/backend/warehouse";
import { buildBriefs } from "@/lib/backend/briefs";

export async function GET(request: Request) {
  ensureWarehouse();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("claimId");
  if (!id) {
    return NextResponse.json({
      usage: "GET /api/evidence?claimId=",
      note: "Claim IDs are sha1 prefixes attached to capital slips, account maps, and briefs.",
    });
  }

  const slips = detectSlips();
  for (const s of slips) {
    if (s.claim.claimId === id) {
      return NextResponse.json({ found: true, kind: "capital-slip", slip: s });
    }
    for (const e of s.claim.evidence) {
      if (e.id === id) {
        return NextResponse.json({
          found: true,
          kind: "evidence",
          parentClaim: s.claim.claimId,
          evidence: e,
          slip: s,
        });
      }
    }
  }

  for (const bid of ["BPS-124", "BPS-079", "BPS-119"]) {
    const m = accountMapFromWarehouse(bid);
    if (m.claim.claimId === id) {
      return NextResponse.json({ found: true, kind: "account-map", map: m });
    }
  }

  for (const b of buildBriefs()) {
    if (b.claimIds?.includes(id)) {
      return NextResponse.json({ found: true, kind: "brief", briefId: b.id, brief: b });
    }
  }

  return NextResponse.json({ found: false, claimId: id }, { status: 404 });
}

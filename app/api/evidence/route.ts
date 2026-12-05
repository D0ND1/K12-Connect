import { NextResponse } from "next/server";
import { ensureWarehouse } from "@/lib/backend/warehouse";
import { lookupClaim } from "@/lib/backend/ops-layer";
import { buildBriefs } from "@/lib/backend/briefs";
import {
  audiencesForClaim,
  selectAudience,
} from "@/lib/backend/multi-explain";
import { readBoardHeaders } from "@/lib/backend/api-guard";

export async function GET(request: Request) {
  ensureWarehouse();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("claimId");
  const audience = searchParams.get("audience");
  if (!id) {
    return NextResponse.json({
      usage: "GET /api/evidence?claimId=&audience=plain|desk|technical",
      note: "Claim IDs are sha1 prefixes indexed in k12_claims (slips, account maps, trends) plus brief claimIds. Layers keep the same truth at different depth.",
      glossary: "GET /api/glossary",
    });
  }

  const indexed = lookupClaim(id);
  if (indexed) {
    const layers = audiencesForClaim({
      claimId: indexed.claimId,
      kind: indexed.kind,
      buildingId: indexed.buildingId,
      refKind: indexed.refKind,
      payload: indexed.payload,
    });
    if (audience) {
      return NextResponse.json(
        {
          found: true,
          claimId: indexed.claimId,
          audience,
          view: selectAudience(layers, audience),
          whatWouldChange: layers.whatWouldChange,
          missing: layers.missing,
          evidence: indexed,
        },
        { headers: readBoardHeaders(60) },
      );
    }
    return NextResponse.json(
      { ...indexed, layers },
      { headers: readBoardHeaders(60) },
    );
  }

  // Briefs are computed (not always warehouse-indexed).
  const needle = id.toLowerCase();
  for (const b of buildBriefs()) {
    const hit = (b.claimIds || []).find(
      (c) => c === id || c.toLowerCase().startsWith(needle),
    );
    if (hit || b.id === id || b.id.toLowerCase().startsWith(needle)) {
      const claimId = hit || b.id;
      const layers = audiencesForClaim({
        claimId,
        kind: "brief",
        buildingId: null,
        refKind: "brief",
        payload: { briefId: b.id, title: b.title, summary: b.summary },
      });
      const body = {
        found: true as const,
        kind: "brief",
        refKind: "brief",
        claimId,
        briefId: b.id,
        brief: b,
        layers,
      };
      if (audience) {
        return NextResponse.json(
          {
            found: true,
            claimId,
            audience,
            view: selectAudience(layers, audience),
            whatWouldChange: layers.whatWouldChange,
            missing: layers.missing,
            evidence: body,
          },
          { headers: readBoardHeaders(60) },
        );
      }
      return NextResponse.json(body, { headers: readBoardHeaders(60) });
    }
  }

  return NextResponse.json({ found: false, claimId: id }, { status: 404 });
}

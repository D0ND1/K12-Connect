import { NextResponse } from "next/server";
import { ensureWarehouse, getMeta, materializeWarehouse } from "@/lib/backend/warehouse";

function authorizeRebuild(request: Request): boolean {
  const required = process.env.REBUILD_TOKEN;
  if (!required) {
    // Dev / demo without a token: allow POST only (GET is read-only).
    return true;
  }
  const got =
    request.headers.get("x-rebuild-token") ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  return got === required;
}

/** POST rematerializes the warehouse. Optional REBUILD_TOKEN via x-rebuild-token. */
export async function POST(request: Request) {
  if (!authorizeRebuild(request)) {
    return NextResponse.json(
      { ok: false, error: "rebuild unauthorized — set x-rebuild-token" },
      { status: 401 },
    );
  }
  const meta = materializeWarehouse();
  return NextResponse.json({ ok: true, meta });
}

/** GET returns current warehouse meta without rebuilding (safe for probes). */
export async function GET() {
  const meta = ensureWarehouse();
  return NextResponse.json({
    ok: true,
    rebuilt: false,
    meta: getMeta() ?? meta,
    hint: "POST /api/rebuild to rematerialize (optional x-rebuild-token)",
  });
}

import { NextResponse } from "next/server";
import {
  ensureWarehouse,
  getMeta,
  isRebuilding,
  materializeWarehouse,
} from "@/lib/backend/warehouse";
import {
  authorizeRebuild,
  markRebuildCompleted,
  rebuildCooldownRemainingMs,
  safeErrorBody,
} from "@/lib/backend/api-guard";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * POST rematerializes the warehouse.
 * Requires REBUILD_TOKEN (default-deny when unset) via x-rebuild-token / Bearer.
 * Cooldown + in-flight lock prevent resource exhaustion.
 */
export async function POST(request: Request) {
  const auth = authorizeRebuild(request);
  if (!auth.ok) {
    return NextResponse.json(
      safeErrorBody("rebuild_unauthorized", auth.reason || "rebuild unauthorized"),
      { status: 401 },
    );
  }

  if (isRebuilding()) {
    return NextResponse.json(
      safeErrorBody("rebuild_busy", "warehouse rebuild already in progress"),
      { status: 409 },
    );
  }

  const force = request.headers.get("x-rebuild-force") === "1";
  const wait = rebuildCooldownRemainingMs(Date.now(), { force });
  if (wait > 0) {
    return NextResponse.json(
      {
        ...safeErrorBody(
          "rebuild_rate_limited",
          "rebuild cooldown active — try again shortly",
        ),
        retryAfterMs: wait,
      },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil(wait / 1000)) },
      },
    );
  }

  try {
    const meta = materializeWarehouse();
    markRebuildCompleted();
    return NextResponse.json({ ok: true, meta });
  } catch {
    return NextResponse.json(
      safeErrorBody("rebuild_failed", "warehouse rebuild failed"),
      { status: 500 },
    );
  }
}

/** GET returns current warehouse meta without rebuilding (safe for probes). */
export async function GET() {
  try {
    const meta = ensureWarehouse();
    return NextResponse.json({
      ok: true,
      rebuilt: false,
      rebuilding: isRebuilding(),
      meta: getMeta() ?? meta,
      hint: "POST /api/rebuild with x-rebuild-token (REBUILD_TOKEN required)",
    });
  } catch {
    return NextResponse.json(
      safeErrorBody("rebuild_meta_failed", "warehouse meta unavailable"),
      { status: 500 },
    );
  }
}

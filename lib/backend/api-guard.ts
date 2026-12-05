/**
 * Shared API guards for K12-Connect route handlers.
 * Caps unbounded query params, rate-limits expensive writes, sanitizes errors.
 */

const DEFAULT_LIMIT = 25;
const HARD_MAX_LIMIT = 141; // full BPS roster upper bound
const DEFAULT_REBUILD_COOLDOWN_MS = 60_000;

let lastRebuildAt = 0;

function rebuildCooldownMs(): number {
  const raw = process.env.REBUILD_COOLDOWN_MS;
  if (raw == null || raw === "") return DEFAULT_REBUILD_COOLDOWN_MS;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return DEFAULT_REBUILD_COOLDOWN_MS;
  return n;
}

/** Clamp a limit query to a safe [1, max] range. NaN / missing → fallback. */
export function clampLimit(
  raw: string | null | undefined,
  fallback = DEFAULT_LIMIT,
  max = HARD_MAX_LIMIT,
): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return Math.min(fallback, max);
  return Math.min(Math.max(1, Math.floor(n)), max);
}

/** True when NODE_ENV is production (hosted / published). */
export function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === "production";
}

/**
 * Authorize warehouse rematerialize.
 * Default-deny when REBUILD_TOKEN is unset — never treat "missing token" as open.
 * Callers must send matching x-rebuild-token or Authorization: Bearer.
 */
export function authorizeRebuild(request: Request): {
  ok: boolean;
  reason?: string;
} {
  const required = process.env.REBUILD_TOKEN?.trim();
  if (!required) {
    return {
      ok: false,
      reason: "rebuild disabled — REBUILD_TOKEN is not configured",
    };
  }
  const got =
    request.headers.get("x-rebuild-token")?.trim() ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (!got || got !== required) {
    return { ok: false, reason: "rebuild unauthorized" };
  }
  return { ok: true };
}

/** In-process cooldown so repeated POSTs cannot thrash the warehouse. */
export function rebuildCooldownRemainingMs(
  now = Date.now(),
  opts?: { force?: boolean },
): number {
  if (opts?.force) return 0;
  if (!lastRebuildAt) return 0;
  return Math.max(0, rebuildCooldownMs() - (now - lastRebuildAt));
}

export function markRebuildCompleted(at = Date.now()): void {
  lastRebuildAt = at;
}

/** Generic client-safe error body — never echo exception messages / paths. */
export function safeErrorBody(
  code: string,
  publicMessage: string,
): { ok: false; error: string; code: string } {
  return { ok: false, error: publicMessage, code };
}

/** Short Cache-Control for read boards (private — may include session later). */
export function readBoardHeaders(maxAgeSec = 30): HeadersInit {
  return {
    "Cache-Control": `private, max-age=${maxAgeSec}, stale-while-revalidate=${maxAgeSec * 2}`,
  };
}

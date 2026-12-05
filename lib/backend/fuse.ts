import { getEntity, medianEui, normalizeBuildingId } from "@/lib/backend/entities";
import { calendarForEntity } from "@/lib/backend/calendar";
import { accountMapFromWarehouse, ensureWarehouse } from "@/lib/backend/warehouse";
import { detectSlips, searchCapitalForBuilding } from "@/lib/backend/capital-slip";
import { cite, claim } from "@/lib/backend/evidence";
import { audiencesForFuse } from "@/lib/backend/multi-explain";

/**
 * Reliability-weighted evidence fusion (Bayesian-lite).
 * Each lens emits a need signal in [0,1] with a reliability weight.
 * Meter reliability = account-map confidence; simulated path reliability = 0.
 *
 * Inspired by Bayesian fusion for conflicting condition/utility evidence —
 * low-reliability channels cannot dominate the posterior.
 */
export function fuseBuilding(buildingId: string) {
  ensureWarehouse();
  const id = normalizeBuildingId(buildingId);
  const e = getEntity(id);
  if (!e) return null;

  const cal = calendarForEntity(e);
  const meter = accountMapFromWarehouse(id);
  const capital = searchCapitalForBuilding(e);
  const slips = detectSlips().filter((s) =>
    s.matchedTitles.some((t) =>
      tokenizeOverlap(t, `${e.name} ${e.historicalName}`),
    ),
  );

  const districtMedian = medianEui();
  const kidsSignal = Math.min(1, e.studentHours / 9528); // vs Latin max
  const equitySignal = Math.min(1, e.equityHours / Math.max(e.studentHours, 1));
  const promiseSignal = slips.some((s) => s.kind === "collapse")
    ? 0.95
    : capital.length
      ? 0.55
      : 0.2;
  const meterSignal =
    e.siteEui2023 != null
      ? Math.min(1, (e.siteEui2023 / districtMedian - 1) / 1.5)
      : 0.3;
  const calendarSignal = cal.score;

  const channels = [
    {
      lens: "kids" as const,
      signal: kidsSignal,
      reliability: 0.9, // public enrollment × BuildBPS
      sourceClass: "public" as const,
    },
    {
      lens: "equity" as const,
      signal: Math.min(1, ((e.lowIncomePct ?? 0) / 100) * (e.severity / 4)),
      reliability: 0.85,
      sourceClass: "derived" as const,
    },
    {
      lens: "promise" as const,
      signal: promiseSignal,
      reliability: 0.8,
      sourceClass: "public" as const,
    },
    {
      lens: "calendar" as const,
      signal: calendarSignal,
      reliability: 0.95,
      sourceClass: "adopted_pdf" as const,
    },
    {
      lens: "meter" as const,
      signal: Math.max(0, meterSignal),
      reliability: meter.confidence, // KEY: low confidence → muted
      sourceClass: "public" as const,
    },
  ];

  const weightSum = channels.reduce((s, c) => s + c.reliability, 0) || 1;
  const posterior =
    channels.reduce((s, c) => s + c.signal * c.reliability, 0) / weightSum;

  // Value of information: if meter reliability were 0.85, would posterior flip?
  const voChannels = channels.map((c) =>
    c.lens === "meter" ? { ...c, reliability: 0.85 } : c,
  );
  const voSum = voChannels.reduce((s, c) => s + c.reliability, 0) || 1;
  const posteriorIfMapped =
    voChannels.reduce((s, c) => s + c.signal * c.reliability, 0) / voSum;
  const voi =
    Math.abs(posteriorIfMapped - posterior) >= 0.08
      ? {
          worthResolvingAccountMap: true,
          delta: Math.round((posteriorIfMapped - posterior) * 1000) / 1000,
          note: "Resolving the account map would move fused need enough to matter — PFD map has VoI.",
        }
      : {
          worthResolvingAccountMap: false,
          delta: Math.round((posteriorIfMapped - posterior) * 1000) / 1000,
          note: "Account map clarification would not materially change fused need for this building.",
        };

  const fused = claim(
    "fuse.need",
    { posterior: Math.round(posterior * 1000) / 1000, channels, voi },
    [
      cite({
        sourceClass: "computed",
        rule: "posterior = Σ signal_i × reliability_i / Σ reliability_i; meter reliability = account-map confidence",
        excerpt: `${e.name} fused need=${(posterior * 100).toFixed(1)}%`,
        key: id,
      }),
    ],
    {
      confidence: Math.min(...channels.map((c) => c.reliability)),
      state: posterior >= 0.55 ? "gap" : posterior >= 0.35 ? "check" : "holds",
      note: "Fused need is for triage briefing — not a funding rank.",
    },
  );

  const posteriorRounded = Math.round(posterior * 1000) / 1000;
  const method =
    "Reliability-weighted evidence fusion (Bayesian-lite). Low-trust meter channels cannot dominate.";
  const layers = audiencesForFuse({
    buildingId: id,
    name: e.name,
    posterior: posteriorRounded,
    method,
    channels: channels.map((c) => ({
      lens: c.lens,
      signal: c.signal,
      reliability: c.reliability,
      sourceClass: c.sourceClass,
    })),
    voi,
    claimId: fused.claimId,
    meterTier: meter.tier,
  });

  return {
    buildingId: id,
    name: e.name,
    method,
    channels,
    posterior: posteriorRounded,
    voi,
    claim: fused,
    calendar: cal,
    meterTier: meter.tier,
    slips: slips.map((s) => ({
      id: s.id,
      kind: s.kind,
      claimId: s.claim.claimId,
    })),
    layers,
  };
}

function tokenizeOverlap(a: string, b: string): boolean {
  const ta = new Set(
    a
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 2),
  );
  const tb = b.toLowerCase();
  let hits = 0;
  for (const t of ta) if (tb.includes(t)) hits++;
  return hits >= 2;
}

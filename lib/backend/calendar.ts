/** Decision-calendar urgency — time is a first-class lens, not a footnote. */

export type DecisionEvent = {
  id: string;
  buildingIds: string[];
  label: string;
  date: string; // ISO date
  kind: "msba" | "committee" | "budget" | "closure";
  weight: number; // 0..1 importance of hitting the window
};

/** Hard-coded public windows for this Grokathon pack (America/New_York dates). */
export const DECISION_EVENTS: DecisionEvent[] = [
  {
    id: "msba-mel-king-2026-12",
    buildingIds: ["BPS-097", "BPS-125", "BPS-131"],
    label: "MSBA Core invite answer (Mel King / 90 Warren Ave)",
    date: "2026-12-31",
    kind: "msba",
    weight: 1,
  },
  {
    id: "closure-transition-2028-06",
    buildingIds: [], // district-wide transition, not a capital pin
    label: "Dec 2 closure transitions reported June 2028",
    date: "2028-06-30",
    kind: "closure",
    weight: 0.7,
  },
  {
    id: "fy28-unnamed-split",
    buildingIds: [],
    label: "FY28 filing — unnamed facilities line must name schools",
    date: "2027-07-01",
    kind: "budget",
    weight: 0.85,
  },
];

export function daysUntil(isoDate: string, asOf = new Date()): number {
  const t = Date.parse(isoDate + "T12:00:00-05:00");
  const ms = t - asOf.getTime();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

/**
 * Urgency in [0,1]: peaks as the window approaches, collapses after.
 * Half-life style: urgency = weight * exp(-|days|/horizon) with boost when days in (0,90].
 */
export function calendarUrgency(
  buildingId: string,
  asOf = new Date(),
): { score: number; events: { id: string; label: string; days: number; score: number }[] } {
  const related = DECISION_EVENTS.filter(
    (e) => e.buildingIds.length === 0 || e.buildingIds.includes(buildingId),
  );
  const events = related.map((e) => {
    const days = daysUntil(e.date, asOf);
    let score = 0;
    if (days < -30) score = 0;
    else if (days <= 0) score = e.weight * 0.4; // just passed — residual
    else if (days <= 90) score = e.weight * (0.7 + 0.3 * (1 - days / 90));
    else if (days <= 365) score = e.weight * (0.35 * Math.exp(-(days - 90) / 200));
    else score = e.weight * 0.1 * Math.exp(-(days - 365) / 400);
    return { id: e.id, label: e.label, days, score: Math.round(score * 1000) / 1000 };
  });
  const score = Math.min(1, events.reduce((s, e) => Math.max(s, e.score), 0));
  return { score, events };
}

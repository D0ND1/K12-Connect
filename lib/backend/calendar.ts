/** Decision-calendar urgency — time is a first-class lens across the district. */

export type DecisionEvent = {
  id: string;
  buildingIds: string[];
  /** Match against name/historical/neighborhood blob when buildingIds empty-ish */
  nameHints: string[];
  label: string;
  date: string; // ISO date
  kind: "msba" | "committee" | "budget" | "closure" | "construction" | "design";
  weight: number; // 0..1
};

/**
 * Public / adopted windows — district-wide, not one school.
 * America/New_York calendar dates.
 */
export const DECISION_EVENTS: DecisionEvent[] = [
  {
    id: "msba-mel-king-2026-12",
    buildingIds: ["BPS-097", "BPS-125", "BPS-131"],
    nameHints: ["mel king", "mckinley"],
    label: "MSBA Core invite answer — Mel King / 90 Warren Ave",
    date: "2026-12-31",
    kind: "msba",
    weight: 1,
  },
  {
    id: "madison-park-design-surge",
    buildingIds: [],
    nameHints: ["madison park"],
    label: "Madison Park design surge to $100M — keep scope public",
    date: "2027-06-30",
    kind: "design",
    weight: 0.9,
  },
  {
    id: "brighton-high-grow",
    buildingIds: [],
    nameHints: ["brighton high"],
    label: "Brighton High capital grow — confirm delivery years",
    date: "2027-09-30",
    kind: "construction",
    weight: 0.75,
  },
  {
    id: "blackstone-placeholder",
    buildingIds: ["BPS-079"],
    nameHints: ["blackstone"],
    label: "Blackstone $500k placeholder vs prior $20M renovation",
    date: "2027-07-01",
    kind: "budget",
    weight: 0.85,
  },
  {
    id: "west-roxbury-complex",
    buildingIds: [],
    nameHints: ["west roxbury education", "west roxbury"],
    label: "West Roxbury Education Complex collapse — name next path",
    date: "2027-07-01",
    kind: "budget",
    weight: 0.85,
  },
  {
    id: "shaw-taylor-study",
    buildingIds: [],
    nameHints: ["shaw school", "taylor school"],
    label: "Shaw & Taylor study/design collapse — publish remaining scope",
    date: "2027-07-01",
    kind: "design",
    weight: 0.8,
  },
  {
    id: "allston-elementary-design",
    buildingIds: [],
    nameHints: ["allston elementary"],
    label: "Allston Elementary Design collapse — FY28 naming",
    date: "2027-07-01",
    kind: "design",
    weight: 0.8,
  },
  {
    id: "ruth-batson",
    buildingIds: [],
    nameHints: ["ruth batson", "batson"],
    label: "Ruth Batson Academy capital collapse — next public step",
    date: "2027-07-01",
    kind: "budget",
    weight: 0.8,
  },
  {
    id: "closure-transition-2028-06",
    buildingIds: [],
    nameHints: ["charlestown high", "egleston", "east boston eec"],
    label: "Dec 2 closure transitions reported June 2028",
    date: "2028-06-30",
    kind: "closure",
    weight: 0.7,
  },
  {
    id: "fy28-unnamed-split",
    buildingIds: [],
    nameHints: [], // district-wide residual — applied lightly
    label: "FY28 filing — unnamed facilities line must name schools",
    date: "2027-07-01",
    kind: "budget",
    weight: 0.55,
  },
];

export function daysUntil(isoDate: string, asOf = new Date()): number {
  const t = Date.parse(isoDate + "T12:00:00-05:00");
  return Math.ceil((t - asOf.getTime()) / (1000 * 60 * 60 * 24));
}

function scoreEvent(
  e: DecisionEvent,
  days: number,
): number {
  if (days < -30) return 0;
  if (days <= 0) return e.weight * 0.4;
  if (days <= 90) return e.weight * (0.7 + 0.3 * (1 - days / 90));
  if (days <= 365) return e.weight * (0.35 * Math.exp(-(days - 90) / 200));
  return e.weight * 0.1 * Math.exp(-(days - 365) / 400);
}

function matchesBuilding(
  e: DecisionEvent,
  buildingId: string,
  nameBlob: string,
): boolean {
  if (e.buildingIds.includes(buildingId)) return true;
  if (e.nameHints.some((h) => nameBlob.includes(h))) return true;
  // District residual (FY28 unnamed) applies to everyone at reduced weight —
  // handled by caller with districtFallback flag
  return false;
}

export function calendarUrgency(
  buildingId: string,
  nameBlob = "",
  asOf = new Date(),
): { score: number; events: { id: string; label: string; days: number; score: number }[] } {
  const blob = nameBlob.toLowerCase();
  const related = DECISION_EVENTS.filter((e) => {
    if (e.id === "fy28-unnamed-split") return false; // applied as soft floor below
    return matchesBuilding(e, buildingId, blob);
  });

  const events = related.map((e) => {
    const days = daysUntil(e.date, asOf);
    const score = Math.round(scoreEvent(e, days) * 1000) / 1000;
    return { id: e.id, label: e.label, days, score };
  });

  // Soft district floor from FY28 unnamed split (everyone shares residual pressure)
  const fy28 = DECISION_EVENTS.find((e) => e.id === "fy28-unnamed-split")!;
  const fy28Days = daysUntil(fy28.date, asOf);
  const fy28Score = Math.round(scoreEvent(fy28, fy28Days) * 0.45 * 1000) / 1000;
  events.push({
    id: fy28.id,
    label: fy28.label,
    days: fy28Days,
    score: fy28Score,
  });

  const score = Math.min(1, events.reduce((s, e) => Math.max(s, e.score), 0));
  return { score, events: events.sort((a, b) => b.score - a.score) };
}

export function calendarForEntity(entity: {
  id: string;
  name: string;
  historicalName?: string;
  neighborhood?: string | null;
}) {
  const blob = `${entity.name} ${entity.historicalName || ""} ${entity.neighborhood || ""}`;
  return calendarUrgency(entity.id, blob);
}

import {
  getEntity,
  listEntities,
  normalizeBuildingId,
  type BuildingEntity,
} from "@/lib/backend/entities";
import { calendarForEntity } from "@/lib/backend/calendar";

export type Axis = {
  hours: number; // student-hours normalized 0..1
  equity: number; // equity-hours normalized 0..1
  calendar: number; // decision-window urgency 0..1
};

export type ParetoPoint = {
  id: string;
  name: string;
  students2026: number;
  lowIncomePct: number | null;
  studentHours: number;
  equityHours: number;
  axes: Axis;
  dominatedBy: string[];
  onFrontier: boolean;
};

function norm(values: number[]): number[] {
  const max = Math.max(...values, 1e-9);
  return values.map((v) => v / max);
}

function aliasCluster(e: BuildingEntity): string {
  const blob = `${e.name} ${e.historicalName} ${e.aliases.join(" ")}`.toLowerCase();
  if (/melvin|mel king|mckinley/.test(blob)) return "mel-king";
  return e.id;
}

/**
 * Working set for Pareto: not hours-top alone (that erases Mel King).
 * Union of hours leaders, equity leaders, and calendar-hot campuses.
 * Alias clusters (McKinley→Mel King) keep one lead campus so the frontier
 * does not triple-count the same school.
 */
function workingSet(forceIds: string[] = []): BuildingEntity[] {
  const all = listEntities().filter((e) => e.students2026 > 0);
  const byHours = [...all].sort((a, b) => b.studentHours - a.studentHours);
  const byEquity = [...all].sort((a, b) => b.equityHours - a.equityHours);
  const raw = new Map<string, BuildingEntity>();
  for (const e of byHours.slice(0, 50)) raw.set(e.id, e);
  for (const e of byEquity.slice(0, 40)) raw.set(e.id, e);
  for (const e of all) {
    if (calendarForEntity(e).score >= 0.35) raw.set(e.id, e);
  }
  for (const id of forceIds) {
    const e = getEntity(id);
    if (e && e.students2026 > 0) raw.set(e.id, e);
  }

  const byCluster = new Map<string, BuildingEntity>();
  for (const e of raw.values()) {
    const key = aliasCluster(e);
    const prev = byCluster.get(key);
    if (!prev || e.studentHours > prev.studentHours) byCluster.set(key, e);
  }
  // If forceIds asked for a specific Mel King campus, prefer that id.
  for (const id of forceIds) {
    const e = getEntity(id);
    if (!e) continue;
    const key = aliasCluster(e);
    if (key !== e.id) byCluster.set(key, e);
  }
  return [...byCluster.values()];
}

/**
 * Pareto non-domination on (hours ↑, equity ↑, calendar ↑).
 * Research: multi-objective school infrastructure frameworks treat these as
 * separate objectives — the frontier is a shortlist, not a single ranking.
 */
export function paretoFrontier(forceIds: string[] = []): {
  points: ParetoPoint[];
  frontier: ParetoPoint[];
  method: string;
  workingSetSize: number;
} {
  const entities = workingSet(forceIds);

  const hoursN = norm(entities.map((e) => e.studentHours));
  const equityN = norm(entities.map((e) => e.equityHours));
  const calN = entities.map((e) => calendarForEntity(e).score);

  const points: ParetoPoint[] = entities.map((e, i) => ({
    id: e.id,
    name: e.name,
    students2026: e.students2026,
    lowIncomePct: e.lowIncomePct,
    studentHours: e.studentHours,
    equityHours: e.equityHours,
    axes: {
      hours: Math.round(hoursN[i] * 1000) / 1000,
      equity: Math.round(equityN[i] * 1000) / 1000,
      calendar: Math.round(calN[i] * 1000) / 1000,
    },
    dominatedBy: [],
    onFrontier: true,
  }));

  for (let i = 0; i < points.length; i++) {
    for (let j = 0; j < points.length; j++) {
      if (i === j) continue;
      const a = points[i].axes;
      const b = points[j].axes;
      const weakly =
        b.hours >= a.hours && b.equity >= a.equity && b.calendar >= a.calendar;
      const strictly =
        b.hours > a.hours || b.equity > a.equity || b.calendar > a.calendar;
      if (weakly && strictly) {
        points[i].dominatedBy.push(points[j].id);
        points[i].onFrontier = false;
      }
    }
  }

  const frontier = points.filter((p) => p.onFrontier);
  return {
    method:
      "3-objective Pareto on normalized (student-hours, equity-hours, calendar-urgency). Working set = hours∪equity∪calendar-hot — not hours-top alone. Frontier = non-dominated shortlist.",
    points,
    frontier,
    workingSetSize: entities.length,
  };
}

export function explainPareto(id: string) {
  const nid = normalizeBuildingId(id);
  const { points, frontier, method, workingSetSize } = paretoFrontier([nid]);
  const me = points.find((p) => p.id === nid);
  if (!me) return null;
  const insight = me.onFrontier
    ? `${me.name} is on the Pareto frontier — no other school in the working set beats it on hours, equity, and calendar at once. Hours-alone would still bury it; the calendar axis is why it survives.`
    : `${me.name} is dominated on the joint (hours, equity, calendar) space by ${me.dominatedBy.length} school(s). A single-axis ranker may still surface it for the wrong reason.`;
  const layers = {
    principle: "layer_presentation_not_truth" as const,
    claimId: null as string | null,
    audiences: {
      plain: {
        headline: me.onFrontier
          ? `${me.name} is not clearly beaten on every measure at once`
          : `${me.name} is beaten on the combined measures by other schools`,
        inShort: me.onFrontier
          ? "Looking at kids, fairness, and timing together — this school stays in the conversation."
          : "On the combined view, other schools cover this one — a single-score list might still show it for the wrong reason.",
        whyItMatters: [
          insight,
          `Axes used: student-hours, equity-hours, calendar urgency (working set ${workingSetSize}).`,
        ],
        whatItIsNot: "Not a ranking of who gets funded. An anti-ranker check against single-axis sorts.",
        nextStep: "Open the building explain pack and the district desk — do not collapse to one score.",
      },
      desk: {
        ask: me.onFrontier
          ? "Keep this campus visible when hours-only sorts bury it."
          : "If a single-axis list surfaces this campus, ask which axis and why.",
        who: "Anti-ranker / desk brief authors",
        window: "Whenever someone proposes a top-N by one metric",
        drivers: [
          `hours=${me.axes.hours.toFixed(3)}`,
          `equity=${me.axes.equity.toFixed(3)}`,
          `calendar=${me.axes.calendar.toFixed(3)}`,
          `onFrontier=${me.onFrontier}`,
        ],
        holds: [],
        evidenceHints: [
          `GET /api/pareto?buildingId=${nid}`,
          `GET /api/explain?buildingId=${nid}`,
          "GET /api/glossary?term=Pareto",
        ],
      },
      technical: {
        method,
        metrics: {
          workingSetSize,
          onFrontier: me.onFrontier ? 1 : 0,
          dominatedBy: me.dominatedBy.length,
          studentHours: me.studentHours,
          equityHours: me.equityHours,
        },
        sourceClasses: ["derived", "computed", "adopted_pdf (calendar)"],
        limits: [
          "Frontier membership is relative to the working set, not absolute virtue.",
          "Forced ID inclusion can expand the comparison set for one-campus explain.",
        ],
        reconstruct: `pareto ${nid} · frontier=${me.onFrontier}`,
      },
    },
    whatWouldChange: [
      "Changing calendar scores or enrollment can move frontier membership.",
      "Expanding the working set can dominate a previously undominated point.",
    ],
    missing: [],
  };
  return {
    method,
    workingSetSize,
    point: me,
    onFrontier: me.onFrontier,
    dominatedBy: me.dominatedBy
      .map((d) => points.find((p) => p.id === d))
      .filter(Boolean),
    frontierPeers: frontier.filter((p) => p.id !== nid).slice(0, 8),
    insight,
    layers,
  };
}

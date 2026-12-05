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
  return {
    method,
    workingSetSize,
    point: me,
    onFrontier: me.onFrontier,
    dominatedBy: me.dominatedBy
      .map((d) => points.find((p) => p.id === d))
      .filter(Boolean),
    frontierPeers: frontier.filter((p) => p.id !== id).slice(0, 8),
    insight: me.onFrontier
      ? `${me.name} is on the Pareto frontier — no other school in the working set beats it on hours, equity, and calendar at once. Hours-alone would still bury it; the calendar axis is why it survives.`
      : `${me.name} is dominated on the joint (hours, equity, calendar) space by ${me.dominatedBy.length} school(s). A single-axis ranker may still surface it for the wrong reason.`,
  };
}

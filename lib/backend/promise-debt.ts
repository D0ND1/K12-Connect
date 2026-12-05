import { listEntities, type BuildingEntity } from "@/lib/backend/entities";
import { calendarForEntity } from "@/lib/backend/calendar";
import { detectSlips } from "@/lib/backend/capital-slip";
import { cite, claim } from "@/lib/backend/evidence";

const UNNAMED = 664_650_000;

type Cluster = {
  key: string;
  name: string;
  members: BuildingEntity[];
  students2026: number;
  lowIncomePct: number | null;
  severity: number;
  studentHours: number;
  equityHours: number;
  leadId: string;
};

function clusterKey(e: BuildingEntity): string {
  const blob = `${e.name} ${e.historicalName} ${e.aliases.join(" ")}`.toLowerCase();
  if (/melvin|mel king|mckinley/.test(blob)) return "cluster:mel-king";
  return `solo:${e.id}`;
}

function clusterEntities(): Cluster[] {
  const map = new Map<string, BuildingEntity[]>();
  for (const e of listEntities().filter((x) => x.students2026 > 0)) {
    const k = clusterKey(e);
    const arr = map.get(k) || [];
    arr.push(e);
    map.set(k, arr);
  }
  return [...map.entries()].map(([key, members]) => {
    const lead = [...members].sort((a, b) => b.studentHours - a.studentHours)[0];
    const students2026 = members.reduce((s, m) => s + m.students2026, 0);
    const studentHours = members.reduce((s, m) => s + m.studentHours, 0);
    const equityHours = members.reduce((s, m) => s + m.equityHours, 0);
    const severity = Math.max(...members.map((m) => m.severity));
    const withLi = members.filter((m) => m.lowIncomePct != null);
    const lowIncomePct = withLi.length
      ? Math.round(
          (withLi.reduce((s, m) => s + (m.lowIncomePct as number), 0) /
            withLi.length) *
            10,
        ) / 10
      : null;
    return {
      key,
      name: lead.name,
      members,
      students2026,
      lowIncomePct,
      severity,
      studentHours,
      equityHours,
      leadId: lead.id,
    };
  });
}

/**
 * Soft-assign the unnamed facilities line as "promise debt" —
 * probability mass over candidate school clusters, NOT a funding award.
 *
 * Inspired by portfolio / multi-criteria frameworks: allocate attention
 * (not cash) under uncertainty until the mayor names the split.
 * Mel King campuses collapse to one cluster so mass isn't triple-counted.
 */
export function allocatePromiseDebt(topN = 25) {
  const slips = detectSlips();
  const collapses = new Set(
    slips
      .filter((s) => s.kind === "collapse")
      .flatMap((s) => s.matchedTitles.map((t) => t.toLowerCase())),
  );

  const candidates = clusterEntities()
    .map((c) => {
      const cal = Math.max(
        ...c.members.map((m) => calendarForEntity(m).score),
        0,
      );
      const li = (c.lowIncomePct ?? 40) / 100;
      const need =
        c.severity *
        (0.4 + 0.6 * li) *
        (0.25 + 0.75 * cal) *
        Math.log1p(c.students2026);
      const collapseBoost = [...collapses].some((t) =>
        `${c.name} ${c.members.map((m) => m.historicalName).join(" ")}`
          .toLowerCase()
          .includes(t.split(/\s+/).slice(0, 2).join(" ")),
      )
        ? 1.35
        : 1;
      return { c, need: need * collapseBoost, cal };
    })
    .sort((a, b) => b.need - a.need)
    .slice(0, topN);

  // Higher temperature → portfolio spread. Mel King should lead, not monopolize.
  const maxNeed = Math.max(...candidates.map((x) => x.need), 1e-9);
  const temp = Math.max(maxNeed / 2.2, 1);
  const exps = candidates.map((x) => Math.exp((x.need - maxNeed) / temp));
  const sum = exps.reduce((a, b) => a + b, 0) || 1;

  const allocations = candidates.map((x, i) => {
    const mass = exps[i] / sum;
    return {
      id: x.c.leadId,
      clusterKey: x.c.key,
      campusIds: x.c.members.map((m) => m.id),
      name: x.c.name,
      students2026: x.c.students2026,
      lowIncomePct: x.c.lowIncomePct,
      severity: x.c.severity,
      studentHours: x.c.studentHours,
      calendarUrgency: x.cal,
      attentionMass: Math.round(mass * 10000) / 10000,
      notionalShare: Math.round(mass * UNNAMED),
      disclaimer:
        "Notional attention share of unnamed promise debt — not an appropriation.",
    };
  });

  const melMass = allocations
    .filter((a) => a.clusterKey === "cluster:mel-king")
    .reduce((s, a) => s + a.attentionMass, 0);

  const claimObj = claim(
    "promise.debt_allocation",
    {
      unnamed: UNNAMED,
      melAttentionMass: melMass,
      top: allocations.slice(0, 5),
    },
    [
      cite({
        sourceClass: "computed",
        rule: "softmax(severity × equity × calendar × log(students)) over campus clusters; Mel King campuses collapsed; collapse titles boosted",
        excerpt: `Unnamed $${UNNAMED.toLocaleString("en-US")} soft-allocated; Mel King cluster mass=${(melMass * 100).toFixed(1)}%`,
      }),
      cite({
        sourceClass: "adopted_pdf",
        excerpt:
          "$664,650,000 Implementation of Long-Term Facilities Plan at Several Schools",
      }),
    ],
    {
      confidence: 0.55,
      state: "gap",
      note: "Attention mass under uncertainty until the split is named. Do not treat notionalShare as budget.",
    },
  );

  return {
    method:
      "Promise-debt soft allocation (softmax need) over campus clusters for the unnamed $664.65M line — portfolio attention, not a ranker award.",
    unnamedTotal: UNNAMED,
    claim: claimObj,
    melKingClusterAttentionMass: melMass,
    allocations,
  };
}

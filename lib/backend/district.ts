import { listEntities, type BuildingEntity } from "@/lib/backend/entities";
import { detectSlips, type CapitalSlip } from "@/lib/backend/capital-slip";
import { calendarForEntity } from "@/lib/backend/calendar";
import { paretoFrontier } from "@/lib/backend/pareto";
import { allocatePromiseDebt } from "@/lib/backend/promise-debt";
import { fuseBuilding } from "@/lib/backend/fuse";
import {
  accountMapFromWarehouse,
  ensureWarehouse,
  meterHoldMapsFromWarehouse,
  studentHoursFromWarehouse,
} from "@/lib/backend/warehouse";
import { pulseFromWarehouse, type BuildingPulse } from "@/lib/backend/ops-layer";

export type DeskLane =
  | "frontier"
  | "collapse"
  | "grow"
  | "debt"
  | "meter_hold"
  | "transition"
  | "finished";

export type DeskItem = {
  id: string;
  lane: DeskLane;
  priority: number; // higher = more urgent for the desk queue
  title: string;
  subtitle: string;
  neighborhood: string | null;
  buildingId: string | null;
  students: number;
  studentHours: number;
  lowIncomePct: number | null;
  moneyFrom: number | null;
  moneyTo: number | null;
  deltaPct: number | null;
  calendarScore: number;
  fusedNeed: number | null;
  ask: string;
  who: string;
  window: string;
  lenses: {
    promise: "gap" | "check" | "holds";
    kids: "gap" | "check" | "holds";
    meter: "gap" | "check" | "holds";
  };
  claimIds: string[];
  sources: { label: string; detail: string; href?: string }[];
  /** Schema v4 pulse annotations when a building is attached. */
  pulse?: Pick<
    BuildingPulse,
    | "enrollmentDirection"
    | "enrollmentPctChange"
    | "euiDirection"
    | "deficientSystems"
    | "msbaLinks"
  > | null;
};

function money(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(n >= 10_000_000 ? 1 : 2)}M`;
  if (n >= 1000) return `$${Math.round(n / 1000)}k`;
  return `$${n.toLocaleString("en-US")}`;
}

function findBuildingsForSlip(slip: CapitalSlip): BuildingEntity[] {
  const title = slip.title.toLowerCase();
  const tokens = title
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(
      (t) =>
        t.length > 2 &&
        ![
          "school",
          "schools",
          "academy",
          "design",
          "renovation",
          "study",
          "repairs",
          "various",
          "building",
          "envelope",
          "improvements",
          "complex",
          "education",
          "elementary",
          "high",
          "and",
          "the",
          "at",
          "for",
        ].includes(t),
    );
  if (!tokens.length) return [];
  return listEntities()
    .map((e) => {
      const blob = `${e.name} ${e.historicalName} ${e.neighborhood || ""}`.toLowerCase();
      let hits = 0;
      for (const t of tokens) if (blob.includes(t)) hits++;
      return { e, hits };
    })
    .filter((x) => x.hits >= Math.min(2, tokens.length) || (tokens.length === 1 && x.hits >= 1))
    .sort((a, b) => b.hits - a.hits || b.e.studentHours - a.e.studentHours)
    .slice(0, 4)
    .map((x) => x.e);
}

function neighborhoodBoard() {
  const map = new Map<
    string,
    {
      neighborhood: string;
      buildings: number;
      students: number;
      studentHours: number;
      equityHours: number;
      severitySum: number;
      highSeverity: number;
      collapses: number;
      avgLowIncome: number;
      liCount: number;
    }
  >();
  for (const e of listEntities().filter((x) => x.students2026 > 0)) {
    const n = e.neighborhood || "Unknown";
    const row = map.get(n) || {
      neighborhood: n,
      buildings: 0,
      students: 0,
      studentHours: 0,
      equityHours: 0,
      severitySum: 0,
      highSeverity: 0,
      collapses: 0,
      avgLowIncome: 0,
      liCount: 0,
    };
    row.buildings += 1;
    row.students += e.students2026;
    row.studentHours += e.studentHours;
    row.equityHours += e.equityHours;
    row.severitySum += e.severity;
    if (e.severity >= 3) row.highSeverity += 1;
    if (e.lowIncomePct != null) {
      row.avgLowIncome += e.lowIncomePct;
      row.liCount += 1;
    }
    map.set(n, row);
  }

  const slips = detectSlips().filter((s) => s.kind === "collapse");
  for (const s of slips) {
    for (const e of findBuildingsForSlip(s)) {
      const n = e.neighborhood || "Unknown";
      const row = map.get(n);
      if (row) row.collapses += 1;
    }
  }

  return [...map.values()]
    .map((r) => ({
      neighborhood: r.neighborhood,
      buildings: r.buildings,
      students: r.students,
      studentHours: r.studentHours,
      equityHours: r.equityHours,
      avgSeverity: Math.round((r.severitySum / Math.max(r.buildings, 1)) * 100) / 100,
      highSeverityBuildings: r.highSeverity,
      collapseSignals: r.collapses,
      avgLowIncomePct:
        r.liCount > 0
          ? Math.round((r.avgLowIncome / r.liCount) * 10) / 10
          : null,
      pressure:
        Math.round(
          (r.studentHours / 1000) *
            (0.5 + (r.liCount ? r.avgLowIncome / r.liCount / 100 : 0.5)) *
            (1 + r.collapses * 0.35) *
            10,
        ) / 10,
    }))
    .sort((a, b) => b.pressure - a.pressure);
}

/**
 * District action desk — multi-lane queue. Mel King is one collapse/frontier
 * item among many; the product is the desk, not a single school.
 */
let deskCache: ReturnType<typeof computeDistrictDesk> | null = null;
let deskCacheAt = 0;

export function invalidateDistrictDesk(): void {
  deskCache = null;
  deskCacheAt = 0;
}

export function buildDistrictDesk() {
  const now = Date.now();
  if (deskCache && now - deskCacheAt < 60_000) return deskCache;
  deskCache = computeDistrictDesk();
  deskCacheAt = now;
  return deskCache;
}

function computeDistrictDesk(): {
  method: string;
  generatedAt: string;
  lanes: Record<DeskLane, DeskItem[]>;
  queue: DeskItem[];
  neighborhoods: ReturnType<typeof neighborhoodBoard>;
  stats: {
    buildings: number;
    students: number;
    collapses: number;
    grows: number;
    vanished: number;
    meterHolds: number;
    frontierSize: number;
    unnamedTotal: number;
  };
} {
  ensureWarehouse();
  const entities = listEntities().filter((e) => e.students2026 > 0);
  const slips = detectSlips();
  const { frontier } = paretoFrontier();
  const debt = allocatePromiseDebt(20);
  // Shared-meter HOLDs only (utility_accounts > 1). Empty matches are gaps, not HOLDs.
  const meterHolds = meterHoldMapsFromWarehouse(40);
  const lanes: Record<DeskLane, DeskItem[]> = {
    frontier: [],
    collapse: [],
    grow: [],
    debt: [],
    meter_hold: [],
    transition: [],
    finished: [],
  };

  // --- Frontier schools (Pareto shortlist) ---
  for (const p of frontier) {
    const e = entities.find((x) => x.id === p.id);
    if (!e) continue;
    const cal = calendarForEntity(e);
    const fused = fuseBuilding(e.id);
    lanes.frontier.push({
      id: `frontier-${e.id}`,
      lane: "frontier",
      priority: 80 + cal.score * 20 + (fused?.posterior ?? 0) * 10,
      title: e.name,
      subtitle: `Pareto shortlist — hours ${p.axes.hours}, equity ${p.axes.equity}, calendar ${p.axes.calendar}`,
      neighborhood: e.neighborhood,
      buildingId: e.id,
      students: e.students2026,
      studentHours: e.studentHours,
      lowIncomePct: e.lowIncomePct,
      moneyFrom: null,
      moneyTo: null,
      deltaPct: null,
      calendarScore: cal.score,
      fusedNeed: fused?.posterior ?? null,
      ask: `Keep ${e.name} on the non-dominated shortlist — do not erase it with a single-axis sort.`,
      who: "BPS Capital Planning + Public Facilities",
      window: cal.events[0]?.label || "Working capital / ARP shortlists",
      lenses: {
        promise: "check",
        kids: e.severity >= 3 ? "gap" : "check",
        meter: "check",
      },
      claimIds: fused?.claim.claimId ? [fused.claim.claimId] : [],
      sources: [
        { label: "Pareto", detail: `GET /api/pareto?buildingId=${e.id}` },
        { label: "Fuse", detail: `GET /api/fuse?buildingId=${e.id}` },
      ],
    });
  }

  // --- Capital collapses (named school projects) ---
  const collapseSeen = new Set<string>();
  for (const s of slips.filter((x) => x.kind === "collapse")) {
    if (collapseSeen.has(s.title.toLowerCase())) continue;
    collapseSeen.add(s.title.toLowerCase());
    const matches = findBuildingsForSlip(s);
    const lead = matches[0] || null;
    const cal = lead
      ? calendarForEntity(lead)
      : { score: 0.4, events: [] as { label: string }[] };
    const fused = lead ? fuseBuilding(lead.id) : null;
    const students = matches.reduce((n, m) => n + m.students2026, 0) || lead?.students2026 || 0;
    const hours = matches.reduce((n, m) => n + m.studentHours, 0) || lead?.studentHours || 0;
    lanes.collapse.push({
      id: `collapse-${s.id}`,
      lane: "collapse",
      priority: 90 + Math.min(10, Math.abs(s.deltaPct || 0) / 10) + cal.score * 15,
      title: s.title,
      subtitle: `${s.fromYear} ${money(s.fromBudget || 0)} → ${s.toYear} ${money(s.toBudget || 0)} (${s.deltaPct}%)`,
      neighborhood: lead?.neighborhood || null,
      buildingId: lead?.id || null,
      students,
      studentHours: hours,
      lowIncomePct: lead?.lowIncomePct ?? null,
      moneyFrom: s.fromBudget ?? null,
      moneyTo: s.toBudget ?? null,
      deltaPct: s.deltaPct ?? null,
      calendarScore: cal.score,
      fusedNeed: fused?.posterior ?? null,
      ask: `Publish whether ${s.title} is finished, deferred, replaced by MSBA/Core/ARP, or absorbed into the unnamed facilities line.`,
      who: "Capital Planning · Budget office",
      window: cal.events[0]?.label || "FY28 capital drafting",
      lenses: {
        promise: "gap",
        kids: students > 0 ? "gap" : "check",
        meter: "check",
      },
      claimIds: [s.claim.claimId],
      sources: [
        { label: "Slip claim", detail: `claimId=${s.claim.claimId}` },
        {
          label: "Matched campuses",
          detail: matches.map((m) => `${m.id} ${m.name}`).join("; ") || "title-only",
        },
      ],
    });
  }

  // --- Material grows (named delivery risk) ---
  const growSeen = new Set<string>();
  for (const s of slips
    .filter((x) => x.kind === "grow" && (x.toBudget || 0) >= 5_000_000)
    .sort((a, b) => (b.toBudget || 0) - (a.toBudget || 0))) {
    const key = s.title.toLowerCase();
    if (growSeen.has(key)) continue;
    growSeen.add(key);
    const matches = findBuildingsForSlip(s);
    const lead = matches[0] || null;
    const cal = lead ? calendarForEntity(lead) : { score: 0.35, events: [] as { label: string }[] };
    lanes.grow.push({
      id: `grow-${s.id}`,
      lane: "grow",
      priority: 70 + Math.min(20, (s.toBudget || 0) / 10_000_000) + cal.score * 10,
      title: s.title,
      subtitle: `${s.fromYear} ${money(s.fromBudget || 0)} → ${s.toYear} ${money(s.toBudget || 0)} (+${s.deltaPct}%)`,
      neighborhood: lead?.neighborhood || null,
      buildingId: lead?.id || null,
      students: matches.reduce((n, m) => n + m.students2026, 0),
      studentHours: matches.reduce((n, m) => n + m.studentHours, 0),
      lowIncomePct: lead?.lowIncomePct ?? null,
      moneyFrom: s.fromBudget ?? null,
      moneyTo: s.toBudget ?? null,
      deltaPct: s.deltaPct ?? null,
      calendarScore: cal.score,
      fusedNeed: null,
      ask: `Confirm delivery years, scope, and which students sit inside ${s.title} before the next loan order.`,
      who: "Capital Planning · Public Facilities",
      window: cal.events[0]?.label || "Active capital delivery",
      lenses: { promise: "check", kids: "check", meter: "holds" },
      claimIds: [s.claim.claimId],
      sources: [{ label: "Grow slip", detail: `claimId=${s.claim.claimId}` }],
    });
  }

  // --- Promise-debt attention (unnamed $664.65M portfolio) ---
  for (const a of debt.allocations.slice(0, 12)) {
    const e = entities.find((x) => x.id === a.id);
    if (!e) continue;
    lanes.debt.push({
      id: `debt-${a.id}`,
      lane: "debt",
      priority: 60 + a.attentionMass * 100 + a.calendarUrgency * 20,
      title: a.name,
      subtitle: `${(a.attentionMass * 100).toFixed(1)}% attention · notional ${money(a.notionalShare)} of unnamed line`,
      neighborhood: e.neighborhood,
      buildingId: e.id,
      students: a.students2026,
      studentHours: a.studentHours,
      lowIncomePct: a.lowIncomePct,
      moneyFrom: null,
      moneyTo: a.notionalShare,
      deltaPct: null,
      calendarScore: a.calendarUrgency,
      fusedNeed: fuseBuilding(e.id)?.posterior ?? null,
      ask: `If the mayor names the $664.65M split, say whether ${a.name} is in or out — and which year.`,
      who: "Mayor / budget office → Council loan orders",
      window: "FY28–31 unnamed facilities naming",
      lenses: { promise: "gap", kids: "gap", meter: "check" },
      claimIds: [debt.claim.claimId],
      sources: [
        { label: "Promise debt", detail: `GET /api/debt · cluster ${a.clusterKey}` },
      ],
    });
  }

  // --- Meter holds (account-map contamination) ---
  for (const m of meterHolds.slice(0, 10)) {
    lanes.meter_hold.push({
      id: `meter-${m.id}`,
      lane: "meter_hold",
      priority: 50 + m.utilityAccounts,
      title: m.name,
      subtitle: `HOLD · gas=${m.gasAccounts} utility=${m.utilityAccounts} tier=${m.tier} conf=${m.confidence}`,
      neighborhood: entities.find((e) => e.id === m.id)?.neighborhood || null,
      buildingId: m.id,
      students: entities.find((e) => e.id === m.id)?.students2026 || 0,
      studentHours: entities.find((e) => e.id === m.id)?.studentHours || 0,
      lowIncomePct: entities.find((e) => e.id === m.id)?.lowIncomePct ?? null,
      moneyFrom: null,
      moneyTo: null,
      deltaPct: null,
      calendarScore: calendarForEntity(entities.find((e) => e.id === m.id) || { id: m.id, name: m.name }).score,
      fusedNeed: null,
      ask: `Do not lead ARP/heat-pump targeting with ${m.name} until PFD confirms the account→building map.`,
      who: "Public Facilities Department — account maps",
      window: "Before any EUI-led shortlist",
      lenses: { promise: "check", kids: "check", meter: "holds" },
      claimIds: [],
      sources: [
        { label: "Meter API", detail: `GET /api/meter?buildingId=${m.id}` },
        { label: "Warning", detail: m.warning || "multi-account" },
      ],
    });
  }

  // --- Transition seats (closures) ---
  const transitions = [
    {
      id: "charlestown-high",
      title: "Charlestown High — closure transition",
      students: 400,
      neighborhood: "Charlestown",
    },
    {
      id: "egleston",
      title: "Greater Egleston — closure transition",
      students: 250,
      neighborhood: "Roxbury",
    },
    {
      id: "east-boston-eec",
      title: "East Boston EEC — closure transition",
      students: 188,
      neighborhood: "East Boston",
    },
  ];
  for (const t of transitions) {
    lanes.transition.push({
      id: `transition-${t.id}`,
      lane: "transition",
      priority: 75,
      title: t.title,
      subtitle: "School Committee voted Dec 2, 2026 · reported June 2028",
      neighborhood: t.neighborhood,
      buildingId: null,
      students: t.students,
      studentHours: t.students,
      lowIncomePct: null,
      moneyFrom: null,
      moneyTo: null,
      deltaPct: null,
      calendarScore: 0.55,
      fusedNeed: null,
      ask: "Publish receiving schools and keep renovation queues off these buildings.",
      who: "Mary Skipper (transition) · School Committee",
      window: "Closures reported June 2028",
      lenses: { promise: "holds", kids: "gap", meter: "holds" },
      claimIds: [],
      sources: [
        {
          label: "Coverage",
          detail: "Dec 2, 2026 School Committee vote",
          href: "https://www.boston25news.com/news/local/boston-school-committee-votes-close-3-schools-despite-heated-opposition-families-teachers/45XNJARJYZD77EZRTFNDPGK6UA/",
        },
      ],
    });
  }

  // --- Finished ≠ cut (vanished large completed) ---
  for (const s of slips
    .filter((x) => x.kind === "vanished" && (x.fromBudget || 0) >= 10_000_000)
    .slice(0, 8)) {
    lanes.finished.push({
      id: `finished-${s.id}`,
      lane: "finished",
      priority: 20,
      title: s.title,
      subtitle: `Left ${s.fromYear} map at ${money(s.fromBudget || 0)} — treat as completion/false-alarm filter`,
      neighborhood: null,
      buildingId: null,
      students: 0,
      studentHours: 0,
      lowIncomePct: null,
      moneyFrom: s.fromBudget ?? null,
      moneyTo: 0,
      deltaPct: -100,
      calendarScore: 0,
      fusedNeed: null,
      ask: `Mark ${s.title} finished/opened so the next pass does not reopen it as a cut.`,
      who: "Capital Planning",
      window: "Already open / complete",
      lenses: { promise: "holds", kids: "holds", meter: "holds" },
      claimIds: [s.claim.claimId],
      sources: [{ label: "Vanished slip", detail: `claimId=${s.claim.claimId}` }],
    });
  }

  // Annotate attached buildings with schema-v4 pulse (enrollment/EUI/MSBA/systems).
  for (const lane of Object.values(lanes)) {
    for (const item of lane) {
      if (!item.buildingId) {
        item.pulse = null;
        continue;
      }
      const p = pulseFromWarehouse(item.buildingId);
      item.pulse = p
        ? {
            enrollmentDirection: p.enrollmentDirection,
            enrollmentPctChange: p.enrollmentPctChange,
            euiDirection: p.euiDirection,
            deficientSystems: p.deficientSystems,
            msbaLinks: p.msbaLinks,
          }
        : null;
      if (p?.enrollmentDirection === "falling" && (p.enrollmentPctChange ?? 0) < -25) {
        item.priority += 4;
        item.sources.push({
          label: "Enrollment trend",
          detail: `${p.enrollmentDirection} ${p.enrollmentPctChange}% · GET /api/explain?buildingId=${item.buildingId}`,
        });
      }
    }
  }

  const queue = Object.values(lanes)
    .flat()
    .sort((a, b) => b.priority - a.priority);

  return {
    method:
      "District desk = multi-lane queue (Pareto frontier, capital collapses, grows, promise-debt, meter HOLDs, closure transitions, finished≠cut). Pulse annotations from PUBLIC trends (schema v4).",
    generatedAt: new Date().toISOString(),
    lanes,
    queue,
    neighborhoods: neighborhoodBoard(),
    stats: {
      buildings: entities.length,
      students: entities.reduce((s, e) => s + e.students2026, 0),
      collapses: lanes.collapse.length,
      grows: lanes.grow.length,
      vanished: slips.filter((s) => s.kind === "vanished").length,
      meterHolds: lanes.meter_hold.length,
      frontierSize: lanes.frontier.length,
      unnamedTotal: 664_650_000,
    },
  };
}

export function deskBriefsFromLanes() {
  const desk = buildDistrictDesk();
  return desk;
}

export function topHoursBoard(limit = 12) {
  return studentHoursFromWarehouse(limit);
}

export function accountMapProbe(buildingId: string) {
  return accountMapFromWarehouse(buildingId);
}

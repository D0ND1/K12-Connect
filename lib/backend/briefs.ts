import {
  districtStudents,
  listEntities,
  medianEui,
} from "@/lib/backend/entities";
import { detectSlips } from "@/lib/backend/capital-slip";
import { ensureWarehouse } from "@/lib/backend/warehouse";
import { runCounterfactualAudit } from "@/lib/backend/counterfactual";
import { allocatePromiseDebt } from "@/lib/backend/promise-debt";
import { buildDistrictDesk, type DeskItem } from "@/lib/backend/district";
import { paretoFrontier } from "@/lib/backend/pareto";

export type LensState = "gap" | "check" | "holds";
export type Lens = { state: LensState; title: string; body: string };

export type Brief = {
  id: string;
  kind: "building" | "district" | "trap" | "lane";
  pin?: boolean;
  lane?: string;
  title: string;
  kicker: string;
  summary: string;
  ask: string;
  window: string;
  students: number;
  studentHours: number;
  lowIncomePct: number | null;
  who: string;
  whoDetail: string;
  promise: Lens;
  kids: Lens;
  meter: Lens;
  sources: { label: string; href?: string; detail: string }[];
  computedFrom: string[];
  claimIds?: string[];
};

function money(n: number): string {
  if (n >= 1_000_000)
    return `$${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 2)}M`;
  if (n >= 1000) return `$${Math.round(n / 1000)}k`;
  return `$${n.toLocaleString("en-US")}`;
}

export function productMeta(desk = buildDistrictDesk()) {
  const meta = ensureWarehouse();
  return {
    name: "K12-Connect",
    line: "A district capital desk — promise slips, kids pressure, and honest meters across Boston schools.",
    close:
      "Rankers sort one list. K12-Connect runs a multi-lane desk: frontier, collapses, grows, debt, meter holds, transitions.",
    builtOn: meta.builtAt.slice(0, 10),
    warehouseVersion: meta.version,
    architecture: {
      entityHub: "stable BPS-* IDs + aliases; never auto-merge meters",
      capitalSlips: "FY24–27 collapse/grow/vanish/unnamed across the portfolio",
      districtDesk:
        "multi-lane queue: frontier · collapse · grow · debt · meter_hold · transition · finished",
      neighborhoods: "pressure = student-hours × equity × collapse signals",
      pareto: "3-objective shortlist (hours, equity, calendar) — not a rank",
      counterfactual: "prove what each naive sort funds and misses",
      promiseDebt: "softmax attention over unnamed $664.65M across many schools",
      fuse: "reliability-weighted fusion; meter weight = account-map confidence",
      calendar: "MSBA / design / closure / FY28 windows across the district",
    },
    district: {
      students: meta.districtStudents,
      buildings: desk.stats.buildings,
      collapses: desk.stats.collapses,
      grows: desk.stats.grows,
      meterHolds: desk.stats.meterHolds,
      frontierSize: desk.stats.frontierSize,
      unnamedTotal: 664_650_000,
      unnamedTitle:
        "Implementation of Long-Term Facilities Plan at Several Schools",
      eventMapPresent: Boolean(
        (
          detectSlips().find((s) => s.kind === "unnamed_absent")?.claim
            .value as { eventMapPresent?: boolean } | undefined
        )?.eventMapPresent,
      ),
      eventMapEducationDeduped: meta.educationMapDeduped,
      medianEui: meta.medianEui,
      topNeighborhoods: desk.neighborhoods.slice(0, 5).map((n) => ({
        name: n.neighborhood,
        students: n.students,
        pressure: n.pressure,
        collapses: n.collapseSignals,
      })),
    },
  };
}

function itemToBrief(item: DeskItem, pin = false): Brief {
  const kind: Brief["kind"] =
    item.lane === "meter_hold"
      ? "trap"
      : item.lane === "transition" || item.lane === "finished" || item.lane === "debt"
        ? "district"
        : item.buildingId
          ? "building"
          : "lane";
  return {
    id: item.id,
    kind,
    pin,
    lane: item.lane,
    title: item.title,
    kicker: `${item.lane.replace("_", " ")} · ${item.subtitle}`,
    summary: [
      item.subtitle,
      item.neighborhood ? `Neighborhood: ${item.neighborhood}.` : null,
      item.students ? `${item.students.toLocaleString("en-US")} students.` : null,
      item.fusedNeed != null
        ? `Fused need ${(item.fusedNeed * 100).toFixed(0)}%.`
        : null,
      item.moneyFrom != null && item.moneyTo != null
        ? `Capital ${money(item.moneyFrom)} → ${money(item.moneyTo)}.`
        : null,
    ]
      .filter(Boolean)
      .join(" "),
    ask: item.ask,
    window: item.window,
    students: item.students,
    studentHours: item.studentHours,
    lowIncomePct: item.lowIncomePct,
    who: item.who,
    whoDetail: `Lane=${item.lane}; priority=${Math.round(item.priority)}.`,
    promise: {
      state: item.lenses.promise,
      title: "Promise",
      body:
        item.lane === "collapse"
          ? `Capital slip is a Gap until the city publishes the replacement path.`
          : item.lane === "debt"
            ? `Notional attention on the unnamed line — not an appropriation.`
            : item.lane === "finished"
              ? `Finished ≠ cut. Keep completions out of the cut narrative.`
              : `Track against FY maps and adopted PDFs.`,
    },
    kids: {
      state: item.lenses.kids,
      title: "Kids",
      body: item.students
        ? `${item.students.toLocaleString("en-US")} students · ${item.studentHours.toLocaleString("en-US")} student-hours${item.lowIncomePct != null ? ` · ${item.lowIncomePct}% low income` : ""}.`
        : "District / title-level item — weight receiving or catchment kids when naming.",
    },
    meter: {
      state: item.lenses.meter,
      title: "Meter",
      body:
        item.lane === "meter_hold"
          ? `Account-map HOLD. Do not lead with EUI/gas until PFD confirms.`
          : `Meter only after account map. Calendar score ${item.calendarScore}.`,
    },
    sources: item.sources,
    computedFrom: ["district-desk", item.lane, "entity hub", "capital-slip"],
    claimIds: item.claimIds,
  };
}

export function buildBriefs(): Brief[] {
  ensureWarehouse();
  const desk = buildDistrictDesk();
  const audit = runCounterfactualAudit();
  const debt = allocatePromiseDebt(12);
  const { frontier } = paretoFrontier();
  const briefs: Brief[] = [];
  // desk reused below — cached inside buildDistrictDesk

  // 1. District operating picture — THE lead, not Mel King
  briefs.push({
    id: "district-desk",
    kind: "district",
    pin: true,
    lane: "desk",
    title: "Boston schools capital desk",
    kicker: `${desk.stats.collapses} collapses · ${desk.stats.grows} grows · ${desk.stats.meterHolds} meter HOLDs · ${desk.stats.frontierSize} on Pareto frontier`,
    summary: `Live queue across ${desk.stats.buildings} buildings / ${desk.stats.students.toLocaleString("en-US")} enrolled seats. Unnamed facilities line ${money(desk.stats.unnamedTotal)}. Top pressure neighborhoods: ${desk.neighborhoods
      .slice(0, 4)
      .map((n) => `${n.neighborhood} (${n.students.toLocaleString("en-US")} kids, pressure ${n.pressure})`)
      .join("; ")}. This product is the desk — not one school.`,
    ask: "Run capital decisions from the multi-lane desk: name collapses, confirm grows, split the unnamed line, hold contaminated meters, seat transition kids.",
    window: "FY28 drafting · MSBA answers · June 2028 closures",
    students: districtStudents(),
    studentHours: 0,
    lowIncomePct: 68.3,
    who: "Capital Planning · Public Facilities · Budget · Superintendent transition team",
    whoDetail:
      "Different lanes → different desks. Collapse asks ≠ meter HOLDs ≠ closure seats.",
    promise: {
      state: "gap",
      title: "Promise",
      body: `${desk.stats.collapses} collapse signals and 1 unnamed $${(desk.stats.unnamedTotal / 1e6).toFixed(2)}M line still need public names/years.`,
    },
    kids: {
      state: "gap",
      title: "Kids",
      body: `Neighborhood pressure leaders: ${desk.neighborhoods
        .slice(0, 3)
        .map((n) => n.neighborhood)
        .join(", ")}. Closures move ~838 students.`,
    },
    meter: {
      state: "holds",
      title: "Meter",
      body: `${desk.stats.meterHolds} multi-account HOLDs on the desk — Bills-as-Sensor only after PFD maps.`,
    },
    sources: [
      { label: "Desk API", detail: "GET /api/desk" },
      { label: "Neighborhoods", detail: "GET /api/neighborhoods" },
      { label: "Audit", detail: "GET /api/audit" },
    ],
    computedFrom: ["district-desk", "neighborhoods", "slips", "account-map"],
  });

  // 2. Why rankers fail — method brief
  briefs.push({
    id: "why-rankers-fail",
    kind: "district",
    pin: true,
    title: "Why single-axis rankers fail the district",
    kicker: "Same warehouse · five sorts · five different shortlists",
    summary: `${audit.verdict} Collapses the hours-sort misses include Blackstone, West Roxbury Complex, Shaw/Taylor, Allston Elementary, Ruth Batson — not only Mel King. Frontier size=${frontier.length}. Promise-debt spreads attention across ${debt.allocations.length} clusters (Mel King ${(debt.melKingClusterAttentionMass * 100).toFixed(0)}% lead, not monopoly).`,
    ask: "Stop shipping one score. Publish Pareto shortlist + slip board + named promise-debt split.",
    window: "Every ARP / capital shortlist until FY28 naming",
    students: districtStudents(),
    studentHours: 0,
    lowIncomePct: 68.3,
    who: "BPS Capital Planning + Public Facilities + Budget",
    whoDetail: "Method change for the whole portfolio.",
    promise: {
      state: "gap",
      title: "Promise",
      body: `Softmax debt top: ${debt.allocations
        .slice(0, 4)
        .map((a) => `${a.name} (${(a.attentionMass * 100).toFixed(0)}%)`)
        .join("; ")}.`,
    },
    kids: {
      state: "gap",
      title: "Kids",
      body: `Hours-alone top: ${audit.sorts.studentHours.top10
        .slice(0, 3)
        .map((t) => t.name)
        .join(", ")} — useful math that still misses calendar collapses.`,
    },
    meter: {
      state: "holds",
      title: "Meter",
      body:
        audit.trapRisesOnEuiOrSeverity[0]?.reason ||
        "Multi-account sites stay HOLD.",
    },
    sources: [
      { label: "Audit", detail: "GET /api/audit" },
      { label: "Pareto", detail: "GET /api/pareto" },
      { label: "Debt", detail: "GET /api/debt" },
    ],
    computedFrom: ["counterfactual", "pareto", "promise-debt"],
    claimIds: [debt.claim.claimId],
  });

  // 3. Pin top items from each critical lane (diverse, not Mel-only)
  const pinIds = new Set<string>(["district-desk", "why-rankers-fail"]);
  const pinPlan: { lane: keyof typeof desk.lanes; n: number }[] = [
    { lane: "collapse", n: 6 },
    { lane: "grow", n: 4 },
    { lane: "frontier", n: 4 },
    { lane: "debt", n: 5 },
    { lane: "meter_hold", n: 3 },
    { lane: "transition", n: 3 },
    { lane: "finished", n: 3 },
  ];

  for (const { lane, n } of pinPlan) {
    const items = desk.lanes[lane].slice(0, n);
    items.forEach((item, idx) => {
      // First collapse & first grow & first frontier get pin badges — shared lead
      const pin =
        (lane === "collapse" && idx < 2) ||
        (lane === "grow" && idx < 1) ||
        (lane === "frontier" && idx < 1) ||
        (lane === "transition" && idx < 1);
      const brief = itemToBrief(item, pin);
      if (!pinIds.has(brief.id)) {
        pinIds.add(brief.id);
        briefs.push(brief);
      }
    });
  }

  // 4. Unnamed line as district support case
  const unnamed = detectSlips().find((s) => s.kind === "unnamed_absent");
  briefs.push({
    id: "unnamed-line",
    kind: "district",
    title: "Unnamed facilities line — $664.65M",
    kicker: "District promise pool — must name many schools, not one",
    summary: unnamed
      ? unnamed.claim.evidence.map((e) => e.excerpt).join(" · ")
      : "$664.65M adopted; absent from event map.",
    ask: "Before FY28 filing: publish which schools this line pays for and which year each starts — portfolio list, not a Mel King-only answer.",
    window: "FY28–31 spend",
    students: districtStudents(),
    studentHours: 0,
    lowIncomePct: 68.3,
    who: "Mayor Michelle Wu / budget office",
    whoDetail: "Mayor proposes the split. Council can cut a loan order; cannot insert a school.",
    promise: {
      state: "gap",
      title: "Promise",
      body: unnamed?.claim.note || "Unnamed pool with no school names.",
    },
    kids: {
      state: "check",
      title: "Kids",
      body: `Debt attention currently spans ${debt.allocations.length} clusters across neighborhoods — use that as the naming shortlist, then verify.`,
    },
    meter: {
      state: "holds",
      title: "Meter",
      body: "No building on the line → no meter until named.",
    },
    sources: [
      {
        label: "Slip",
        detail: unnamed ? `claimId=${unnamed.claim.claimId}` : "GET /api/slips",
      },
      {
        label: "Adopted PDF",
        href: "https://www.boston.gov/sites/default/files/file/2026/10/Education_2.pdf",
        detail: "$664,650,000",
      },
      { label: "Debt board", detail: "GET /api/debt" },
    ],
    computedFrom: ["capital-slip", "promise-debt"],
    claimIds: [unnamed?.claim.claimId, debt.claim.claimId].filter(
      Boolean,
    ) as string[],
  });

  return briefs;
}

export function getBrief(id: string): Brief | null {
  return buildBriefs().find((b) => b.id === id) ?? null;
}

export function boardForUi() {
  const desk = buildDistrictDesk();
  return {
    hours: desk.queue
      .filter((q) => q.lane === "frontier" || q.studentHours > 0)
      .slice(0, 0), // unused
    neighborhoods: desk.neighborhoods.slice(0, 8),
    collapses: desk.lanes.collapse.slice(0, 6).map((c) => ({
      id: c.id,
      title: c.title,
      deltaPct: c.deltaPct,
      students: c.students,
      neighborhood: c.neighborhood,
    })),
    grows: desk.lanes.grow.slice(0, 5).map((c) => ({
      id: c.id,
      title: c.title,
      moneyTo: c.moneyTo,
      neighborhood: c.neighborhood,
    })),
    queueTop: desk.queue.slice(0, 10).map((q) => ({
      id: q.id,
      lane: q.lane,
      title: q.title,
      priority: Math.round(q.priority),
      students: q.students,
    })),
    hoursBoard: listEntities()
      .filter((e) => e.students2026 > 0)
      .sort((a, b) => b.studentHours - a.studentHours)
      .slice(0, 8)
      .map((b) => ({
        id: b.id,
        name: b.name,
        students: b.students2026,
        studentHours: b.studentHours,
        equityHours: b.equityHours,
        severity: b.severity,
        air: b.airQuality2016,
        boilers: b.boilers2016,
        lowIncomePct: b.lowIncomePct,
        neighborhood: b.neighborhood,
      })),
  };
}

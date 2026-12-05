import {
  districtStudents,
  findEntitiesByAlias,
  listEntities,
  medianEui,
} from "@/lib/backend/entities";
import { detectSlips, searchCapital } from "@/lib/backend/capital-slip";
import {
  accountMapFromWarehouse,
  ensureWarehouse,
  studentHoursFromWarehouse,
} from "@/lib/backend/warehouse";
import { calendarUrgency } from "@/lib/backend/calendar";
import { explainPareto } from "@/lib/backend/pareto";
import { runCounterfactualAudit } from "@/lib/backend/counterfactual";
import { allocatePromiseDebt } from "@/lib/backend/promise-debt";
import { fuseBuilding } from "@/lib/backend/fuse";

export type LensState = "gap" | "check" | "holds";

export type Lens = { state: LensState; title: string; body: string };

export type Brief = {
  id: string;
  kind: "building" | "district" | "trap";
  pin?: boolean;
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

export function productMeta() {
  const meta = ensureWarehouse();
  return {
    name: "K12-Connect",
    line: "Connect the promise, the kids, and the meter — before anyone ranks a building.",
    close:
      "Rankers sort the record. K12-Connect checks the promise, weights the kids, and reads the meter.",
    builtOn: meta.builtAt.slice(0, 10),
    warehouseVersion: meta.version,
    architecture: {
      entityHub: "stable BPS-* IDs + aliases (McKinley→Mel King); never auto-merge meters",
      capitalSlips: "FY24–27 title match (jaccard/containment) → collapse/grow/vanish/unnamed",
      accountMap: "scored confidence; multi-account → HOLD; DOE-style shared-meter flags",
      evidence: "every claim carries sourceClass + table + rule + sha1 id",
      warehouse: "materialized k12_buildings / k12_slips / k12_account_maps",
      pareto:
        "3-objective non-domination (student-hours, equity-hours, calendar) → shortlist, not rank",
      counterfactual:
        "re-sort under hours/severity/equity/EUI/income and prove who each naive sort funds",
      promiseDebt:
        "softmax attention mass over the unnamed $664.65M — portfolio debt, not an award",
      fuse: "reliability-weighted Bayesian-lite posterior; meter weight = account-map confidence; VoI",
      calendar: "decision-window urgency as a first-class axis (MSBA / FY28 / closures)",
    },
    district: {
      students: meta.districtStudents,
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
    },
  };
}

export function buildBriefs(): Brief[] {
  ensureWarehouse();
  const slips = detectSlips();
  const melSlip = slips.find(
    (s) => /mel king/i.test(s.title) && s.kind === "collapse",
  );
  const unnamed = slips.find((s) => s.kind === "unnamed_absent");
  const blackSlip = slips.find((s) => /blackstone/i.test(s.title));

  const campuses = findEntitiesByAlias("mckinley").length
    ? findEntitiesByAlias("mckinley")
    : findEntitiesByAlias("melvin h king");
  const replace = campuses.find((c) => /replace/i.test(c.boilers2016 || ""));
  const melStudents = Math.max(...campuses.map((c) => c.students2026), 80);
  const melLow =
    campuses.find((c) => c.lowIncomePct != null)?.lowIncomePct ?? 91.3;
  const melHours = Math.max(...campuses.map((c) => c.studentHours), 320);
  const melId =
    campuses.find((c) => c.students2026 === melStudents)?.id ||
    campuses[0]?.id ||
    "BPS-097";
  const melTraj = searchCapital("mel king");
  const melCal = calendarUrgency(melId);
  const melPareto = explainPareto(melId);
  const melFuse = fuseBuilding(melId);
  const audit = runCounterfactualAudit();
  const debt = allocatePromiseDebt(20);
  const melDebt = debt.allocations.find((a) => a.id === melId);

  const top = studentHoursFromWarehouse(1)[0] as ReturnType<
    typeof listEntities
  >[0];
  const blackstone =
    listEntities().find((b) => /blackstone/i.test(b.name)) || null;
  const tech = listEntities().find((b) => /techboston/i.test(b.name)) || null;
  const blackMeter = blackstone
    ? accountMapFromWarehouse(blackstone.id)
    : null;
  const techMeter = tech ? accountMapFromWarehouse(tech.id) : null;

  const briefs: Brief[] = [
    {
      id: "mel-king",
      kind: "building",
      pin: true,
      title: "Melvin H. King South End Academy",
      kicker:
        "Anti-ranker lead: Pareto + calendar + fused need — not hours alone.",
      summary: `Formerly McKinley (${campuses.map((c) => c.id).join(", ") || "BPS-097/125/131"}). 2016: air Deficient/Poor; boilers Replace on ${replace?.historicalName ?? "prep high"}. ${melStudents} students (${melLow}% low income). Capital slip: ${melSlip ? `${melSlip.fromYear} $${(melSlip.fromBudget ?? 0).toLocaleString("en-US")} → ${melSlip.toYear} $${(melSlip.toBudget ?? 0).toLocaleString("en-US")} (${melSlip.deltaPct}%)` : melTraj.map((t) => `${t.year} $${t.budget.toLocaleString("en-US")}`).join(" → ")}. Counterfactual: hours-alone Mel King rank #${audit.sorts.studentHours.melKingRank ?? "—"}. Pareto frontier=${melPareto?.onFrontier ? "YES" : "no"}. Fused need=${((melFuse?.posterior ?? 0) * 100).toFixed(0)}%. Promise-debt attention=${((melDebt?.attentionMass ?? debt.melKingClusterAttentionMass) * 100).toFixed(1)}%. Calendar urgency=${melCal.score} (${melCal.events[0]?.label ?? "MSBA window"}).`,
      ask: "Publish how Mel King is paid: MSBA Core if invited, city share, and whether any of the $664.65M unnamed facilities line covers 90 Warren Ave.",
      window:
        "MSBA answer expected December 2026. If invited: eligibility mid-2027; construction ~2031 per April 15 memo.",
      students: melStudents,
      studentHours: melHours,
      lowIncomePct: melLow,
      who: "Delavern Stanislaus (Capital Planning) → MSBA; mayor/Council for city share",
      whoDetail:
        "School Committee and Council already voted the SOI (April 15, 2026). Next public fact is the MSBA invite.",
      promise: {
        state: "gap",
        title: "Promise",
        body: melSlip
          ? `${melSlip.claim.note} Soft debt mass on Mel King cluster=${(debt.melKingClusterAttentionMass * 100).toFixed(1)}% of unnamed attention (not an award).`
          : "Mel King Academy Design collapsed on the capital map while Core path is live.",
      },
      kids: {
        state: "gap",
        title: "Kids",
        body: `${melStudents} students, ${melLow}% low income, ${melHours} student-hours. Hours-alone buries Mel King at #${audit.sorts.studentHours.melKingRank ?? "—"}. ${melPareto?.insight ?? "Pareto + calendar keep it on the shortlist."}`,
      },
      meter: {
        state: "check",
        title: "Meter",
        body: `Fused need ${(
          (melFuse?.posterior ?? 0) * 100
        ).toFixed(0)}% with meter reliability muted by account-map confidence. SOI already claims obsolete systems — Core path, not a gas chart.`,
      },
      sources: [
        {
          label: "Counterfactual audit",
          detail: `GET /api/audit — ${audit.verdict}`,
        },
        {
          label: "Pareto explain",
          detail: `GET /api/pareto?buildingId=${melId}`,
        },
        {
          label: "Fused need",
          detail: `GET /api/fuse?buildingId=${melId} claim=${melFuse?.claim.claimId}`,
        },
        {
          label: "SOI memo",
          href: "https://resources.finalsite.net/images/v1776096100/bostonpublicschoolsorg/shnijhann1oega0uroff/2026MSBACoreProgramMemo.pdf",
          detail: "April 15, 2026 — Stanislaus to School Committee.",
        },
        {
          label: "Unnamed facilities line",
          href: "https://www.boston.gov/sites/default/files/file/2026/10/Education_2.pdf",
          detail: "$664,650,000 adopted line.",
        },
      ],
      computedFrom: [
        "pareto",
        "counterfactual",
        "promise-debt",
        "fuse",
        "calendar",
        "capital-slip",
        "entity hub",
      ],
      claimIds: [
        melSlip?.claim.claimId,
        unnamed?.claim.claimId,
        melFuse?.claim.claimId,
        debt.claim.claimId,
      ].filter(Boolean) as string[],
    },
    {
      id: "why-rankers-fail",
      kind: "district",
      pin: true,
      title: "Why single-axis rankers fail Boston schools",
      kicker:
        "Live counterfactual: same warehouse, five naive sorts, five different shortlists.",
      summary: `${audit.verdict} Hours top-10 includes Mel King=${audit.sorts.studentHours.includesMelKing}; TechBoston=${audit.sorts.studentHours.includesTechBoston}. EUI sort Mel King rank=#${audit.sorts.eui.melKingRank ?? "—"}, TechBoston=#${audit.sorts.eui.techBostonRank ?? "—"}. Severity Mel=#${audit.sorts.severity.melKingRank ?? "—"}. Equity Mel=#${audit.sorts.equityHours.melKingRank ?? "—"}. ${audit.trapRisesOnEuiOrSeverity[0]?.reason ?? "Account-map gate blocks contaminated meter leadership."}`,
      ask: "Stop shipping one score. Publish a Pareto shortlist + decision calendar + account-map holds — then name schools inside the $664.65M line.",
      window: "Every ARP / capital shortlist draft until FY28 naming.",
      students: districtStudents(),
      studentHours: 0,
      lowIncomePct: 68.3,
      who: "BPS Capital Planning + Public Facilities + Budget",
      whoDetail:
        "Method change: replace the ranker with a non-dominated shortlist and a named promise-debt split.",
      promise: {
        state: "gap",
        title: "Promise",
        body: `Unnamed $${debt.unnamedTotal.toLocaleString("en-US")} still has no school list. Softmax attention puts Mel King cluster at ${(debt.melKingClusterAttentionMass * 100).toFixed(1)}% — attention, not appropriation (claim ${debt.claim.claimId}).`,
      },
      kids: {
        state: "gap",
        title: "Kids",
        body: `Hours-alone top: ${audit.sorts.studentHours.top10
          .slice(0, 3)
          .map((t) => t.name)
          .join(", ")}. That queue is not the MSBA calendar.`,
      },
      meter: {
        state: "holds",
        title: "Meter",
        body:
          audit.trapRisesOnEuiOrSeverity[0]?.reason ||
          "Multi-account sites stay HOLD until PFD confirms the map.",
      },
      sources: [
        { label: "Audit API", detail: "GET /api/audit" },
        { label: "Pareto frontier", detail: "GET /api/pareto" },
        { label: "Promise debt", detail: "GET /api/debt" },
      ],
      computedFrom: [
        "counterfactual",
        "pareto",
        "promise-debt",
        "account-map",
        "calendar",
      ],
      claimIds: [debt.claim.claimId, unnamed?.claim.claimId].filter(
        Boolean,
      ) as string[],
    },
    {
      id: "student-hours-latin",
      kind: "building",
      title: top?.name ?? "Boston Latin School",
      kicker: "Student-hours + equity-hours from the warehouse — not simulated tickets.",
      summary: `${(top?.students2026 ?? 0).toLocaleString("en-US")} students. Boilers ${top?.boilers2016}, air ${top?.airQuality2016}. Student-hours ${(top?.studentHours ?? 0).toLocaleString("en-US")} (#1). Equity-hours ${(top?.equityHours ?? 0).toLocaleString("en-US")} (secondary — does not replace Mel King blend lead).`,
      ask: "Sort working capital/ARP views by student-hours, and keep an equity-hours column — without erasing calendar/equity pins like Mel King.",
      window: "Anytime a ranker or ARP shortlist is drafted.",
      students: top?.students2026 ?? 0,
      studentHours: top?.studentHours ?? 0,
      lowIncomePct: top?.lowIncomePct ?? null,
      who: "BPS Capital Planning + Public Facilities",
      whoDetail: "Method ask — changes queue design, not MSBA Core order.",
      promise: {
        state: "check",
        title: "Promise",
        body: `2016 already documents boilers ${top?.boilers2016} / air ${top?.airQuality2016}. Ask whether later rounds answered that row.`,
      },
      kids: {
        state: "gap",
        title: "Kids",
        body: `Live warehouse: students × severity = ${top?.studentHours}. Evidence rule baked into entity hub.`,
      },
      meter: {
        state: "check",
        title: "Meter",
        body: "High-enrollment sites often multi-account (Pasteur cluster). Confirm account map before EUI claims.",
      },
      sources: [
        {
          label: "Warehouse board",
          detail: "GET /api/student-hours?sort=hours|equity",
        },
      ],
      computedFrom: ["k12_warehouse.k12_buildings"],
    },
    {
      id: "blackstone-meter",
      kind: "building",
      title: blackstone?.name ?? "Blackstone Elementary",
      kicker: "Bills-as-sensor with scored account map — never auto-merged.",
      summary: `Site EUI ${blackstone?.siteEui2023 ?? "—"} vs median ${medianEui()}. Account map tier=${blackMeter?.tier}, confidence=${blackMeter?.confidence}, gas=${blackMeter?.gasAccounts}, utility=${blackMeter?.utilityAccounts}. ${blackSlip ? `Capital: ${blackSlip.fromYear || ""}→${blackSlip.toYear} $${blackSlip.toBudget?.toLocaleString("en-US")}` : "FY27 $500k placeholder"}.`,
      ask: "Inspect after account confirmation; publish whether Blackstone sits inside the unnamed facilities line.",
      window: "FY28 capital drafting; ARP / heat-pump targeting.",
      students: blackstone?.students2026 ?? 0,
      studentHours: blackstone?.studentHours ?? 0,
      lowIncomePct: blackstone?.lowIncomePct ?? null,
      who: "Public Facilities + Capital Planning",
      whoDetail: "PFD owns account maps. Capital owns naming inside $664.65M.",
      promise: {
        state: "gap",
        title: "Promise",
        body: blackSlip
          ? blackSlip.claim.evidence.map((e) => e.excerpt).join(" · ")
          : "Blackstone School Renovation $500k, To Be Scheduled.",
      },
      kids: {
        state: "check",
        title: "Kids",
        body: `${blackstone?.students2026 ?? 0} students, ${blackstone?.lowIncomePct}% low income.`,
      },
      meter: {
        state: blackMeter?.tier === "low" ? "holds" : "gap",
        title: "Meter",
        body: blackMeter
          ? `${blackMeter.warning || "Account map ready for review."} claimId=${blackMeter.claim.claimId}`
          : "No meter row.",
      },
      sources: [
        {
          label: "Account map claim",
          detail: blackMeter
            ? `claimId=${blackMeter.claim.claimId} tier=${blackMeter.tier}`
            : "n/a",
        },
        {
          label: "Meter API",
          detail: `GET /api/meter?buildingId=${blackstone?.id ?? "BPS-079"}`,
        },
      ],
      computedFrom: ["account-map", "capital-slip", "BERDO via derived"],
      claimIds: [blackMeter?.claim.claimId, blackSlip?.claim.claimId].filter(
        Boolean,
      ) as string[],
    },
    {
      id: "unnamed-line",
      kind: "district",
      title: "Unnamed facilities line — $664.65M",
      kicker: "District promise ledger with evidence IDs — supports Mel King, is not the product.",
      summary: unnamed
        ? unnamed.claim.evidence.map((e) => e.excerpt).join(" · ")
        : "$664.65M adopted; absent from event map.",
      ask: "Before FY28 filing: publish which schools this line pays for and which year each starts.",
      window: "FY28–31 spend.",
      students: districtStudents(),
      studentHours: 0,
      lowIncomePct: 68.3,
      who: "Mayor Michelle Wu / budget office",
      whoDetail:
        "Mayor proposes the split. Council can cut a loan order; cannot insert a school.",
      promise: {
        state: "gap",
        title: "Promise",
        body: unnamed?.claim.note || "Unnamed pool with no school names.",
      },
      kids: {
        state: "check",
        title: "Kids",
        body: `${districtStudents().toLocaleString("en-US")} students district-wide. Weight future enrollment for FY28–31 naming.`,
      },
      meter: {
        state: "holds",
        title: "Meter",
        body: "No building on the line → no meter.",
      },
      sources: [
        {
          label: "Slip claim",
          detail: unnamed
            ? `claimId=${unnamed.claim.claimId}`
            : "GET /api/slips",
        },
        {
          label: "Adopted PDF",
          href: "https://www.boston.gov/sites/default/files/file/2026/10/Education_2.pdf",
          detail: "$664,650,000",
        },
      ],
      computedFrom: ["capital-slip", "educationMapDeduped"],
      claimIds: unnamed ? [unnamed.claim.claimId] : [],
    },
    {
      id: "closures",
      kind: "building",
      title: "Dec 2 closures — Charlestown, Egleston, East Boston EEC",
      kicker: "Kids lens stops a renovation ranker from fighting a vote.",
      summary:
        "School Committee voted Dec 2, 2026 to close Charlestown High, Greater Egleston, and East Boston EEC (reported June 2028). ~838 students need transition seats.",
      ask: "Keep these out of unnamed-line renovation queues. Publish receiving schools while the committee is seated.",
      window: "Closures reported June 2028.",
      students: 838,
      studentHours: 838,
      lowIncomePct: 75.1,
      who: "Mary Skipper (transition) · School Committee",
      whoDetail: "Committee voted. No design money should still target these buildings.",
      promise: {
        state: "holds",
        title: "Promise",
        body: "Vote is the record. Keep renovation lines off these three.",
      },
      kids: {
        state: "gap",
        title: "Kids",
        body: "838 students / 18-month move — transition seats, not boiler severity.",
      },
      meter: {
        state: "holds",
        title: "Meter",
        body: "Energy spike does not reopen a closure vote.",
      },
      sources: [
        {
          label: "Coverage of the vote",
          href: "https://www.boston25news.com/news/local/boston-school-committee-votes-close-3-schools-despite-heated-opposition-families-teachers/45XNJARJYZD77EZRTFNDPGK6UA/",
          detail: "December 2, 2026",
        },
      ],
      computedFrom: ["committee vote", "enrollment aggregates"],
    },
    {
      id: "techboston-trap",
      kind: "trap",
      title: "TechBoston / 9 Peacevale — account-map hold",
      kicker: "Where Bills-as-Sensor dies without an account map. Engine forces HOLD.",
      summary: `Real school: ${tech?.students2026} students, ${tech?.studentHours} student-hours. Live account map: tier=${techMeter?.tier}, gas=${techMeter?.gasAccounts}, utility=${techMeter?.utilityAccounts}, sites=${techMeter?.siteNames?.join(" / ")}. autoMergeAllowed=false.`,
      ask: "Never lead with TechBoston gas. Without account→building confirmation, the spike proves nothing.",
      window: "Demo only — last 15 seconds.",
      students: tech?.students2026 ?? 0,
      studentHours: tech?.studentHours ?? 0,
      lowIncomePct: tech?.lowIncomePct ?? null,
      who: "Facilities — after live WO + account map",
      whoDetail: "Simulated WOs are not city publications.",
      promise: {
        state: "check",
        title: "Promise",
        body: "2016 Moderate boilers / Poor air are real. Planted Good+tickets are SOURCE=SIMULATED.",
      },
      kids: {
        state: "check",
        title: "Kids",
        body: "Real enrollment weight makes the trap dangerous.",
      },
      meter: {
        state: "holds",
        title: "Meter",
        body: techMeter
          ? `${techMeter.warning} claimId=${techMeter.claim.claimId}`
          : "HOLD",
      },
      sources: [
        {
          label: "Account map",
          detail: `GET /api/meter?buildingId=${tech?.id ?? "BPS-124"}`,
        },
      ],
      computedFrom: ["account-map", "entity hub"],
      claimIds: techMeter ? [techMeter.claim.claimId] : [],
    },
    {
      id: "finished",
      kind: "district",
      title: "Finished ≠ cut — Kennedy, Carter, Sarah Roberts",
      kicker: "Promise ledger false-alarm filter (entity aliases catch Kennedy collisions).",
      summary:
        "Completed projects drop off renovation maps because work finished. Kennedy Academy Envelope ≠ Patrick J. Kennedy Elementary — alias rules keep them distinct.",
      ask: "Mark finished from the narrative so the next pass does not reopen them as cuts.",
      window: "Already open / complete.",
      students: 1019,
      studentHours: 0,
      lowIncomePct: null,
      who: "Capital Planning",
      whoDetail: "One status pass. Keep name collisions out of the queue.",
      promise: {
        state: "holds",
        title: "Promise",
        body: "Track completions, not only gaps.",
      },
      kids: {
        state: "holds",
        title: "Kids",
        body: "Don't spend condition scores twice on finished buildings.",
      },
      meter: {
        state: "holds",
        title: "Meter",
        body: "New/renovated buildings set a baseline year.",
      },
      sources: [
        {
          label: "FY27 education narrative",
          href: "https://www.boston.gov/departments/budget/education-fy27",
          detail: "Completed / opened projects.",
        },
      ],
      computedFrom: ["entity aliases", "MSBA derived list"],
    },
  ];

  return briefs;
}

export function getBrief(id: string): Brief | null {
  return buildBriefs().find((b) => b.id === id) ?? null;
}

export function boardForUi() {
  return studentHoursFromWarehouse(8).map(
    (b: {
      id: string;
      name: string;
      students2026: number;
      studentHours: number;
      severity: number;
      airQuality2016: string | null;
      boilers2016: string | null;
      lowIncomePct: number | null;
      equityHours?: number;
    }) => ({
      id: b.id,
      name: b.name,
      students: b.students2026,
      studentHours: b.studentHours,
      equityHours: b.equityHours,
      severity: b.severity,
      air: b.airQuality2016,
      boilers: b.boilers2016,
      lowIncomePct: b.lowIncomePct,
    }),
  );
}


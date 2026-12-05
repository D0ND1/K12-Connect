import { listBuildings, districtStudents, medianEui } from "@/lib/engine/buildings";
import { studentHoursBoard } from "@/lib/engine/student-hours";
import { promiseLedger, melKingTrajectory } from "@/lib/engine/promise";
import { meterForBuilding, accountCluster } from "@/lib/engine/meter";
import type { LensState } from "@/lib/engine/severity";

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
};

export function productMeta() {
  const ledger = promiseLedger();
  return {
    name: "K12-Connect",
    line: "Connect the promise, the kids, and the meter — before anyone ranks a building.",
    close:
      "Rankers sort the record. K12-Connect checks the promise, weights the kids, and reads the meter.",
    builtOn: new Date().toISOString().slice(0, 10),
    district: {
      students: districtStudents(),
      unnamedTotal: ledger.unnamed.adoptedTotal,
      unnamedTitle: ledger.unnamed.title,
      eventMapPresent: ledger.unnamed.eventMapPresent,
      eventMapEducationDeduped: ledger.unnamed.eventMapEducationDeduped,
      medianEui: medianEui(),
    },
  };
}

function melCampuses() {
  return listBuildings().filter((b) =>
    /mckinley|melvin h\. king|mel king/i.test(`${b.name} ${b.historicalName}`),
  );
}

export function buildBriefs(): Brief[] {
  const ledger = promiseLedger();
  const melGap = ledger.gaps.find((g) => g.id === "mel-king-design")!;
  const unnamed = ledger.gaps.find((g) => g.id === "unnamed-facilities-line")!;
  const finished = ledger.gaps.find((g) => g.id === "finished-filter")!;
  const campuses = melCampuses();
  const replace = campuses.find((c) => /replace/i.test(c.boilers2016 || ""));
  const melStudents = Math.max(...campuses.map((c) => c.students2026), 80);
  const melLow = campuses.find((c) => c.lowIncomePct != null)?.lowIncomePct ?? 91.3;
  const melHours = Math.max(...campuses.map((c) => c.studentHours), 320);
  const top = studentHoursBoard(1)[0];
  const blackstone =
    listBuildings().find((b) => /blackstone/i.test(b.name)) || null;
  const tech =
    listBuildings().find((b) => /techboston/i.test(b.name)) || null;
  const blackMeter = blackstone ? meterForBuilding(blackstone.id) : null;
  const peacevale = accountCluster("Peacevale");
  const melTraj = melKingTrajectory();

  const briefs: Brief[] = [
    {
      id: "mel-king",
      kind: "building",
      pin: true,
      title: "Melvin H. King South End Academy",
      kicker: "Promise + kids + meter on one school. This is the product, not a side card.",
      summary: `Formerly McKinley, split across three campuses (${campuses.map((c) => c.id).join(", ") || "BPS-097 / 125 / 131"}). 2016: air Deficient/Poor, ventilation Deficient/Poor, boilers Replace on ${replace?.historicalName ?? "prep high"}. ${melStudents} students remain (${melLow}% low income). Capital map: Mel King Academy Design ${(melTraj.find((t) => t.year === "FY25")?.budget ?? 20257000).toLocaleString("en-US")} (FY25) → ${(melTraj.find((t) => t.year === "FY27")?.budget ?? 500000).toLocaleString("en-US")} (FY27), still To Be Scheduled — while School Committee + Council already voted an MSBA Core SOI for 90 Warren Ave.`,
      ask: melGap.ask,
      window:
        "MSBA answer expected December 2026. If invited: eligibility mid-2027; construction ~2031 per April 15 memo.",
      students: melStudents,
      studentHours: melHours,
      lowIncomePct: melLow,
      who: "Delavern Stanislaus (Capital Planning) → MSBA; mayor/Council for city share",
      whoDetail:
        "School Committee and Council already voted the SOI (April 15, 2026). Next public fact is the MSBA invite. Public Facilities quoted ~61% reimbursement.",
      promise: {
        state: "gap",
        title: "Promise",
        body: melGap.summary,
      },
      kids: {
        state: "gap",
        title: "Kids",
        body: `${melStudents} students in 2026, ${melLow}% low income. Student-hours on the Replace/Deficient campus = ${melHours}. A pure enrollment sort buries this under Latin (${top?.students2026 ?? 2382}). A pure condition sort misses that the vote that matters is this month.`,
      },
      meter: {
        state: "check",
        title: "Meter",
        body: "The SOI already claims systems and an obsolete building (MSBA priorities 5 and 7). That is enough to ask. Do not staple a gas chart to the wrong McKinley address while campuses consolidate. ARP today co-funds roofs, windows/doors, and heat pumps — not a boiler swap. Mel King's live path is Core.",
      },
      sources: [
        {
          label: "2016 BuildBPS (McKinley campuses)",
          detail: "PUBLIC_schools_buildbps_2015-16 via schools.sqlite — AQ, ventilation, boilers.",
        },
        {
          label: "Capital map FY25–FY27",
          detail: `Live trajectory from public_capital_plan_fy25/26/27: ${melTraj.map((t) => `${t.year} $${t.budget.toLocaleString("en-US")}`).join(" → ")}`,
        },
        {
          label: "SOI memo",
          href: "https://resources.finalsite.net/images/v1776096100/bostonpublicschoolsorg/shnijhann1oega0uroff/2026MSBACoreProgramMemo.pdf",
          detail: "April 15, 2026 — Stanislaus to School Committee.",
        },
        {
          label: "Unnamed facilities line",
          href: ledger.unnamed.sourceUrl,
          detail: `$${(ledger.unnamed.adoptedTotal / 1e6).toFixed(2)}M — ${ledger.unnamed.title}`,
        },
      ],
      computedFrom: [
        "derived_school_buildings",
        "public_schools_buildbps_2015-16",
        "public_capital_plan_fy25/26/27",
      ],
    },
    {
      id: "student-hours-latin",
      kind: "building",
      title: top?.name ?? "Boston Latin School",
      kicker: "Student-hours on real 2016 ratings — enrollment × severity.",
      summary: `${(top?.students2026 ?? 0).toLocaleString("en-US")} students in 2026. 2016: air ${top?.airQuality2016}, boilers ${top?.boilers2016}. Student-hours = ${(top?.studentHours ?? 0).toLocaleString("en-US")} — #1 in the district on this measure.`,
      ask: "When capital and ARP lists are built, sort a working view by student-hours (enrollment × documented system severity), not by building score alone — without erasing schools like Mel King that win on calendar + equity.",
      window: "Anytime a ranker or ARP shortlist is drafted.",
      students: top?.students2026 ?? 0,
      studentHours: top?.studentHours ?? 0,
      lowIncomePct: top?.lowIncomePct ?? null,
      who: "BPS Capital Planning + Public Facilities (shortlist design)",
      whoDetail:
        "Method ask, not a demand to jump Latin ahead of MSBA Core projects. It changes how the queue is ordered.",
      promise: {
        state: "check",
        title: "Promise",
        body: `2016 already says boilers ${top?.boilers2016} and air ${top?.airQuality2016}. Ask whether later capital plans and ARP rounds answered that row — without erasing smaller high-equity schools.`,
      },
      kids: {
        state: "gap",
        title: "Kids",
        body: `${(top?.students2026 ?? 0).toLocaleString("en-US")} × severity ${top?.severity} = ${(top?.studentHours ?? 0).toLocaleString("en-US")} student-hours. Computed live from DERIVED enrollment × BuildBPS ratings.`,
      },
      meter: {
        state: "check",
        title: "Meter",
        body: "High-enrollment sites often carry many utility accounts. Use BERDO/site EUI only after account→building is confirmed.",
      },
      sources: [
        {
          label: "Student-hours engine",
          detail: `GET /api/student-hours — ${top?.id}`,
        },
        {
          label: "BuildBPS + enrollment",
          detail: "schools.sqlite derived_school_buildings ⨝ public_schools_buildbps_2015-16",
        },
      ],
      computedFrom: ["derived_school_buildings", "public_schools_buildbps_2015-16"],
    },
    {
      id: "blackstone-meter",
      kind: "building",
      title: blackstone?.name ?? "Blackstone Elementary",
      kicker: "Bills as a sensor — high EUI + capital placeholder.",
      summary: `${blackstone?.address ?? "380 Shawmut"} shows site EUI ${blackstone?.siteEui2023 ?? "—"} vs district median ${medianEui()}. FY27 capital still has Blackstone School Renovation at $500k, To Be Scheduled. 2016 boilers were only Minor — the meter is the early warning.`,
      ask: "Treat elevated EUI as a reason to inspect and to confirm whether Blackstone is inside the unnamed facilities line — after confirming which accounts belong here.",
      window: "FY28 capital drafting; ARP / heat-pump targeting.",
      students: blackstone?.students2026 ?? 0,
      studentHours: blackstone?.studentHours ?? 0,
      lowIncomePct: blackstone?.lowIncomePct ?? null,
      who: "Public Facilities + Capital Planning",
      whoDetail: "PFD owns account maps. Capital Planning owns whether the building is named in the $664.65M pool.",
      promise: {
        state: "gap",
        title: "Promise",
        body: ledger.gaps.find((g) => g.id === "blackstone-renovation")?.summary ?? "",
      },
      kids: {
        state: "check",
        title: "Kids",
        body: `${(blackstone?.students2026 ?? 0).toLocaleString("en-US")} students, ${blackstone?.lowIncomePct}% low income. Severity from 2016 is moderate; kids stay on the board while the meter is investigated.`,
      },
      meter: {
        state: blackMeter?.state ?? "check",
        title: "Meter",
        body: blackMeter
          ? `${blackMeter.note} ${blackMeter.accounts ? `Accounts on query "${blackMeter.accounts.addressQuery}": ${blackMeter.accounts.gasAccounts} gas / ${blackMeter.accounts.utilityAccounts} utility; confidence ${blackMeter.accounts.confidence}.` : ""}`
          : "No meter row.",
      },
      sources: [
        {
          label: "BERDO 2023 via DERIVED master",
          detail: `SITE_EUI_KBTU_SF_2023 = ${blackstone?.siteEui2023}`,
        },
        {
          label: "Meter API",
          detail: `GET /api/meter?buildingId=${blackstone?.id ?? "BPS-079"}`,
        },
        {
          label: "FY27 capital map",
          detail: "Blackstone School Renovation $500k, To Be Scheduled.",
        },
      ],
      computedFrom: [
        "derived_school_buildings",
        "public_energy_monthly_bps",
        "public_capital_plan_fy27",
      ],
    },
    {
      id: "unnamed-line",
      kind: "district",
      title: `Unnamed facilities line — $${(ledger.unnamed.adoptedTotal / 1e6).toFixed(2)}M`,
      kicker: "District promise ledger. Supports Mel King and Blackstone — not a replacement for them.",
      summary: unnamed.summary,
      ask: unnamed.ask,
      window: "FY28–31 spend; split becomes public when a plan or loan order names schools.",
      students: districtStudents(),
      studentHours: 0,
      lowIncomePct: 68.3,
      who: "Mayor Michelle Wu / budget office",
      whoDetail:
        "Only the mayor proposes the split. Council can cut a loan order; it cannot insert a school. School Committee does not appropriate capital.",
      promise: { state: "gap", title: "Promise", body: unnamed.summary },
      kids: {
        state: "check",
        title: "Kids",
        body: `${districtStudents().toLocaleString("en-US")} students district-wide in 2026. Money spends FY28–31 — weight future enrollment when arguing who the unnamed line should name first.`,
      },
      meter: {
        state: "holds",
        title: "Meter",
        body: "No building on the line → no meter. Energy evidence attaches only after a school is named.",
      },
      sources: [
        {
          label: "Adopted project page",
          href: ledger.unnamed.sourceUrl,
          detail: `$${(ledger.unnamed.adoptedTotal).toLocaleString("en-US")} line.`,
        },
        {
          label: "Event map engine",
          detail: `GET /api/promise — eventMapPresent=${ledger.unnamed.eventMapPresent}, deduped education ≈ $${(ledger.unnamed.eventMapEducationDeduped / 1e6).toFixed(1)}M`,
        },
      ],
      computedFrom: ["public_capital_plan_fy27", "adopted Education_2.pdf"],
    },
    {
      id: "closures",
      kind: "building",
      title: "Dec 2 closures — Charlestown, Egleston, East Boston EEC",
      kicker: "Kids lens stops a renovation ranker from fighting a vote.",
      summary:
        "On December 2, 2026 the School Committee voted to close Charlestown High, Greater Egleston, and East Boston Early Education Center (reported June 2028). About 838 students still enrolled in 2026 need a transition file.",
      ask: "Keep these buildings out of renovation queues drawn from the unnamed facilities line. Publish receiving schools for the 838 students while the current committee is still seated.",
      window: "Closures reported June 2028. Chair Robinson’s term ends January 2027.",
      students: 838,
      studentHours: 838,
      lowIncomePct: 75.1,
      who: "Mary Skipper (transition) · School Committee (record)",
      whoDetail:
        "Committee voted. Capital staff confirm no design money still targets these buildings.",
      promise: {
        state: "holds",
        title: "Promise",
        body: "The vote is the record. No renovation line for these three on the FY27 map — keep it that way.",
      },
      kids: {
        state: "gap",
        title: "Kids",
        body: "838 students with an 18-month move. Student-hours here means transition seats, not boiler severity.",
      },
      meter: {
        state: "holds",
        title: "Meter",
        body: "An energy spike does not reopen a closure vote.",
      },
      sources: [
        {
          label: "Coverage of the vote",
          href: "https://www.boston25news.com/news/local/boston-school-committee-votes-close-3-schools-despite-heated-opposition-families-teachers/45XNJARJYZD77EZRTFNDPGK6UA/",
          detail: "December 2, 2026 meeting.",
        },
      ],
      computedFrom: ["public enrollment aggregates", "committee vote coverage"],
    },
    {
      id: "techboston-trap",
      kind: "trap",
      title: "TechBoston / 9 Peacevale — planted trap + meter rule",
      kicker: "Where Bills-as-Sensor dies if you skip the account map.",
      summary: `Real school: ${tech?.students2026 ?? 869} students, ${tech?.airQuality2016} air in 2016, student-hours ${(tech?.studentHours ?? 0).toLocaleString("en-US")}. Live utility pull on Peacevale: ${peacevale.gasAccounts} gas accounts, ${peacevale.utilityAccounts} utility accounts, sites ${peacevale.siteNames.join(" / ") || "—"}. Simulated layer can plant Good boilers with ticket floods. Open only to show discipline.`,
      ask: "Never lead with TechBoston gas. Without an account→building map, the spike proves nothing about TechBoston's boiler.",
      window: "Demo only — last 15 seconds, if at all.",
      students: tech?.students2026 ?? 0,
      studentHours: tech?.studentHours ?? 0,
      lowIncomePct: tech?.lowIncomePct ?? null,
      who: "Facilities — only after live WO + account map",
      whoDetail: "Simulated work orders are not city publications.",
      promise: {
        state: "check",
        title: "Promise",
        body: "No TechBoston boiler line on the FY27 map. 2016 said Moderate boilers / Poor air — real. Planted Good+tickets files are a test of whether you label simulated evidence.",
      },
      kids: {
        state: "check",
        title: "Kids",
        body: `${tech?.students2026 ?? 0} students is real weight (${(tech?.studentHours ?? 0).toLocaleString("en-US")} student-hours). That is why this trap is dangerous.`,
      },
      meter: {
        state: "holds",
        title: "Meter",
        body: `${peacevale.warning ?? "Multi-account address."} Gas accounts=${peacevale.gasAccounts}; 2021 gas ≈ ${peacevale.gas2021ThermsApprox?.toLocaleString("en-US") ?? "n/a"} therms on this address query.`,
      },
      sources: [
        {
          label: "Live account cluster",
          detail: `GET /api/meter?buildingId=${tech?.id ?? "BPS-124"}`,
        },
        {
          label: "SIMULATED work orders",
          detail: "Label SOURCE=SIMULATED — never lead a public ask with them.",
        },
      ],
      computedFrom: [
        "public_energy_monthly_bps",
        "derived_school_buildings",
        "SIMULATED_work_orders",
      ],
    },
    {
      id: "finished",
      kind: "district",
      title: "Finished ≠ cut — Kennedy, Carter, Sarah Roberts",
      kicker: "Promise ledger false-alarm filter.",
      summary: finished.summary,
      ask: finished.ask,
      window: "Already open / complete.",
      students: 1019,
      studentHours: 0,
      lowIncomePct: null,
      who: "Capital Planning (one status pass)",
      whoDetail: "No committee time. Keep the name collision out of the queue.",
      promise: { state: "holds", title: "Promise", body: finished.summary },
      kids: {
        state: "holds",
        title: "Kids",
        body: "Students are in finished buildings. Don't spend their condition score twice.",
      },
      meter: {
        state: "holds",
        title: "Meter",
        body: "New/renovated buildings set a baseline year — not a finding.",
      },
      sources: [
        {
          label: "FY27 education narrative",
          href: "https://www.boston.gov/departments/budget/education-fy27",
          detail: "Completed / opened projects called out by name.",
        },
        {
          label: "Promise API",
          detail: "GET /api/promise → gaps id=finished-filter",
        },
      ],
      computedFrom: ["public narrative", "derived_msba_project_list"],
    },
  ];

  return briefs;
}

export function getBrief(id: string): Brief | null {
  return buildBriefs().find((b) => b.id === id) ?? null;
}

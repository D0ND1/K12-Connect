import signals from "@/lib/data/signals.json";

export type LensState = "gap" | "check" | "holds";

export type Lens = {
  state: LensState;
  title: string;
  body: string;
};

export type CaseKind = "building" | "district" | "trap";

export type SchoolCase = {
  id: string;
  kind: CaseKind;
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
};

export const builtOn = "December 5, 2026";

export const pitch = {
  line: "One brief. Three ledgers. Promise, kids, and the meter — before anyone ranks a building.",
  close:
    "Rankers sort the record. We check the promise, weight the kids, and read the meter.",
};

export const district = {
  students: signals.districtStudents2026,
  unnamed: {
    adoptedTotal: signals.unnamedFacilitiesLine.adoptedTotal,
    title: signals.unnamedFacilitiesLine.title,
    eventMapPresent: signals.unnamedFacilitiesLine.eventMapPresent,
    eventMapEducationDeduped:
      signals.unnamedFacilitiesLine.eventMapEducationDeduped,
  },
  medianEui: signals.medianBerdoEui2023,
};

const mel = signals.melKingCampuses;
const melReplace = mel.find((c) => c.boilers2016 === "Replace");
const tech = signals.techBoston;
const blackstone = signals.blackstone;
const topHours = signals.topStudentHours[0];

export const cases: SchoolCase[] = [
  {
    id: "mel-king",
    kind: "building",
    pin: true,
    title: "Melvin H. King South End Academy",
    kicker: "Promise + kids + meter on one school. The blend, not a side feature.",
    summary: `Formerly McKinley, split across three campuses. 2016 assessment: air quality Deficient / Poor, ventilation Deficient / Poor, and boilers marked Replace on the prep-high building. Eighty students remain (91.3% low income). The capital map showed Mel King Academy Design at $20.3M in FY25–FY26, then $500k in FY27 — while the city and Council already voted an MSBA Core statement of interest for 90 Warren Ave.`,
    ask: "Publish how Mel King is paid: MSBA Core if invited this December, city share, and whether any of the $664.65M unnamed facilities line covers Warren Ave. Do not leave families with only a $500k placeholder on the map.",
    window:
      "MSBA answer expected December 2026. If invited: eligibility mid-2027; construction called out as ~2031 in the April 15 memo.",
    students: 80,
    studentHours: Math.max(...mel.map((c) => c.studentHours)),
    lowIncomePct: 91.3,
    who: "Delavern Stanislaus (Capital Planning) → MSBA; mayor/Council for city share",
    whoDetail:
      "School Committee and Council already voted the SOI (April 15, 2026). Next public fact is the MSBA invite. Stanislaus wrote the memo; Public Facilities quoted ~61% reimbursement.",
    promise: {
      state: "gap",
      title: "Promise",
      body: `2016 need on the McKinley campuses: Deficient air and ventilation; boilers Replace on ${melReplace?.historicalName ?? "prep high"} (${melReplace?.id}). Capital map: Mel King Academy Design $20,257,000 (FY25–FY26) → $500,000 (FY27), still To Be Scheduled. Adopted plan also holds a $664.65M “several schools” line with no building names. Honest read: the map collapsed the design line; the Core path is live; the construction dollars are not yet named in public.`,
    },
    kids: {
      state: "gap",
      title: "Kids",
      body: `80 students in 2026, 91.3% low income — small headcount, extreme need. Student-hours on the Replace/Deficient campus = 80 × severity 4 = 320. A pure enrollment sort buries this school under Latin (2,382). A pure condition sort misses that the vote that matters is this month. Weight kids × severity or you will fund the wrong building.`,
    },
    meter: {
      state: "check",
      title: "Meter",
      body: `The SOI already claims systems and an obsolete building (MSBA priorities 5 and 7). That is enough to ask. Do not staple a gas chart to the wrong McKinley address while campuses are consolidating. ARP today co-funds roofs, windows/doors, and heat pumps — not a boiler swap. Mel King’s live path is Core, not an old boiler grant.`,
    },
    sources: [
      {
        label: "2016 BuildBPS rows (McKinley campuses)",
        detail: `BPS-097 / 125 / 131 in PUBLIC_schools_buildbps_2015-16.csv — AQ, ventilation, boilers.`,
      },
      {
        label: "Capital map FY25–FY27",
        detail: `Mel King Academy Design $20.257M → $500k in data/schools capital files.`,
      },
      {
        label: "SOI memo",
        href: "https://resources.finalsite.net/images/v1776096100/bostonpublicschoolsorg/shnijhann1oega0uroff/2026MSBACoreProgramMemo.pdf",
        detail: "April 15, 2026 — Stanislaus to School Committee.",
      },
      {
        label: "Unnamed facilities line",
        href: "https://www.boston.gov/sites/default/files/file/2026/10/Education_2.pdf",
        detail: "$664,650,000 — Implementation of Long-Term Facilities Plan at Several Schools.",
      },
    ],
  },
  {
    id: "student-hours-latin",
    kind: "building",
    title: topHours.name,
    kicker: "Student-hours on real 2016 ratings — not simulated tickets.",
    summary: `${topHours.students2026.toLocaleString("en-US")} students in 2026. 2016 assessment: air quality ${topHours.airQuality2016}, boilers ${topHours.boilers2016}. Student-hours = students × severity = ${topHours.studentHours.toLocaleString("en-US")} — #1 in the district on this measure.`,
    ask: "When capital and ARP lists are built, sort a working view by student-hours (enrollment × documented system severity), not by building score alone. Latin shows why: one Replace/Poor building hits thousands of students.",
    window: "Anytime a ranker or ARP shortlist is drafted.",
    students: topHours.students2026,
    studentHours: topHours.studentHours,
    lowIncomePct: topHours.lowIncomePct,
    who: "BPS Capital Planning + Public Facilities (shortlist design)",
    whoDetail:
      "This is a method ask, not a demand to jump Latin ahead of MSBA Core projects. It changes how the queue is ordered.",
    promise: {
      state: "check",
      title: "Promise",
      body: `2016 record already says boilers ${topHours.boilers2016} and air ${topHours.airQuality2016}. The promise ledger asks whether later capital plans and ARP rounds ever answered that row for this building — without erasing schools that have fewer students but worse equity numbers (see Mel King).`,
    },
    kids: {
      state: "gap",
      title: "Kids",
      body: `${topHours.students2026.toLocaleString("en-US")} students × severity ${topHours.severity} = ${topHours.studentHours.toLocaleString("en-US")} student-hours. That is the Student-Hours Lost idea as a number, computed on the event enrollment file × BuildBPS ratings.`,
    },
    meter: {
      state: "check",
      title: "Meter",
      body: `High enrollment sites often carry many utility accounts (Latin’s Louis Pasteur address is in the multi-account set). Use BERDO/site EUI as a corroborating flag only after account→building is confirmed — same rule as TechBoston/Peacevale.`,
    },
    sources: [
      {
        label: "BuildBPS 2015–16",
        detail: `${topHours.id} — boilers ${topHours.boilers2016}, air ${topHours.airQuality2016}.`,
      },
      {
        label: "Enrollment 2026",
        detail: `PUBLIC_enrollment_history.csv — ${topHours.students2026} students.`,
      },
      {
        label: "Computed board",
        detail: "lib/data/signals.json → topStudentHours (regenerate via scripts/rebuild-signals.py).",
      },
    ],
  },
  {
    id: "blackstone-meter",
    kind: "building",
    title: blackstone?.name ?? "Blackstone Elementary",
    kicker: "Bills as a sensor — high EUI + capital placeholder.",
    summary: `380 Shawmut Ave shows up as a high site-EUI school building in BERDO 2023 (~132.5 vs district school median ~${district.medianEui}). The FY27 capital map still has Blackstone School Renovation at $500k, To Be Scheduled. 2016 boilers were only Minor — the meter is the early warning, not a repeat of the condition table.`,
    ask: "Treat elevated EUI / gas load as a reason to inspect and to confirm whether Blackstone is inside the unnamed facilities line or still a $500k placeholder — after confirming which accounts belong to this building.",
    window: "FY28 capital drafting; ARP / heat-pump targeting.",
    students: blackstone?.students2026 ?? 0,
    studentHours: blackstone?.studentHours ?? 0,
    lowIncomePct: blackstone?.lowIncomePct ?? null,
    who: "Public Facilities + Capital Planning",
    whoDetail:
      "PFD owns account maps and invoices. Capital Planning owns whether the building is named in the $664.65M pool.",
    promise: {
      state: "gap",
      title: "Promise",
      body: `FY27 map: Blackstone School Renovation $500,000, To Be Scheduled. Not a named project in the narrative that accompanies the $664.65M line. Absence is a question, not automatic proof of cancellation.`,
    },
    kids: {
      state: "check",
      title: "Kids",
      body: `${(blackstone?.students2026 ?? 0).toLocaleString("en-US")} students in 2026, ${blackstone?.lowIncomePct}% low income. Severity from 2016 condition is moderate; the kids lens keeps them on the board while the meter is investigated.`,
    },
    meter: {
      state: "gap",
      title: "Meter",
      body: `BERDO 2023 site EUI ~132.5 at 380 Shawmut (~${(132.5 / district.medianEui).toFixed(1)}× median ${district.medianEui}). 2021 gas on that address also lands in the extreme tail of the monthly file. This is the Bills-as-Sensor idea: the invoice layer can flag heat trouble before the next FCA — if and only if accounts map cleanly.`,
    },
    sources: [
      {
        label: "BERDO 2023",
        detail: "data/schools/energy_berdo/PUBLIC_berdo_schools_2023.csv — 380 shawmut ave.",
      },
      {
        label: "FY27 capital map",
        detail: "Blackstone School Renovation $500k, To Be Scheduled.",
      },
      {
        label: "Enrollment 2026",
        detail: "Blackstone Elementary — PUBLIC_enrollment_history.csv.",
      },
    ],
  },
  {
    id: "unnamed-line",
    kind: "district",
    title: "Unnamed facilities line — $664.65M",
    kicker: "District-level promise ledger. Supports Mel King and Blackstone — not a replacement for them.",
    summary: `The adopted FY27–31 plan books $664,650,000 for “Implementation of Long-Term Facilities Plan at Several Schools,” all in FY28–31, with no school named. The event project map drops the row (no building to pin). Deduped named education projects on the map ≈ $579M; add this line ≈ $1.24B, which matches the city’s published BPS capital share.`,
    ask: "Before FY28 filing: publish which schools this line pays for and which year each starts. Until then, every building ranking is guessing about money with no address.",
    window: "FY28–31 spend; split becomes public when a plan or loan order names schools.",
    students: district.students,
    studentHours: 0,
    lowIncomePct: 68.3,
    who: "Mayor Michelle Wu / budget office",
    whoDetail:
      "Only the mayor proposes the split. Council can cut a loan order; it cannot insert a school. School Committee does not appropriate capital.",
    promise: {
      state: "gap",
      title: "Promise",
      body: "Authorizations on the adopted page: $224.2M already in hand, $5M FY27, $435.4M ahead. Status Implementation Underway. Event map education deduped ≈ $579.2M with no facilities-plan row. This is the Promise Ledger at district scale.",
    },
    kids: {
      state: "check",
      title: "Kids",
      body: `44,416 students district-wide in 2026 (down from 54,312 in 2015). Money spends FY28–31 — weight future enrollment, not a 2016 score alone, when arguing who the unnamed line should name first.`,
    },
    meter: {
      state: "holds",
      title: "Meter",
      body: "No building on the line → no meter. Energy evidence attaches only after a school is named.",
    },
    sources: [
      {
        label: "Adopted project page",
        href: "https://www.boston.gov/sites/default/files/file/2026/10/Education_2.pdf",
        detail: "$664,650,000 line.",
      },
      {
        label: "Event map",
        detail: "PUBLIC_capital_plan_fy27.csv — facilities-plan row absent; deduped education ≈ $579M.",
      },
    ],
  },
  {
    id: "closures",
    kind: "building",
    title: "Dec 2 closures — Charlestown, Egleston, East Boston EEC",
    kicker: "Kids lens stops a renovation ranker from fighting a vote.",
    summary:
      "On December 2, 2026 the School Committee voted to close Charlestown High, Greater Egleston, and East Boston Early Education Center (reported June 2028). About 838 students still enrolled in 2026 need a transition file. A condition ranker that says “renovate” here fights the committee.",
    ask: "Keep these buildings out of renovation queues drawn from the unnamed facilities line. Publish receiving schools for the 838 students while the current committee is still seated.",
    window: "Closures reported June 2028. Chair Robinson’s term ends January 2027.",
    students: 838,
    studentHours: 838,
    lowIncomePct: 75.1,
    who: "Mary Skipper (transition) · School Committee (record)",
    whoDetail:
      "Committee voted. Capital staff confirm no design money still targets these buildings. Families need receiving-school lists.",
    promise: {
      state: "holds",
      title: "Promise",
      body: "The vote is the record. No renovation line for these three on the FY27 map — keep it that way.",
    },
    kids: {
      state: "gap",
      title: "Kids",
      body: "838 students with an 18-month move. Student-hours here means transition seats, not boiler severity. Same idea, different unit.",
    },
    meter: {
      state: "holds",
      title: "Meter",
      body: "An energy spike does not reopen a closure vote. Receiving schools get their own briefs if systems fail.",
    },
    sources: [
      {
        label: "Coverage of the vote",
        href: "https://www.boston25news.com/news/local/boston-school-committee-votes-close-3-schools-despite-heated-opposition-families-teachers/45XNJARJYZD77EZRTFNDPGK6UA/",
        detail: "December 2, 2026 meeting.",
      },
    ],
  },
  {
    id: "techboston-trap",
    kind: "trap",
    title: "TechBoston / 9 Peacevale — planted trap + meter rule",
    kicker: "Where Bills-as-Sensor goes to die if you skip the account map.",
    summary: `Real school: ${tech.students2026} students, Poor air/ventilation in 2016, student-hours ${tech.studentHours.toLocaleString("en-US")}. Same address cluster (9 Peacevale Rd) shows a dozen gas accounts across Dorchester HS / DOT Annex / Unknown in the monthly file — including a ~374k-therm 2021 spike. Simulated layer also plants a “Good” boiler with 126 tickets. Open here only to show discipline.`,
    ask: "Never lead with TechBoston gas. If live work orders match the planted file, the fundable path is heat pump / Core — not an ARP boiler grant and not a multi-account invoice screenshot.",
    window: "Demo only — last 15 seconds, if at all.",
    students: tech.students2026,
    studentHours: tech.studentHours,
    lowIncomePct: tech.lowIncomePct,
    who: "Facilities — only after live WO + account map",
    whoDetail:
      "Simulated work orders are not city publications. Multi-account addresses are why the meter lens defaults to check, not gap.",
    promise: {
      state: "check",
      title: "Promise",
      body: "No TechBoston boiler line on the FY27 map. 2016 said Moderate boilers / Poor air — real. The planted Good+126 tickets file is a test of whether you label simulated evidence.",
    },
    kids: {
      state: "check",
      title: "Kids",
      body: `${tech.students2026} students is real weight (${tech.studentHours.toLocaleString("en-US")} student-hours). That is why this trap is dangerous — it looks urgent on the kids lens while the meter is contaminated.`,
    },
    meter: {
      state: "holds",
      title: "Meter",
      body: `9 Peacevale Rd: ${signals.peacevale.gasAccountsObserved}+ gas accounts across site names. 2021 gas ~${Math.round(signals.peacevale.gas2021ThermsApprox).toLocaleString("en-US")} therms on Dorchester HS’s row alone. Without an account→building map, the spike proves nothing about TechBoston’s boiler.`,
    },
    sources: [
      {
        label: "BuildBPS + enrollment",
        detail: "BPS-124 TechBoston — Poor AQ, Moderate boilers, 869 students.",
      },
      {
        label: "Monthly utility file",
        detail: "PUBLIC_energy_monthly_bps.csv — 9 Peacevale multi-account cluster.",
      },
      {
        label: "Simulated WOs",
        detail: "SIMULATED_work_orders.csv — planted tickets only.",
      },
    ],
  },
  {
    id: "finished",
    kind: "district",
    title: "Finished ≠ cut — Kennedy, Carter, Sarah Roberts",
    kicker: "Promise ledger false-alarm filter.",
    summary:
      "City narrative lists P.J. Kennedy addition, Carter opening (MSBA), and Sarah Roberts as done. They drop off renovation maps because the work finished. Kennedy Academy Envelope is a different school from Patrick J. Kennedy Elementary.",
    ask: "Mark them finished from the narrative so the next pass does not reopen them as cuts.",
    window: "Already open / complete.",
    students: 1019,
    studentHours: 0,
    lowIncomePct: null,
    who: "Capital Planning (one status pass)",
    whoDetail: "No committee time. Keep the name collision out of the queue.",
    promise: {
      state: "holds",
      title: "Promise",
      body: "Promise Ledger must track completions, not only gaps. Otherwise every missing row looks like a broken promise.",
    },
    kids: {
      state: "holds",
      title: "Kids",
      body: "Students are in finished buildings. Don’t spend their condition score twice.",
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
    ],
  },
];

export const board = signals.topStudentHours.map((b) => ({
  id: b.id,
  name: b.name,
  students: b.students2026,
  studentHours: b.studentHours,
  severity: b.severity,
  air: b.airQuality2016,
  boilers: b.boilers2016,
  lowIncomePct: b.lowIncomePct,
}));

export function money(n: number): string {
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    const rounded = Math.round(m * 100) / 100;
    if (Number.isInteger(rounded)) return `$${rounded.toFixed(0)}M`;
    return `$${rounded.toFixed(2).replace(/0$/, "")}M`;
  }
  if (n >= 1000) return `$${Math.round(n / 1000)}k`;
  if (n === 0) return "$0";
  return `$${n.toLocaleString("en-US")}`;
}

export function num(n: number): string {
  return n.toLocaleString("en-US");
}

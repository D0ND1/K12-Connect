import { getDb, num } from "@/lib/db";

export type CapitalHit = {
  year: "FY24" | "FY25" | "FY26" | "FY27";
  title: string;
  budget: number;
  status: string;
  expended: number;
  location: string | null;
  source: "public";
};

export type PromiseGap = {
  id: string;
  title: string;
  kind: "collapse" | "unnamed" | "placeholder" | "finished";
  state: "gap" | "check" | "holds";
  summary: string;
  trajectory: CapitalHit[];
  ask: string;
};

const UNNAMED = {
  title: "Implementation of Long-Term Facilities Plan at Several Schools",
  adoptedTotal: 664_650_000,
  spendThroughFy27: 0,
  sourceUrl:
    "https://www.boston.gov/sites/default/files/file/2026/10/Education_2.pdf",
};

function searchYear(
  table: string,
  year: CapitalHit["year"],
  needle: string,
): CapitalHit[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT project_title as title, total_budget as budget,
              publish_status as status, expended, location
       FROM ${table}
       WHERE lower(project_title) LIKE ?`,
    )
    .all(`%${needle.toLowerCase()}%`) as Record<string, unknown>[];
  return rows.map((r) => ({
    year,
    title: String(r.title || ""),
    budget: num(r.budget),
    status: String(r.status || ""),
    expended: num(r.expended),
    location: (r.location as string) || null,
    source: "public" as const,
  }));
}

export function melKingTrajectory(): CapitalHit[] {
  const hits = [
    ...searchYear("public_capital_plan_fy25", "FY25", "mel king"),
    ...searchYear("public_capital_plan_fy26", "FY26", "mel king"),
    ...searchYear("public_capital_plan_fy27", "FY27", "mel king"),
  ];
  return hits;
}

export function blackstoneTrajectory(): CapitalHit[] {
  return [
    ...searchYear("public_capital_plan_fy26", "FY26", "blackstone"),
    ...searchYear("public_capital_plan_fy27", "FY27", "blackstone"),
  ];
}

export function educationMapTotal(): number {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT project_title as title, total_budget as budget, department
       FROM public_capital_plan_fy27`,
    )
    .all() as Record<string, unknown>[];
  const seen = new Set<string>();
  let total = 0;
  for (const r of rows) {
    const title = String(r.title || "").trim();
    const dept = String(r.department || "").toLowerCase();
    const blob = `${title} ${dept}`.toLowerCase();
    if (!/(school|education|bps)/.test(blob)) continue;
    const key = title.toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    total += num(r.budget);
  }
  return total;
}

export function unnamedOnEventMap(): boolean {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT COUNT(*) as n FROM public_capital_plan_fy27
       WHERE lower(project_title) LIKE '%several schools%'
          OR lower(project_title) LIKE '%long-term facilities%'`,
    )
    .get() as { n: number };
  return num(row.n) > 0;
}

export function promiseLedger(): {
  unnamed: typeof UNNAMED & {
    eventMapPresent: boolean;
    eventMapEducationDeduped: number;
  };
  gaps: PromiseGap[];
} {
  const mel = melKingTrajectory();
  const blackstone = blackstoneTrajectory();
  const fy25 = mel.find((h) => h.year === "FY25");
  const fy27 = mel.find((h) => h.year === "FY27");

  const gaps: PromiseGap[] = [
    {
      id: "mel-king-design",
      title: "Mel King Academy Design",
      kind: "collapse",
      state: "gap",
      summary: `Capital map shows Mel King Academy Design at $${((fy25?.budget ?? 20_257_000) / 1e6).toFixed(3)}M in FY25, then $${((fy27?.budget ?? 500_000) / 1e3).toFixed(0)}k in FY27 — still ${fy27?.status || "To Be Scheduled"}. Core SOI path is live; construction dollars are not named on the map.`,
      trajectory: mel,
      ask: "Publish how Mel King is paid: MSBA Core if invited, city share, and whether any of the $664.65M unnamed facilities line covers 90 Warren Ave.",
    },
    {
      id: "unnamed-facilities-line",
      title: UNNAMED.title,
      kind: "unnamed",
      state: "gap",
      summary: `Adopted plan books $${(UNNAMED.adoptedTotal / 1e6).toFixed(2)}M for several schools with no school named, all spend FY28–31. Event map ${unnamedOnEventMap() ? "includes" : "drops"} the row. Deduped named education on the map ≈ $${(educationMapTotal() / 1e6).toFixed(1)}M.`,
      trajectory: [],
      ask: "Before FY28 filing: publish which schools this line pays for and which year each starts.",
    },
    {
      id: "blackstone-renovation",
      title: "Blackstone School Renovation",
      kind: "placeholder",
      state: "gap",
      summary: `FY27 map: Blackstone School Renovation $${((blackstone.find((h) => h.year === "FY27")?.budget ?? 500_000) / 1e3).toFixed(0)}k, To Be Scheduled — while BERDO flags high site EUI at 380 Shawmut.`,
      trajectory: blackstone,
      ask: "Confirm whether Blackstone sits inside the unnamed facilities line or remains a $500k placeholder.",
    },
    {
      id: "finished-filter",
      title: "Finished ≠ cut",
      kind: "finished",
      state: "holds",
      summary:
        "P.J. Kennedy addition, Carter (MSBA), and Sarah Roberts are called complete in the city narrative. Missing from renovation maps because the work finished — not because money vanished. Kennedy Academy Envelope ≠ Patrick J. Kennedy Elementary.",
      trajectory: [],
      ask: "Mark finished projects from the narrative so the next pass does not reopen them as cuts.",
    },
  ];

  return {
    unnamed: {
      ...UNNAMED,
      eventMapPresent: unnamedOnEventMap(),
      eventMapEducationDeduped: educationMapTotal(),
    },
    gaps,
  };
}

import { getSource, num } from "@/lib/backend/db";
import { containment, jaccard, titleKey, tokenSet } from "@/lib/backend/normalize";
import { cite, citePublic, claim, type Claim, type Evidence } from "@/lib/backend/evidence";

export type Fy = "FY24" | "FY25" | "FY26" | "FY27";

export type CapitalProject = {
  year: Fy;
  title: string;
  budget: number;
  status: string;
  expended: number;
  location: string | null;
  department: string | null;
  titleTokens: string;
};

export type SlipKind =
  | "collapse"
  | "grow"
  | "stable"
  | "vanished"
  | "appeared"
  | "status_change"
  | "unnamed_absent";

export type CapitalSlip = {
  id: string;
  kind: SlipKind;
  title: string;
  matchedTitles: string[];
  fromYear?: Fy;
  toYear?: Fy;
  fromBudget?: number;
  toBudget?: number;
  deltaPct?: number | null;
  statusFrom?: string;
  statusTo?: string;
  claim: Claim;
};

const TABLES: { year: Fy; table: string }[] = [
  { year: "FY24", table: "public_capital_plan_fy24" },
  { year: "FY25", table: "public_capital_plan_fy25" },
  { year: "FY26", table: "public_capital_plan_fy26" },
  { year: "FY27", table: "public_capital_plan_fy27" },
];

function loadYear(year: Fy, table: string): CapitalProject[] {
  const db = getSource();
  // FY24 uses PascalCase / Project_Title__; FY25–27 use project_title.
  const sql =
    year === "FY24"
      ? `SELECT Project_Title__ as title, Total_Budget as budget,
                Status as status, Expended as expended, Location as location,
                Department as department
         FROM ${table}`
      : `SELECT project_title as title, total_budget as budget,
                publish_status as status, expended, location, department
         FROM ${table}`;
  try {
    const rows = db.prepare(sql).all() as Record<string, unknown>[];
    return rows
      .map((r) => {
        const title = String(r.title || "").trim();
        if (!title) return null;
        return {
          year,
          title,
          budget: num(r.budget),
          status: String(r.status || ""),
          expended: num(r.expended),
          location: (r.location as string) || null,
          department: (r.department as string) || null,
          titleTokens: titleKey(title),
        } satisfies CapitalProject;
      })
      .filter(Boolean) as CapitalProject[];
  } catch {
    return [];
  }
}

function isSchoolish(p: CapitalProject): boolean {
  const blob = `${p.title} ${p.department || ""}`.toLowerCase();
  return /school|education|bps|academy|elementary|high/.test(blob);
}

function bestMatch(
  needle: CapitalProject,
  hay: CapitalProject[],
): { project: CapitalProject; score: number } | null {
  const a = tokenSet(needle.title);
  let best: { project: CapitalProject; score: number } | null = null;
  for (const cand of hay) {
    const b = tokenSet(cand.title);
    const score = Math.max(jaccard(a, b), containment(a, b) * 0.95);
    if (!best || score > best.score) best = { project: cand, score };
  }
  if (!best || best.score < 0.45) return null;
  return best;
}

export function loadCapitalUniverse(): Record<Fy, CapitalProject[]> {
  const out = {} as Record<Fy, CapitalProject[]>;
  for (const t of TABLES) {
    out[t.year] = loadYear(t.year, t.table).filter(isSchoolish);
  }
  return out;
}

export function detectSlips(): CapitalSlip[] {
  const years = loadCapitalUniverse();
  const slips: CapitalSlip[] = [];

  // Pairwise FY25→FY27 and FY26→FY27 for school projects
  const pairs: [Fy, Fy][] = [
    ["FY25", "FY27"],
    ["FY26", "FY27"],
  ];

  const seen = new Set<string>();

  for (const [fromY, toY] of pairs) {
    const from = years[fromY] || [];
    const to = years[toY] || [];
    for (const p of from) {
      const m = bestMatch(p, to);
      if (!m) {
        const id = `vanish:${fromY}:${p.titleTokens}`;
        if (seen.has(id)) continue;
        seen.add(id);
        const evidence: Evidence[] = [
          citePublic({
            sourceClass: "public",
            table: `public_capital_plan_${fromY.toLowerCase()}`,
            key: p.title,
            field: "total_budget",
            excerpt: `${fromY} ${p.title} = $${p.budget.toLocaleString("en-US")} (${p.status})`,
            rule: "no FY27 title match with jaccard/containment ≥ 0.45",
          }),
        ];
        // Skip vanish for tiny annual programs noise — keep material budgets
        if (p.budget < 250_000) continue;
        slips.push({
          id,
          kind: "vanished",
          title: p.title,
          matchedTitles: [],
          fromYear: fromY,
          toYear: toY,
          fromBudget: p.budget,
          statusFrom: p.status,
          claim: claim(
            "capital.vanished",
            { from: p.budget, to: null },
            evidence,
            {
              confidence: 0.55,
              state: "check",
              note: "Title missing on later map — could be finished, renamed, or rolled into unnamed pool. Confirm before calling a cut.",
            },
          ),
        });
        continue;
      }

      const q = m.project;
      const id = `pair:${fromY}:${toY}:${p.titleTokens}`;
      if (seen.has(`pair:${p.titleTokens}:${q.titleTokens}`)) continue;
      seen.add(`pair:${p.titleTokens}:${q.titleTokens}`);

      const delta =
        p.budget > 0 ? (q.budget - p.budget) / p.budget : q.budget > 0 ? 1 : 0;
      let kind: SlipKind = "stable";
      if (delta <= -0.5) kind = "collapse";
      else if (delta >= 0.5) kind = "grow";
      else if (p.status && q.status && p.status !== q.status) kind = "status_change";

      if (kind === "stable" && Math.abs(delta) < 0.05) continue;

      const evidence: Evidence[] = [
        citePublic({
          sourceClass: "public",
          table: `public_capital_plan_${fromY.toLowerCase()}`,
          key: p.title,
          field: "total_budget",
          excerpt: `${fromY}: $${p.budget.toLocaleString("en-US")} · ${p.status}`,
        }),
        citePublic({
          sourceClass: "public",
          table: `public_capital_plan_${toY.toLowerCase()}`,
          key: q.title,
          field: "total_budget",
          excerpt: `${toY}: $${q.budget.toLocaleString("en-US")} · ${q.status}`,
          rule: `matched score=${m.score.toFixed(2)}`,
        }),
      ];

      slips.push({
        id,
        kind,
        title: q.title || p.title,
        matchedTitles: [p.title, q.title],
        fromYear: fromY,
        toYear: toY,
        fromBudget: p.budget,
        toBudget: q.budget,
        deltaPct: Math.round(delta * 1000) / 10,
        statusFrom: p.status,
        statusTo: q.status,
        claim: claim(
          `capital.${kind}`,
          { from: p.budget, to: q.budget, deltaPct: Math.round(delta * 1000) / 10 },
          evidence,
          {
            confidence: Math.min(0.95, 0.5 + m.score / 2),
            state: kind === "collapse" ? "gap" : "check",
            note:
              kind === "collapse"
                ? "Map budget collapsed ≥50%. Ask whether dollars moved to MSBA Core, unnamed pool, or were deferred — do not claim cancellation without a named path."
                : undefined,
          },
        ),
      });
    }
  }

  // Unnamed line absence
  const fy27 = years.FY27 || [];
  const present = fy27.some((p) =>
    /several schools|long-term facilities/i.test(p.title),
  );
  slips.push({
    id: "unnamed-facilities-line",
    kind: "unnamed_absent",
    title: "Implementation of Long-Term Facilities Plan at Several Schools",
    matchedTitles: [],
    toYear: "FY27",
    fromBudget: 664_650_000,
    toBudget: present ? fy27.find((p) => /several schools/i.test(p.title))?.budget : 0,
    claim: claim(
      "capital.unnamed",
      {
        adoptedTotal: 664_650_000,
        eventMapPresent: present,
      },
      [
        cite({
          sourceClass: "adopted_pdf",
          excerpt:
            "$664,650,000 — Implementation of Long-Term Facilities Plan at Several Schools (Education_2.pdf)",
          asOf: "FY27 adopted",
        }),
        citePublic({
          sourceClass: "public",
          table: "public_capital_plan_fy27",
          field: "project_title",
          excerpt: present
            ? "Matching title found on event map"
            : "No matching 'several schools' / long-term facilities title on FY27 event map",
          rule: "eventMapPresent = COUNT(title match) > 0",
        }),
      ],
      {
        confidence: 0.9,
        state: present ? "check" : "gap",
        note: "District Promise Ledger support case — not the whole product.",
      },
    ),
  });

  // Sort: collapses first, then unnamed, then others by |delta|
  slips.sort((a, b) => {
    const rank = (k: SlipKind) =>
      k === "collapse" ? 0 : k === "unnamed_absent" ? 1 : k === "vanished" ? 2 : 3;
    const d = rank(a.kind) - rank(b.kind);
    if (d !== 0) return d;
    return Math.abs(b.deltaPct || 0) - Math.abs(a.deltaPct || 0);
  });

  return slips;
}

export function searchCapital(needle: string): CapitalProject[] {
  const years = loadCapitalUniverse();
  const out: CapitalProject[] = [];
  const q = needle.toLowerCase().trim();
  if (!q) return out;
  for (const list of Object.values(years)) {
    for (const p of list) {
      if (p.title.toLowerCase().includes(q)) out.push(p);
    }
  }
  return out.sort((a, b) => a.year.localeCompare(b.year));
}

/**
 * Smart capital search for a building: try distinctive name tokens first,
 * then fall back to shorter needles. Avoids "Blackstone Elementary" zero-hits
 * when the map title is just "Blackstone…".
 */
export function searchCapitalForBuilding(entity: {
  name: string;
  historicalName?: string;
}): CapitalProject[] {
  const stop = new Set([
    "school",
    "elementary",
    "high",
    "middle",
    "academy",
    "preparatory",
    "the",
    "of",
    "and",
  ]);
  const tokens = `${entity.name} ${entity.historicalName || ""}`
    .split(/\s+/)
    .map((t) => t.replace(/[^a-zA-Z0-9'-]/g, ""))
    .filter((t) => t.length > 2 && !stop.has(t.toLowerCase()));
  const tried = new Set<string>();
  const out: CapitalProject[] = [];
  const seen = new Set<string>();
  const tryNeedle = (needle: string) => {
    const key = needle.toLowerCase();
    if (!key || tried.has(key)) return;
    tried.add(key);
    for (const p of searchCapital(needle)) {
      const id = `${p.year}:${p.title}`;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push(p);
    }
  };
  // Longest distinctive tokens first (e.g. Blackstone, Melvin, King)
  for (const t of [...tokens].sort((a, b) => b.length - a.length)) tryNeedle(t);
  if (tokens[0]) tryNeedle(tokens[0]);
  return out.sort((a, b) => a.year.localeCompare(b.year));
}

export function educationMapDeduped(): number {
  const fy27 = loadCapitalUniverse().FY27 || [];
  const seen = new Set<string>();
  let total = 0;
  for (const p of fy27) {
    const key = p.title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    total += p.budget;
  }
  return total;
}

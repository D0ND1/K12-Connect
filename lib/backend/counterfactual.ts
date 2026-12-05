import { listEntities } from "@/lib/backend/entities";
import { calendarUrgency } from "@/lib/backend/calendar";
import { accountMapFromWarehouse, ensureWarehouse } from "@/lib/backend/warehouse";

export type SortKey = "studentHours" | "severity" | "equityHours" | "eui" | "lowIncome";

export type CounterfactualResult = {
  method: string;
  asOf: string;
  sorts: Record<
    SortKey,
    {
      top10: { id: string; name: string; value: number }[];
      includesMelKing: boolean;
      includesTechBoston: boolean;
      melKingRank: number | null;
      techBostonRank: number | null;
    }
  >;
  missedByHoursAlone: { id: string; name: string; reason: string }[];
  trapRisesOnEuiOrSeverity: { id: string; name: string; reason: string }[];
  verdict: string;
};

const MEL = new Set(["BPS-097", "BPS-125", "BPS-131"]);
const TECH = "BPS-124";

/**
 * Counterfactual auditor: what each naive sort funds — and who it misses.
 * This is the product's anti-ranker proof, grounded in the same live entities.
 */
export function runCounterfactualAudit(): CounterfactualResult {
  ensureWarehouse();
  const entities = listEntities().filter((e) => e.students2026 > 0);

  function rank(key: SortKey) {
    const scored = entities
      .map((e) => {
        let value = 0;
        if (key === "studentHours") value = e.studentHours;
        else if (key === "severity") value = e.severity;
        else if (key === "equityHours") value = e.equityHours;
        else if (key === "eui") value = e.siteEui2023 ?? 0;
        else value = e.lowIncomePct ?? 0;
        return { id: e.id, name: e.name, value };
      })
      .sort((a, b) => b.value - a.value);
    const top10 = scored.slice(0, 10);
    const melIdx = scored.findIndex((s) => MEL.has(s.id));
    const techIdx = scored.findIndex((s) => s.id === TECH);
    return {
      top10,
      includesMelKing: melIdx >= 0 && melIdx < 10,
      includesTechBoston: techIdx >= 0 && techIdx < 10,
      melKingRank: melIdx >= 0 ? melIdx + 1 : null,
      techBostonRank: techIdx >= 0 ? techIdx + 1 : null,
    };
  }

  const sorts = {
    studentHours: rank("studentHours"),
    severity: rank("severity"),
    equityHours: rank("equityHours"),
    eui: rank("eui"),
    lowIncome: rank("lowIncome"),
  };

  const missedByHoursAlone = entities
    .filter((e) => {
      const cal = calendarUrgency(e.id).score;
      return cal >= 0.5 && e.studentHours < 2000;
    })
    .map((e) => ({
      id: e.id,
      name: e.name,
      reason: `Calendar urgency ${calendarUrgency(e.id).score} with only ${e.studentHours} student-hours — hours-alone sort buries the live decision window.`,
    }))
    .slice(0, 8);

  const trapRisesOnEuiOrSeverity: { id: string; name: string; reason: string }[] =
    [];
  const tech = entities.find((e) => e.id === TECH);
  if (tech) {
    const map = accountMapFromWarehouse(TECH);
    if (map.tier === "low") {
      trapRisesOnEuiOrSeverity.push({
        id: tech.id,
        name: tech.name,
        reason: `Account map HOLD (gas=${map.gasAccounts}, utility=${map.utilityAccounts}). Any EUI/gas-led shortlist that elevates TechBoston is contaminated.`,
      });
    }
  }

  const melRankHours = sorts.studentHours.melKingRank;
  const verdict =
    melRankHours != null && melRankHours > 10
      ? `Student-hours alone ranks Mel King #${melRankHours} — outside a top-10 shortlist — while the MSBA window is live. That is the ranker failure K12-Connect exists to catch.`
      : `Compare sorts: Mel King hours-rank=${melRankHours}; TechBoston hours-rank=${sorts.studentHours.techBostonRank}.`;

  return {
    method:
      "Counterfactual shortlists under single-axis sorts vs decision-calendar + account-map gates (anti-ranker audit).",
    asOf: new Date().toISOString(),
    sorts,
    missedByHoursAlone,
    trapRisesOnEuiOrSeverity,
    verdict,
  };
}

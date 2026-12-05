import { NextResponse } from "next/server";
import { productMeta } from "@/lib/backend/briefs";
import {
  ensureWarehouse,
  slipsFromWarehouse,
  studentHoursFromWarehouse,
} from "@/lib/backend/warehouse";
import { paretoFrontier } from "@/lib/backend/pareto";
import { runCounterfactualAudit } from "@/lib/backend/counterfactual";
import { allocatePromiseDebt } from "@/lib/backend/promise-debt";
import { fuseBuilding } from "@/lib/backend/fuse";

export async function GET() {
  const meta = ensureWarehouse();
  const slips = slipsFromWarehouse() as {
    id: string;
    kind: string;
    title: string;
  }[];
  const { frontier, method: paretoMethod } = paretoFrontier();
  const audit = runCounterfactualAudit();
  const debt = allocatePromiseDebt(8);
  const melFuse = fuseBuilding("BPS-097");
  return NextResponse.json({
    product: productMeta(),
    warehouse: meta,
    studentHoursTop: studentHoursFromWarehouse(5),
    equityHoursTop: studentHoursFromWarehouse(5, "equity"),
    promiseGaps: slips
      .filter((s) => s.kind === "collapse" || s.kind === "unnamed_absent")
      .slice(0, 8)
      .map((s) => ({ id: s.id, title: s.title, kind: s.kind })),
    antiRanker: {
      paretoMethod,
      frontierCount: frontier.length,
      frontierSample: frontier.slice(0, 6).map((p) => ({
        id: p.id,
        name: p.name,
        axes: p.axes,
      })),
      auditVerdict: audit.verdict,
      melKingHoursRank: audit.sorts.studentHours.melKingRank,
      promiseDebtMelMass: debt.melKingClusterAttentionMass,
      melFusedNeed: melFuse?.posterior ?? null,
    },
  });
}

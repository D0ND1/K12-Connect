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
import { buildDistrictDesk } from "@/lib/backend/district";

export async function GET() {
  const meta = ensureWarehouse();
  const slips = slipsFromWarehouse() as {
    id: string;
    kind: string;
    title: string;
  }[];
  const desk = buildDistrictDesk();
  const { frontier, method: paretoMethod } = paretoFrontier();
  const audit = runCounterfactualAudit();
  const debt = allocatePromiseDebt(8);
  return NextResponse.json({
    product: productMeta(desk),
    warehouse: meta,
    studentHoursTop: studentHoursFromWarehouse(5),
    equityHoursTop: studentHoursFromWarehouse(5, "equity"),
    promiseGaps: slips
      .filter((s) => s.kind === "collapse" || s.kind === "unnamed_absent")
      .slice(0, 12)
      .map((s) => ({ id: s.id, title: s.title, kind: s.kind })),
    desk: {
      stats: desk.stats,
      queueTop: desk.queue.slice(0, 10).map((q) => ({
        id: q.id,
        lane: q.lane,
        title: q.title,
        priority: Math.round(q.priority),
      })),
      neighborhoods: desk.neighborhoods.slice(0, 6),
    },
    antiRanker: {
      paretoMethod,
      frontierCount: frontier.length,
      frontierSample: frontier.slice(0, 6).map((p) => ({
        id: p.id,
        name: p.name,
        axes: p.axes,
      })),
      auditVerdict: audit.verdict,
      promiseDebtTop: debt.allocations.slice(0, 5).map((a) => ({
        name: a.name,
        mass: a.attentionMass,
      })),
    },
  });
}

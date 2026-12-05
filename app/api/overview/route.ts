import { NextResponse } from "next/server";
import { productMeta } from "@/lib/backend/briefs";
import {
  ensureWarehouse,
  slipsFromWarehouse,
  studentHoursFromWarehouse,
  warehouseIntegrity,
  getMeta,
} from "@/lib/backend/warehouse";
import { paretoFrontier } from "@/lib/backend/pareto";
import { runCounterfactualAudit } from "@/lib/backend/counterfactual";
import { allocatePromiseDebt } from "@/lib/backend/promise-debt";
import { buildDistrictDesk } from "@/lib/backend/district";
import { bostonMsbaProjects } from "@/lib/backend/signals";
import { listPulsesFromWarehouse, neighborhoodsFromWarehouse } from "@/lib/backend/ops-layer";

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
  const msba = bostonMsbaProjects();
  const pulses = listPulsesFromWarehouse(12);
  const integrity = warehouseIntegrity();
  return NextResponse.json({
    product: productMeta(desk),
    warehouse: getMeta() ?? meta,
    integrity,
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
    signals: {
      method: "Building pulse from PUBLIC enrollment/EUI trends + BuildBPS + MSBA + meter maps",
      pressureTop: pulses,
      neighborhoods: neighborhoodsFromWarehouse().slice(0, 8),
      msba: {
        count: msba.length,
        linked: msba.filter((m) => m.buildingId).length,
      },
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

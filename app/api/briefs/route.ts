import { NextResponse } from "next/server";
import { buildBriefs, productMeta } from "@/lib/engine/briefs";
import { studentHoursBoard } from "@/lib/engine/student-hours";


export async function GET() {
  const briefs = buildBriefs();
  const board = studentHoursBoard(8).map((b) => ({
    id: b.id,
    name: b.name,
    students: b.students2026,
    studentHours: b.studentHours,
    severity: b.severity,
    air: b.airQuality2016,
    boilers: b.boilers2016,
    lowIncomePct: b.lowIncomePct,
  }));
  return NextResponse.json({
    product: productMeta(),
    briefs,
    board,
  });
}

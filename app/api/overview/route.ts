import { NextResponse } from "next/server";
import { productMeta } from "@/lib/engine/briefs";
import { studentHoursBoard } from "@/lib/engine/student-hours";
import { highEuiBoard } from "@/lib/engine/meter";
import { promiseLedger } from "@/lib/engine/promise";


export async function GET() {
  const meta = productMeta();
  const top = studentHoursBoard(5).map((b) => ({
    id: b.id,
    name: b.name,
    students2026: b.students2026,
    studentHours: b.studentHours,
    severity: b.severity,
  }));
  const ledger = promiseLedger();
  return NextResponse.json({
    product: meta,
    studentHoursTop: top,
    promiseGaps: ledger.gaps.map((g) => ({
      id: g.id,
      title: g.title,
      kind: g.kind,
      state: g.state,
    })),
    highEuiTop: highEuiBoard(5),
  });
}

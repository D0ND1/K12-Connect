import { NextResponse } from "next/server";
import { studentHoursBoard } from "@/lib/engine/student-hours";


export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const limit = Math.min(Number(searchParams.get("limit") || 25), 141);
  const board = studentHoursBoard(limit);
  return NextResponse.json({
    formula: "studentHours = enrollment_sy2026 × max(severity of air, boilers, ventilation)",
    severityMap: {
      Replace: 4,
      Deficient: 4,
      Poor: 3,
      Moderate: 2,
      Fair: 2,
      Minor: 1,
      Adequate: 1,
      Good: 1,
    },
    source: "public+derived",
    count: board.length,
    board,
  });
}

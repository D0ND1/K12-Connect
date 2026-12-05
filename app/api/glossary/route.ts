import { NextResponse } from "next/server";
import { glossary } from "@/lib/backend/multi-explain";
import { readBoardHeaders } from "@/lib/backend/api-guard";

/** Multi-audience glossary — plain / desk / technical for core K12 terms. */
export async function GET(request: Request) {
  const term = new URL(request.url).searchParams.get("term");
  return NextResponse.json(glossary(term), { headers: readBoardHeaders(300) });
}

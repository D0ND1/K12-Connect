import { NextResponse } from "next/server";
import { materializeWarehouse } from "@/lib/backend/warehouse";

export async function POST() {
  const meta = materializeWarehouse();
  return NextResponse.json({ ok: true, meta });
}

export async function GET() {
  // Allow GET for demo / ops convenience in this hackathon pack
  const meta = materializeWarehouse();
  return NextResponse.json({ ok: true, meta });
}

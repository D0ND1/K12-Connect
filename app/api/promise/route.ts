import { NextResponse } from "next/server";
import { promiseLedger } from "@/lib/engine/promise";


export async function GET() {
  return NextResponse.json({
    product: "K12-Connect",
    lens: "promise",
    source: "public capital maps FY24–FY27 + adopted Education PDF for unnamed line",
    ...promiseLedger(),
  });
}

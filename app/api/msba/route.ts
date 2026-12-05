import { NextResponse } from "next/server";
import { ensureWarehouse } from "@/lib/backend/warehouse";
import { normalizeBuildingId } from "@/lib/backend/entities";
import { bostonMsbaProjects, msbaForBuilding } from "@/lib/backend/signals";

export async function GET(request: Request) {
  ensureWarehouse();
  const { searchParams } = new URL(request.url);
  const buildingId = searchParams.get("buildingId");
  if (buildingId) {
    const id = normalizeBuildingId(buildingId);
    return NextResponse.json({
      sourceClass: "derived",
      table: "derived_msba_project_list",
      buildingId: id,
      links: msbaForBuilding(id),
    });
  }
  const projects = bostonMsbaProjects();
  const linked = projects.filter((p) => p.buildingId).length;
  return NextResponse.json({
    sourceClass: "derived",
    table: "derived_msba_project_list",
    method: "Boston MSBA rows matched to BPS buildings via token Jaccard ≥ 0.35",
    count: projects.length,
    linked,
    unlinked: projects.length - linked,
    projects,
  });
}

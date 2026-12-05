import { listBuildings, type BuildingRow } from "@/lib/engine/buildings";

export function studentHoursBoard(limit = 25): BuildingRow[] {
  return [...listBuildings()]
    .filter((b) => b.students2026 > 0)
    .sort((a, b) => b.studentHours - a.studentHours)
    .slice(0, limit);
}

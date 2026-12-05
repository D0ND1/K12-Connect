import type { SourceClass } from "@/lib/backend/evidence";

/**
 * Infer ledger class from SQLite table naming in schools.sqlite.
 * Simulated tables exist in the source DB but must never back public promise claims.
 */
export function classifyTable(table?: string | null): SourceClass | null {
  if (!table) return null;
  const t = table.toLowerCase();
  if (t.startsWith("simulated_")) return "simulated";
  if (t.startsWith("public_")) return "public";
  if (t.startsWith("derived_")) return "derived";
  if (t.startsWith("k12_")) return "computed";
  return null;
}

export function isSimulatedTable(table?: string | null): boolean {
  return classifyTable(table) === "simulated";
}

/**
 * Guard for promise / capital / meter claims that must not launder SIMULATED as PUBLIC.
 * Returns a corrected sourceClass; never silently upgrades simulated → public.
 */
export function coerceSourceClass(
  sourceClass: SourceClass,
  table?: string | null,
): SourceClass {
  if (isSimulatedTable(table)) return "simulated";
  const inferred = classifyTable(table);
  if (
    inferred === "public" ||
    inferred === "derived" ||
    inferred === "computed"
  ) {
    // Table prefix wins when caller mislabels public/derived as simulated.
    if (sourceClass === "simulated") return inferred;
  }
  return sourceClass;
}

/** Hard refuse — use when building promise-facing evidence. */
export function assertNotSimulated(
  table: string | undefined,
  context: string,
): void {
  if (isSimulatedTable(table)) {
    throw new Error(
      `SIMULATED table blocked from ${context}: ${table}. Use PUBLIC/DERIVED only.`,
    );
  }
}

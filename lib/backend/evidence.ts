import { createHash } from "node:crypto";
import { coerceSourceClass, isSimulatedTable } from "@/lib/backend/source-class";

export type SourceClass = "public" | "derived" | "simulated" | "adopted_pdf" | "computed";

export type Evidence = {
  id: string;
  sourceClass: SourceClass;
  table?: string;
  key?: string;
  field?: string;
  excerpt: string;
  asOf?: string;
  rule?: string;
};

export type Claim<T = unknown> = {
  claimId: string;
  kind: string;
  value: T;
  confidence: number; // 0..1
  state: "gap" | "check" | "holds";
  evidence: Evidence[];
  note?: string;
};

export function evidenceId(parts: Omit<Evidence, "id">): string {
  const h = createHash("sha1");
  h.update(
    JSON.stringify([
      parts.sourceClass,
      parts.table,
      parts.key,
      parts.field,
      parts.excerpt,
      parts.rule,
    ]),
  );
  return h.digest("hex").slice(0, 12);
}

export function cite(parts: Omit<Evidence, "id">): Evidence {
  const sourceClass = coerceSourceClass(parts.sourceClass, parts.table);
  const normalized = { ...parts, sourceClass };
  return { id: evidenceId(normalized), ...normalized };
}

/**
 * Cite a PUBLIC/DERIVED/adopted ledger for promise-facing claims.
 * Throws if the table is SIMULATED — never launder Trap data as public.
 */
export function citePublic(parts: Omit<Evidence, "id">): Evidence {
  if (isSimulatedTable(parts.table) || parts.sourceClass === "simulated") {
    throw new Error(
      `citePublic refused SIMULATED evidence (table=${parts.table || "—"})`,
    );
  }
  const sourceClass =
    parts.sourceClass === "derived" || parts.sourceClass === "adopted_pdf"
      ? parts.sourceClass
      : "public";
  return cite({ ...parts, sourceClass });
}

export function claim<T>(
  kind: string,
  value: T,
  evidence: Evidence[],
  opts: {
    confidence: number;
    state: Claim["state"];
    note?: string;
  },
): Claim<T> {
  // Promise / capital / meter kinds cannot carry simulated evidence as public.
  if (/^(promise|slip|meter|debt)\./.test(kind)) {
    for (const e of evidence) {
      if (isSimulatedTable(e.table) || e.sourceClass === "simulated") {
        throw new Error(
          `Claim ${kind} blocked: SIMULATED evidence ${e.table || e.id}`,
        );
      }
    }
  }
  const claimId = createHash("sha1")
    .update(kind + JSON.stringify(value) + evidence.map((e) => e.id).join(""))
    .digest("hex")
    .slice(0, 12);
  return {
    claimId,
    kind,
    value,
    confidence: opts.confidence,
    state: opts.state,
    evidence,
    note: opts.note,
  };
}

/** Audit helper — true if any evidence row is simulated. */
export function claimHasSimulated(c: Claim): boolean {
  return c.evidence.some(
    (e) => e.sourceClass === "simulated" || isSimulatedTable(e.table),
  );
}

import { createHash } from "node:crypto";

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
  return { id: evidenceId(parts), ...parts };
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

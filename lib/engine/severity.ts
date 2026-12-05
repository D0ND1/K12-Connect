export type SeverityLabel =
  | "Replace"
  | "Deficient"
  | "Poor"
  | "Moderate"
  | "Fair"
  | "Minor"
  | "Adequate"
  | "Good"
  | "Excellent"
  | string;

const MAP: Record<string, number> = {
  replace: 4,
  deficient: 4,
  poor: 3,
  moderate: 2,
  fair: 2,
  minor: 1,
  adequate: 1,
  good: 1,
  excellent: 1,
};

export function severityOf(label: string | null | undefined): number {
  if (!label) return 1;
  return MAP[label.trim().toLowerCase()] ?? 1;
}

export function systemSeverity(parts: {
  air?: string | null;
  boilers?: string | null;
  ventilation?: string | null;
}): number {
  return Math.max(
    severityOf(parts.air),
    severityOf(parts.boilers),
    severityOf(parts.ventilation),
  );
}

export type LensState = "gap" | "check" | "holds";

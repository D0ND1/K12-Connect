/**
 * Roland school-health score — same weights and bands as prototype/app.js.
 * Map pins and school.html must agree; do not invent a second formula.
 */

const CONDITION_SCORE: Record<string, number> = {
  good: 5,
  adequate: 4,
  fair: 3,
  moderate: 3,
  minor: 4,
  poor: 2,
  // 2016 BuildBPS "Deficient/Replace" is serious but not an automatic 1★ —
  // reserve Critical/Urgent for stacked pressure, not a single old label.
  deficient: 2,
  replace: 2,
};

export type RolandHealth = {
  stars: number;
  outOf: 5;
  label: string;
  emoji: string;
  /** Weighted points before rounding (score × weightPercent summed). */
  hundredths: number;
};

function conditionScore(label: string | null | undefined): number | null {
  if (!label) return null;
  return CONDITION_SCORE[String(label).toLowerCase().trim()] ?? 3;
}

function hoursLostScore(studentHours: number): number {
  // studentHours = enrollment × severity (pressure), not literal lost class hours.
  if (studentHours <= 800) return 5;
  if (studentHours <= 1600) return 4;
  if (studentHours <= 2800) return 3;
  if (studentHours <= 4500) return 2;
  return 1;
}

function affectedScore(severity: number, students: number): number {
  if (severity <= 1) return 5;
  if (severity === 2) return 4;
  if (severity === 3) return students >= 700 ? 2 : 3;
  if (severity >= 4) return students >= 500 ? 2 : 3;
  return 3;
}

function plantScore(
  boilers: string | null | undefined,
  ventilation: string | null | undefined,
): number {
  const parts = [conditionScore(boilers), conditionScore(ventilation)].filter(
    (v): v is number => v != null,
  );
  if (!parts.length) return 4; // unknown systems ≠ automatic drag
  return Math.round(parts.reduce((a, b) => a + b, 0) / parts.length);
}

export function healthLabel(stars: number): string {
  if (stars >= 5) return "Doing great";
  if (stars === 4) return "Holding steady";
  if (stars === 3) return "Needs attention";
  if (stars === 2) return "Urgent gaps";
  return "Critical gaps";
}

export function healthEmoji(stars: number): string {
  if (stars >= 5) return "😄";
  if (stars === 4) return "🙂";
  if (stars === 3) return "😐";
  if (stars === 2) return "😟";
  return "😣";
}

export function rolandHealth(input: {
  airQuality2016?: string | null;
  boilers2016?: string | null;
  ventilation2016?: string | null;
  studentHours?: number | null;
  severity?: number | null;
  students2026?: number | null;
}): RolandHealth {
  const airRaw = conditionScore(input.airQuality2016);
  const air = airRaw == null ? 4 : airRaw;
  const hours = hoursLostScore(Number(input.studentHours) || 0);
  const plant = plantScore(input.boilers2016, input.ventilation2016);
  const affected = affectedScore(
    Number(input.severity) || 1,
    Number(input.students2026) || 0,
  );
  const hundredths =
    air * 40 + hours * 25 + plant * 20 + affected * 15;
  let stars = Math.max(1, Math.min(5, Math.round(hundredths / 100)));
  // Urgent/Critical only when pressure is stacked — matches how people read the hero.
  const urgentSystems = [input.airQuality2016, input.boilers2016, input.ventilation2016].filter(
    (label) => {
      const key = String(label || "").toLowerCase();
      return key === "deficient" || key === "replace" || key === "poor";
    },
  ).length;
  if (stars <= 2 && urgentSystems < 2 && (Number(input.severity) || 1) < 4) {
    stars = 3;
  }
  if (stars === 1 && urgentSystems < 3) {
    stars = 2;
  }
  return {
    stars,
    outOf: 5,
    label: healthLabel(stars),
    emoji: healthEmoji(stars),
    hundredths,
  };
}

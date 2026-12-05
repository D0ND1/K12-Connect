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
  deficient: 1,
  replace: 1,
};

export type RolandHealth = {
  stars: number;
  outOf: 5;
  label: string;
  emoji: string;
  /** Weighted points before rounding (score × weightPercent summed). */
  hundredths: number;
};

function conditionScore(label: string | null | undefined): number {
  if (!label) return 3;
  return CONDITION_SCORE[String(label).toLowerCase().trim()] ?? 3;
}

function hoursLostScore(studentHours: number): number {
  if (studentHours <= 400) return 5;
  if (studentHours <= 900) return 4;
  if (studentHours <= 1600) return 3;
  if (studentHours <= 3000) return 2;
  return 1;
}

function affectedScore(severity: number, students: number): number {
  if (severity <= 1) return 5;
  if (severity === 2) return 4;
  if (severity === 3) return 3;
  return students >= 500 ? 1 : 2;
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
  const air = conditionScore(input.airQuality2016);
  const hours = hoursLostScore(Number(input.studentHours) || 0);
  const plant = Math.min(
    conditionScore(input.boilers2016),
    conditionScore(input.ventilation2016),
  );
  const affected = affectedScore(
    Number(input.severity) || 1,
    Number(input.students2026) || 0,
  );
  const hundredths =
    air * 40 + hours * 25 + plant * 20 + affected * 15;
  const stars = Math.max(1, Math.min(5, Math.round(hundredths / 100)));
  return {
    stars,
    outOf: 5,
    label: healthLabel(stars),
    emoji: healthEmoji(stars),
    hundredths,
  };
}

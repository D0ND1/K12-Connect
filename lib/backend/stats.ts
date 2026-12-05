/** Small stats primitives for explainable trends (no external deps). */

export type Point = { x: number; y: number };

/** Ordinary least squares slope + intercept for y ~ a + b x. */
export function ols(points: Point[]): {
  slope: number;
  intercept: number;
  n: number;
  r2: number;
} | null {
  const pts = points.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  if (pts.length < 2) return null;
  const n = pts.length;
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const p of pts) {
    sx += p.x;
    sy += p.y;
    sxx += p.x * p.x;
    syy += p.y * p.y;
    sxy += p.x * p.y;
  }
  const denom = n * sxx - sx * sx;
  if (Math.abs(denom) < 1e-12) return null;
  const slope = (n * sxy - sx * sy) / denom;
  const intercept = (sy - slope * sx) / n;
  const yBar = sy / n;
  let ssTot = 0;
  let ssRes = 0;
  for (const p of pts) {
    const pred = intercept + slope * p.x;
    ssTot += (p.y - yBar) ** 2;
    ssRes += (p.y - pred) ** 2;
  }
  const r2 = ssTot > 0 ? 1 - ssRes / ssTot : 0;
  return { slope, intercept, n, r2: Math.round(r2 * 1000) / 1000 };
}

/**
 * Theil–Sen robust slope: median of pairwise slopes.
 * Preferred over OLS when BERDO/enrollment series have outliers (COVID years).
 */
export function theilSenSlope(points: Point[]): {
  slope: number;
  n: number;
  method: "theil-sen";
} | null {
  const pts = points
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
    .sort((a, b) => a.x - b.x);
  if (pts.length < 2) return null;
  const slopes: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const dx = pts[j].x - pts[i].x;
      if (Math.abs(dx) < 1e-12) continue;
      slopes.push((pts[j].y - pts[i].y) / dx);
    }
  }
  if (!slopes.length) return null;
  slopes.sort((a, b) => a - b);
  const mid = Math.floor(slopes.length / 2);
  const slope =
    slopes.length % 2
      ? slopes[mid]
      : (slopes[mid - 1] + slopes[mid]) / 2;
  return { slope, n: pts.length, method: "theil-sen" };
}

export function pctChange(first: number, last: number): number | null {
  if (!Number.isFinite(first) || !Number.isFinite(last) || first === 0) return null;
  return Math.round(((last - first) / Math.abs(first)) * 1000) / 10;
}

/** Leave-one-out channel attribution for reliability-weighted fusion. */
export function leaveOneOutAttribution(
  channels: { id: string; signal: number; reliability: number }[],
): {
  baseline: number;
  attributions: {
    id: string;
    contribution: number;
    deltaIfRemoved: number;
    share: number;
  }[];
} {
  const weightSum = channels.reduce((s, c) => s + c.reliability, 0) || 1;
  const baseline =
    channels.reduce((s, c) => s + c.signal * c.reliability, 0) / weightSum;
  const attributions = channels.map((c) => {
    const rest = channels.filter((x) => x.id !== c.id);
    const w = rest.reduce((s, x) => s + x.reliability, 0) || 1;
    const without =
      rest.reduce((s, x) => s + x.signal * x.reliability, 0) / w;
    const contribution = (c.signal * c.reliability) / weightSum;
    return {
      id: c.id,
      contribution: Math.round(contribution * 1000) / 1000,
      deltaIfRemoved: Math.round((baseline - without) * 1000) / 1000,
      share: Math.round((contribution / (baseline || 1)) * 1000) / 1000,
    };
  });
  attributions.sort((a, b) => Math.abs(b.deltaIfRemoved) - Math.abs(a.deltaIfRemoved));
  return { baseline: Math.round(baseline * 1000) / 1000, attributions };
}

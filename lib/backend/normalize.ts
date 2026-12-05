/** Token / address / title normalization for entity resolution. */

const STOP = new Set([
  "the", "a", "an", "of", "and", "at", "for", "to", "in", "on",
  "school", "schools", "elementary", "high", "middle", "academy",
  "design", "renovation", "study", "envelope", "project", "bps",
  "inc", "llc", "street", "st", "avenue", "ave", "road", "rd",
  "boulevard", "blvd", "drive", "dr", "court", "ct", "lane", "ln",
]);

export function tokenize(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t && !STOP.has(t) && t.length > 1);
}

export function tokenSet(raw: string): Set<string> {
  return new Set(tokenize(raw));
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size && !b.size) return 1;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter += 1;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

export function containment(a: Set<string>, b: Set<string>): number {
  if (!a.size) return 0;
  let hit = 0;
  for (const t of a) if (b.has(t)) hit += 1;
  return hit / a.size;
}

export type StreetParts = {
  number: string | null;
  street: string | null;
  fragment: string;
  tokens: string[];
};

export function parseStreet(address: string): StreetParts {
  const cleaned = address.replace(/,/g, " ").replace(/\s+/g, " ").trim();
  const m = cleaned.match(/^(\d+[A-Za-z]?)\s+(.+?)(?:\s+Boston|\s+Dorchester|\s+MA|\s+\d{5}|$)/i);
  if (m) {
    const street = m[2]
      .replace(/\b(Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr)\b\.?/gi, "")
      .trim();
    const streetToken = tokenize(street)[0] || street.split(/\s+/)[0] || "";
    return {
      number: m[1],
      street: streetToken.toLowerCase(),
      fragment: streetToken,
      tokens: tokenize(`${m[1]} ${street}`),
    };
  }
  const tokens = tokenize(cleaned);
  return {
    number: null,
    street: tokens[0] || null,
    fragment: tokens[0] || cleaned.slice(0, 12),
    tokens,
  };
}

export function titleKey(title: string): string {
  return tokenize(title).sort().join("|");
}

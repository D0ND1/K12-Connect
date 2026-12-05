import { DatabaseSync } from "node:sqlite";
import path from "node:path";

const DB_PATH = path.join(
  process.cwd(),
  "data",
  "schools",
  "schools.sqlite",
);

let db: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (!db) {
    db = new DatabaseSync(DB_PATH, { readOnly: true });
  }
  return db;
}

export function num(v: unknown): number {
  if (v == null || v === "") return 0;
  const n = Number(String(v).replace(/[$,]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

export function pct(v: unknown): number | null {
  if (v == null || v === "") return null;
  let n = Number(String(v).replace(/%/g, ""));
  if (!Number.isFinite(n)) return null;
  if (n <= 1) n *= 100;
  return Math.round(n * 10) / 10;
}

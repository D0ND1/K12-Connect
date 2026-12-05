import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const SOURCE = path.join(process.cwd(), "data", "schools", "schools.sqlite");
const WAREHOUSE = path.join(
  process.cwd(),
  "data",
  "schools",
  "k12_warehouse.sqlite",
);

let source: DatabaseSync | null = null;
let warehouse: DatabaseSync | null = null;

export function getSource(): DatabaseSync {
  if (!source) {
    source = new DatabaseSync(SOURCE, { readOnly: true });
    // Source CSVs have no FK DDL; still enable so any future constraints apply.
    source.exec(`PRAGMA foreign_keys = ON;`);
  }
  return source;
}

export function getWarehouse(): DatabaseSync {
  if (!warehouse) {
    const dir = path.dirname(WAREHOUSE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    warehouse = new DatabaseSync(WAREHOUSE);
    warehouse.exec(`
      PRAGMA journal_mode=WAL;
      PRAGMA foreign_keys = ON;
      PRAGMA busy_timeout = 5000;
      CREATE TABLE IF NOT EXISTS meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);
  }
  return warehouse;
}

/** Close warehouse handle (clears dangling tx after failed rebuilds). */
export function closeWarehouse(): void {
  if (!warehouse) return;
  try {
    warehouse.exec("ROLLBACK");
  } catch {
    /* no open transaction */
  }
  try {
    warehouse.close();
  } catch {
    /* already closed */
  }
  warehouse = null;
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

export function warehousePath(): string {
  return WAREHOUSE;
}

export function sourcePath(): string {
  return SOURCE;
}

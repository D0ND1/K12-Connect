import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

/**
 * Paths:
 * - Local: data/schools/{schools,k12_warehouse}.sqlite under cwd
 * - Vercel: source is read-only from the function bundle; warehouse lives in /tmp
 *   (seeded once per instance from the build-time seed file).
 */

const BUNDLE_SCHOOLS = path.join(process.cwd(), "data", "schools");
const BUNDLE_SOURCE = path.join(BUNDLE_SCHOOLS, "schools.sqlite");
const BUNDLE_WAREHOUSE_SEED = path.join(BUNDLE_SCHOOLS, "k12_warehouse.seed.sqlite");
const LOCAL_WAREHOUSE = path.join(BUNDLE_SCHOOLS, "k12_warehouse.sqlite");

let source: DatabaseSync | null = null;
let warehouse: DatabaseSync | null = null;
let resolvedSourcePath: string | null = null;
let resolvedWarehousePath: string | null = null;

export function isVercelRuntime(): boolean {
  return Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
}

function tmpDir(): string {
  return path.join("/tmp", "k12-connect");
}

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

/** Copy file if missing or source is newer. */
function syncFile(from: string, to: string) {
  if (!fs.existsSync(from)) {
    throw new Error(`missing bundled sqlite: ${path.basename(from)}`);
  }
  ensureDir(path.dirname(to));
  const need =
    !fs.existsSync(to) || fs.statSync(from).mtimeMs > fs.statSync(to).mtimeMs;
  if (need) fs.copyFileSync(from, to);
}

function resolveSourcePath(): string {
  if (resolvedSourcePath) return resolvedSourcePath;
  if (!isVercelRuntime()) {
    resolvedSourcePath = BUNDLE_SOURCE;
    return resolvedSourcePath;
  }
  // Vercel function FS is read-only outside /tmp — copy for reliable open + WAL peers.
  const dest = path.join(tmpDir(), "schools.sqlite");
  syncFile(BUNDLE_SOURCE, dest);
  resolvedSourcePath = dest;
  return resolvedSourcePath;
}

function resolveWarehousePath(): string {
  if (resolvedWarehousePath) return resolvedWarehousePath;
  if (!isVercelRuntime()) {
    resolvedWarehousePath = LOCAL_WAREHOUSE;
    return resolvedWarehousePath;
  }
  const dest = path.join(tmpDir(), "k12_warehouse.sqlite");
  ensureDir(path.dirname(dest));
  if (!fs.existsSync(dest)) {
    if (fs.existsSync(BUNDLE_WAREHOUSE_SEED)) {
      syncFile(BUNDLE_WAREHOUSE_SEED, dest);
    }
    // else: empty file created on first open; ensureWarehouse will materialize
  }
  resolvedWarehousePath = dest;
  return resolvedWarehousePath;
}

export function getSource(): DatabaseSync {
  if (!source) {
    const p = resolveSourcePath();
    source = new DatabaseSync(p, { readOnly: true });
    source.exec(`PRAGMA foreign_keys = ON;`);
  }
  return source;
}

export function getWarehouse(): DatabaseSync {
  if (!warehouse) {
    const p = resolveWarehousePath();
    ensureDir(path.dirname(p));
    warehouse = new DatabaseSync(p);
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
  return resolveWarehousePath();
}

export function sourcePath(): string {
  return resolveSourcePath();
}

export function warehouseSeedPath(): string {
  return BUNDLE_WAREHOUSE_SEED;
}

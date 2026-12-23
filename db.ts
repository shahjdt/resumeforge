import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { DATA_DIR, ensureDataDir } from "./config";

type Global = typeof globalThis & { __rfDb?: Database.Database };

function open(): Database.Database {
  ensureDataDir();
  const db = new Database(path.join(DATA_DIR, "resumeforge.db"));
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  const schema = fs.readFileSync(path.join(process.cwd(), "src/lib/schema.sql"), "utf8");
  db.exec(schema);
  return db;
}

const g = globalThis as Global;
export const db: Database.Database = g.__rfDb ?? (g.__rfDb = open());

export const nowIso = () => new Date().toISOString();

export function newId(prefix = ""): string {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  return prefix ? `${prefix}_${id}` : id;
}

export function logEvent(
  type: string,
  opts: { userId?: string | null; documentId?: string | null; meta?: unknown } = {}
) {
  try {
    db.prepare(
      `INSERT INTO events (id, user_id, document_id, type, meta, created_at) VALUES (?,?,?,?,?,?)`
    ).run(
      newId("ev"),
      opts.userId ?? null,
      opts.documentId ?? null,
      type,
      opts.meta ? JSON.stringify(opts.meta) : null,
      nowIso()
    );
  } catch {
    /* logging must never break a request */
  }
}

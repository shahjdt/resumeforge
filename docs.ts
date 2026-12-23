import { APP } from "./config";
import { db, newId, nowIso } from "./db";
import type { DocData, DocRecord, DocType } from "./types";
import { emptyCover, emptyResume } from "./defaults";

const DOC_COLUMNS = `id, user_id, guest_id, type, title, template, data, score,
  created_at, updated_at, claimed_at`;

function map(row: Record<string, unknown>): DocRecord {
  return {
    id: row.id as string,
    userId: (row.user_id as string) ?? null,
    guestId: (row.guest_id as string) ?? null,
    type: row.type as DocType,
    title: row.title as string,
    template: row.template as string,
    data: JSON.parse(row.data as string) as DocData,
    score: Number(row.score ?? 0),
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
    claimedAt: (row.claimed_at as string) ?? null,
  };
}

export function defaultTemplate(type: DocType): string {
  if (type === "resume") return "apex";
  if (type === "cv") return "scholar";
  return "classic";
}

export function createDocument(opts: {
  userId?: string | null;
  guestId?: string | null;
  type: DocType;
  template?: string;
  data?: DocData;
  title?: string;
}): DocRecord {
  const id = "d_" + newId();
  const ts = nowIso();
  const data = opts.data ?? (opts.type === "cover" ? emptyCover() : emptyResume());
  const template = opts.template ?? defaultTemplate(opts.type);
  const title =
    opts.title ??
    (opts.type === "cover" ? "Untitled cover letter" : opts.type === "cv" ? "Untitled CV" : "Untitled resume");
  db.prepare(
    `INSERT INTO documents (id, user_id, guest_id, type, title, template, data, score, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?)`
  ).run(id, opts.userId ?? null, opts.guestId ?? null, opts.type, title, template, JSON.stringify(data), 0, ts, ts);
  return {
    id,
    userId: opts.userId ?? null,
    guestId: opts.guestId ?? null,
    type: opts.type,
    title,
    template,
    data,
    score: 0,
    createdAt: ts,
    updatedAt: ts,
    claimedAt: null,
  };
}

export function getDocument(id: string): DocRecord | null {
  const row = db
    .prepare(`SELECT ${DOC_COLUMNS} FROM documents WHERE id = ? AND deleted_at IS NULL`)
    .get(id) as Record<string, unknown> | undefined;
  return row ? map(row) : null;
}

export function canAccess(doc: DocRecord | null, userId: string | null, guestId: string | null): boolean {
  if (!doc) return false;
  if (doc.userId) return !!userId && doc.userId === userId;
  return !!guestId && doc.guestId === guestId;
}

export function updateDocument(
  id: string,
  patch: { data?: DocData; title?: string; template?: string; score?: number }
) {
  const doc = getDocument(id);
  if (!doc) return null;
  const next = {
    data: patch.data ?? doc.data,
    title: patch.title ?? doc.title,
    template: patch.template ?? doc.template,
    score: patch.score ?? doc.score,
  };
  db.prepare(
    `UPDATE documents SET data = ?, title = ?, template = ?, score = ?, updated_at = ? WHERE id = ?`
  ).run(JSON.stringify(next.data), next.title, next.template, next.score, nowIso(), id);
  return getDocument(id);
}

export function softDeleteDocument(id: string) {
  db.prepare(`UPDATE documents SET deleted_at = ? WHERE id = ?`).run(nowIso(), id);
}

export function listDocuments(userId: string, type?: DocType): DocRecord[] {
  const rows = type
    ? db
        .prepare(
          `SELECT ${DOC_COLUMNS} FROM documents WHERE user_id = ? AND type = ? AND deleted_at IS NULL ORDER BY updated_at DESC`
        )
        .all(userId, type)
    : db
        .prepare(
          `SELECT ${DOC_COLUMNS} FROM documents WHERE user_id = ? AND deleted_at IS NULL ORDER BY updated_at DESC`
        )
        .all(userId);
  return (rows as Record<string, unknown>[]).map(map);
}

export function guestDocumentCount(guestId: string): number {
  const row = db
    .prepare(`SELECT COUNT(*) AS c FROM documents WHERE guest_id = ? AND user_id IS NULL AND deleted_at IS NULL`)
    .get(guestId) as { c: number };
  return Number(row?.c ?? 0);
}

/** Guest documents are claimed by the account that registers/logs in on the same browser. */
export function claimGuestDocuments(guestId: string, userId: string): number {
  const res = db
    .prepare(
      `UPDATE documents SET user_id = ?, guest_id = NULL, claimed_at = ?, updated_at = ?
       WHERE guest_id = ? AND user_id IS NULL AND deleted_at IS NULL`
    )
    .run(userId, nowIso(), nowIso(), guestId);
  return res.changes;
}

/** Expire abandoned guest drafts (temporary storage guarantee). */
export function purgeExpiredGuestDocuments(): number {
  const cutoff = new Date(Date.now() - APP.guestDocTtlDays * 864e5).toISOString();
  const res = db
    .prepare(`DELETE FROM documents WHERE user_id IS NULL AND updated_at < ?`)
    .run(cutoff);
  return res.changes;
}

export function countUserDocuments(userId: string) {
  const rows = db
    .prepare(
      `SELECT type, COUNT(*) AS c FROM documents WHERE user_id = ? AND deleted_at IS NULL GROUP BY type`
    )
    .all(userId) as { type: DocType; c: number }[];
  const out: Record<DocType, number> = { resume: 0, cv: 0, cover: 0 };
  for (const r of rows) out[r.type] = Number(r.c);
  return out;
}

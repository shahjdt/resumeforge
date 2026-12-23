import { NextResponse, type NextRequest } from "next/server";
import { getGuestId, getSessionUser, jsonError } from "@/lib/auth";
import { APP } from "@/lib/config";
import {
  createDocument,
  guestDocumentCount,
  listDocuments,
  purgeExpiredGuestDocuments,
} from "@/lib/docs";
import { db } from "@/lib/db";
import type { DocType } from "@/lib/types";
import { templatesFor } from "@/lib/templates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TYPES: DocType[] = ["resume", "cv", "cover"];

export async function GET(req: NextRequest) {
  purgeExpiredGuestDocuments();
  const user = await getSessionUser();
  const typeParam = req.nextUrl.searchParams.get("type") as DocType | null;
  const type = typeParam && TYPES.includes(typeParam) ? typeParam : undefined;

  if (user) {
    const docs = listDocuments(user.id, type);
    return NextResponse.json({ ok: true, scope: "account", documents: docs });
  }
  const guestId = await getGuestId();
  if (!guestId) return NextResponse.json({ ok: true, scope: "guest", documents: [] });
  const rows = db
    .prepare(
      `SELECT id, type, title, template, score, created_at, updated_at, data FROM documents
       WHERE guest_id = ? AND user_id IS NULL AND deleted_at IS NULL
       ORDER BY updated_at DESC`
    )
    .all(guestId) as Record<string, unknown>[];
  const documents = rows
    .filter((r) => !type || r.type === type)
    .map((r) => ({
      id: r.id as string,
      type: r.type as DocType,
      title: r.title as string,
      template: r.template as string,
      score: Number(r.score ?? 0),
      createdAt: r.created_at as string,
      updatedAt: r.updated_at as string,
      data: JSON.parse(r.data as string),
    }));
  return NextResponse.json({ ok: true, scope: "guest", documents });
}

export async function POST(req: NextRequest) {
  purgeExpiredGuestDocuments();
  const user = await getSessionUser();
  const guestId = user ? null : await getGuestId();

  let body: { type?: DocType; template?: string; title?: string };
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }
  const type = body.type;
  if (!type || !TYPES.includes(type)) return jsonError("Unsupported document type", 422);

  if (user) {
    const count = (
      db.prepare(`SELECT COUNT(*) AS c FROM documents WHERE user_id = ? AND deleted_at IS NULL`).get(user.id) as {
        c: number;
      }
    ).c;
    if (count >= APP.maxDocsPerUser) return jsonError("Document limit reached for this account", 429);
  } else {
    if (!guestId) return jsonError("Session expired — reload the page and try again", 400);
    if (guestDocumentCount(guestId) >= APP.maxGuestDocs) {
      return jsonError(
        `You can keep ${APP.maxGuestDocs} drafts before signing up. Create a free account to store more.`,
        429,
        { code: "guest_limit" }
      );
    }
  }

  const allowed = templatesFor(type).map((t) => t.id);
  const template = body.template && allowed.includes(body.template) ? body.template : allowed[0];
  const doc = createDocument({ userId: user?.id ?? null, guestId, type, template, title: body.title });
  return NextResponse.json({ ok: true, document: doc });
}

import { NextResponse, type NextRequest } from "next/server";
import { getGuestId, getSessionUser, jsonError } from "@/lib/auth";
import { canAccess, getDocument, softDeleteDocument, updateDocument } from "@/lib/docs";
import { coerceDocData } from "@/lib/validate";
import { analyzeResume } from "@/lib/analyze";
import { activeCredit, creditCount, hasAnyPaidExport } from "@/lib/billing";
import { isTemplateValidFor } from "@/lib/templates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function load(id: string) {
  const user = await getSessionUser();
  const guestId = await getGuestId();
  const doc = getDocument(id);
  if (!canAccess(doc, user?.id ?? null, guestId)) return { doc: null, user, guestId };
  return { doc, user, guestId };
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { doc, user } = await load(id);
  if (!doc) return jsonError("Document not found", 404);
  const billing = user
    ? {
        credits: creditCount(user.id, doc.id),
        paidOnce: hasAnyPaidExport(user.id, doc.id),
        activePayment: activeCredit(user.id, doc.id)?.id ?? null,
      }
    : { credits: 0, paidOnce: false, activePayment: null };
  return NextResponse.json({ ok: true, document: doc, billing, authenticated: !!user });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { doc, user } = await load(id);
  if (!doc) return jsonError("Document not found", 404);

  let body: { data?: unknown; title?: string; template?: string };
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const patch: { data?: ReturnType<typeof coerceDocData> extends infer T ? NonNullable<T> : never; title?: string; template?: string; score?: number } = {};
  if (body.data) {
    const data = coerceDocData(doc.type, body.data);
    if (!data) return jsonError("Invalid document data", 422);
    patch.data = data;
    if (data.kind !== "cover") {
      patch.score = analyzeResume({ ...data, jobDescription: data.jobDescription }).score;
      if (!body.title) {
        const name = data.fullName?.trim();
        const role = data.targetRole || data.headline || data.experience.find((e) => e.role)?.role;
        patch.title = name && role ? `${name} — ${role}` : doc.title;
      }
    }
  }
  if (typeof body.title === "string" && body.title.trim()) patch.title = body.title.trim().slice(0, 140);
  if (body.template && isTemplateValidFor(body.template, doc.type)) patch.template = body.template;

  const updated = updateDocument(doc.id, patch);
  return NextResponse.json({ ok: true, document: updated, savedAt: new Date().toISOString(), user: !!user });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { doc } = await load(id);
  if (!doc) return jsonError("Document not found", 404);
  softDeleteDocument(doc.id);
  return NextResponse.json({ ok: true });
}

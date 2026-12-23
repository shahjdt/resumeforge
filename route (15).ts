import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser, jsonError, rateLimit, clientIp } from "@/lib/auth";
import { canAccess, getDocument } from "@/lib/docs";
import { consumeCredit, creditCount, refundCredit } from "@/lib/billing";
import { renderPdf } from "@/lib/pdf";
import { sendDocumentEmail } from "@/lib/mail";
import { safeFileName } from "@/lib/layout";

export const runtime = "nodejs";
export const maxDuration = 60;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return jsonError("Create a free account to email this document", 401, { code: "auth_required" });
  if (!rateLimit(`email:${clientIp(req)}`, 10, 60_000)) return jsonError("Too many sends — try again shortly", 429);

  let body: { documentId?: string; to?: string; subject?: string; message?: string };
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }
  const to = (body.to ?? "").trim();
  if (!EMAIL_RE.test(to)) return jsonError("Enter a valid recipient email", 422);

  const doc = getDocument(body.documentId ?? "");
  if (!canAccess(doc, user.id, null)) return jsonError("Document not found", 404);
  if (creditCount(user.id, doc!.id) === 0) {
    return jsonError("Email delivery needs a one-time $5 payment", 402, {
      code: "payment_required",
      documentId: doc!.id,
      action: "email",
    });
  }
  const credit = consumeCredit(user.id, doc!.id, "email");
  if (!credit) return jsonError("Email delivery needs a one-time $5 payment", 402, { code: "payment_required" });

  try {
    const buf = await renderPdf(doc!.data, doc!.template);
    const base = doc!.data.kind === "cover" ? "Cover-Letter" : doc!.type === "cv" ? "CV" : "Resume";
    const filename = safeFileName(`${doc!.data.fullName || "ResumeForge"}-${base}`, "pdf");
    const result = await sendDocumentEmail({
      to,
      subject: body.subject?.trim() || `${doc!.title} — ${doc!.data.fullName || "ResumeForge"}`,
      message:
        body.message?.trim() ||
        `Hi,\n\nAttached is ${doc!.data.fullName || "my"} ${doc!.type === "cover" ? "cover letter" : doc!.type === "cv" ? "CV" : "resume"}, prepared with ResumeForge.\n\nThank you,\n${doc!.data.fullName || user.fullName || user.email}`,
      fileName: filename,
      buffer: buf,
      userId: user.id,
      documentId: doc!.id,
    });
    return NextResponse.json({
      ok: true,
      status: result.status,
      note: result.note,
      outboxId: result.id,
      paymentId: credit.id,
    });
  } catch (err) {
    refundCredit(credit.id);
    const message = err instanceof Error ? err.message : "Email delivery failed";
    return jsonError(message, 500);
  }
}

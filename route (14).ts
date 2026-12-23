import { NextResponse, type NextRequest } from "next/server";
import { getGuestId, getSessionUser, jsonError } from "@/lib/auth";
import { canAccess, getDocument } from "@/lib/docs";
import { consumeCredit, creditCount, refundCredit } from "@/lib/billing";
import { renderDocx } from "@/lib/docx";
import { safeFileName } from "@/lib/layout";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id") ?? "";
  const user = await getSessionUser();
  const guestId = await getGuestId();
  const doc = getDocument(id);
  if (!canAccess(doc, user?.id ?? null, guestId)) return jsonError("Document not found", 404);
  if (!user) return jsonError("Create a free account to download this document", 401, { code: "auth_required" });
  if (creditCount(user.id, doc!.id) === 0) {
    return jsonError("This export needs a one-time $5 payment", 402, {
      code: "payment_required",
      documentId: doc!.id,
      action: "docx",
    });
  }
  const credit = consumeCredit(user.id, doc!.id, "docx");
  if (!credit) return jsonError("This export needs a one-time $5 payment", 402, { code: "payment_required" });

  try {
    const buf = await renderDocx(doc!.data, doc!.template);
    const base = doc!.data.kind === "cover" ? "Cover-Letter" : doc!.type === "cv" ? "CV" : "Resume";
    const filename = safeFileName(`${doc!.data.fullName || "ResumeForge"}-${base}`, "docx");
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "content-type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "content-disposition": `attachment; filename="${filename}"`,
        "content-length": String(buf.length),
        "cache-control": "no-store",
        "x-resumeforge-payment": credit.id,
      },
    });
  } catch (err) {
    refundCredit(credit.id);
    const message = err instanceof Error ? err.message : "DOCX generation failed";
    return jsonError(`Could not generate the DOCX: ${message}`, 500);
  }
}

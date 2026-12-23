import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser, jsonError } from "@/lib/auth";
import { canAccess, getDocument } from "@/lib/docs";
import { consumeCredit, creditCount } from "@/lib/billing";
import { signGrant } from "@/lib/grants";

export const runtime = "nodejs";

/** Spending a print credit mints a short-lived grant for the clean print view. */
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return jsonError("Create a free account to print this document", 401, { code: "auth_required" });
  let body: { documentId?: string };
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }
  const doc = getDocument(body.documentId ?? "");
  if (!canAccess(doc, user.id, null)) return jsonError("Document not found", 404);
  if (creditCount(user.id, doc!.id) === 0) {
    return jsonError("Printing needs a one-time $5 payment", 402, {
      code: "payment_required",
      documentId: doc!.id,
      action: "print",
    });
  }
  const credit = consumeCredit(user.id, doc!.id, "print");
  if (!credit) return jsonError("Printing needs a one-time $5 payment", 402, { code: "payment_required" });
  const grant = signGrant(doc!.id, user.id);
  return NextResponse.json({ ok: true, grant, url: `/print/${doc!.id}?grant=${encodeURIComponent(grant)}` });
}

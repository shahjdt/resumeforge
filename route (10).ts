import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser, jsonError } from "@/lib/auth";
import { verifyCheckoutSession } from "@/lib/billing-flow";

export const runtime = "nodejs";

/**
 * Server-side confirmation endpoint for the client. All of the decisions live in
 * verifyCheckoutSession: provider lookup, amount check, reference check, credit grant.
 * The browser never decides that a payment succeeded.
 */
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return jsonError("Authentication required", 401, { code: "auth_required" });

  let body: { sessionId?: string };
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }
  const sessionId = (body.sessionId ?? "").trim();
  if (!sessionId) return jsonError("Missing session id", 422);

  const result = await verifyCheckoutSession(sessionId, user.id);
  if (!result.payment) {
    return jsonError(result.reason === "mismatch" ? "This payment belongs to another account" : "Payment session not found", result.reason === "mismatch" ? 403 : 404);
  }
  if (!result.paid) {
    return NextResponse.json({
      ok: true,
      paid: false,
      status: result.payment.status,
      message: result.message ?? "Payment not completed yet.",
    });
  }
  return NextResponse.json({
    ok: true,
    paid: true,
    paymentId: result.payment.id,
    documentId: result.payment.documentId,
    action: result.payment.action,
    amountCents: result.payment.amountCents,
    provider: result.payment.provider,
  });
}

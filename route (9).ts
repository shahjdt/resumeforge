import { NextResponse, type NextRequest } from "next/server";
import { clientIp, getSessionUser, jsonError, rateLimit } from "@/lib/auth";
import { db } from "@/lib/db";
import { getPayment, markPaid } from "@/lib/billing";
import { APP, STRIPE } from "@/lib/config";

export const runtime = "nodejs";

/**
 * Sandbox card processor. Only active when no Stripe key is configured, so a
 * production deployment can never be bypassed with a fake card.
 */
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return jsonError("Sign in to complete payment", 401, { code: "auth_required" });
  if (STRIPE.enabled) return jsonError("Sandbox payments are disabled on this deployment", 403);
  if (!rateLimit(`sandbox:${clientIp(req)}`, 20, 60_000)) return jsonError("Too many attempts", 429);

  let body: { sessionId?: string; card?: string; name?: string; email?: string };
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }
  const sessionId = (body.sessionId ?? "").trim();
  const digits = (body.card ?? "").replace(/\D/g, "");
  if (!sessionId) return jsonError("Missing session", 422);
  if (digits.length < 15) return jsonError("Enter a 16-digit test card number", 422);

  const row = db.prepare(`SELECT * FROM payments WHERE checkout_id = ?`).get(sessionId) as
    | Record<string, unknown>
    | undefined;
  if (!row) return jsonError("Unknown payment session", 404);
  if (row.user_id !== user.id) return jsonError("This payment belongs to another account", 403);
  if (row.provider !== "sandbox") return jsonError("Not a sandbox session", 409);
  if (row.status === "paid") {
    return NextResponse.json({ ok: true, already: true, paymentId: row.id });
  }

  if (digits === "4000000000000002") {
    db.prepare(`UPDATE payments SET status = 'failed' WHERE id = ?`).run(row.id as string);
    return jsonError("Your card was declined (test card 4000 0000 0000 0002 always declines).", 402, {
      code: "card_declined",
    });
  }

  const { newlyPaid } = markPaid({
    paymentId: row.id as string,
    checkoutId: sessionId,
    paymentIntent: `pi_sandbox_${String(row.id).slice(-10)}`,
    receiptEmail: body.email ?? user.email,
    amountCents: APP.priceCents,
  });

  const payment = getPayment(row.id as string)!;
  return NextResponse.json({
    ok: true,
    paid: true,
    newlyPaid,
    paymentId: payment.id,
    documentId: payment.documentId,
    action: payment.action,
  });
}

import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser, jsonError } from "@/lib/auth";
import { canAccess, getDocument } from "@/lib/docs";
import { attachCheckoutSession, openCheckout } from "@/lib/billing";
import { APP, STRIPE } from "@/lib/config";
import { createStripeCheckout, sandboxSessionId } from "@/lib/stripe";
import type { ExportAction } from "@/lib/types";

export const runtime = "nodejs";

const ACTIONS: ExportAction[] = ["pdf", "docx", "print", "email"];

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return jsonError("Create a free account to continue to payment", 401, { code: "auth_required" });

  let body: { documentId?: string; action?: ExportAction };
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }
  const documentId = body.documentId ?? "";
  const action = body.action;
  if (!action || !ACTIONS.includes(action)) return jsonError("Unknown export action", 422);

  const doc = getDocument(documentId);
  if (!canAccess(doc, user.id, null)) return jsonError("Document not found", 404);

  const provider: "stripe" | "sandbox" = STRIPE.enabled ? "stripe" : "sandbox";
  const { payment, reused } = openCheckout({
    userId: user.id,
    documentId: doc!.id,
    action,
    provider,
  });

  if (reused === "credit") {
    return NextResponse.json({
      ok: true,
      mode: "credit",
      paymentId: payment.id,
      message: "You already have an unused export for this document — no new charge.",
    });
  }

  if (STRIPE.enabled) {
    try {
      const origin = req.nextUrl.origin;
      const session = await createStripeCheckout({
        paymentId: payment.id,
        documentId: doc!.id,
        userId: user.id,
        email: user.email,
        action,
        title: doc!.title,
        origin,
      });
      attachCheckoutSession(payment.id, session.id);
      return NextResponse.json({ ok: true, mode: "stripe", url: session.url, sessionId: session.id });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Stripe is unavailable";
      return jsonError(`Could not start checkout: ${message}`, 502);
    }
  }

  const sessionId = payment.checkoutId ?? sandboxSessionId();
  attachCheckoutSession(payment.id, sessionId);
  return NextResponse.json({
    ok: true,
    mode: "sandbox",
    url: `/checkout/sandbox?session=${sessionId}`,
    amount: APP.priceCents,
  });
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    provider: STRIPE.enabled ? "stripe" : "sandbox",
    amountCents: APP.priceCents,
    currency: APP.currency,
    recurring: false,
  });
}

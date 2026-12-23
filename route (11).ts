import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getPayment, markPaid } from "@/lib/billing";
import { STRIPE } from "@/lib/config";
import { verifyStripeSignature } from "@/lib/stripe";

export const runtime = "nodejs";

/** Stripe webhook. Signature is verified before any state changes. */
export async function POST(req: NextRequest) {
  const payload = await req.text();
  const signature = req.headers.get("stripe-signature");

  if (!STRIPE.webhookSecret) {
    return NextResponse.json({ ok: false, error: "Webhook secret not configured" }, { status: 503 });
  }
  if (!verifyStripeSignature(payload, signature, STRIPE.webhookSecret)) {
    return NextResponse.json({ ok: false, error: "Invalid signature" }, { status: 400 });
  }

  let event: { id?: string; type?: string; data?: { object?: Record<string, unknown> } };
  try {
    event = JSON.parse(payload);
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data?.object ?? {};
    const paymentId = (session.metadata as Record<string, string> | undefined)?.payment_id ?? session.client_reference_id;
    if (typeof paymentId === "string") {
      const payment = getPayment(paymentId);
      if (payment) {
        markPaid({
          paymentId,
          checkoutId: typeof session.id === "string" ? session.id : null,
          paymentIntent: typeof session.payment_intent === "string" ? session.payment_intent : null,
          receiptEmail: typeof session.customer_email === "string" ? session.customer_email : null,
          amountCents: typeof session.amount_total === "number" ? session.amount_total : undefined,
        });
      }
    }
  }

  if (event.type === "checkout.session.expired") {
    const session = event.data?.object ?? {};
    if (typeof session.id === "string") {
      db.prepare(`UPDATE payments SET status = 'expired' WHERE checkout_id = ? AND status = 'pending'`).run(session.id);
    }
  }

  return NextResponse.json({ ok: true, received: true });
}

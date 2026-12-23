import { db } from "./db";
import { getPayment, markPaid } from "./billing";
import { APP, STRIPE } from "./config";
import { retrieveStripeSession } from "./stripe";
import type { PaymentRecord } from "./types";

export interface VerifyResult {
  paid: boolean;
  payment: PaymentRecord | null;
  message?: string;
  reason?: "not_found" | "not_paid" | "mismatch" | "error" | "disabled";
}

/**
 * The one place that decides whether a checkout session is actually paid.
 * Amount, reference and ownership are all checked before a credit is granted.
 */
export async function verifyCheckoutSession(sessionId: string, userId: string): Promise<VerifyResult> {
  const row = db.prepare(`SELECT * FROM payments WHERE checkout_id = ?`).get(sessionId) as
    | Record<string, unknown>
    | undefined;
  if (!row) return { paid: false, payment: null, reason: "not_found", message: "Unknown checkout session" };
  if (row.user_id !== userId) {
    return { paid: false, payment: null, reason: "mismatch", message: "This payment belongs to another account" };
  }
  const payment = getPayment(row.id as string)!;
  if (payment.status === "paid") return { paid: true, payment };

  if (payment.provider === "stripe") {
    if (!STRIPE.enabled) {
      return { paid: false, payment, reason: "disabled", message: "Stripe is not configured on this deployment" };
    }
    try {
      const session = await retrieveStripeSession(sessionId);
      if (session.payment_status !== "paid") {
        return { paid: false, payment, reason: "not_paid", message: "Stripe has not marked this session as paid" };
      }
      if (session.amount_total !== APP.priceCents) {
        return { paid: false, payment, reason: "mismatch", message: "Amount mismatch" };
      }
      if ((session.metadata?.payment_id ?? "") !== payment.id) {
        return { paid: false, payment, reason: "mismatch", message: "Reference mismatch" };
      }
      markPaid({
        paymentId: payment.id,
        checkoutId: session.id,
        paymentIntent: session.payment_intent ?? null,
        receiptEmail: session.customer_email ?? null,
        amountCents: session.amount_total,
      });
      return { paid: true, payment: getPayment(payment.id) };
    } catch (err) {
      return {
        paid: false,
        payment,
        reason: "error",
        message: err instanceof Error ? err.message : "Could not reach Stripe",
      };
    }
  }

  // Sandbox provider
  if (STRIPE.enabled) {
    return { paid: false, payment, reason: "disabled", message: "Sandbox payments are disabled" };
  }
  return { paid: false, payment, reason: "not_paid", message: "Payment not completed yet" };
}

export function paymentForSession(sessionId: string): PaymentRecord | null {
  const row = db.prepare(`SELECT * FROM payments WHERE checkout_id = ?`).get(sessionId) as
    | Record<string, unknown>
    | undefined;
  return row ? getPayment(row.id as string) : null;
}

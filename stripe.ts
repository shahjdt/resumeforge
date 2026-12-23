import crypto from "node:crypto";
import { APP, STRIPE } from "./config";

export interface StripeSession {
  id: string;
  url: string;
  payment_status?: string;
  amount_total?: number;
  currency?: string;
  payment_intent?: string;
  customer_email?: string | null;
  client_reference_id?: string | null;
  metadata?: Record<string, string>;
  status?: string;
}

const API = "https://api.stripe.com/v1";

async function stripeRequest<T>(path: string, init: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${STRIPE.secretKey}`,
      "content-type": "application/x-www-form-urlencoded",
      ...(init.headers ?? {}),
    },
    signal: AbortSignal.timeout(20_000),
  });
  const json = (await res.json()) as T & { error?: { message?: string } };
  if (!res.ok) throw new Error(json?.error?.message || `Stripe error ${res.status}`);
  return json;
}

export async function createStripeCheckout(opts: {
  paymentId: string;
  documentId: string;
  userId: string;
  email: string;
  action: string;
  title: string;
  origin: string;
}): Promise<StripeSession> {
  const body = new URLSearchParams();
  body.set("mode", "payment");
  body.set("success_url", `${opts.origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`);
  body.set("cancel_url", `${opts.origin}/checkout?doc=${opts.documentId}&action=${opts.action}&canceled=1`);
  body.set("customer_email", opts.email);
  body.set("client_reference_id", opts.paymentId);
  body.set("line_items[0][quantity]", "1");
  body.set("line_items[0][price_data][currency]", APP.currency.toLowerCase());
  body.set("line_items[0][price_data][unit_amount]", String(APP.priceCents));
  body.set("line_items[0][price_data][product_data][name]", `ResumeForge export — ${opts.title}`);
  body.set(
    "line_items[0][price_data][product_data][description]",
    "One-time document export. No subscription, no recurring billing."
  );
  body.set("payment_intent_data[description]", `ResumeForge export (${opts.action}) — ${opts.documentId}`);
  body.set("metadata[payment_id]", opts.paymentId);
  body.set("metadata[document_id]", opts.documentId);
  body.set("metadata[user_id]", opts.userId);
  body.set("metadata[action]", opts.action);
  body.set("allow_promotion_codes", "false");
  return stripeRequest<StripeSession>("/checkout/sessions", { method: "POST", body: body.toString() });
}

export async function retrieveStripeSession(sessionId: string): Promise<StripeSession> {
  return stripeRequest<StripeSession>(`/checkout/sessions/${encodeURIComponent(sessionId)}`, { method: "GET" });
}

/** Verify the Stripe-Signature header exactly as Stripe documents it. */
export function verifyStripeSignature(payload: string, header: string | null, secret: string): boolean {
  if (!header || !secret) return false;
  const parts = header.split(",").reduce<Record<string, string[]>>((acc, item) => {
    const [k, v] = item.split("=");
    if (!k || !v) return acc;
    acc[k] = [...(acc[k] ?? []), v];
    return acc;
  }, {});
  const timestamp = parts.t?.[0];
  const signatures = parts.v1 ?? [];
  if (!timestamp || signatures.length === 0) return false;
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
  return signatures.some((sig) => {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  });
}

export function sandboxSessionId(): string {
  return `sbx_${crypto.randomBytes(12).toString("hex")}`;
}

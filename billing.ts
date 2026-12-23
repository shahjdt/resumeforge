import { APP } from "./config";
import { db, logEvent, newId, nowIso } from "./db";
import type { ExportAction, PaymentRecord } from "./types";

const ACTION_LABEL: Record<ExportAction, string> = {
  pdf: "PDF download",
  docx: "DOCX download",
  print: "Print",
  email: "Email delivery",
};

export const actionLabel = (a: string) => ACTION_LABEL[a as ExportAction] ?? a;

function map(row: Record<string, unknown>): PaymentRecord {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    documentId: row.document_id as string,
    action: row.action as ExportAction,
    status: row.status as PaymentRecord["status"],
    amountCents: Number(row.amount_cents),
    currency: row.currency as string,
    provider: row.provider as "stripe" | "sandbox",
    checkoutId: (row.checkout_id as string) ?? null,
    paymentIntent: (row.payment_intent as string) ?? null,
    receiptEmail: (row.receipt_email as string) ?? null,
    createdAt: row.created_at as string,
    paidAt: (row.paid_at as string) ?? null,
    usedAt: (row.used_at as string) ?? null,
    usedAction: (row.used_action as string) ?? null,
    meta: (row.meta as string) ?? null,
  };
}

/** Paid and not yet spent → usable export credit for this document. */
export function activeCredit(userId: string, documentId: string): PaymentRecord | null {
  const row = db
    .prepare(
      `SELECT * FROM payments
       WHERE user_id = ? AND document_id = ? AND status = 'paid' AND used_at IS NULL
       ORDER BY paid_at ASC LIMIT 1`
    )
    .get(userId, documentId) as Record<string, unknown> | undefined;
  return row ? map(row) : null;
}

export function creditCount(userId: string, documentId: string): number {
  const row = db
    .prepare(
      `SELECT COUNT(*) AS c FROM payments WHERE user_id = ? AND document_id = ? AND status = 'paid' AND used_at IS NULL`
    )
    .get(userId, documentId) as { c: number };
  return Number(row?.c ?? 0);
}

export function hasAnyPaidExport(userId: string, documentId: string): boolean {
  const row = db
    .prepare(`SELECT COUNT(*) AS c FROM payments WHERE user_id = ? AND document_id = ? AND status = 'paid'`)
    .get(userId, documentId) as { c: number };
  return Number(row?.c ?? 0) > 0;
}

export function listPayments(userId: string, limit = 100): PaymentRecord[] {
  const rows = db
    .prepare(`SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`)
    .all(userId, limit) as Record<string, unknown>[];
  return rows.map(map);
}

export function getPayment(id: string): PaymentRecord | null {
  const row = db.prepare(`SELECT * FROM payments WHERE id = ?`).get(id) as Record<string, unknown> | undefined;
  return row ? map(row) : null;
}

/**
 * Idempotent checkout creation:
 *  - reuse an unspent paid credit (never charge twice for the same delivery)
 *  - reuse a pending session created in the last 30 minutes
 */
export function openCheckout(opts: {
  userId: string;
  documentId: string;
  action: ExportAction;
  provider: "stripe" | "sandbox";
}): { payment: PaymentRecord; reused: "credit" | "session" | null } {
  const credit = activeCredit(opts.userId, opts.documentId);
  if (credit) {
    logEvent("checkout.reused_credit", { userId: opts.userId, documentId: opts.documentId, meta: { paymentId: credit.id } });
    return { payment: credit, reused: "credit" };
  }
  const cutoff = new Date(Date.now() - 30 * 60_000).toISOString();
  const pending = db
    .prepare(
      `SELECT * FROM payments WHERE user_id = ? AND document_id = ? AND status = 'pending' AND created_at > ?
       ORDER BY created_at DESC LIMIT 1`
    )
    .get(opts.userId, opts.documentId, cutoff) as Record<string, unknown> | undefined;
  if (pending) {
    logEvent("checkout.reused_session", { userId: opts.userId, documentId: opts.documentId });
    return { payment: map(pending), reused: "session" };
  }
  const id = "pay_" + newId();
  const ts = nowIso();
  db.prepare(
    `INSERT INTO payments (id, user_id, document_id, action, status, amount_cents, currency, provider, created_at)
     VALUES (?,?,?,?,?,?,?,?,?)`
  ).run(id, opts.userId, opts.documentId, opts.action, "pending", APP.priceCents, APP.currency, opts.provider, ts);
  logEvent("checkout.created", { userId: opts.userId, documentId: opts.documentId, meta: { paymentId: id, action: opts.action } });
  return { payment: getPayment(id)!, reused: null };
}

export function attachCheckoutSession(paymentId: string, checkoutId: string) {
  db.prepare(`UPDATE payments SET checkout_id = ? WHERE id = ?`).run(checkoutId, paymentId);
}

/** Single authoritative place where a payment becomes a credit. Idempotent. */
export function markPaid(opts: {
  paymentId: string;
  checkoutId?: string | null;
  paymentIntent?: string | null;
  receiptEmail?: string | null;
  amountCents?: number;
  currency?: string;
}): { newlyPaid: boolean; payment: PaymentRecord | null } {
  const before = getPayment(opts.paymentId);
  if (!before) return { newlyPaid: false, payment: null };
  if (before.status === "paid") return { newlyPaid: false, payment: before };

  if (opts.amountCents != null && opts.amountCents !== APP.priceCents) {
    db.prepare(`UPDATE payments SET status = 'failed' WHERE id = ?`).run(opts.paymentId);
    logEvent("payment.amount_mismatch", { userId: before.userId, meta: { got: opts.amountCents } });
    return { newlyPaid: false, payment: getPayment(opts.paymentId) };
  }

  const res = db
    .prepare(
      `UPDATE payments SET status = 'paid', paid_at = ?, checkout_id = COALESCE(?, checkout_id),
        payment_intent = COALESCE(?, payment_intent), receipt_email = COALESCE(?, receipt_email)
       WHERE id = ? AND status != 'paid'`
    )
    .run(nowIso(), opts.checkoutId ?? null, opts.paymentIntent ?? null, opts.receiptEmail ?? null, opts.paymentId);
  const newlyPaid = res.changes > 0;
  if (newlyPaid) {
    logEvent("payment.paid", {
      userId: before.userId,
      documentId: before.documentId,
      meta: { paymentId: before.id, checkoutId: opts.checkoutId, amount: APP.priceCents },
    });
  }
  return { newlyPaid, payment: getPayment(opts.paymentId) };
}

/** Spend exactly one credit. Atomic so two exports can never consume the same payment. */
export function consumeCredit(userId: string, documentId: string, action: ExportAction): PaymentRecord | null {
  const credit = activeCredit(userId, documentId);
  if (!credit) return null;
  const res = db
    .prepare(
      `UPDATE payments SET used_at = ?, used_action = ? WHERE id = ? AND status = 'paid' AND used_at IS NULL`
    )
    .run(nowIso(), action, credit.id);
  if (res.changes === 0) return null;
  logEvent("credit.consumed", { userId, documentId, meta: { paymentId: credit.id, action } });
  return getPayment(credit.id);
}

export function paymentStats(userId: string) {
  const row = db
    .prepare(
      `SELECT
        COALESCE(SUM(CASE WHEN status='paid' THEN amount_cents ELSE 0 END),0) AS spent,
        COUNT(CASE WHEN status='paid' THEN 1 END) AS paid_count,
        COUNT(CASE WHEN status='paid' AND used_at IS NULL THEN 1 END) AS open_credits,
        COUNT(CASE WHEN status='paid' AND used_at IS NOT NULL THEN 1 END) AS exports_done
       FROM payments WHERE user_id = ?`
    )
    .get(userId) as { spent: number; paid_count: number; open_credits: number; exports_done: number };
  return {
    spentCents: Number(row.spent),
    paidCount: Number(row.paid_count),
    openCredits: Number(row.open_credits),
    exportsDone: Number(row.exports_done),
  };
}

export function expireStaleCheckouts(): number {
  const cutoff = new Date(Date.now() - 24 * 3600_000).toISOString();
  return db
    .prepare(`UPDATE payments SET status = 'expired' WHERE status = 'pending' AND created_at < ?`)
    .run(cutoff).changes;
}

export function isDocumentPaidOnce(userId: string, documentId: string) {
  return hasAnyPaidExport(userId, documentId);
}

/** Refund a credit when generation fails after it was consumed. */
export function refundCredit(paymentId: string) {
  db.prepare(`UPDATE payments SET used_at = NULL, used_action = NULL WHERE id = ?`).run(paymentId);
  logEvent("credit.refunded", { meta: { paymentId } });
}

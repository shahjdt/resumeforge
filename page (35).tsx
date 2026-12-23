import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { getPayment, actionLabel } from "@/lib/billing";
import { getDocument } from "@/lib/docs";
import { formatMoney, formatDate } from "@/lib/format";
import { APP } from "@/lib/config";
import { Logo } from "@/components/site-chrome";

export const dynamic = "force-dynamic";

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/receipt/${id}`);
  const payment = getPayment(id);
  if (!payment || payment.userId !== user.id) notFound();
  const doc = getDocument(payment.documentId);

  return (
    <div style={{ minHeight: "100vh", background: "var(--paper)" }}>
      <div className="container" style={{ padding: "40px 24px 80px", maxWidth: 760 }}>
        <div className="row between mb-24 no-print">
          <Logo />
          <Link href="/dashboard/payments" className="btn btn-ghost btn-sm">← Payment history</Link>
        </div>

        <div className="card" style={{ padding: 40 }}>
          <div className="row between" style={{ alignItems: "flex-start" }}>
            <div>
              <div className="eyebrow">Receipt</div>
              <h1 style={{ fontSize: 26, marginTop: 6 }}>{formatMoney(payment.amountCents, payment.currency)} paid</h1>
              <p className="small muted" style={{ marginTop: 4 }}>
                One-time payment · {payment.provider === "sandbox" ? "sandbox processor" : "Stripe"} · {payment.status}
              </p>
            </div>
            <div style={{ textAlign: "right" }}>
              <div className="tiny muted">Receipt ID</div>
              <div className="mono small">{payment.id}</div>
              <div className="tiny muted" style={{ marginTop: 8 }}>Paid</div>
              <div className="small">{payment.paidAt ? formatDate(payment.paidAt) : "—"}</div>
            </div>
          </div>

          <div className="divider" style={{ margin: "28px 0" }} />

          <table className="table">
            <thead>
              <tr>
                <th>Description</th>
                <th>Document</th>
                <th style={{ textAlign: "right" }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  {actionLabel(payment.action)} — one-time export<br />
                  <span className="tiny muted">No subscription, no recurring billing</span>
                </td>
                <td>
                  {doc?.title ?? "Document"}
                  <div className="tiny muted">{doc ? `${doc.type.toUpperCase()} · ${doc.template}` : ""}</div>
                </td>
                <td style={{ textAlign: "right", fontWeight: 550 }}>{formatMoney(payment.amountCents, payment.currency)}</td>
              </tr>
            </tbody>
          </table>

          <div className="row between" style={{ marginTop: 24 }}>
            <div className="small muted">
              Billed to<br />
              <span style={{ color: "var(--ink-2)" }}>{user.fullName || user.email}</span>
              <br />
              {user.email}
            </div>
            <div style={{ textAlign: "right" }}>
              <div className="tiny muted">Total charged</div>
              <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: "-0.02em" }}>
                {formatMoney(payment.amountCents, payment.currency)} {payment.currency}
              </div>
            </div>
          </div>

          <div className="divider" style={{ margin: "24px 0" }} />
          <p className="tiny muted">
            {APP.name} · This receipt confirms a single {formatMoney(APP.priceCents)} payment. Editing, previewing and
            re-opening this document remain free. A new export requires a new payment.
          </p>
        </div>

        <div className="row gap-8 mt-24 no-print">
          <Link href={doc ? `/builder?type=${doc.type}&id=${doc.id}` : "/dashboard"} className="btn btn-ghost btn-sm">
            Open document
          </Link>
          <Link href="/dashboard" className="btn btn-ghost btn-sm">Back to dashboard</Link>
        </div>
      </div>
    </div>
  );
}

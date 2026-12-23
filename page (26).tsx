import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listPayments, paymentStats, actionLabel } from "@/lib/billing";
import { getDocument } from "@/lib/docs";
import { formatMoney, formatDate } from "@/lib/format";
import { APP } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function PaymentsPage() {
  const user = await requireUser();
  const payments = listPayments(user.id, 200);
  const stats = paymentStats(user.id);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Payment history</h1>
          <p>Every charge is a one-time {formatMoney(APP.priceCents)} export. There are no subscriptions on this account.</p>
        </div>
        <Link href="/builder?type=resume" className="btn btn-ghost">Export something new</Link>
      </div>

      <div className="stat-grid">
        <div className="stat">
          <div className="k">Total paid</div>
          <div className="v">{formatMoney(stats.spentCents)}</div>
          <div className="s">{stats.paidCount} one-time payment{stats.paidCount === 1 ? "" : "s"}</div>
        </div>
        <div className="stat">
          <div className="k">Exports delivered</div>
          <div className="v">{stats.exportsDone}</div>
          <div className="s">PDF, DOCX, print or email</div>
        </div>
        <div className="stat">
          <div className="k">Unused credits</div>
          <div className="v">{stats.openCredits}</div>
          <div className="s">Spend on any delivery</div>
        </div>
        <div className="stat">
          <div className="k">Recurring charges</div>
          <div className="v">0</div>
          <div className="s">And there never will be</div>
        </div>
      </div>

      <div className="card mt-32">
        {payments.length ? (
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Document</th>
                <th>Delivery</th>
                <th>Status</th>
                <th>Receipt</th>
                <th style={{ textAlign: "right" }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => {
                const doc = getDocument(p.documentId);
                return (
                  <tr key={p.id}>
                    <td className="muted nowrap">{formatDate(p.createdAt)}</td>
                    <td>
                      {doc ? (
                        <Link href={`/builder?type=${doc.type}&id=${doc.id}`} style={{ fontWeight: 500 }}>
                          {doc.title}
                        </Link>
                      ) : (
                        <span className="muted">Deleted document</span>
                      )}
                      <div className="tiny muted">{p.provider === "sandbox" ? "Sandbox processor" : "Stripe"}</div>
                    </td>
                    <td>{actionLabel(p.action)}</td>
                    <td>
                      <span
                        className={`badge ${p.status === "paid" ? "badge-green" : p.status === "pending" ? "badge-amber" : "badge-red"}`}
                      >
                        {p.status === "paid" && p.usedAt ? "used" : p.status}
                      </span>
                      {p.status === "paid" && !p.usedAt && (
                        <div className="tiny" style={{ color: "var(--accent-strong)", marginTop: 3 }}>credit available</div>
                      )}
                    </td>
                    <td>
                      {p.status === "paid" ? (
                        <Link href={`/receipt/${p.id}`} className="tiny" style={{ color: "var(--accent-strong)" }}>
                          View receipt
                        </Link>
                      ) : (
                        <span className="tiny muted">—</span>
                      )}
                    </td>
                    <td style={{ textAlign: "right", fontWeight: 550 }}>{formatMoney(p.amountCents, p.currency)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="empty" style={{ border: 0, background: "transparent" }}>
            <h3>No payments yet</h3>
            <p>Nothing has been charged. Your first payment happens when you export a finished document.</p>
            <Link href="/builder?type=resume" className="btn btn-primary">Build a document</Link>
          </div>
        )}
      </div>

      <p className="tiny muted mt-16">
        Charges appear as “RESUMEFORGE” on your statement. Each payment unlocks one delivery; unused credits stay on the
        document they were bought for.
      </p>
    </>
  );
}

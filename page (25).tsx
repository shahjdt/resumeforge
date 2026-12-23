import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { countUserDocuments } from "@/lib/docs";
import { listPayments, paymentStats, actionLabel } from "@/lib/billing";
import { docCards } from "@/lib/server-data";
import DocCard from "@/components/dashboard/doc-card";
import { formatMoney, formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ claimed?: string }>;
}) {
  const sp = await searchParams;
  const user = await requireUser();
  const counts = countUserDocuments(user.id);
  const stats = paymentStats(user.id);
  const recent = docCards(user.id).slice(0, 3);
  const payments = listPayments(user.id, 4);
  const total = counts.resume + counts.cv + counts.cover;

  return (
    <>
      {sp.claimed && (
        <div className="card card-pad mb-24" style={{ background: "var(--accent-soft)", borderColor: "#cbe8dc" }}>
          <div className="row gap-10">
            <span className="badge badge-accent">Claimed</span>
            <span className="small">
              {sp.claimed} guest draft{Number(sp.claimed) === 1 ? "" : "s"} moved into your account. Nothing was lost.
            </span>
          </div>
        </div>
      )}

      <div className="page-head">
        <div>
          <h1>{user.fullName ? `Welcome back, ${user.fullName.split(" ")[0]}` : "Welcome back"}</h1>
          <p>
            {total > 0
              ? `${total} document${total === 1 ? "" : "s"} saved. Editing and previewing stay free — you only pay when you export.`
              : "Start a document and it will appear here. Drafting, AI and previews are free."}
          </p>
        </div>
        <div className="row gap-8">
          <Link href="/builder?type=resume" className="btn btn-primary">New resume</Link>
          <Link href="/builder?type=cover" className="btn btn-ghost">New cover letter</Link>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat">
          <div className="k">Saved documents</div>
          <div className="v">{total}</div>
          <div className="s">{counts.resume} resumes · {counts.cv} CVs · {counts.cover} letters</div>
        </div>
        <div className="stat">
          <div className="k">Exports delivered</div>
          <div className="v">{stats.exportsDone}</div>
          <div className="s">{stats.paidCount} payment{stats.paidCount === 1 ? "" : "s"} in total</div>
        </div>
        <div className="stat">
          <div className="k">Unused credits</div>
          <div className="v">{stats.openCredits}</div>
          <div className="s">{stats.openCredits > 0 ? "Ready to download" : "Buy one when you need it"}</div>
        </div>
        <div className="stat">
          <div className="k">Total spent</div>
          <div className="v">{formatMoney(stats.spentCents)}</div>
          <div className="s">One-time charges only</div>
        </div>
      </div>

      <div className="row between mt-32 mb-16">
        <h2 style={{ fontSize: 17 }}>Continue editing</h2>
        {total > 3 && (
          <Link href="/dashboard/resumes" className="small" style={{ color: "var(--accent-strong)" }}>
            View all documents →
          </Link>
        )}
      </div>

      {recent.length ? (
        <div className="doc-grid">
          {recent.map((d) => (
            <DocCard key={d.id} doc={d} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <h3>No documents yet</h3>
          <p>Start with a resume, a CV or a cover letter. No account was needed to begin — and none of this costs anything until you export.</p>
          <div className="row gap-8" style={{ justifyContent: "center" }}>
            <Link href="/builder?type=resume" className="btn btn-primary">Build a resume</Link>
            <Link href="/ats-checker" className="btn btn-ghost">Check an existing file</Link>
          </div>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1.35fr 1fr", gap: 20, marginTop: 32 }}>
        <div className="card">
          <div className="row between" style={{ padding: "18px 20px 10px" }}>
            <h2 style={{ fontSize: 15 }}>Recent payments</h2>
            <Link href="/dashboard/payments" className="tiny" style={{ color: "var(--accent-strong)" }}>All payments →</Link>
          </div>
          {payments.length ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Export</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="muted">{formatDate(p.createdAt)}</td>
                    <td>{actionLabel(p.action)}</td>
                    <td>
                      <span className={`badge ${p.status === "paid" ? "badge-green" : p.status === "pending" ? "badge-amber" : "badge-red"}`}>
                        {p.status}
                      </span>
                    </td>
                    <td style={{ textAlign: "right", fontWeight: 550 }}>{formatMoney(p.amountCents, p.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="small muted" style={{ padding: "8px 20px 22px" }}>
              No payments yet. Your first $5 charge happens when you export a finished document.
            </p>
          )}
        </div>

        <div className="card card-pad">
          <h2 style={{ fontSize: 15, marginBottom: 8 }}>How billing works here</h2>
          <div style={{ display: "grid", gap: 10 }}>
            {[
              ["Editing is free", "Open any document, change anything, run the AI and the score. No charge, ever."],
              ["One payment, one delivery", "$5 buys one PDF, DOCX, print or email delivery of one document."],
              ["Paid documents stay open", "You can reopen and edit anything you paid for. A new export is a new $5."],
            ].map(([k, v]) => (
              <div key={k}>
                <div style={{ fontSize: 13, fontWeight: 550 }}>{k}</div>
                <div className="tiny muted" style={{ lineHeight: 1.5 }}>{v}</div>
              </div>
            ))}
          </div>
          <Link href="/#pricing" className="btn btn-sm btn-ghost btn-block" style={{ marginTop: 16 }}>
            Read the pricing page
          </Link>
        </div>
      </div>
    </>
  );
}

import Link from "next/link";
import { requireUser } from "@/lib/auth";
import SettingsForm from "@/components/dashboard/settings-form";
import { paymentStats } from "@/lib/billing";
import { countUserDocuments } from "@/lib/docs";
import { formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireUser();
  const stats = paymentStats(user.id);
  const counts = countUserDocuments(user.id);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Account settings</h1>
          <p>Your account, your files. Deleting a document removes it from the dashboard, not from receipts you already own.</p>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 24, alignItems: "start" }}>
        <SettingsForm
          initial={{ fullName: user.fullName, headline: user.headline, email: user.email, createdAt: user.createdAt }}
        />

        <div className="stack gap-16">
          <div className="card card-pad">
            <h2 style={{ fontSize: 15, marginBottom: 10 }}>Account summary</h2>
            <div className="row between small" style={{ padding: "6px 0" }}>
              <span className="muted">Documents</span>
              <span>{counts.resume + counts.cv + counts.cover}</span>
            </div>
            <div className="row between small" style={{ padding: "6px 0" }}>
              <span className="muted">Paid exports</span>
              <span>{stats.exportsDone}</span>
            </div>
            <div className="row between small" style={{ padding: "6px 0" }}>
              <span className="muted">Unused credits</span>
              <span>{stats.openCredits}</span>
            </div>
            <div className="row between small" style={{ padding: "6px 0" }}>
              <span className="muted">Lifetime spend</span>
              <span>{formatMoney(stats.spentCents)}</span>
            </div>
            <div className="row between small" style={{ padding: "6px 0" }}>
              <span className="muted">Plan</span>
              <span>Pay per export</span>
            </div>
            <Link href="/dashboard/payments" className="btn btn-sm btn-ghost btn-block mt-12">Payment history</Link>
          </div>

          <div className="card card-pad" style={{ background: "var(--paper)" }}>
            <h2 style={{ fontSize: 14, marginBottom: 8 }}>Your data</h2>
            <p className="tiny muted" style={{ lineHeight: 1.6 }}>
              Documents are stored in this application&apos;s database and only readable with your session. Guest drafts
              are bound to a single browser and expire after 7 days. Export files are generated on demand and never
              stored.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

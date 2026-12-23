"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, formatMoney, isApiError } from "@/lib/client";

export default function SandboxCheckout({
  sessionId,
  amountCents,
  title,
  action,
  email,
}: {
  sessionId: string;
  amountCents: number;
  title: string;
  action: string;
  email: string;
}) {
  const router = useRouter();
  const [card, setCard] = useState("4242 4242 4242 4242");
  const [expiry, setExpiry] = useState("12 / 34");
  const [cvc, setCvc] = useState("123");
  const [name, setName] = useState("");
  const [emailValue, setEmailValue] = useState(email);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/api/billing/sandbox", {
        method: "POST",
        body: JSON.stringify({ sessionId, card, name, email: emailValue }),
      });
      router.push(`/checkout/success?session=${encodeURIComponent(sessionId)}`);
    } catch (err) {
      setError(isApiError(err) ? err.error : "Payment failed");
      setBusy(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: "#f6f9fc", padding: "40px 20px" }}>
      <div className="sbx-grid" style={{ maxWidth: 940, margin: "0 auto" }}>
        <div>
          <div className="badge badge-amber" style={{ marginBottom: 18 }}>
            Sandbox mode — no real card is charged
          </div>
          <h1 style={{ fontSize: 22, letterSpacing: "-0.02em" }}>Pay ResumeForge</h1>
          <p className="small muted" style={{ marginTop: 6 }}>
            This page stands in for Stripe Checkout because no Stripe secret key is configured. The rest of the payment
            flow — verification, credit granting, receipts — is the real implementation.
          </p>

          <form onSubmit={submit} className="card" style={{ marginTop: 22, padding: 22, borderRadius: 12 }}>
            <div className="field">
              <label className="label">Email</label>
              <input className="input" value={emailValue} onChange={(e) => setEmailValue(e.target.value)} />
            </div>
            <div className="field">
              <label className="label">Card information</label>
              <input className="card-input" style={{ width: "100%" }} value={card} onChange={(e) => setCard(e.target.value)} />
              <div className="row gap-6" style={{ marginTop: 6 }}>
                <input className="card-input" style={{ width: "50%" }} value={expiry} onChange={(e) => setExpiry(e.target.value)} />
                <input className="card-input" style={{ width: "50%" }} value={cvc} onChange={(e) => setCvc(e.target.value)} />
              </div>
            </div>
            <div className="field">
              <label className="label">Name on card</label>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Maya Chen" />
            </div>
            <div className="tiny muted" style={{ marginBottom: 12 }}>
              Use 4242 4242 4242 4242 to succeed, 4000 0000 0000 0002 to see a decline.
            </div>
            {error && <div className="form-error">{error}</div>}
            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy}>
              {busy ? "Processing…" : `Pay ${formatMoney(amountCents)}`}
            </button>
            <p className="tiny muted" style={{ textAlign: "center", marginTop: 10 }}>
              One-time payment · no subscription
            </p>
          </form>
        </div>

        <aside className="card" style={{ padding: 22, height: "fit-content" }}>
          <div className="tiny muted">Pay ResumeForge</div>
          <div style={{ fontSize: 30, fontWeight: 600, letterSpacing: "-0.03em", marginTop: 6 }}>
            {formatMoney(amountCents)}
          </div>
          <div className="divider" style={{ margin: "16px 0" }} />
          <div className="row between small">
            <span>{title}</span>
            <span>{formatMoney(amountCents)}</span>
          </div>
          <div className="tiny muted" style={{ marginTop: 4 }}>One-time export ({action})</div>
          <div className="divider" style={{ margin: "16px 0" }} />
          <div className="row between small">
            <span className="muted">Total due</span>
            <strong>{formatMoney(amountCents)}</strong>
          </div>
          <div className="row between small" style={{ marginTop: 6 }}>
            <span className="muted">Recurring</span>
            <span>None</span>
          </div>
        </aside>
      </div>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, formatMoney, isApiError } from "@/lib/client";

type Action = "pdf" | "docx" | "print" | "email";

/** Lowercase the first letter for sentence case, but keep acronyms like PDF/DOCX intact. */
const lowerFirst = (s: string) => (/^[A-Z]{2}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));

const ACTION_COPY: Record<Action, { label: string; detail: string }> = {
  pdf: { label: "PDF download", detail: "ATS-safe, print-ready, no watermark" },
  docx: { label: "DOCX download", detail: "Editable Word file with clean structure" },
  print: { label: "Print view", detail: "Unlocked print layout for this document" },
  email: { label: "Email delivery", detail: "PDF attachment sent to any address" },
};

export default function CheckoutClient({
  documentId,
  documentTitle,
  action,
  priceCents,
  authed,
  email: initialEmail,
  hasCredit,
  provider,
}: {
  documentId: string;
  documentTitle: string;
  action: Action;
  priceCents: number;
  authed: boolean;
  email: string;
  hasCredit: boolean;
  provider: "stripe" | "sandbox";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"login" | "register">("register");
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");

  async function authenticate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api(`/api/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(mode === "register" ? { email, password, fullName } : { email, password }),
      });
      // after auth the guest draft (if any) is claimed; reload the same checkout
      router.refresh();
      setTimeout(() => window.location.reload(), 250);
    } catch (err) {
      setError(isApiError(err) ? err.error : "Could not sign you in");
      setBusy(false);
    }
  }

  async function pay() {
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ mode: string; url?: string; message?: string }>("/api/billing/checkout", {
        method: "POST",
        body: JSON.stringify({ documentId, action }),
      });
      if (res.mode === "credit") {
        await fulfill();
        return;
      }
      if (res.url) {
        window.location.href = res.url;
        return;
      }
      setError("Checkout could not start. Try again.");
    } catch (err) {
      if (isApiError(err) && err.code === "auth_required") {
        setError("Please sign in first — then the payment step unlocks.");
      } else {
        setError(isApiError(err) ? err.error : "Checkout failed");
      }
    } finally {
      setBusy(false);
    }
  }

  async function fulfill() {
    if (action === "pdf") {
      window.location.href = `/api/export/pdf?id=${documentId}`;
      return;
    }
    if (action === "docx") {
      window.location.href = `/api/export/docx?id=${documentId}`;
      return;
    }
    if (action === "print") {
      const res = await api<{ url: string }>("/api/export/print", {
        method: "POST",
        body: JSON.stringify({ documentId }),
      });
      window.open(res.url, "_blank", "noopener");
      router.push("/dashboard");
      return;
    }
    router.push(`/builder?type=resume&id=${documentId}`);
  }

  return (
    <div className="checkout-grid">
      <div>
        <div className="row gap-8 mb-16">
          <span className="eyebrow">Checkout</span>
          <span className="badge badge-green"><span className="dot" /> One-time payment</span>
        </div>
        <h1 style={{ fontSize: 32, letterSpacing: "-0.03em", marginBottom: 8 }}>
          {hasCredit ? "Your export is already paid for" : `Unlock your ${lowerFirst(ACTION_COPY[action].label)}`}
        </h1>
        <p className="lead" style={{ maxWidth: 560 }}>
          {hasCredit
            ? "You have an unused credit on this document. Use it now — nothing will be charged."
            : "One payment of " + formatMoney(priceCents) + ". No subscription, no recurring billing, no trial that converts."}
        </p>

        <div className="card card-pad mt-24" style={{ maxWidth: 560 }}>
          <h2 style={{ fontSize: 14, marginBottom: 12 }}>What you get</h2>
          <div style={{ display: "grid", gap: 10 }}>
            {[
              [ACTION_COPY[action].label, ACTION_COPY[action].detail],
              ["Immediate access", "The file opens as soon as payment is confirmed"],
              ["Kept in your account", "Re-open and edit this document any time, free"],
              ["Receipt", "Downloadable from your payment history"],
            ].map(([k, v]) => (
              <div className="row gap-10" key={k} style={{ alignItems: "flex-start" }}>
                <span style={{ color: "var(--accent-strong)", marginTop: 2 }}>✓</span>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 500 }}>{k}</div>
                  <div className="tiny muted">{v}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="divider" style={{ margin: "16px 0" }} />
          <div className="row between small">
            <span className="muted">Charged today</span>
            <strong>{formatMoney(priceCents)} USD</strong>
          </div>
          <div className="row between small" style={{ marginTop: 4 }}>
            <span className="muted">Charged monthly</span>
            <span>Never</span>
          </div>
        </div>

        {authed ? (
          <div className="card card-pad mt-16" style={{ maxWidth: 560 }}>
            <div className="row between">
              <div>
                <div style={{ fontWeight: 550, fontSize: 14 }}>Payment</div>
                <div className="tiny muted">
                  {provider === "stripe" ? "Card, Apple Pay or Google Pay via Stripe" : "Sandbox checkout — no card is charged"}
                </div>
              </div>
              <span className="badge">{provider === "stripe" ? "Secure" : "Test mode"}</span>
            </div>
            {error && <div className="form-error" style={{ marginTop: 12 }}>{error}</div>}
            <button type="button" className="btn btn-primary btn-block btn-lg" style={{ marginTop: 14 }} onClick={pay} disabled={busy}>
              {busy ? "Opening secure checkout…" : hasCredit ? "Use my credit" : `Pay ${formatMoney(priceCents)} once`}
            </button>
            <p className="tiny muted" style={{ textAlign: "center", marginTop: 10, lineHeight: 1.5 }}>
              {provider === "stripe"
                ? "You'll be redirected to Stripe's hosted payment page. Card details never touch our servers."
                : "This deployment has no Stripe keys, so checkout runs in sandbox mode with a test card. Nothing is charged."}
            </p>
          </div>
        ) : (
          <div className="card card-pad mt-16" style={{ maxWidth: 560 }}>
            <div className="row between mb-16">
              <div>
                <div style={{ fontWeight: 550, fontSize: 14 }}>Step 1 — create your account</div>
                <div className="tiny muted">Free. Your draft moves over automatically.</div>
              </div>
              <div className="pill-tabs">
                <button type="button" className={`pill-tab ${mode === "register" ? "active" : ""}`} onClick={() => setMode("register")}>Register</button>
                <button type="button" className={`pill-tab ${mode === "login" ? "active" : ""}`} onClick={() => setMode("login")}>Log in</button>
              </div>
            </div>
            {error && <div className="form-error">{error}</div>}
            <form onSubmit={authenticate}>
              {mode === "register" && (
                <div className="field">
                  <label className="label">Full name</label>
                  <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Maya Chen" autoComplete="name" />
                </div>
              )}
              <div className="field">
                <label className="label">Email</label>
                <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
              </div>
              <div className="field">
                <label className="label">Password</label>
                <input className="input" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" autoComplete={mode === "register" ? "new-password" : "current-password"} />
              </div>
              <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
                {busy ? "One moment…" : mode === "register" ? "Create account & continue" : "Log in & continue"}
              </button>
            </form>
            <p className="tiny muted" style={{ marginTop: 10 }}>
              Your guest draft is claimed by this account. Payment is the next step — nothing is charged yet.
            </p>
          </div>
        )}
      </div>

      <aside className="order-card">
        <div className="tiny muted">Order summary</div>
        <div style={{ fontWeight: 600, fontSize: 15, marginTop: 4 }}>{documentTitle}</div>
        <div className="tiny muted" style={{ marginTop: 2 }}>{ACTION_COPY[action].detail}</div>
        <div className="divider" style={{ margin: "16px 0" }} />
        <div className="order-row">
          <span className="muted">One-time export</span>
          <span>{formatMoney(priceCents)}</span>
        </div>
        <div className="order-row">
          <span className="muted">Subtotal</span>
          <span>{formatMoney(priceCents)}</span>
        </div>
        <div className="order-row">
          <span className="muted">Taxes</span>
          <span className="muted">None</span>
        </div>
        <div className="order-row total">
          <span>Total due today</span>
          <span>{formatMoney(priceCents)}</span>
        </div>
        <div className="order-row">
          <span className="muted">Recurring</span>
          <span className="badge badge-green">None</span>
        </div>

        <div className="divider" style={{ margin: "16px 0" }} />
        <div className="stack gap-8">
          {provider === "stripe" ? (
            <>
              <div className="pay-brand">🔒 Secured by Stripe · 256-bit TLS</div>
              <div className="pay-brand">💳 Visa · Mastercard · Amex · Apple Pay</div>
              <div className="pay-brand">↩︎ Nothing is charged until you confirm payment</div>
            </>
          ) : (
            <>
              <div className="pay-brand">🧪 Sandbox mode · no card is charged</div>
              <div className="pay-brand">💳 Test card 4242 4242 4242 4242 succeeds</div>
              <div className="pay-brand">↩︎ Nothing is charged until you confirm payment</div>
            </>
          )}
        </div>
        <p className="tiny muted" style={{ marginTop: 14, lineHeight: 1.5 }}>
          Each export, print or email is a separate {formatMoney(priceCents)} payment. Editing and previewing this
          document stay free, before and after purchase.
        </p>
      </aside>
    </div>
  );
}

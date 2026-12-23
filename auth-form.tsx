"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, isApiError } from "@/lib/client";

export default function AuthForm({ mode, next }: { mode: "login" | "register"; next?: string }) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const isRegister = mode === "register";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await api<{ claimed: number }>(`/api/auth/${isRegister ? "register" : "login"}`, {
        method: "POST",
        body: JSON.stringify(isRegister ? { fullName, email, password } : { email, password }),
      });
      const target = next || "/dashboard";
      const sep = target.includes("?") ? "&" : "?";
      const dest = res.claimed > 0 ? `${target}${sep}claimed=${res.claimed}` : target;
      router.push(dest);
      router.refresh();
    } catch (err) {
      setError(isApiError(err) ? err.error : "Something went wrong. Try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <h1>{isRegister ? "Create your free account" : "Welcome back"}</h1>
      <p className="sub">
        {isRegister
          ? "You’ve done the hard part. An account keeps your document, your payment history and every export in one place."
          : "Log in to open your documents, keep editing and re-download anything you’ve already paid for."}
      </p>

      {error && <div className="form-error">{error}</div>}

      {isRegister && (
        <div className="field">
          <label className="label" htmlFor="name">Full name</label>
          <input id="name" className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Maya Chen" autoComplete="name" />
        </div>
      )}
      <div className="field">
        <label className="label" htmlFor="email">Email</label>
        <input id="email" className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
      </div>
      <div className="field">
        <label className="label" htmlFor="password">Password</label>
        <input
          id="password"
          className="input"
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={isRegister ? "At least 8 characters" : "••••••••"}
          autoComplete={isRegister ? "new-password" : "current-password"}
        />
      </div>

      <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
        {busy ? "One moment…" : isRegister ? "Create account" : "Log in"}
      </button>

      <p className="tiny muted" style={{ marginTop: 12, lineHeight: 1.5 }}>
        {isRegister
          ? "Creating an account is free. You only pay $5 when you export a document."
          : "Payments are one-time. Logging in never triggers a charge."}
      </p>

      <div className="auth-alt">
        {isRegister ? (
          <>
            Already have an account? <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Log in</Link>
          </>
        ) : (
          <>
            New here? <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Create an account</Link>
          </>
        )}
      </div>
      <div className="auth-alt">
        <Link href="/builder?type=resume" className="muted">
          Or keep drafting as a guest →
        </Link>
      </div>

      <div className="demo-note">
        <strong>Demo account:</strong> demo@resumeforge.app / demo1234 — includes a paid resume, an unpaid CV and
        payment history.
      </div>
    </form>
  );
}

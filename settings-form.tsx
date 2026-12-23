"use client";

import { useState } from "react";
import { api, isApiError } from "@/lib/client";

export default function SettingsForm({
  initial,
}: {
  initial: { fullName: string; headline: string; email: string; createdAt: string };
}) {
  const [fullName, setFullName] = useState(initial.fullName);
  const [headline, setHeadline] = useState(initial.headline);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(null);
    try {
      await api("/api/account", {
        method: "PATCH",
        body: JSON.stringify({
          fullName,
          headline,
          ...(newPassword ? { currentPassword, newPassword } : {}),
        }),
      });
      setSaved(newPassword ? "Profile and password updated." : "Profile updated.");
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      setError(isApiError(err) ? err.error : "Could not save changes");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 20, maxWidth: 620 }}>
      {error && <div className="form-error">{error}</div>}
      {saved && <div className="badge badge-green" style={{ padding: "8px 12px" }}>{saved}</div>}

      <div className="card card-pad">
        <h2 style={{ fontSize: 15, marginBottom: 14 }}>Profile</h2>
        <div className="field">
          <label className="label" htmlFor="email">Email</label>
          <input id="email" className="input" value={initial.email} disabled />
          <p className="tiny muted" style={{ marginTop: 6 }}>Email changes need support — write to us and we&apos;ll verify it&apos;s you.</p>
        </div>
        <div className="field">
          <label className="label" htmlFor="name">Full name</label>
          <input id="name" className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Maya Chen" />
        </div>
        <div className="field">
          <label className="label" htmlFor="headline">Default headline</label>
          <input id="headline" className="input" value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Senior Product Marketing Manager" />
          <p className="tiny muted" style={{ marginTop: 6 }}>Used as the starting headline for new documents.</p>
        </div>
        <div className="tiny muted">Member since {new Date(initial.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })}</div>
      </div>

      <div className="card card-pad">
        <h2 style={{ fontSize: 15, marginBottom: 14 }}>Password</h2>
        <div className="field-row">
          <div className="field">
            <label className="label" htmlFor="current">Current password</label>
            <input id="current" className="input" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" />
          </div>
          <div className="field">
            <label className="label" htmlFor="new">New password</label>
            <input id="new" className="input" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" placeholder="At least 8 characters" />
          </div>
        </div>
        <p className="tiny muted">Leave both blank to keep your current password.</p>
      </div>

      <div className="row gap-8">
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
      </div>
    </form>
  );
}

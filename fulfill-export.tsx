"use client";

import { useState } from "react";
import { api, formatMoney, isApiError } from "@/lib/client";

const LABEL: Record<string, string> = {
  pdf: "Download PDF",
  docx: "Download DOCX",
  print: "Open print view",
  email: "Send by email",
};

export default function FulfillExport({
  documentId,
  action,
  builderHref,
}: {
  documentId: string;
  action: string;
  builderHref: string;
}) {
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [to, setTo] = useState("");

  async function run() {
    if (action === "pdf") {
      window.location.href = `/api/export/pdf?id=${documentId}`;
      setStatus("Your download should start now.");
      return;
    }
    if (action === "docx") {
      window.location.href = `/api/export/docx?id=${documentId}`;
      setStatus("Your DOCX download should start now.");
      return;
    }
    if (action === "print") {
      setBusy(true);
      try {
        const res = await api<{ url: string }>("/api/export/print", {
          method: "POST",
          body: JSON.stringify({ documentId }),
        });
        window.open(res.url, "_blank", "noopener");
        setStatus("Print view opened in a new tab.");
      } catch (err) {
        setStatus(isApiError(err) ? err.error : "Could not open the print view");
      } finally {
        setBusy(false);
      }
      return;
    }
    if (action === "email") {
      setBusy(true);
      try {
        const res = await api<{ note: string }>("/api/export/email", {
          method: "POST",
          body: JSON.stringify({ documentId, to }),
        });
        setStatus(res.note);
      } catch (err) {
        setStatus(isApiError(err) ? err.error : "Could not send the email");
      } finally {
        setBusy(false);
      }
    }
  }

  if (action === "email") {
    return (
      <div className="stack gap-10">
        <div className="row gap-8">
          <input
            className="input"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="Send to recruiter@company.com"
            type="email"
          />
          <button type="button" className="btn btn-primary nowrap" onClick={run} disabled={busy || !to}>
            {busy ? "Sending…" : LABEL.email}
          </button>
        </div>
        {status && <p className="tiny muted">{status}</p>}
      </div>
    );
  }

  return (
    <div className="stack gap-10">
      <button type="button" className="btn btn-primary btn-lg" onClick={run} disabled={busy}>
        {busy ? "Working…" : LABEL[action] ?? "Download"}
      </button>
      {status && <p className="tiny muted">{status}</p>}
      {action !== "print" && (
        <p className="tiny muted">
          Nothing downloaded?{" "}
          <a href={builderHref} style={{ textDecoration: "underline" }}>
            Open the document
          </a>{" "}
          and export again — your credit stays on the document until it is used.
        </p>
      )}
    </div>
  );
}

export function PriceNote({ cents }: { cents: number }) {
  return <span className="badge badge-green">{formatMoney(cents)} one-time</span>;
}

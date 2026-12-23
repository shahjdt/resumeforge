"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ScaledDoc from "@/components/scaled-doc";
import ResumeForm from "./resume-form";
import CoverForm from "./cover-form";
import { DimensionBars, FindingList, ScoreRing } from "@/components/score";
import { ToastHost, useModal, useToasts } from "@/components/toast";
import { api, formatMoney, isApiError } from "@/lib/client";
import { templatesFor } from "@/lib/templates";
import { sampleCover, sampleResume } from "@/lib/defaults";
import type { Analysis, CoverData, DocData, DocRecord, DocType, ResumeData } from "@/lib/types";

interface Props {
  initialDoc: DocRecord | null;
  initialBilling: { credits: number; paidOnce: boolean };
  type: DocType;
  initialTemplate?: string | null;
  user: { id: string; email: string; fullName: string } | null;
  priceCents: number;
}

const STEPS: Record<string, { id: string; label: string }[]> = {
  resume: [
    { id: "sec-basics", label: "Details" },
    { id: "sec-summary", label: "Summary" },
    { id: "sec-experience", label: "Experience" },
    { id: "sec-education", label: "Education" },
    { id: "sec-skills", label: "Skills" },
    { id: "sec-extras", label: "Extras" },
    { id: "sec-tailor", label: "Tailor" },
    { id: "sec-review", label: "AI review" },
  ],
  cv: [
    { id: "sec-basics", label: "Details" },
    { id: "sec-summary", label: "Summary" },
    { id: "sec-experience", label: "Experience" },
    { id: "sec-education", label: "Education" },
    { id: "sec-skills", label: "Skills" },
    { id: "sec-extras", label: "Extras" },
    { id: "sec-tailor", label: "Tailor" },
    { id: "sec-review", label: "AI review" },
  ],
  cover: [
    { id: "sec-cover-target", label: "The job" },
    { id: "sec-cover-person", label: "Your details" },
    { id: "sec-cover-body", label: "The letter" },
  ],
};

export default function BuilderApp({ initialDoc, initialBilling, type, initialTemplate, user, priceCents }: Props) {
  const router = useRouter();
  const { items: toasts, push } = useToasts();
  const initialTpl =
    initialTemplate && templatesFor(type).some((t) => t.id === initialTemplate)
      ? initialTemplate
      : templatesFor(type)[0]?.id ?? "apex";
  const [docId, setDocId] = useState<string | null>(initialDoc?.id ?? null);
  const [data, setData] = useState<DocData | null>(initialDoc?.data ?? null);
  const [template, setTemplate] = useState(initialDoc?.template ?? initialTpl);
  const [title, setTitle] = useState(initialDoc?.title ?? "");
  const [status, setStatus] = useState<"saved" | "saving" | "error" | "dirty">("saved");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [billing, setBilling] = useState(initialBilling);
  const [busy, setBusy] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [email, setEmail] = useState({ to: user?.email ?? "", subject: "", message: "" });
  const [sending, setSending] = useState(false);
  const [limitHit, setLimitHit] = useState(false);
  const [activeStep, setActiveStep] = useState("sec-basics");

  const created = useRef(!!initialDoc);
  const titleTouched = useRef(false);
  const skipSave = useRef(true);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useModal(() => setReportOpen(false), reportOpen);
  useModal(() => setEmailOpen(false), emailOpen);

  /* ---------------- create a guest draft on first visit ---------------- */
  useEffect(() => {
    if (created.current) return;
    created.current = true;
    api<{ document: DocRecord }>("/api/docs", {
      method: "POST",
      body: JSON.stringify({ type, template }),
    })
      .then((r) => {
        setDocId(r.document.id);
        setData(r.document.data);
        setTemplate(r.document.template);
        setTitle(r.document.title);
        skipSave.current = true;
        window.history.replaceState(null, "", `/builder?type=${type}&id=${r.document.id}`);
      })
      .catch((err) => {
        if (isApiError(err) && err.code === "guest_limit") setLimitHit(true);
        push(isApiError(err) ? err.error : "Could not start a draft", "error");
      });
  }, [push, template, type]);

  /* ---------------- autosave ---------------- */
  useEffect(() => {
    if (!docId || !data) return;
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    setStatus("saving");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        const res = await api<{ document: DocRecord }>(`/api/docs/${docId}`, {
          method: "PATCH",
          body: JSON.stringify({ data, template }),
        });
        if (!titleTouched.current && res.document?.title && res.document.title !== title) {
          setTitle(res.document.title);
        }
        setStatus("saved");
      } catch (err) {
        setStatus("error");
        push(isApiError(err) ? err.error : "Could not save", "error");
      }
    }, 900);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [data, template, docId, push]);

  /* ---------------- live score ---------------- */
  useEffect(() => {
    if (!data || data.kind === "cover") return;
    const t = setTimeout(async () => {
      try {
        const res = await api<{ analysis: Analysis }>("/api/analyze", {
          method: "POST",
          body: JSON.stringify({ data }),
        });
        setAnalysis(res.analysis);
      } catch {
        /* scoring is best-effort */
      }
    }, 700);
    return () => clearTimeout(t);
  }, [data]);

  const refreshBilling = useCallback(async () => {
    if (!docId) return;
    try {
      const res = await api<{ billing: { credits: number; paidOnce: boolean } }>(`/api/docs/${docId}`);
      setBilling(res.billing);
    } catch {
      /* ignore */
    }
  }, [docId]);

  /* ---------------- AI ---------------- */
  async function onAi(action: string, extra: Record<string, unknown> = {}) {
    if (!data) return null;
    const key = action === "bullet" ? `bullet-${extra.expId}-${extra.index}` : action;
    setBusy(key);
    try {
      const res = await api<Record<string, unknown>>("/api/ai/generate", {
        method: "POST",
        body: JSON.stringify({ action, data, ...extra }),
      });
      if (res.engine === "local" && res.note) push(String(res.note));
      return res;
    } catch (err) {
      push(isApiError(err) ? err.error : "AI request failed", "error");
      return null;
    } finally {
      setBusy(null);
    }
  }

  /* ---------------- export ---------------- */
  async function goExport(action: "pdf" | "docx" | "print" | "email") {
    if (!docId) return;
    if (!user || billing.credits === 0) {
      router.push(`/checkout?doc=${docId}&action=${action}`);
      return;
    }
    if (action === "pdf") {
      window.location.href = `/api/export/pdf?id=${docId}`;
      setTimeout(refreshBilling, 2500);
      return;
    }
    if (action === "docx") {
      window.location.href = `/api/export/docx?id=${docId}`;
      setTimeout(refreshBilling, 2500);
      return;
    }
    if (action === "print") {
      try {
        const res = await api<{ url: string }>("/api/export/print", {
          method: "POST",
          body: JSON.stringify({ documentId: docId }),
        });
        await refreshBilling();
        window.open(res.url, "_blank", "noopener");
      } catch (err) {
        if (isApiError(err) && err.status === 402) router.push(`/checkout?doc=${docId}&action=print`);
        else push(isApiError(err) ? err.error : "Print failed", "error");
      }
      return;
    }
    setEmailOpen(true);
  }

  async function sendEmail() {
    if (!docId) return;
    setSending(true);
    try {
      const res = await api<{ status: string; note: string }>("/api/export/email", {
        method: "POST",
        body: JSON.stringify({ documentId: docId, to: email.to, subject: email.subject, message: email.message }),
      });
      push(res.note || "Queued", res.status === "sent" ? "success" : "info");
      setEmailOpen(false);
      await refreshBilling();
    } catch (err) {
      if (isApiError(err) && err.status === 402) {
        setEmailOpen(false);
        router.push(`/checkout?doc=${docId}&action=email`);
      } else {
        push(isApiError(err) ? err.error : "Could not send", "error");
      }
    } finally {
      setSending(false);
    }
  }

  const isCover = type === "cover";
  const tplList = templatesFor(type);
  const score = analysis?.score ?? 0;

  async function saveTitle() {
    if (!docId || !titleTouched.current) return;
    try {
      await api(`/api/docs/${docId}`, { method: "PATCH", body: JSON.stringify({ title }) });
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }

  function loadExample() {
    if (!data) return;
    setData(isCover ? sampleCover() : sampleResume());
    if (!titleTouched.current) {
      setTitle(isCover ? "Sample cover letter" : "Sample resume");
      titleTouched.current = true;
      if (docId) {
        void api(`/api/docs/${docId}`, {
          method: "PATCH",
          body: JSON.stringify({ title: isCover ? "Sample cover letter" : "Sample resume" }),
        }).catch(() => {});
      }
    }
    push("Example content loaded — edit anything you like");
  }

  const isBlank =
    !data ||
    (data.kind === "cover"
      ? !data.fullName && !data.role
      : !data.fullName && !data.summary && !data.experience.some((e) => e.company));

  return (
    <div className="app-main" style={{ minHeight: "100vh" }}>
      <div className="app-top" style={{ position: "sticky", top: 0 }}>
        <div className="row gap-12" style={{ minWidth: 0 }}>
          <Link href={user ? "/dashboard" : "/"} className="btn btn-ghost btn-sm" style={{ padding: "0 10px" }}>
            ←
          </Link>
          <div style={{ minWidth: 0 }}>
            <input
              value={title}
              onChange={(e) => {
                titleTouched.current = true;
                setTitle(e.target.value);
              }}
              onBlur={saveTitle}
              className="input"
              style={{ border: "1px solid transparent", background: "transparent", fontWeight: 550, fontSize: 14, height: 30, padding: "0 6px", width: 360, maxWidth: "42vw" }}
              aria-label="Document title"
            />
            <div className="tiny muted" style={{ paddingLeft: 6 }}>
              {status === "saving" ? "Saving…" : status === "error" ? "Save failed" : "All changes saved"}
              {" · "}
              {user ? "In your account" : "Guest draft · kept in this browser for 7 days"}
            </div>
          </div>
        </div>

        <div className="row gap-8">
          {!user && (
            <Link href={`/register?next=/builder?id=${docId ?? ""}`} className="btn btn-ghost btn-sm">
              Create account to keep it
            </Link>
          )}
          {user && (
            <Link href="/dashboard" className="btn btn-ghost btn-sm">
              Dashboard
            </Link>
          )}
          <button type="button" className="btn btn-primary btn-sm" onClick={() => goExport("pdf")}>
            Export · {formatMoney(priceCents)}
          </button>
        </div>
      </div>

      {limitHit && (
        <div style={{ background: "var(--amber-soft)", borderBottom: "1px solid #f4e0c3", padding: "10px 24px", fontSize: 13 }}>
          You&apos;ve reached the guest draft limit.{" "}
          <Link href="/register" style={{ fontWeight: 600, textDecoration: "underline" }}>
            Create a free account
          </Link>{" "}
          to keep working — your drafts move over automatically.
        </div>
      )}

      <div className="builder">
        <div className="builder-form">
          <div className="step-pills">
            {STEPS[type].map((s) => (
              <button
                key={s.id}
                type="button"
                className={`step-pill ${activeStep === s.id ? "active" : ""}`}
                onClick={() => {
                  setActiveStep(s.id);
                  document.getElementById(s.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                {s.label}
              </button>
            ))}
          </div>

          {isBlank && (
            <div style={{ margin: "18px 32px 0", padding: 16, border: "1px dashed #d5d1c7", borderRadius: 12, background: "var(--paper)" }}>
              <div className="row between gap-16 wrap">
                <div>
                  <div style={{ fontWeight: 550, fontSize: 13.5 }}>Start from a filled-in example?</div>
                  <div className="tiny muted">Loads realistic content you can edit or replace. Takes one click.</div>
                </div>
                <button type="button" className="btn btn-sm btn-subtle" onClick={loadExample}>
                  Load example
                </button>
              </div>
            </div>
          )}

          {!data ? (
            <div className="form-inner">
              <div className="skeleton" style={{ height: 28, width: "40%", marginBottom: 16 }} />
              <div className="skeleton" style={{ height: 44, marginBottom: 10 }} />
              <div className="skeleton" style={{ height: 44, marginBottom: 10 }} />
              <div className="skeleton" style={{ height: 120 }} />
            </div>
          ) : isCover ? (
            <CoverForm
              data={data as CoverData}
              onChange={(fn) => setData((d) => (d ? fn(d as CoverData) : d))}
              onAi={onAi}
              busy={busy}
            />
          ) : (
            <ResumeForm
              data={data as ResumeData}
              type={type === "cv" ? "cv" : "resume"}
              onChange={(fn) => setData((d) => (d ? fn(d as ResumeData) : d))}
              onAi={onAi}
              busy={busy}
              analysis={analysis}
            />
          )}
        </div>

        <aside className="builder-preview">
          <div className="builder-preview-inner">
            <div className="preview-toolbar">
              <div className="row gap-8">
                <select className="select tpl-select" value={template} onChange={(e) => setTemplate(e.target.value)} aria-label="Template">
                  {tplList.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <span className="tiny muted">A4 · {isCover ? "letter" : "1–2 pages"}</span>
              </div>
              <a className="tiny muted" href={docId ? `/api/export/pdf?id=${docId}&preview=1` : "#"} target="_blank" rel="noopener">
                Preview PDF ↗
              </a>
            </div>

            <div className="zoom-shell">{data ? <ScaledDoc data={data} template={template} /> : null}</div>

            {!isCover && analysis && (
              <div className="card card-pad" style={{ marginTop: 16 }}>
                <div className="row between">
                  <div>
                    <div className="tiny muted">Resume score</div>
                    <div style={{ fontWeight: 600, fontSize: 15 }}>{analysis.grade}</div>
                  </div>
                  <ScoreRing value={score} size={64} stroke={6} />
                </div>
                <div className="mt-12">
                  <DimensionBars dimensions={analysis.dimensions.slice(0, 3)} />
                </div>
                <button type="button" className="btn btn-sm btn-ghost btn-block mt-12" onClick={() => setReportOpen(true)}>
                  Full report · {analysis.findings.length} findings
                </button>
              </div>
            )}

            <div className="export-bar">
              <div className="row between">
                <div>
                  <div className="price-line">
                    <span className="price">{formatMoney(priceCents)}</span>
                    <span className="muted small">one-time</span>
                  </div>
                  <div className="tiny muted">
                    {billing.credits > 0
                      ? `${billing.credits} export credit ready — download now`
                      : "Unlocks one delivery. No subscription."}
                  </div>
                </div>
                {billing.credits > 0 ? <span className="badge badge-green"><span className="dot" /> Paid</span> : <span className="badge badge-amber">Free preview</span>}
              </div>
              <div className="export-actions">
                <button type="button" className="btn btn-primary btn-sm" onClick={() => goExport("pdf")}>Download PDF</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => goExport("docx")}>Download DOCX</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => goExport("print")}>Print</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => goExport("email")}>Email</button>
              </div>
              <p className="tiny muted" style={{ lineHeight: 1.5 }}>
                Each export, print or email is a separate {formatMoney(priceCents)} payment. Editing and previewing stay
                free — including documents you already paid for.
              </p>
            </div>
          </div>
        </aside>
      </div>

      {reportOpen && analysis && (
        <div className="modal-back" onClick={() => setReportOpen(false)} role="dialog" aria-modal>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div style={{ fontWeight: 600 }}>Resume report</div>
                <div className="tiny muted">{analysis.grade} · {analysis.stats.words} words · {analysis.stats.bullets} bullets</div>
              </div>
              <button type="button" className="icon-btn" onClick={() => setReportOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="row gap-16" style={{ marginBottom: 18 }}>
                <ScoreRing value={analysis.score} />
                <div className="grow">
                  <DimensionBars dimensions={analysis.dimensions} />
                </div>
              </div>
              <FindingList findings={analysis.findings} />
            </div>
          </div>
        </div>
      )}

      {emailOpen && (
        <div className="modal-back" onClick={() => setEmailOpen(false)} role="dialog" aria-modal>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div style={{ fontWeight: 600 }}>Email this document</div>
                <div className="tiny muted">Sends a PDF attachment. Uses one export credit.</div>
              </div>
              <button type="button" className="icon-btn" onClick={() => setEmailOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="field">
                <label className="label">Recipient</label>
                <input className="input" value={email.to} onChange={(e) => setEmail({ ...email, to: e.target.value })} placeholder="recruiter@company.com" />
              </div>
              <div className="field">
                <label className="label">Subject</label>
                <input className="input" value={email.subject} onChange={(e) => setEmail({ ...email, subject: e.target.value })} placeholder="Application — Director of Product Marketing" />
              </div>
              <div className="field">
                <label className="label">Message (optional)</label>
                <textarea className="textarea" rows={4} value={email.message} onChange={(e) => setEmail({ ...email, message: e.target.value })} placeholder="Leave blank to use a standard note." />
              </div>
              <div className="row between">
                <span className="tiny muted">{billing.credits} credit{billing.credits === 1 ? "" : "s"} available</span>
                <button type="button" className="btn btn-primary" onClick={sendEmail} disabled={sending || !email.to}>
                  {sending ? "Sending…" : "Send with PDF"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ToastHost items={toasts} dismiss={() => {}} />
    </div>
  );
}

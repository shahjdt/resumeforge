"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { DimensionBars, FindingList, ScoreRing, scoreColor } from "@/components/score";
import type { Analysis } from "@/lib/types";

type Result = {
  analysis: Analysis;
  file: { name: string; size: number; type: string; pages: number; chars: number };
  excerpt: string;
};

const CHECKS = [
  ["Contact block", "Email, phone, city and LinkedIn are readable as plain text, not icons."],
  ["Section headings", "Standard headings: Summary, Experience, Education, Skills."],
  ["Reading order", "One text flow. No tables, columns, text boxes or headers."],
  ["Bullet structure", "Real bullets with action verbs and measurable outcomes."],
  ["Keyword density", "Terms from the posting appear in context, not stuffed."],
  ["File health", "Text-based PDF or DOCX — not a scan with an image of text."],
];

export default function AtsChecker() {
  const [file, setFile] = useState<File | null>(null);
  const [jd, setJd] = useState("");
  const [showJd, setShowJd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function submit(f?: File | null) {
    const chosen = f ?? file;
    if (!chosen) {
      setError("Choose a PDF or DOCX file first");
      return;
    }
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const form = new FormData();
      form.append("file", chosen);
      if (jd.trim()) form.append("jd", jd.trim());
      const res = await fetch("/api/ats/check", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error ?? "Could not analyse this file");
      setResult({ analysis: data.analysis, file: data.file, excerpt: data.excerpt });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const a = result?.analysis;

  return (
    <>
      <div className="grid-2" style={{ gap: 20, alignItems: "start" }}>
        <div className="card card-pad">
          <div
            className={`dropzone ${dragging ? "drag" : ""}`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const f = e.dataTransfer.files?.[0];
              if (f) {
                setFile(f);
                setError(null);
                void submit(f);
              }
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
          >
            <div className="dz-icon">⇪</div>
            {file ? (
              <>
                <div style={{ fontWeight: 550 }}>{file.name}</div>
                <div className="tiny muted">{Math.round(file.size / 1024)} KB · ready to analyse</div>
              </>
            ) : (
              <>
                <div style={{ fontWeight: 550 }}>Drop your resume here</div>
                <div className="tiny muted">PDF, DOCX or TXT · up to 8 MB</div>
              </>
            )}
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.docx,.doc,.txt"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                setFile(f);
                setError(null);
                if (f) void submit(f);
              }}
            />
          </div>

          <div className="row between mt-16">
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setShowJd((v) => !v)}>
              {showJd ? "Hide job description" : "+ Add a job description (optional)"}
            </button>
            <span className="tiny muted">Nothing is stored</span>
          </div>

          {showJd && (
            <div className="mt-12">
              <textarea
                className="textarea"
                rows={5}
                placeholder="Paste the posting to score keyword coverage against it."
                value={jd}
                onChange={(e) => setJd(e.target.value)}
              />
            </div>
          )}

          {error && <div className="form-error mt-12">{error}</div>}

          <button type="button" className="btn btn-primary btn-block mt-16" onClick={() => submit()} disabled={busy}>
            {busy ? "Reading your file…" : result ? "Run the check again" : "Check ATS compatibility"}
          </button>
          <p className="tiny muted" style={{ textAlign: "center", marginTop: 10 }}>
            Which file should you upload? Export from ResumeForge, or use your existing resume — both work.
          </p>
        </div>

        <div className="card card-pad">
          <div className="eyebrow" style={{ marginBottom: 10 }}>What gets checked</div>
          <div className="stack gap-10">
            {CHECKS.map(([title, body]) => (
              <div key={title} className="row gap-10" style={{ alignItems: "flex-start" }}>
                <span style={{ color: "var(--accent-strong)", fontSize: 13, marginTop: 2 }}>✓</span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 550 }}>{title}</div>
                  <div className="tiny muted" style={{ lineHeight: 1.5 }}>{body}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="divider" style={{ margin: "16px 0" }} />
          <p className="tiny muted">
            Parsing runs on this server, in memory. Your file is discarded after the report is rendered — we keep only
            the numbers if you are signed in.
          </p>
        </div>
      </div>

      {busy && !result && (
        <div className="card card-pad mt-24" style={{ textAlign: "center" }}>
          <div className="small muted">Extracting text, checking structure, scoring five dimensions…</div>
          <div className="meter" style={{ marginTop: 14 }}>
            <i style={{ width: "60%", background: "var(--accent)", animation: "pulse 1.2s infinite ease-in-out" }} />
          </div>
        </div>
      )}

      {a && result && (
        <div className="mt-32" id="report">
          <div className="card card-pad">
            <div className="row between wrap gap-16">
              <div className="row gap-20" style={{ alignItems: "center" }}>
                <ScoreRing value={a.score} size={112} />
                <div>
                  <div className="row gap-8" style={{ alignItems: "center" }}>
                    <h2 style={{ fontSize: 20 }}>{a.grade}</h2>
                    <span className="badge" style={{ textTransform: "capitalize" }}>{result.file.type}</span>
                  </div>
                  <p className="small muted" style={{ marginTop: 4 }}>
                    {result.file.name} · {result.file.pages || 1} page{(result.file.pages || 1) === 1 ? "" : "s"} ·{" "}
                    {a.stats.words} words · {a.stats.bullets} bullets · {a.stats.quantifiedPct}% quantified
                  </p>
                </div>
              </div>
              <Link href="/builder?type=resume" className="btn btn-primary">
                Fix it in the builder
              </Link>
            </div>

            <div className="divider" style={{ margin: "22px 0" }} />

            <div className="grid-2" style={{ gap: 28 }}>
              <div>
                <div className="eyebrow" style={{ marginBottom: 8 }}>Score breakdown</div>
                <DimensionBars dimensions={a.dimensions} />
              </div>
              <div>
                <div className="eyebrow" style={{ marginBottom: 8 }}>Parser view</div>
                <div className="stack gap-6">
                  {[
                    ["Email found", a.parse.hasEmail],
                    ["Phone found", a.parse.hasPhone],
                    ["LinkedIn found", a.parse.hasLinkedin],
                    ["Experience section", a.parse.sections.includes("experience")],
                    ["Skills section", a.parse.sections.includes("skills")],
                    ["Education section", a.parse.sections.includes("education")],
                  ].map(([label, ok]) => (
                    <div className="row between small" key={String(label)}>
                      <span className="muted">{label}</span>
                      <span style={{ color: ok ? "var(--accent-strong)" : "var(--danger)", fontWeight: 550 }}>
                        {ok ? "yes" : "no"}
                      </span>
                    </div>
                  ))}
                </div>
                {a.parse.suspiciousArtifacts.length > 0 && (
                  <div className="mt-12 tiny" style={{ color: "var(--danger)" }}>
                    Layout warnings: {a.parse.suspiciousArtifacts.join("; ")}
                  </div>
                )}
              </div>
            </div>
          </div>

          {a.keywords && (
            <div className="card card-pad mt-16">
              <div className="row between wrap gap-8">
                <div className="eyebrow">Keyword match vs job description</div>
                <span className={`badge ${a.keywords.coverage >= 70 ? "badge-green" : "badge-amber"}`}>
                  {Math.round(a.keywords.coverage)}% coverage
                </span>
              </div>
              <div className="chips mt-12">
                {a.keywords.matched.map((k) => (
                  <span className="chip hit" key={`m-${k}`}>✓ {k}</span>
                ))}
                {a.keywords.missing.slice(0, 14).map((k) => (
                  <span className="chip miss" key={`x-${k}`}>✕ {k}</span>
                ))}
              </div>
            </div>
          )}

          <div className="card card-pad mt-16">
            <div className="eyebrow" style={{ marginBottom: 4 }}>Findings, highest impact first</div>
            <FindingList findings={a.findings} />
          </div>

          <details className="card card-pad mt-16">
            <summary style={{ cursor: "pointer", fontSize: 13, fontWeight: 550 }}>
              What the parser actually read ({result.excerpt.length} characters shown)
            </summary>
            <pre
              style={{
                whiteSpace: "pre-wrap",
                fontFamily: "var(--mono)",
                fontSize: 11.5,
                lineHeight: 1.65,
                color: "var(--ink-2)",
                marginTop: 12,
                maxHeight: 320,
                overflow: "auto",
              }}
            >
              {result.excerpt}
            </pre>
          </details>

          <div className="card card-pad mt-16" style={{ background: "var(--accent-soft)", borderColor: "transparent" }}>
            <div className="row between wrap gap-16">
              <div>
                <div style={{ fontWeight: 550 }}>Scored {a.score}/100 — {" "}
                  <span style={{ color: scoreColor(a.score) }}>{a.grade.toLowerCase()}</span>
                </div>
                <p className="small" style={{ marginTop: 4, color: "var(--ink-2)" }}>
                  Rebuild the weak sections in the builder and re-run this check. Editing, scoring and re-checking are
                  free — only exporting costs $5.
                </p>
              </div>
              <Link href="/builder?type=resume" className="btn btn-primary nowrap">Open the builder</Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

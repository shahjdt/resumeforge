"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ScoreRing, scoreColor } from "@/components/score";
import { api, isApiError } from "@/lib/client";
import type { DocRecord } from "@/lib/types";

type MatchResult = {
  source: "builder" | "text";
  matchScore: number;
  atsScore: number;
  coverage: number;
  matched: string[];
  missing: string[];
  mustHave: string[];
  verdict: string;
};

export default function JobMatch() {
  const [docs, setDocs] = useState<DocRecord[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [resumeText, setResumeText] = useState("");
  const [jd, setJd] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<MatchResult | null>(null);

  useEffect(() => {
    api<{ documents: DocRecord[] }>("/api/docs?type=resume")
      .then((r) => {
        setDocs(r.documents ?? []);
        if (r.documents?.length) setSelected(r.documents[0].id);
      })
      .catch(() => setDocs([]));
  }, []);

  async function run() {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const doc = docs.find((d) => d.id === selected);
      const res = await api<MatchResult & { ok: true }>("/api/job-match", {
        method: "POST",
        body: JSON.stringify(
          doc ? { jd, data: doc.data } : { jd, resumeText }
        ),
      });
      setResult(res);
    } catch (err) {
      setError(isApiError(err) ? err.error : "Could not score this match");
    } finally {
      setBusy(false);
    }
  }

  const canRun = jd.trim().length >= 80 && (!!selected || resumeText.trim().length > 40);

  return (
    <>
      <div className="grid-2" style={{ gap: 20, alignItems: "start" }}>
        <div className="card card-pad">
          <div className="eyebrow" style={{ marginBottom: 10 }}>Your resume</div>
          {docs.length > 0 && (
            <div className="field">
              <select className="select" value={selected} onChange={(e) => setSelected(e.target.value)}>
                {docs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title} {d.score ? `· ${d.score}/100` : ""}
                  </option>
                ))}
                <option value="">— paste text instead —</option>
              </select>
            </div>
          )}
          {!selected && (
            <textarea
              className="textarea"
              rows={9}
              placeholder="Paste your resume text here…"
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
            />
          )}
          {!docs.length && !resumeText && (
            <p className="tiny muted" style={{ marginTop: 10 }}>
              No saved resumes yet. <Link href="/builder?type=resume" style={{ textDecoration: "underline" }}>Build one free</Link>{" "}
              or paste text above.
            </p>
          )}
        </div>

        <div className="card card-pad">
          <div className="eyebrow" style={{ marginBottom: 10 }}>Job description</div>
          <textarea
            className="textarea"
            rows={12}
            placeholder="Paste the full posting — responsibilities, requirements, nice-to-haves."
            value={jd}
            onChange={(e) => setJd(e.target.value)}
          />
          <div className="row between mt-8">
            <span className="tiny muted">{jd.trim() ? `${jd.trim().split(/\s+/).length} words` : "At least a few sentences"}</span>
            {jd.length > 0 && (
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setJd("")}>Clear</button>
            )}
          </div>
        </div>
      </div>

      <div className="row between wrap gap-12 mt-16">
        <p className="tiny muted" style={{ maxWidth: 520 }}>
          Match score = keyword coverage (72%) + ATS compatibility (28%). Both are computed here, on your server — no
          resume text leaves this app.
        </p>
        <button type="button" className="btn btn-primary" onClick={run} disabled={busy || !canRun}>
          {busy ? "Comparing…" : "Compare with this job"}
        </button>
      </div>

      {error && <div className="form-error mt-12">{error}</div>}

      {result && (
        <div className="card card-pad mt-24">
          <div className="row between wrap gap-20">
            <div className="row gap-20" style={{ alignItems: "center" }}>
              <ScoreRing value={result.matchScore} size={112} caption="match" />
              <div>
                <h2 style={{ fontSize: 20 }}>{result.verdict}</h2>
                <p className="small muted" style={{ marginTop: 6 }}>
                  Keyword coverage {Math.round(result.coverage)}% · ATS score {result.atsScore}/100 ·{" "}
                  {result.matched.length} of {result.matched.length + result.missing.length} target terms present
                </p>
              </div>
            </div>
            <div className="stack gap-8" style={{ minWidth: 180 }}>
              <div>
                <div className="row between tiny muted" style={{ marginBottom: 4 }}>
                  <span>Keyword coverage</span>
                  <span>{Math.round(result.coverage)}%</span>
                </div>
                <span className="meter">
                  <i style={{ width: `${result.coverage}%`, background: scoreColor(result.coverage) }} />
                </span>
              </div>
              <div>
                <div className="row between tiny muted" style={{ marginBottom: 4 }}>
                  <span>ATS compatibility</span>
                  <span>{result.atsScore}</span>
                </div>
                <span className="meter">
                  <i style={{ width: `${result.atsScore}%`, background: scoreColor(result.atsScore) }} />
                </span>
              </div>
            </div>
          </div>

          <div className="divider" style={{ margin: "20px 0" }} />

          <div className="eyebrow" style={{ marginBottom: 8 }}>Keywords the posting asks for</div>
          <div className="chips">
            {result.matched.map((k) => <span className="chip hit" key={`m-${k}`}>✓ {k}</span>)}
            {result.missing.map((k) => <span className="chip miss" key={`x-${k}`}>✕ {k}</span>)}
          </div>

          {result.missing.length > 0 && (
            <div className="mt-16 small" style={{ background: "var(--amber-soft)", borderRadius: 12, padding: "14px 16px" }}>
              <strong>Highest-leverage fix:</strong> work {result.missing.length} missing term
              {result.missing.length === 1 ? "" : "s"} into your summary or most recent role — only where it is
              genuinely true — then re-run this comparison. Start with the ones that describe skills you actually have.
            </div>
          )}

          <div className="row gap-8 mt-16 wrap">
            <Link href={selected ? `/builder?type=resume&id=${selected}` : "/builder?type=resume"} className="btn btn-primary">
              Tailor this resume
            </Link>
            <Link href="/ats-checker" className="btn btn-ghost">Run a full ATS check</Link>
          </div>
        </div>
      )}
    </>
  );
}

import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listDocuments } from "@/lib/docs";
import { analyzeResume } from "@/lib/analyze";
import { DimensionBars, ScoreRing } from "@/components/score";
import { relativeTime } from "@/lib/format";
import type { ResumeData } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ScoringPage() {
  const user = await requireUser();
  const docs = listDocuments(user.id).filter((d) => d.type !== "cover");

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Resume scoring</h1>
          <p>A 0–100 score across five weighted dimensions. It updates live in the builder as you type.</p>
        </div>
        <Link href="/ats-checker" className="btn btn-ghost">Score an uploaded file</Link>
      </div>

      <div className="card card-pad mb-24">
        <h2 style={{ fontSize: 15, marginBottom: 6 }}>How the score is built</h2>
        <p className="small muted" style={{ maxWidth: 620 }}>
          Weighted, deterministic and explainable — the same five dimensions whether you score inside the builder or
          upload a PDF. No black box, no vanity number.
        </p>
        <div className="row gap-8 wrap mt-12">
          <span className="badge">Structure &amp; contact · 18%</span>
          <span className="badge">Impact &amp; wording · 26%</span>
          <span className="badge">Skills &amp; keywords · 20%</span>
          <span className="badge">Experience depth · 16%</span>
          <span className="badge">ATS readability · 20%</span>
        </div>
      </div>

      {docs.length ? (
        <div style={{ display: "grid", gap: 14 }}>
          {docs
            .map((d) => ({ doc: d, analysis: analyzeResume(d.data as ResumeData) }))
            .sort((a, b) => b.analysis.score - a.analysis.score)
            .map(({ doc, analysis }) => (
              <div className="card card-pad" key={doc.id}>
                <div className="row gap-24 wrap" style={{ alignItems: "center" }}>
                  <ScoreRing value={analysis.score} size={72} stroke={7} />
                  <div className="grow" style={{ minWidth: 220 }}>
                    <div style={{ fontWeight: 550 }}>{doc.title}</div>
                    <div className="tiny muted">
                      {analysis.grade} · {analysis.stats.bullets} bullets · {analysis.stats.quantifiedPct}% quantified · edited {relativeTime(doc.updatedAt)}
                    </div>
                    <div className="mt-8" style={{ maxWidth: 460 }}>
                      <DimensionBars dimensions={analysis.dimensions.slice(0, 3)} />
                    </div>
                  </div>
                  <Link href={`/builder?type=${doc.type}&id=${doc.id}`} className="btn btn-sm btn-ghost">
                    Improve it
                  </Link>
                </div>
              </div>
            ))}
        </div>
      ) : (
        <div className="empty">
          <h3>Nothing to score yet</h3>
          <p>Build a resume or upload an existing PDF/DOCX and we&apos;ll score it across the five dimensions.</p>
          <div className="row gap-8" style={{ justifyContent: "center" }}>
            <Link href="/builder?type=resume" className="btn btn-primary">Build a resume</Link>
            <Link href="/ats-checker" className="btn btn-ghost">Upload a file</Link>
          </div>
        </div>
      )}
    </>
  );
}

"use client";

import { useState } from "react";
import type { Analysis, EducationItem, ExperienceItem, ResumeData } from "@/lib/types";

type AiAction = "summary" | "bullet" | "skills" | "tailor" | "review";

export interface ResumeFormProps {
  data: ResumeData;
  onChange: (updater: (d: ResumeData) => ResumeData) => void;
  onAi: (action: AiAction, extra?: Record<string, unknown>) => Promise<Record<string, unknown> | null>;
  busy: string | null;
  analysis: Analysis | null;
  type: "resume" | "cv";
}

const uid = () => `i${Math.random().toString(36).slice(2, 9)}`;

function AiBtn({ label, onClick, busy }: { label: string; onClick: () => void; busy?: boolean }) {
  return (
    <button type="button" className="ai-btn" onClick={onClick} disabled={busy}>
      {busy ? <span className="spin">◌</span> : "✦"} {label}
    </button>
  );
}

export default function ResumeForm({ data, onChange, onAi, busy, analysis, type }: ResumeFormProps) {
  const [summaryVariants, setSummaryVariants] = useState<string[]>([]);
  const [bulletSug, setBulletSug] = useState<{
    expId: string;
    index: number;
    after: string;
    explanation: string;
    metric: string | null;
  } | null>(null);
  const [skillSug, setSkillSug] = useState<{ group: string; items: string[] }[]>([]);
  const [tailor, setTailor] = useState<{
    summary: string;
    bullets: { before: string; after: string }[];
    missing: string[];
    keywords: string[];
  } | null>(null);
  const [review, setReview] = useState<{
    strengths: string[];
    weaknesses: string[];
    rewrites: { before: string; after: string; why: string }[];
    summarySuggestion: string;
    nextSteps: string[];
    score: number;
  } | null>(null);

  const set = (patch: Partial<ResumeData>) => onChange((d) => ({ ...d, ...patch }));

  const updateExp = (id: string, patch: Partial<ExperienceItem>) =>
    onChange((d) => ({ ...d, experience: d.experience.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));

  const updateEdu = (id: string, patch: Partial<EducationItem>) =>
    onChange((d) => ({ ...d, education: d.education.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));

  async function generateSummary() {
    const res = await onAi("summary");
    if (!res) return;
    const variants = [res.summary as string, ...((res.alternatives as string[]) ?? [])].filter(Boolean);
    const first = variants[0];
    if (first) set({ summary: first });
    setSummaryVariants(variants.slice(1, 4));
  }

  async function rewriteBullet(exp: ExperienceItem, index: number) {
    const text = exp.bullets[index];
    if (!text?.trim()) return;
    const res = await onAi("bullet", { text, role: exp.role, company: exp.company, expId: exp.id, index });
    if (!res?.after) return;
    setBulletSug({
      expId: exp.id,
      index,
      after: res.after as string,
      explanation: (res.explanation as string) ?? "",
      metric: (res.suggestedMetric as string) ?? null,
    });
  }

  async function suggestSkills() {
    const existing = data.skills.flatMap((g) => g.items);
    const res = await onAi("skills", { role: data.targetRole || data.headline, jd: data.jobDescription });
    if (!res?.groups) return;
    setSkillSug(res.groups as { group: string; items: string[] }[]);
  }

  async function runTailor() {
    const res = await onAi("tailor", { jd: data.jobDescription });
    if (!res) return;
    setTailor({
      summary: res.summary as string,
      bullets: (res.bullets as { before: string; after: string }[]) ?? [],
      missing: (res.missing as string[]) ?? [],
      keywords: (res.keywords as string[]) ?? [],
    });
  }

  async function runReview() {
    const res = await onAi("review");
    if (!res) return;
    setReview({
      strengths: (res.strengths as string[]) ?? [],
      weaknesses: (res.weaknesses as string[]) ?? [],
      rewrites: (res.rewrites as { before: string; after: string; why: string }[]) ?? [],
      summarySuggestion: (res.summarySuggestion as string) ?? "",
      nextSteps: (res.nextSteps as string[]) ?? [],
      score: Number(res.score ?? 0),
    });
  }

  return (
    <div className="form-inner">
      {/* ---------------- basics ---------------- */}
      <section className="form-section" id="sec-basics">
        <div className="form-section-head">
          <div>
            <h3>Personal details</h3>
            <p>What a recruiter sees first. Keep it plain text — no icons or photos.</p>
          </div>
        </div>
        <div className="field">
          <label className="label" htmlFor="fullName">Full name</label>
          <input id="fullName" className="input" value={data.fullName} onChange={(e) => set({ fullName: e.target.value })} placeholder="Maya Chen" />
        </div>
        <div className="field">
          <label className="label" htmlFor="headline">Current title or headline</label>
          <input id="headline" className="input" value={data.headline} onChange={(e) => set({ headline: e.target.value })} placeholder="Senior Product Marketing Manager" />
        </div>
        <div className="field-row">
          <div className="field">
            <label className="label" htmlFor="email">Email</label>
            <input id="email" className="input" type="email" value={data.email} onChange={(e) => set({ email: e.target.value })} placeholder="you@example.com" />
          </div>
          <div className="field">
            <label className="label" htmlFor="phone">Phone</label>
            <input id="phone" className="input" value={data.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="+1 (415) 555-0148" />
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label className="label" htmlFor="location">Location</label>
            <input id="location" className="input" value={data.location} onChange={(e) => set({ location: e.target.value })} placeholder="San Francisco, CA" />
          </div>
          <div className="field">
            <label className="label" htmlFor="linkedin">LinkedIn</label>
            <input id="linkedin" className="input" value={data.linkedin} onChange={(e) => set({ linkedin: e.target.value })} placeholder="linkedin.com/in/you" />
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label className="label" htmlFor="website">Portfolio or website</label>
            <input id="website" className="input" value={data.website} onChange={(e) => set({ website: e.target.value })} placeholder="yoursite.com" />
          </div>
          <div className="field">
            <label className="label" htmlFor="targetRole">Target role (used by the AI)</label>
            <input id="targetRole" className="input" value={data.targetRole} onChange={(e) => set({ targetRole: e.target.value })} placeholder="Director of Product Marketing" />
          </div>
        </div>
      </section>

      {/* ---------------- summary ---------------- */}
      <section className="form-section" id="sec-summary">
        <div className="form-section-head">
          <div>
            <h3>Professional summary</h3>
            <p>Two or three lines. Name the role, the years and one measurable win.</p>
          </div>
          <AiBtn label="Generate" onClick={generateSummary} busy={busy === "summary"} />
        </div>
        <textarea
          className="textarea"
          rows={5}
          value={data.summary}
          onChange={(e) => set({ summary: e.target.value })}
          placeholder="Senior product marketing manager with 8 years launching B2B SaaS products…"
        />
        <div className="row between" style={{ marginTop: 6 }}>
          <span className="tiny muted">{data.summary.trim().split(/\s+/).filter(Boolean).length} words · aim for 40–70</span>
          <span className="tiny muted">Free · unlimited rewrites</span>
        </div>
        {summaryVariants.length > 0 && (
          <div className="ai-suggest">
            <div className="ai-suggest-head">Other angles</div>
            {summaryVariants.map((v, i) => (
              <div key={i} className="ai-variant">
                <p>{v}</p>
                <button type="button" className="btn btn-sm btn-subtle" onClick={() => set({ summary: v })}>
                  Use this
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ---------------- experience ---------------- */}
      <section className="form-section" id="sec-experience">
        <div className="form-section-head">
          <div>
            <h3>Experience</h3>
            <p>Most recent first. Three to five bullets per role, each with a number.</p>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-subtle"
            onClick={() =>
              onChange((d) => ({
                ...d,
                experience: [
                  ...d.experience,
                  { id: uid(), company: "", role: "", location: "", start: "", end: "", current: false, bullets: [""] },
                ],
              }))
            }
          >
            + Add role
          </button>
        </div>

        {data.experience.map((exp, ei) => (
          <div className="repeat-card" key={exp.id}>
            <div className="card-actions">
              <button
                type="button"
                className="icon-btn"
                title="Move up"
                disabled={ei === 0}
                onClick={() =>
                  onChange((d) => {
                    const next = [...d.experience];
                    [next[ei - 1], next[ei]] = [next[ei], next[ei - 1]];
                    return { ...d, experience: next };
                  })
                }
              >
                ↑
              </button>
              <button
                type="button"
                className="icon-btn"
                title="Remove role"
                onClick={() => onChange((d) => ({ ...d, experience: d.experience.filter((x) => x.id !== exp.id) }))}
              >
                ✕
              </button>
            </div>
            <div className="field-row">
              <div className="field">
                <label className="label">Job title</label>
                <input className="input" value={exp.role} onChange={(e) => updateExp(exp.id, { role: e.target.value })} placeholder="Senior Product Marketing Manager" />
              </div>
              <div className="field">
                <label className="label">Company</label>
                <input className="input" value={exp.company} onChange={(e) => updateExp(exp.id, { company: e.target.value })} placeholder="Northwind Financial" />
              </div>
            </div>
            <div className="field-row">
              <div className="field">
                <label className="label">Location</label>
                <input className="input" value={exp.location} onChange={(e) => updateExp(exp.id, { location: e.target.value })} placeholder="San Francisco, CA" />
              </div>
              <div className="field">
                <label className="label">Start / end</label>
                <div className="row gap-6">
                  <input className="input" type="month" value={exp.start} onChange={(e) => updateExp(exp.id, { start: e.target.value })} />
                  <input
                    className="input"
                    type="month"
                    value={exp.end}
                    disabled={exp.current}
                    onChange={(e) => updateExp(exp.id, { end: e.target.value })}
                  />
                </div>
                <label className="check" style={{ marginTop: 6 }}>
                  <input type="checkbox" checked={exp.current} onChange={(e) => updateExp(exp.id, { current: e.target.checked })} />
                  I currently work here
                </label>
              </div>
            </div>

            <label className="label" style={{ marginTop: 4 }}>Achievements</label>
            {exp.bullets.map((b, bi) => (
              <div className="bullet-row" key={bi}>
                <textarea
                  className="textarea"
                  rows={2}
                  value={b}
                  onChange={(e) =>
                    onChange((d) => ({
                      ...d,
                      experience: d.experience.map((x) =>
                        x.id === exp.id ? { ...x, bullets: x.bullets.map((y, i) => (i === bi ? e.target.value : y)) } : x
                      ),
                    }))
                  }
                  placeholder="Led go-to-market for 6 launches that generated $18.4M in new ARR."
                />
                <div className="stack gap-4">
                  <AiBtn label="Rewrite" onClick={() => rewriteBullet(exp, bi)} busy={busy === `bullet-${exp.id}-${bi}`} />
                  <button
                    type="button"
                    className="icon-btn"
                    title="Remove bullet"
                    onClick={() =>
                      onChange((d) => ({
                        ...d,
                        experience: d.experience.map((x) =>
                          x.id === exp.id ? { ...x, bullets: x.bullets.filter((_, i) => i !== bi) } : x
                        ),
                      }))
                    }
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() =>
                onChange((d) => ({
                  ...d,
                  experience: d.experience.map((x) => (x.id === exp.id ? { ...x, bullets: [...x.bullets, ""] } : x)),
                }))
              }
            >
              + Add bullet
            </button>

            {bulletSug && bulletSug.expId === exp.id && (
              <div className="ai-suggest">
                <div className="ai-suggest-head">Suggested rewrite</div>
                <p className="ai-after">{bulletSug.after}</p>
                <p className="tiny muted">{bulletSug.explanation}</p>
                {bulletSug.metric && <p className="tiny" style={{ color: "var(--amber)" }}>Add a number: {bulletSug.metric}</p>}
                <div className="row gap-8" style={{ marginTop: 8 }}>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => {
                      onChange((d) => ({
                        ...d,
                        experience: d.experience.map((x) =>
                          x.id === exp.id
                            ? { ...x, bullets: x.bullets.map((y, i) => (i === bulletSug.index ? bulletSug.after : y)) }
                            : x
                        ),
                      }));
                      setBulletSug(null);
                    }}
                  >
                    Use this
                  </button>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => setBulletSug(null)}>
                    Keep mine
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </section>

      {/* ---------------- education ---------------- */}
      <section className="form-section" id="sec-education">
        <div className="form-section-head">
          <div>
            <h3>Education</h3>
            <p>Degree, institution and years. Details are optional.</p>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-subtle"
            onClick={() =>
              onChange((d) => ({
                ...d,
                education: [
                  ...d.education,
                  { id: uid(), school: "", degree: "", field: "", location: "", start: "", end: "", details: "" },
                ],
              }))
            }
          >
            + Add
          </button>
        </div>
        {data.education.map((ed) => (
          <div className="repeat-card" key={ed.id}>
            <div className="card-actions">
              <button
                type="button"
                className="icon-btn"
                onClick={() => onChange((d) => ({ ...d, education: d.education.filter((x) => x.id !== ed.id) }))}
                title="Remove"
              >
                ✕
              </button>
            </div>
            <div className="field-row">
              <div className="field">
                <label className="label">Degree</label>
                <input className="input" value={ed.degree} onChange={(e) => updateEdu(ed.id, { degree: e.target.value })} placeholder="Bachelor of Arts" />
              </div>
              <div className="field">
                <label className="label">Field</label>
                <input className="input" value={ed.field} onChange={(e) => updateEdu(ed.id, { field: e.target.value })} placeholder="Communication" />
              </div>
            </div>
            <div className="field-row">
              <div className="field">
                <label className="label">Institution</label>
                <input className="input" value={ed.school} onChange={(e) => updateEdu(ed.id, { school: e.target.value })} placeholder="University of Washington" />
              </div>
              <div className="field">
                <label className="label">Years</label>
                <div className="row gap-6">
                  <input className="input" value={ed.start} onChange={(e) => updateEdu(ed.id, { start: e.target.value })} placeholder="2012" />
                  <input className="input" value={ed.end} onChange={(e) => updateEdu(ed.id, { end: e.target.value })} placeholder="2016" />
                </div>
              </div>
            </div>
            <div className="field">
              <label className="label">Details (optional)</label>
              <input className="input" value={ed.details} onChange={(e) => updateEdu(ed.id, { details: e.target.value })} placeholder="Minor in Informatics. Dean's List 2015." />
            </div>
          </div>
        ))}
      </section>

      {/* ---------------- skills ---------------- */}
      <section className="form-section" id="sec-skills">
        <div className="form-section-head">
          <div>
            <h3>Skills</h3>
            <p>Mirror the job posting&apos;s wording. Comma-separated.</p>
          </div>
          <AiBtn label="Suggest" onClick={suggestSkills} busy={busy === "skills"} />
        </div>
        {data.skills.map((g) => (
          <div className="repeat-card" key={g.id}>
            <div className="card-actions">
              <button
                type="button"
                className="icon-btn"
                onClick={() => onChange((d) => ({ ...d, skills: d.skills.filter((x) => x.id !== g.id) }))}
                title="Remove group"
              >
                ✕
              </button>
            </div>
            <div className="field-row" style={{ gridTemplateColumns: "160px 1fr" }}>
              <div className="field">
                <label className="label">Group</label>
                <input
                  className="input"
                  value={g.group}
                  onChange={(e) =>
                    onChange((d) => ({ ...d, skills: d.skills.map((x) => (x.id === g.id ? { ...x, group: e.target.value } : x)) }))
                  }
                />
              </div>
              <div className="field">
                <label className="label">Skills</label>
                <input
                  className="input"
                  value={g.items.join(", ")}
                  onChange={(e) =>
                    onChange((d) => ({
                      ...d,
                      skills: d.skills.map((x) =>
                        x.id === g.id ? { ...x, items: e.target.value.split(",").map((s) => s.trim()) } : x
                      ),
                    }))
                  }
                  placeholder="Positioning, pricing, customer research"
                />
              </div>
            </div>
          </div>
        ))}
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={() => onChange((d) => ({ ...d, skills: [...d.skills, { id: uid(), group: "Tools", items: [] }] }))}
        >
          + Add skill group
        </button>

        {skillSug.length > 0 && (
          <div className="ai-suggest">
            <div className="ai-suggest-head">Suggested skills</div>
            {skillSug.map((g, i) => (
              <div key={i} className="ai-variant">
                <div>
                  <div className="tiny muted" style={{ marginBottom: 4 }}>{g.group}</div>
                  <p>{g.items.join(", ")}</p>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-subtle"
                  onClick={() => {
                    onChange((d) => ({ ...d, skills: [...d.skills, { id: uid(), group: g.group, items: g.items }] }));
                    setSkillSug(skillSug.filter((_, j) => j !== i));
                  }}
                >
                  Add group
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ---------------- extras ---------------- */}
      <section className="form-section" id="sec-extras">
        <div className="form-section-head">
          <div>
            <h3>Projects, certificates & languages</h3>
            <p>Optional, but they help for career changers and senior {type === "cv" ? "CVs" : "resumes"}.</p>
          </div>
        </div>

        {data.projects.map((p) => (
          <div className="repeat-card" key={p.id}>
            <div className="card-actions">
              <button type="button" className="icon-btn" onClick={() => onChange((d) => ({ ...d, projects: d.projects.filter((x) => x.id !== p.id) }))}>✕</button>
            </div>
            <div className="field-row">
              <div className="field">
                <label className="label">Project</label>
                <input
                  className="input"
                  value={p.name}
                  onChange={(e) => onChange((d) => ({ ...d, projects: d.projects.map((x) => (x.id === p.id ? { ...x, name: e.target.value } : x)) }))}
                  placeholder="Pricing teardown series"
                />
              </div>
              <div className="field">
                <label className="label">Tools / link</label>
                <input
                  className="input"
                  value={p.tech}
                  onChange={(e) => onChange((d) => ({ ...d, projects: d.projects.map((x) => (x.id === p.id ? { ...x, tech: e.target.value } : x)) }))}
                  placeholder="Looker, Webflow"
                />
              </div>
            </div>
            <div className="field">
              <label className="label">What it did</label>
              <textarea
                className="textarea"
                rows={2}
                value={p.description}
                onChange={(e) => onChange((d) => ({ ...d, projects: d.projects.map((x) => (x.id === p.id ? { ...x, description: e.target.value } : x)) }))}
              />
            </div>
          </div>
        ))}
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={() => onChange((d) => ({ ...d, projects: [...d.projects, { id: uid(), name: "", description: "", tech: "", link: "" }] }))}
        >
          + Add project
        </button>

        <div style={{ marginTop: 16 }}>
          {data.certifications.map((c) => (
            <div className="bullet-row" key={c.id}>
              <input
                className="input"
                value={c.name}
                onChange={(e) => onChange((d) => ({ ...d, certifications: d.certifications.map((x) => (x.id === c.id ? { ...x, name: e.target.value } : x)) }))}
                placeholder="Certification name"
              />
              <input
                className="input"
                style={{ width: 150 }}
                value={c.issuer}
                onChange={(e) => onChange((d) => ({ ...d, certifications: d.certifications.map((x) => (x.id === c.id ? { ...x, issuer: e.target.value } : x)) }))}
                placeholder="Issuer"
              />
              <input
                className="input"
                style={{ width: 80 }}
                value={c.year}
                onChange={(e) => onChange((d) => ({ ...d, certifications: d.certifications.map((x) => (x.id === c.id ? { ...x, year: e.target.value } : x)) }))}
                placeholder="2024"
              />
              <button type="button" className="icon-btn" onClick={() => onChange((d) => ({ ...d, certifications: d.certifications.filter((x) => x.id !== c.id) }))}>✕</button>
            </div>
          ))}
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => onChange((d) => ({ ...d, certifications: [...d.certifications, { id: uid(), name: "", issuer: "", year: "" }] }))}
          >
            + Add certification
          </button>
        </div>

        <div style={{ marginTop: 16 }}>
          {data.languages.map((l) => (
            <div className="bullet-row" key={l.id}>
              <input
                className="input"
                value={l.name}
                onChange={(e) => onChange((d) => ({ ...d, languages: d.languages.map((x) => (x.id === l.id ? { ...x, name: e.target.value } : x)) }))}
                placeholder="English"
              />
              <input
                className="input"
                value={l.level}
                onChange={(e) => onChange((d) => ({ ...d, languages: d.languages.map((x) => (x.id === l.id ? { ...x, level: e.target.value } : x)) }))}
                placeholder="Native / Professional"
              />
              <button type="button" className="icon-btn" onClick={() => onChange((d) => ({ ...d, languages: d.languages.filter((x) => x.id !== l.id) }))}>✕</button>
            </div>
          ))}
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => onChange((d) => ({ ...d, languages: [...d.languages, { id: uid(), name: "", level: "" }] }))}
          >
            + Add language
          </button>
        </div>
      </section>

      {/* ---------------- tailor ---------------- */}
      <section className="form-section" id="sec-tailor">
        <div className="form-section-head">
          <div>
            <h3>Tailor to a job</h3>
            <p>Paste the posting. The score and keyword coverage update as you edit.</p>
          </div>
          <AiBtn label="Tailor" onClick={runTailor} busy={busy === "tailor"} />
        </div>
        <textarea
          className="textarea"
          rows={6}
          value={data.jobDescription}
          onChange={(e) => set({ jobDescription: e.target.value })}
          placeholder="Paste the job description here…"
        />
        {analysis?.keywords && (
          <div className="row gap-6 wrap" style={{ marginTop: 10 }}>
            <span className="badge badge-accent">{analysis.keywords.coverage}% keyword coverage</span>
            {analysis.keywords.missing.slice(0, 6).map((k) => (
              <span className="badge badge-red" key={k}>{k}</span>
            ))}
          </div>
        )}
        {tailor && (
          <div className="ai-suggest">
            <div className="ai-suggest-head">Tailored summary</div>
            <p className="ai-after">{tailor.summary}</p>
            <div className="row gap-8" style={{ marginTop: 8 }}>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => set({ summary: tailor.summary })}>Use summary</button>
            </div>
            {tailor.bullets.length > 0 && (
              <>
                <div className="ai-suggest-head" style={{ marginTop: 14 }}>Sharper bullets</div>
                {tailor.bullets.map((b, i) => (
                  <div key={i} className="ai-variant">
                    <div>
                      <p className="tiny muted" style={{ textDecoration: "line-through" }}>{b.before}</p>
                      <p className="ai-after">{b.after}</p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-subtle"
                      onClick={() =>
                        onChange((d) => ({
                          ...d,
                          experience: d.experience.map((e) => ({
                            ...e,
                            bullets: e.bullets.map((x) => (x === b.before ? b.after : x)),
                          })),
                        }))
                      }
                    >
                      Apply
                    </button>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </section>

      {/* ---------------- review ---------------- */}
      <section className="form-section" id="sec-review">
        <div className="form-section-head">
          <div>
            <h3>AI review</h3>
            <p>Weak bullets flagged, rewritten, and explained — apply only what you agree with.</p>
          </div>
          <AiBtn label="Run review" onClick={runReview} busy={busy === "review"} />
        </div>
        {review ? (
          <div style={{ display: "grid", gap: 14 }}>
            <div className="card card-pad" style={{ background: "var(--paper)" }}>
              <div className="row between">
                <strong style={{ fontSize: 13.5 }}>Score {review.score}/100</strong>
                <span className="badge badge-violet">AI review</span>
              </div>
              <div className="mt-12" style={{ display: "grid", gap: 8 }}>
                {review.strengths.map((s) => (
                  <div className="row gap-8 small" key={s}><span style={{ color: "var(--accent-strong)" }}>✓</span><span>{s}</span></div>
                ))}
                {review.weaknesses.map((w) => (
                  <div className="row gap-8 small" key={w}><span style={{ color: "var(--red)" }}>→</span><span className="muted">{w}</span></div>
                ))}
              </div>
            </div>
            {review.rewrites.map((r, i) => (
              <div className="repeat-card" key={i}>
                <p className="tiny muted" style={{ textDecoration: "line-through" }}>{r.before}</p>
                <p style={{ fontSize: 13.5, marginTop: 6 }}>{r.after}</p>
                <p className="tiny muted" style={{ marginTop: 4 }}>{r.why}</p>
                <button
                  type="button"
                  className="btn btn-sm btn-subtle mt-8"
                  onClick={() =>
                    onChange((d) => ({
                      ...d,
                      experience: d.experience.map((e) => ({ ...e, bullets: e.bullets.map((x) => (x === r.before ? r.after : x)) })),
                    }))
                  }
                >
                  Apply rewrite
                </button>
              </div>
            ))}
            {review.summarySuggestion && (
              <div className="repeat-card">
                <div className="tiny muted mb-8">Suggested summary</div>
                <p style={{ fontSize: 13.5 }}>{review.summarySuggestion}</p>
                <button type="button" className="btn btn-sm btn-subtle mt-8" onClick={() => set({ summary: review.summarySuggestion })}>
                  Use summary
                </button>
              </div>
            )}
          </div>
        ) : (
          <p className="small muted">
            Run the review to get a hiring-manager read on this draft. No charge, no export required.
          </p>
        )}
      </section>

      <p className="tiny muted" style={{ paddingBottom: 40 }}>
        Everything on this page is free. You will only be asked to pay when you click a download, print or email
        button.
      </p>
    </div>
  );
}

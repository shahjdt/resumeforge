"use client";

import type { CoverData } from "@/lib/types";

export default function CoverForm({
  data,
  onChange,
  onAi,
  busy,
}: {
  data: CoverData;
  onChange: (updater: (d: CoverData) => CoverData) => void;
  onAi: (action: "cover" | "tailor", extra?: Record<string, unknown>) => Promise<Record<string, unknown> | null>;
  busy: string | null;
}) {
  const set = (patch: Partial<CoverData>) => onChange((d) => ({ ...d, ...patch }));

  async function generate() {
    const res = await onAi("cover", { hiringManager: data.hiringManager, tone: data.tone, jd: data.jobDescription });
    if (!res) return;
    onChange((d) => ({
      ...d,
      paragraphs: (res.paragraphs as string[]) ?? d.paragraphs,
      closing: (res.closing as string) ?? d.closing,
      signature: d.signature || d.fullName,
    }));
  }

  return (
    <div className="form-inner">
      <section className="form-section" id="sec-cover-target">
        <div className="form-section-head">
          <div>
            <h3>The job</h3>
            <p>The letter is written for one specific role. Change these two fields and regenerate.</p>
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label className="label">Role</label>
            <input className="input" value={data.role} onChange={(e) => set({ role: e.target.value, signature: data.signature || data.fullName })} placeholder="Director of Product Marketing" />
          </div>
          <div className="field">
            <label className="label">Company</label>
            <input className="input" value={data.company} onChange={(e) => set({ company: e.target.value })} placeholder="Lattice" />
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label className="label">Hiring manager (if known)</label>
            <input className="input" value={data.hiringManager} onChange={(e) => set({ hiringManager: e.target.value })} placeholder="Hiring Manager" />
          </div>
          <div className="field">
            <label className="label">Tone</label>
            <select className="select" value={data.tone} onChange={(e) => set({ tone: e.target.value })}>
              <option value="professional">Professional</option>
              <option value="warm">Warm</option>
              <option value="direct">Direct</option>
              <option value="confident">Confident</option>
            </select>
          </div>
        </div>
        <div className="field">
          <label className="label">Job description</label>
          <textarea
            className="textarea"
            rows={7}
            value={data.jobDescription}
            onChange={(e) => set({ jobDescription: e.target.value })}
            placeholder="Paste the posting. The letter will mirror its language and pick the two achievements that fit best."
          />
        </div>
        <div className="row between">
          <span className="tiny muted">Free · regenerate as often as you like</span>
          <button type="button" className="btn btn-primary btn-sm" onClick={generate} disabled={busy === "cover" || !data.role}>
            {busy === "cover" ? <span className="spin">◌</span> : "✦"} Generate letter
          </button>
        </div>
      </section>

      <section className="form-section" id="sec-cover-person">
        <div className="form-section-head">
          <div>
            <h3>Your details</h3>
            <p>Shown in the letterhead. Keep them identical to your resume.</p>
          </div>
        </div>
        <div className="field">
          <label className="label">Full name</label>
          <input className="input" value={data.fullName} onChange={(e) => set({ fullName: e.target.value, signature: data.signature || e.target.value })} placeholder="Maya Chen" />
        </div>
        <div className="field-row">
          <div className="field">
            <label className="label">Email</label>
            <input className="input" value={data.email} onChange={(e) => set({ email: e.target.value })} placeholder="you@example.com" />
          </div>
          <div className="field">
            <label className="label">Phone</label>
            <input className="input" value={data.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="+1 (415) 555-0148" />
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label className="label">Location</label>
            <input className="input" value={data.location} onChange={(e) => set({ location: e.target.value })} placeholder="San Francisco, CA" />
          </div>
          <div className="field">
            <label className="label">Date</label>
            <input className="input" type="date" value={data.date} onChange={(e) => set({ date: e.target.value })} />
          </div>
        </div>
      </section>

      <section className="form-section" id="sec-cover-body">
        <div className="form-section-head">
          <div>
            <h3>The letter</h3>
            <p>Four short paragraphs. Edit anything — the preview updates as you type.</p>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-subtle"
            onClick={() => onChange((d) => ({ ...d, paragraphs: [...d.paragraphs, ""] }))}
          >
            + Paragraph
          </button>
        </div>
        {data.paragraphs.map((p, i) => (
          <div className="field" key={i}>
            <div className="row between">
              <label className="label">Paragraph {i + 1}</label>
              {data.paragraphs.length > 1 && (
                <button
                  type="button"
                  className="icon-btn"
                  title="Remove paragraph"
                  onClick={() => onChange((d) => ({ ...d, paragraphs: d.paragraphs.filter((_, j) => j !== i) }))}
                >
                  ✕
                </button>
              )}
            </div>
            <textarea
              className="textarea"
              rows={4}
              value={p}
              onChange={(e) =>
                onChange((d) => ({ ...d, paragraphs: d.paragraphs.map((x, j) => (j === i ? e.target.value : x)) }))
              }
              placeholder={i === 0 ? "I'm applying for the … role at …" : ""}
            />
          </div>
        ))}
        <div className="field-row">
          <div className="field">
            <label className="label">Closing</label>
            <input className="input" value={data.closing} onChange={(e) => set({ closing: e.target.value })} placeholder="Sincerely," />
          </div>
          <div className="field">
            <label className="label">Signature</label>
            <input className="input" value={data.signature} onChange={(e) => set({ signature: e.target.value })} placeholder="Maya Chen" />
          </div>
        </div>
      </section>

      <p className="tiny muted" style={{ paddingBottom: 40 }}>
        Writing and editing are free. The $5 charge appears only when you download, print or email the letter.
      </p>
    </div>
  );
}

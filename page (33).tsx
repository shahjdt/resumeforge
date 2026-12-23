import Link from "next/link";
import SiteHeader, { SiteFooter } from "@/components/site-chrome";
import ScaledDoc from "@/components/scaled-doc";
import { DimensionBars, ScoreRing } from "@/components/score";
import { analyzeResume } from "@/lib/analyze";
import { sampleResume } from "@/lib/defaults";
import { TEMPLATES, templatesFor } from "@/lib/templates";
import { APP, STRIPE } from "@/lib/config";

const FEATURES = [
  {
    icon: "✎",
    title: "AI resume builder",
    body: "Answer a few questions and get a full, structured resume. Every bullet is tightened toward a measurable outcome.",
    href: "/builder?type=resume",
    cta: "Start building",
  },
  {
    icon: "◫",
    title: "AI CV generator",
    body: "Academic and executive CV layouts with the depth, sections and length recruiters expect for senior roles.",
    href: "/builder?type=cv",
    cta: "Build a CV",
  },
  {
    icon: "✉",
    title: "Cover letters that name the job",
    body: "Paste the posting. Get a letter that quotes the right requirements and your two strongest achievements.",
    href: "/builder?type=cover",
    cta: "Write a letter",
  },
  {
    icon: "⌗",
    title: "ATS checker",
    body: "Upload a PDF or DOCX and see what the parser actually reads — including the layout tricks that break it.",
    href: "/ats-checker",
    cta: "Check a file",
  },
  {
    icon: "◎",
    title: "Resume scoring",
    body: "A 0–100 score across five weighted dimensions: structure, impact, keywords, experience depth, ATS readability.",
    href: "/builder?type=resume",
    cta: "See my score",
  },
  {
    icon: "◈",
    title: "AI review",
    body: "Weak bullets flagged, rewritten and explained. You approve every change before it lands.",
    href: "/builder?type=resume",
    cta: "Review my resume",
  },
  {
    icon: "⇄",
    title: "Job matching",
    body: "Compare your resume to any job description. Get a compatibility score and the exact keywords you're missing.",
    href: "/job-match",
    cta: "Match a job",
  },
  {
    icon: "◌",
    title: "Start without an account",
    body: "Guest drafts live in a temporary, browser-bound store for 7 days and move into your account the moment you register.",
    href: "/builder?type=resume",
    cta: "Try it as a guest",
  },
  {
    icon: "⤓",
    title: "PDF, DOCX, print, email",
    body: "A single $5 payment unlocks one delivery: a PDF, a Word file, a print-ready page, or an email with the file attached.",
    href: "/builder?type=resume",
    cta: "See how export works",
  },
];

const FAQS = [
  {
    q: "Do I have to pay to try it?",
    a: "No. You can start a resume, CV or cover letter without an account, use the AI, run the score and preview the finished page as long as you like. The $5 is charged once you ask for a finished file.",
  },
  {
    q: "What exactly does the $5 unlock?",
    a: "One delivery of one document: a PDF download, a DOCX download, a print-ready page, or an email with the file attached. Each new export is a new $5 payment — that is the whole business model.",
  },
  {
    q: "Is it a subscription?",
    a: "No. There is no recurring charge, no trial that converts, and no cancellation to remember. Payments are one-time and shown as such at checkout.",
  },
  {
    q: "Can I edit a document after paying for it?",
    a: "Yes. Paid documents stay in your account and you can open, edit and re-preview them any time. A new export of the changed version is a new $5 payment.",
  },
  {
    q: "I started without signing up. Do I lose my draft?",
    a: "Guest drafts live in a secure temporary store tied to this browser for 7 days. Create an account with the same browser and the draft moves into your account automatically.",
  },
  {
    q: "Will the output actually pass an ATS?",
    a: "Every template is single-flow text with standard section headings, real bullets and no text boxes, tables or images. The DOCX export is deliberately plain for maximum parser compatibility, and the ATS checker shows you what a parser extracts before you apply.",
  },
];

export default function HomePage() {
  const sample = sampleResume();
  const analysis = analyzeResume(sample);
  const resumeTemplates = templatesFor("resume").slice(0, 4);

  return (
    <>
      <SiteHeader />

      {/* ---------------- hero ---------------- */}
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">
              <span className="dot" style={{ background: "var(--accent)" }} />
              Pay per document — never a subscription
            </span>
            <h1 className="display">
              A resume that gets past the robots.
              <br />
              And the <em>recruiter</em>.
            </h1>
            <p className="lead">
              Build an ATS-ready resume, CV or cover letter with AI in about ten minutes. Draft, edit and preview for
              free — pay {APP.priceLabel} once when you&apos;re ready to download, print or email it.
            </p>
            <div className="hero-actions">
              <Link href="/builder?type=resume" className="btn btn-primary btn-lg">
                Build my resume — free
              </Link>
              <Link href="/ats-checker" className="btn btn-ghost btn-lg">
                Check an existing file
              </Link>
            </div>
            <div className="hero-proof">
              <span>No signup to start</span>
              <span className="sep" />
              <span>No monthly fee</span>
              <span className="sep" />
              <span>{APP.priceLabel} per export, once</span>
              <span className="sep" />
              <span>Your files, not ours</span>
            </div>
          </div>

          <div className="hero-art">
            <div className="hero-card">
              <ScaledDoc data={sample} template="apex" maxHeight={520} />
            </div>
            <div className="hero-float tl">
              <ScoreRing value={analysis.score} size={44} stroke={4} caption="" />
              <div>
                <div className="k">ATS score {analysis.score}</div>
                <div className="sub">{analysis.grade} · {analysis.stats.quantifiedPct}% quantified</div>
              </div>
            </div>
            <div className="hero-float br">
              <span className="badge badge-green">
                <span className="dot" /> Export ready
              </span>
              <div>
                <div className="k">{APP.priceLabel} once</div>
                <div className="sub">PDF · DOCX · print · email</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- price model ---------------- */}
      <div className="price-strip">
        <div className="container">
          <div className="price-strip-grid">
            <div className="price-cell">
              <span className="price-check yes">✓</span>
              <div>
                <h4>Free, properly free</h4>
                <p>Create, edit, preview, rewrite with AI and score your resume without an account or a card.</p>
              </div>
            </div>
            <div className="price-cell">
              <span className="price-check yes">✓</span>
              <div>
                <h4>{APP.priceLabel} once, when you export</h4>
                <p>One payment unlocks one delivery: PDF, DOCX, print or email. One-time charge, no renewal.</p>
              </div>
            </div>
            <div className="price-cell">
              <span className="price-check no">✕</span>
              <div>
                <h4>Never a subscription</h4>
                <p>No monthly plan, no &ldquo;free trial&rdquo; that bills you later, no cancellation maze.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ---------------- features ---------------- */}
      <section className="section" id="features">
        <div className="container">
          <div className="section-head" style={{ marginBottom: 36 }}>
            <span className="eyebrow">The toolkit</span>
            <h2 className="h2">Everything you need between &ldquo;I should update my resume&rdquo; and &ldquo;sent&rdquo;.</h2>
            <p className="lead">
              Eight tools that share one document. Change a bullet and the score, the ATS read and the cover letter all
              follow it.
            </p>
          </div>
          <div className="feature-grid">
            {FEATURES.map((f) => (
              <div className="feature" key={f.title}>
                <div className="feature-icon" aria-hidden>{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
                <Link href={f.href} className="link">
                  {f.cta} →
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- templates ---------------- */}
      <section className="section section-alt" id="templates">
        <div className="container">
          <div className="row between wrap gap-24" style={{ marginBottom: 32, alignItems: "flex-end" }}>
            <div className="section-head">
              <span className="eyebrow">Templates</span>
              <h2 className="h2">Designed to be read by software. And by people.</h2>
              <p className="lead">
                {TEMPLATES.length} layouts, each with a single-flow text order, standard headings and no layout traps.
                Switch template at any point without retyping anything.
              </p>
            </div>
            <Link href="/templates" className="btn btn-ghost">
              Browse all templates
            </Link>
          </div>
          <div className="tpl-grid">
            {resumeTemplates.map((t) => (
              <div className="tpl-card" key={t.id}>
                <div className="tpl-thumb">
                  <ScaledDoc data={sample} template={t.id} />
                </div>
                <div className="tpl-meta">
                  <span className="name">{t.name}</span>
                  <span className="tag">{t.tags[0]}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- how it works ---------------- */}
      <section className="section">
        <div className="container">
          <div className="section-head" style={{ marginBottom: 40 }}>
            <span className="eyebrow">How it works</span>
            <h2 className="h2">Three steps. One payment at the end.</h2>
          </div>
          <div className="steps">
            <div className="step">
              <div className="step-num">01 — free</div>
              <h4>Start with nothing but your job title</h4>
              <p>
                No account, no card. Add your roles and let the AI draft bullets, or import what you already have and
                rewrite the weak parts.
              </p>
            </div>
            <div className="step">
              <div className="step-num">02 — free</div>
              <h4>Fix what the score tells you</h4>
              <p>
                The score breaks into five dimensions with concrete fixes. Preview the real page as you go, at true A4
                size.
              </p>
            </div>
            <div className="step">
              <div className="step-num">03 — {APP.priceLabel} once</div>
              <h4>Export, print or email it</h4>
              <p>
                Create an account, pay once, and the file is yours. Edits afterwards stay free — a new export is a new
                payment.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- ATS proof ---------------- */}
      <section className="section section-alt">
        <div className="container" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 48, alignItems: "center" }}>
          <div className="section-head">
            <span className="eyebrow">ATS checker</span>
            <h2 className="h2">Most rejections happen before a human sees the file.</h2>
            <p className="lead">
              Upload a PDF or DOCX and we extract the text the way an applicant tracking system does — then show you
              the score, the missing keywords and the layout artefacts that cause silent rejections.
            </p>
            <ul style={{ listStyle: "none", padding: 0, margin: "8px 0 0", display: "grid", gap: 10 }}>
              {[
                "Contact block, section headings and bullet detection",
                "Quantified-achievement and action-verb analysis",
                "Table, tab-stop and icon-font artefacts that break parsers",
                "Keyword coverage against a specific job description",
              ].map((t) => (
                <li key={t} className="row gap-10 small">
                  <span className="badge badge-accent" style={{ padding: "2px 6px" }}>✓</span>
                  <span className="muted">{t}</span>
                </li>
              ))}
            </ul>
            <div className="row gap-8 mt-16">
              <Link href="/ats-checker" className="btn btn-primary">
                Check my resume free
              </Link>
              <Link href="/job-match" className="btn btn-ghost">
                Match to a job
              </Link>
            </div>
          </div>
          <div className="card card-pad" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div className="row between">
              <div>
                <div className="small muted">Sample resume</div>
                <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: "-0.02em" }}>Senior Product Marketing Manager</div>
              </div>
              <ScoreRing value={analysis.score} />
            </div>
            <DimensionBars dimensions={analysis.dimensions} />
            <div className="row gap-8 wrap">
              <span className="badge badge-green">{analysis.stats.quantifiedPct}% bullets quantified</span>
              <span className="badge badge-accent">{analysis.stats.actionVerbPct}% strong verbs</span>
              <span className="badge">{analysis.stats.words} words</span>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- pricing ---------------- */}
      <section className="section" id="pricing">
        <div className="container" style={{ display: "grid", gridTemplateColumns: "1fr 420px", gap: 48, alignItems: "start" }}>
          <div className="section-head">
            <span className="eyebrow">Pricing</span>
            <h2 className="h2">One document. Five dollars. No fine print.</h2>
            <p className="lead">
              Job hunting is already expensive. A resume builder shouldn&apos;t be a monthly bill you forget to cancel.
              Pay for the file you actually need, when you need it.
            </p>
            <div className="card card-pad mt-24" style={{ display: "grid", gap: 12 }}>
              {[
                ["Building, editing and previewing", "Free, no account needed"],
                ["AI rewrite, scoring, ATS check, job match", "Free"],
                ["PDF download, DOCX download, print, email", `${APP.priceLabel} per delivery`],
                ["Re-exporting an edited document", `${APP.priceLabel} per delivery`],
                ["Viewing and editing documents you already paid for", "Free, any time"],
                ["Monthly subscription", "Does not exist"],
              ].map(([k, v]) => (
                <div className="row between gap-16" key={k} style={{ fontSize: 13.5 }}>
                  <span className="muted">{k}</span>
                  <span style={{ fontWeight: 500, whiteSpace: "nowrap" }}>{v}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card card-pad" style={{ borderColor: "#cbe8dc", boxShadow: "var(--shadow-md)" }}>
            <span className="badge badge-accent">One-time payment</span>
            <div className="row gap-8" style={{ alignItems: "baseline", marginTop: 16 }}>
              <span style={{ fontSize: 52, fontWeight: 600, letterSpacing: "-0.04em" }}>{APP.priceLabel}</span>
              <span className="muted">/ export</span>
            </div>
            <p className="small muted" style={{ marginTop: 4 }}>
              Charged once per document delivery. Nothing renews.
            </p>
            <div className="divider" style={{ margin: "18px 0" }} />
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 10 }}>
              {[
                "PDF download (ATS-safe, print-ready)",
                "DOCX download (editable, plain-text structure)",
                "Print view, unlocked for that document",
                "Email delivery with the PDF attached",
                "Unlimited edits before and after paying",
              ].map((t) => (
                <li className="row gap-8 small" key={t}>
                  <span style={{ color: "var(--accent-strong)" }}>✓</span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
            <Link href="/builder?type=resume" className="btn btn-primary btn-block" style={{ marginTop: 22 }}>
              Start free — pay only to export
            </Link>
            <p className="tiny muted" style={{ textAlign: "center", marginTop: 12 }}>
              {STRIPE.enabled
                ? "Payments processed by Stripe. No card details touch our servers."
                : "Sandbox checkout enabled: this deployment has no Stripe keys, so no real card is charged."}
            </p>
          </div>
        </div>
      </section>

      {/* ---------------- FAQ ---------------- */}
      <section className="section section-alt" id="faq">
        <div className="container faq">
          <div className="section-head">
            <span className="eyebrow">FAQ</span>
            <h2 className="h2">The questions people actually ask.</h2>
            <p className="lead">
              Still unsure? Everything below is also restated at checkout, before you enter a card.
            </p>
          </div>
          <div className="faq-list">
            {FAQS.map((f, i) => (
              <details className="faq-item" key={f.q} open={i === 0}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="section" style={{ paddingBottom: 0 }}>
        <div className="container">
          <div className="cta-band">
            <div style={{ position: "relative", zIndex: 1 }}>
              <h2>Your next application deserves better than a template from 2014.</h2>
              <p>Start now without an account. You&apos;ll only see a payment prompt when you ask for the finished file.</p>
            </div>
            <div className="row gap-10" style={{ position: "relative", zIndex: 1 }}>
              <Link href="/builder?type=resume" className="btn btn-white btn-lg">
                Build my resume
              </Link>
              <Link href="/templates" className="btn btn-lg" style={{ background: "rgba(255,255,255,.1)", color: "#fff" }}>
                See templates
              </Link>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </>
  );
}

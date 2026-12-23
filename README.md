# ResumeForge

An AI resume, CV and cover-letter builder with a **pay-per-use** model: drafting, editing, AI help, scoring and
previewing are free forever; each **$5 one-time payment** unlocks one export (PDF, DOCX, print view or email
delivery) of one document. No subscriptions, no recurring billing, no charge for previewing.

Built with Next.js 15 (App Router) + React 19 + SQLite. Runs as a single Node process with no external services
required — Stripe, an LLM and an email provider are optional upgrades.

---

## Quick start

```bash
npm install
npm run seed        # optional: creates the demo account below
npm run dev         # http://localhost:3000
```

Production:

```bash
npm run build
npm start
```

Node 20+ is required (tested on Node 22). `better-sqlite3` compiles natively on first install.

### Demo account

```
email:    demo@resumeforge.app
password: demo1234
```

It contains a paid resume (with a receipt), a CV holding **one unspent $5 credit**, and a cover letter.

### Payment mode

With no `STRIPE_SECRET_KEY` the app runs a **sandbox provider** so the full flow is testable offline:

* checkout opens `/checkout/sandbox` — a Stripe-lookalike card form
* `4242 4242 4242 4242` succeeds, `4000 0000 0000 0002` declines
* nothing is charged, and the UI labels the mode honestly

Add real keys to `.env.local` (see `.env.example`) and checkout switches to Stripe Checkout automatically.
The sandbox routes refuse to run when a live Stripe key is present, so the two cannot be confused.

---

## How the payment model actually works

The spec has two rules that pull in opposite directions: *"save/download/print/email costs $5"* and *"registered
users can edit saved resumes for free"*. ResumeForge resolves them like this:

| Action | Cost |
| --- | --- |
| Create, edit, autosave, switch templates | free |
| AI summary / bullets / skills / cover letter / review | free |
| Live score, ATS check, job match | free |
| Watermarked PDF preview (`/api/export/pdf?id=…&preview=1`) | free |
| **PDF download, DOCX download, print view, email delivery** | **$5 once, per export** |
| Re-opening, editing or re-scoring a document you already paid for | free |

One payment = **one export credit** on **one document**. A credit is single-use and atomic: it is consumed by
whichever action redeems it first, and refunded if document generation throws. Payment is never required to view,
edit or preview anything.

## Guest flow (no account)

1. Visitor lands on `/builder`; middleware issues an httpOnly `rf_guest` cookie.
2. A draft document is created server-side against that guest id — no login, no email.
3. Autosave runs every 900 ms of idle time; drafts live 7 days, max 5 per guest.
4. Pressing PDF / DOCX / Print / Email routes to `/checkout`, which asks them to register or log in **before**
   payment.
5. Registering claims every guest draft with that cookie into the new account (`claimGuestDocuments`), so nothing
   typed before signup is lost.
6. After payment the export unlocks, and the document is saved to the account.

## Security and correctness

* Sessions: HMAC-SHA256 signed, httpOnly, SameSite=Lax cookies; 30-day expiry; no session table to leak.
* Passwords: `scrypt` (N=16384, r=8, p=1) with a per-user salt, constant-time comparison.
* Guest ids are validated against `^g_[a-f0-9]{24}$` before any query.
* **Payment verification is server-side only.** `verifyCheckoutSession()` checks the provider's session state, the
  amount (exactly 500 cents), the `payment_id` reference in the session metadata, and that the session belongs to
  the signed-in user. `markPaid` is idempotent, so a webhook and a redirect cannot double-grant.
* Credits are consumed with a conditional `UPDATE … WHERE status='paid' AND used_at IS NULL`, so two parallel
  downloads cannot both spend one credit.
* Print links carry an HMAC grant with a 15-minute TTL instead of a session.
* Rate limits on auth, AI, uploads and match endpoints; uploads capped at 8 MB and parsed in memory.

## Features

* **Resume / CV builder** — 8 sections, live ATS score, template switching without retyping, deterministic autosave.
* **AI assist** — summary, bullet rewriting, skill suggestions, cover letter, review, JD tailoring. Uses any
  OpenAI-compatible endpoint when `LLM_API_KEY` is set; otherwise a built-in deterministic engine produces the same
  shape of output and says so in the UI.
* **ATS checker** — upload PDF/DOCX/TXT; pdf.js (line-grouped by baseline Y) and mammoth extract the text, then five
  weighted dimensions score it and show what the parser actually read.
* **Scoring** — structure 18%, impact 26%, keywords 20%, experience 16%, ATS readability 20%.
* **AI review** — findings ranked by severity with a concrete fix for each.
* **Job matching** — keyword coverage against a posting blended with ATS score, with matched/missing terms.
* **Export** — pdfkit PDFs (4 resume, 2 CV, 2 cover templates), DOCX via `docx` with tab-stop dates, a printable
  route, and email delivery through Resend or a local outbox.
* **Dashboard** — overview, my resumes/CVs/cover letters, payments and receipts, scoring, account settings.

## Project map

```
src/app                 routes: landing, builder, auth, dashboard, checkout, print, receipt, templates, tools
src/app/api             auth · docs · ai · analyze · ats · job-match · billing · export · account
src/lib/config.ts       APP constants, $5 price, env detection, persistent APP_SECRET
src/lib/db.ts           SQLite (WAL) + schema bootstrap
src/lib/auth.ts         scrypt, signed sessions, guest ids, rate limiting, requireUser
src/lib/docs.ts         document CRUD, access checks, guest claiming, TTL purge
src/lib/analyze.ts      5-dimension scoring + findings
src/lib/keywords.ts     ~400-term lexicon, JD extraction, matching
src/lib/ai.ts           LLM path with deterministic fallback
src/lib/pdf.ts          pdfkit renderer (watermark preview mode, per-template headers)
src/lib/docx.ts         docx renderer (ATS-plain, single column)
src/lib/billing.ts      checkout creation, idempotent markPaid, atomic credit consume/refund
src/lib/billing-flow.ts the single source of truth for "is this session paid?"
scripts/seed.mjs        demo account
data/                   SQLite db, persistent secret, mail outbox (git-ignored)
```

## API

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | create account, claim guest drafts |
| POST | `/api/auth/login` · `/api/auth/logout` | session in, session out |
| GET | `/api/auth/me` | current user + guest state |
| GET/POST | `/api/docs` | list / create documents |
| GET/PATCH/DELETE | `/api/docs/[id]` | read, autosave (re-scores), soft delete |
| POST | `/api/ai/generate` | summary · bullet · skills · cover · review · tailor |
| POST | `/api/analyze` | score a builder document |
| POST | `/api/ats/check` | multipart PDF/DOCX analysis |
| POST | `/api/job-match` | JD ↔ resume comparison |
| POST | `/api/billing/checkout` | create session (reuses an unspent credit) |
| POST | `/api/billing/verify` | server-side confirmation |
| POST | `/api/billing/webhook` | Stripe webhook, signature verified |
| POST | `/api/billing/sandbox` | test payment (disabled when Stripe is live) |
| GET | `/api/export/pdf` · `/api/export/docx` | consume a credit, stream the file |
| POST | `/api/export/print` | consume a credit, return a 15-min print grant |
| POST | `/api/export/email` | consume a credit, send or queue delivery |

## Testing

An end-to-end script drove the full path against the production build — 33/33 checks: guest draft → autosave →
score → AI → ATS upload → job match → register (claims draft) → checkout → sandbox payment → PDF (credit consumed)
→ second export blocked (402) → new session → decline card → DOCX → email → print grant → every dashboard page →
logout protection. Exported PDFs were re-uploaded to the ATS checker and scored 91/100, confirming the PDFs are
machine-readable.

## Limits and honest notes

* No Stripe keys are bundled: out of the box the app is in sandbox mode, clearly labelled in the UI.
* No LLM key is bundled: the built-in engine produces real, coherent copy from the document data, but it is
  template-driven rather than generative.
* Email without `RESEND_API_KEY` is written to `data/outbox` and reported as queued, not sent.
* SQLite suits single-instance deployments; for multi-instance hosting, swap `src/lib/db.ts` for Postgres and keep
  the same module surface.

#!/usr/bin/env node
/**
 * End-to-end check against a running server (npm start / npm run dev).
 * Creates throwaway accounts and documents; run it against a scratch database.
 *
 *   npm run seed && npm start        # terminal 1
 *   node scripts/e2e.mjs             # terminal 2
 */
const BASE = "http://localhost:3000";
const jar = new Map();

function cookieHeader() {
  return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
}
function saveCookies(res) {
  const raw = res.headers.getSetCookie?.() ?? [];
  for (const c of raw) {
    const [pair] = c.split(";");
    const idx = pair.indexOf("=");
    jar.set(pair.slice(0, idx), pair.slice(idx + 1));
  }
}
async function req(path, init = {}) {
  const headers = { ...(init.headers ?? {}) };
  if (jar.size) headers.cookie = cookieHeader();
  if (init.json) {
    headers["content-type"] = "application/json";
    init.body = JSON.stringify(init.json);
    delete init.json;
  }
  const res = await fetch(BASE + path, { ...init, headers, redirect: "manual" });
  saveCookies(res);
  return res;
}

const results = [];
const check = (name, ok, extra = "") => {
  results.push({ name, ok, extra });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  — " + extra : ""}`);
};

// 1. landing
let r = await req("/");
check("GET /", r.status === 200, `status ${r.status}`);

// 2. builder as guest
r = await req("/builder");
check("GET /builder (guest)", r.status === 200, `status ${r.status}, cookies: ${[...jar.keys()].join(",")}`);

// 3. create guest doc
r = await req("/api/docs", { method: "POST", json: { type: "resume" } });
let j = await r.json();
const guestDocId = j.document?.id;
check("POST /api/docs (guest)", r.status === 200 && !!guestDocId, guestDocId ?? JSON.stringify(j).slice(0, 120));

// 4. patch with sample content (from seed db)
const Database = (await import("better-sqlite3")).default;
const db = new Database(process.env.DATA_DIR ? `${process.env.DATA_DIR}/resumeforge.db` : "data/resumeforge.db", { readonly: true });
const row = db.prepare("SELECT data FROM documents WHERE type='resume' AND user_id IS NOT NULL AND title LIKE 'Maya%' LIMIT 1").get();
if (!row) { console.log("Seed the demo account first: npm run seed"); process.exit(1); }
const sample = JSON.parse(row.data);
db.close();

r = await req(`/api/docs/${guestDocId}`, { method: "PATCH", json: { data: sample, template: "nova" } });
j = await r.json();
check("PATCH /api/docs/[id] with content", r.status === 200 && j.document?.score > 60, `score ${j.document?.score}`);

// 5. analyze
r = await req("/api/analyze", { method: "POST", json: { data: sample } });
j = await r.json();
check("POST /api/analyze", r.status === 200 && j.analysis?.score > 60, `score ${j.analysis?.score} grade ${j.analysis?.grade}`);

// 6. AI generate
r = await req("/api/ai/generate", { method: "POST", json: { action: "summary", data: sample, role: "Director of Product Marketing" } });
j = await r.json();
check("POST /api/ai/generate (summary)", r.status === 200 && !!j.summary, `engine=${j.engine} chars=${(j.summary ?? "").length}`);

// 7. ATS upload (real PDF from earlier export test)
import fs from "node:fs";
const pdfPath = "/tmp/out-apex.pdf";
if (fs.existsSync(pdfPath)) {
  const fd = new FormData();
  fd.append("file", new Blob([fs.readFileSync(pdfPath)], { type: "application/pdf" }), "maya-chen.pdf");
  r = await req("/api/ats/check", { method: "POST", body: fd });
  j = await r.json();
  check("POST /api/ats/check (PDF)", r.status === 200 && j.analysis?.score > 0, `score ${j.analysis?.score} pages ${j.file?.pages}`);
} else {
  check("POST /api/ats/check (PDF)", false, "missing /tmp/out-apex.pdf");
}

// 8. job match
const jd = `We are hiring a Director of Product Marketing to lead go-to-market for our performance suite.
Responsibilities: own positioning and messaging, run competitive analysis, partner with demand generation,
build sales enablement, lead a team of three product marketers, drive pricing and packaging decisions.
Requirements: 8+ years in B2B SaaS product marketing, experience with Salesforce and HubSpot,
strong writing, customer research, and a track record of launching products that hit revenue targets.`;
r = await req("/api/job-match", { method: "POST", json: { jd, data: sample } });
j = await r.json();
check("POST /api/job-match", r.status === 200 && j.matchScore > 40, `match ${j.matchScore} coverage ${j.coverage} missing ${j.missing?.length}`);

// 9. register (claims guest doc)
const email = `e2e_${Date.now()}@example.com`;
r = await req("/api/auth/register", { method: "POST", json: { email, password: "testpass123", fullName: "E2E Tester" } });
j = await r.json();
check("POST /api/auth/register", r.status === 200 && j.user?.email === email, `claimed ${j.claimed ?? "?"}`);

// 10. claimed doc visible
r = await req("/api/docs");
j = await r.json();
const mine = (j.documents ?? []).find((d) => d.id === guestDocId);
check("GET /api/docs shows claimed guest draft", !!mine && j.scope === "account", `${j.documents?.length} docs`);

// 11. checkout session
r = await req("/api/billing/checkout", { method: "POST", json: { documentId: guestDocId, action: "pdf" } });
j = await r.json();
const url = j.url ?? "";
check("POST /api/billing/checkout", r.status === 200 && url.includes("/checkout/sandbox"), url);
const sessionId = new URL(url, BASE).searchParams.get("session");

// 12. pay in sandbox
r = await req("/api/billing/sandbox", { method: "POST", json: { sessionId, card: "4242 4242 4242 4242", name: "E2E Tester" } });
j = await r.json();
check("POST /api/billing/sandbox (success card)", r.status === 200 && j.ok, JSON.stringify(j).slice(0, 120));

// 13. success page
r = await req(`/checkout/success?session=${sessionId}`);
let html = await r.text();
check("GET /checkout/success", r.status === 200 && html.includes("Payment confirmed"), `status ${r.status}`);

// 14. PDF export consumes the credit
r = await req(`/api/export/pdf?id=${guestDocId}`);
const buf = Buffer.from(await r.arrayBuffer());
check("GET /api/export/pdf", r.status === 200 && buf.slice(0, 4).toString() === "%PDF", `${buf.length} bytes`);

// 15. second export without paying → 402
r = await req(`/api/export/pdf?id=${guestDocId}`);
check("second export blocked (402)", r.status === 402, `status ${r.status}`);

// 16. dupe protection: checkout reuses pending session / new credit policy
r = await req("/api/billing/checkout", { method: "POST", json: { documentId: guestDocId, action: "docx" } });
j = await r.json();
const session2 = new URL(j.url, BASE).searchParams.get("session");
check("second checkout creates a new session", !!session2 && session2 !== sessionId, j.url);

// 17. decline card
r = await req("/api/billing/sandbox", { method: "POST", json: { sessionId: session2, card: "4000000000000002" } });
check("decline card is rejected", r.status >= 400, `status ${r.status}`);

// 18. pay again, test DOCX
r = await req("/api/billing/sandbox", { method: "POST", json: { sessionId: session2, card: "4242 4242 4242 4242" } });
j = await r.json();
r = await req(`/api/export/docx?id=${guestDocId}`);
const dbuf = Buffer.from(await r.arrayBuffer());
check("GET /api/export/docx", r.status === 200 && dbuf.slice(0, 2).toString() === "PK", `${dbuf.length} bytes`);

// 19. email export (needs a third credit)
r = await req("/api/billing/checkout", { method: "POST", json: { documentId: guestDocId, action: "email" } });
j = await r.json();
const session3 = new URL(j.url, BASE).searchParams.get("session");
await req("/api/billing/sandbox", { method: "POST", json: { sessionId: session3, card: "4242 4242 4242 4242" } });
r = await req("/api/export/email", { method: "POST", json: { documentId: guestDocId, to: "recruiter@example.com" } });
j = await r.json();
check("POST /api/export/email", r.status === 200 && !!j.note, `${j.status} — ${j.note?.slice(0, 60)}`);

// 20. print grant + print page
r = await req("/api/billing/checkout", { method: "POST", json: { documentId: guestDocId, action: "print" } });
j = await r.json();
const session4 = new URL(j.url, BASE).searchParams.get("session");
await req("/api/billing/sandbox", { method: "POST", json: { sessionId: session4, card: "4242 4242 4242 4242" } });
r = await req("/api/export/print", { method: "POST", json: { documentId: guestDocId } });
j = await r.json();
check("POST /api/export/print", r.status === 200 && !!j.url, j.url);
if (j.url) {
  r = await req(j.url);
  html = await r.text();
  check("GET print page with grant", r.status === 200 && html.includes("Print again"), `status ${r.status}`);
}

// 21. dashboard + pages
const rdb = new Database(process.env.DATA_DIR ? `${process.env.DATA_DIR}/resumeforge.db` : "data/resumeforge.db", { readonly: true });
const receiptId = rdb.prepare("SELECT id FROM payments WHERE document_id = ? AND status='paid' LIMIT 1").get(guestDocId)?.id;
rdb.close();
for (const p of ["/dashboard", "/dashboard/resumes", "/dashboard/payments", "/dashboard/settings", "/dashboard/scoring", "/templates", "/ats-checker", "/job-match", `/checkout?doc=${guestDocId}&action=pdf`, `/receipt/${receiptId}`]) {
  r = await req(p);
  check(`GET ${p}`, r.status === 200, `status ${r.status}`);
}

// 22. public pages for logged-in user
r = await req("/api/auth/me");
j = await r.json();
check("GET /api/auth/me", r.status === 200 && j.user?.email === email);

// 23. logout then access dashboard → redirect to login
r = await req("/api/auth/logout", { method: "POST" });
r = await req("/dashboard");
check("logout protects dashboard", r.status === 307 || r.status === 302, `status ${r.status} → ${r.headers.get("location")}`);

const failed = results.filter((x) => !x.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length) {
  console.log("FAILURES:");
  for (const f of failed) console.log(" -", f.name, f.extra);
  process.exit(1);
}

#!/usr/bin/env node
/**
 * Seeds a demo account so the app is explorable straight after install.
 *
 *   npm run seed
 *
 * Creates demo@resumeforge.app / demo1234 with:
 *   · one resume (Apex) with a consumed PDF payment  → receipt + history have data
 *   · one CV (Scholar) with one unspent $5 credit    → export works immediately
 *   · one cover letter (Modern)
 *
 * Safe to re-run: the demo user's documents and payments are replaced each time.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const ROOT = process.cwd();
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT, "data");
fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(path.join(DATA_DIR, "resumeforge.db"));
db.pragma("journal_mode = WAL");
db.exec(fs.readFileSync(path.join(ROOT, "src/lib/schema.sql"), "utf8"));

const now = () => new Date().toISOString();
const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString();
const rid = (p) => `${p}_${crypto.randomBytes(8).toString("hex")}`;

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw.normalize("NFKC"), salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

/* ------------------------------------------------------------------ content */

const resume = {
  kind: "resume",
  fullName: "Maya Chen",
  headline: "Senior Product Marketing Manager",
  email: "maya.chen@example.com",
  phone: "+1 (415) 555-0148",
  location: "San Francisco, CA",
  website: "mayachen.co",
  linkedin: "linkedin.com/in/mayachen",
  summary:
    "Senior product marketing manager with 8 years of experience launching B2B SaaS products in fintech and developer tools. Led go-to-market for 11 product launches that generated $24M in new ARR, and built positioning that lifted win rates by 19% in enterprise deals. Known for pairing customer research with crisp messaging that sales teams actually use.",
  experience: [
    {
      id: rid("i"),
      company: "Northwind Financial",
      role: "Senior Product Marketing Manager",
      location: "San Francisco, CA",
      start: "2021-03",
      end: "",
      current: true,
      bullets: [
        "Led go-to-market strategy for 6 product launches across lending and payments, generating $18.4M in new ARR within 12 months.",
        "Rebuilt positioning and sales enablement for the enterprise segment, lifting competitive win rate from 41% to 60%.",
        "Built a customer research program with 40+ interviews per quarter that shaped the 2024 roadmap and reduced early churn by 12%.",
        "Partnered with demand generation on 9 campaigns that produced 2,300 qualified pipeline opportunities and $7.1M in influenced revenue.",
      ],
    },
    {
      id: rid("i"),
      company: "Brightline Analytics",
      role: "Product Marketing Manager",
      location: "Seattle, WA",
      start: "2018-06",
      end: "2021-02",
      current: false,
      bullets: [
        "Launched the company's first self-serve tier, growing signups from 400 to 3,100 per month in two quarters.",
        "Wrote messaging and 30+ sales assets adopted by a 45-person revenue team, cutting new-rep ramp time by 3 weeks.",
        "Ran win/loss analysis across 120 closed deals that reframed pricing and improved average contract value by 22%.",
      ],
    },
    {
      id: rid("i"),
      company: "Corvus Labs",
      role: "Marketing Associate",
      location: "Remote",
      start: "2016-08",
      end: "2018-05",
      current: false,
      bullets: [
        "Managed a content calendar of 24 posts per quarter, growing organic traffic 63% year over year.",
        "Coordinated 14 webinars with an average of 380 registrants and 42% attendance rate.",
      ],
    },
  ],
  education: [
    {
      id: rid("i"),
      school: "University of Washington",
      degree: "Bachelor of Arts",
      field: "Communication",
      location: "Seattle, WA",
      start: "2012",
      end: "2016",
      details: "Minor in Informatics. Dean's List 2015.",
    },
  ],
  skills: [
    {
      id: rid("i"),
      group: "Core",
      items: [
        "Product marketing",
        "Go-to-market strategy",
        "Positioning & messaging",
        "Competitive analysis",
        "Customer research",
        "Pricing",
      ],
    },
    { id: rid("i"), group: "Tools", items: ["Salesforce", "HubSpot", "Amplitude", "Figma", "Looker", "Asana"] },
    { id: rid("i"), group: "Analytics", items: ["SQL", "A/B testing", "Win/loss analysis", "Cohort analysis"] },
  ],
  projects: [
    {
      id: rid("i"),
      name: "Pricing teardown series",
      description:
        "Published a six-part analysis of SaaS pricing models that became the top organic acquisition asset for two consecutive quarters.",
      tech: "Looker, Webflow",
      link: "",
    },
  ],
  certifications: [
    { id: rid("i"), name: "Pragmatic Institute Certified: Product Marketing", issuer: "Pragmatic Institute", year: "2022" },
  ],
  languages: [
    { id: rid("i"), name: "English", level: "Native" },
    { id: rid("i"), name: "Mandarin", level: "Professional" },
  ],
  targetRole: "Director of Product Marketing",
  jobDescription: "",
};

const cover = {
  kind: "cover",
  fullName: "Maya Chen",
  email: "maya.chen@example.com",
  phone: "+1 (415) 555-0148",
  location: "San Francisco, CA",
  role: "Director of Product Marketing",
  company: "Lattice",
  hiringManager: "Hiring Manager",
  date: now().slice(0, 10),
  tone: "professional",
  paragraphs: [
    "I'm applying for the Director of Product Marketing role at Lattice. For the past four years I've built go-to-market engines for B2B SaaS products in fintech, and the chance to do that for the category leader in people management is exactly the problem I want to work on next.",
    "At Northwind Financial I led go-to-market for six launches that generated $18.4M in new ARR, and I rebuilt enterprise positioning in a way that lifted our competitive win rate from 41% to 60%. That work started with 40+ customer interviews per quarter — the same research-first approach I'd bring to Lattice's performance and engagement portfolio.",
    "What draws me to Lattice specifically is the shift from HR tooling to manager effectiveness. I've spent the last two years studying how managers adopt new software, and I'd want to build messaging around measurable management outcomes rather than feature lists.",
    "I'd welcome the chance to walk through how I'd approach your first 90 days. Thank you for your time and consideration.",
  ],
  closing: "Sincerely,",
  signature: "Maya Chen",
  jobDescription: "",
};

/* ------------------------------------------------------------------- insert */

const EMAIL = "demo@resumeforge.app";
const existing = db.prepare(`SELECT id FROM users WHERE email = ?`).get(EMAIL);
if (existing) db.prepare(`DELETE FROM users WHERE id = ?`).run(existing.id);

const userId = rid("u");
db.prepare(
  `INSERT INTO users (id, email, password_hash, full_name, headline, created_at, updated_at)
   VALUES (?,?,?,?,?,?,?)`
).run(userId, EMAIL, hashPassword("demo1234"), "Maya Chen", "Senior Product Marketing Manager", daysAgo(21), now());

function insertDoc({ type, title, template, data, score, ageDays }) {
  const id = rid("d");
  db.prepare(
    `INSERT INTO documents (id, user_id, guest_id, type, title, template, data, score, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?)`
  ).run(id, userId, null, type, title, template, JSON.stringify(data), score, daysAgo(ageDays), daysAgo(ageDays / 3));
  return id;
}

const resumeId = insertDoc({
  type: "resume",
  title: "Maya Chen — Senior Product Marketing Manager",
  template: "apex",
  data: resume,
  score: 96,
  ageDays: 18,
});

const cvId = insertDoc({
  type: "cv",
  title: "Maya Chen — CV (full history)",
  template: "scholar",
  data: resume,
  score: 94,
  ageDays: 9,
});

insertDoc({
  type: "cover",
  title: "Lattice — Director of Product Marketing",
  template: "modern",
  data: cover,
  score: 0,
  ageDays: 4,
});

/* ----------------------------------------------------------------- payments */

db.prepare(
  `INSERT INTO payments (id, user_id, document_id, action, status, amount_cents, currency, provider, checkout_id,
                         payment_intent, receipt_email, created_at, paid_at, used_at, used_action, meta)
   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
).run(
  rid("pay"),
  userId,
  resumeId,
  "pdf",
  "paid",
  500,
  "USD",
  "sandbox",
  "cs_seed_paid_0001",
  "pi_seed_0001",
  EMAIL,
  daysAgo(16),
  daysAgo(16),
  daysAgo(16),
  "pdf",
  JSON.stringify({ seeded: true })
);

db.prepare(
  `INSERT INTO payments (id, user_id, document_id, action, status, amount_cents, currency, provider, checkout_id,
                         payment_intent, receipt_email, created_at, paid_at, used_at, used_action, meta)
   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
).run(
  rid("pay"),
  userId,
  cvId,
  "print",
  "paid",
  500,
  "USD",
  "sandbox",
  "cs_seed_paid_0002",
  "pi_seed_0002",
  EMAIL,
  daysAgo(2),
  daysAgo(2),
  null,
  null,
  JSON.stringify({ seeded: true, note: "unspent credit — CV print is ready to use" })
);

console.log(`Seeded demo account
  email:    ${EMAIL}
  password: demo1234
  resume:   ${resumeId}
  cv:       ${cvId}  (one unspent $5 export credit)
  database: ${path.join(DATA_DIR, "resumeforge.db")}`);
db.close();

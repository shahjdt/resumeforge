import type { Analysis, Dimension, Finding, ResumeData, Severity } from "./types";
import { ACTION_VERBS, WEAK_PHRASES, clusterForRole, matchKeywords, normalize } from "./keywords";

interface Ctx {
  text: string;
  bullets: string[];
  fileType: string;
  jd: string;
  years: number;
  sections: string[];
  contact: { email: boolean; phone: boolean; linkedin: boolean; location: boolean };
  entries: number;
  datedEntries: number;
  skillsCount: number;
  skillGroups: number;
  suspicious?: string[];
}

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const round = (n: number) => Math.round(n);

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const PHONE_RE = /(\+?\d[\d\s().-]{7,}\d)/;
const LINKEDIN_RE = /linkedin\.com\/in\/[a-z0-9-]+/i;
const SECTION_WORDS: Record<string, RegExp> = {
  summary: /\b(professional\s+summary|summary|profile|objective|about me|about)\b/i,
  experience: /\b(work\s+experience|professional\s+experience|experience|employment|work\s+history)\b/i,
  education: /\b(education|academic|qualifications)\b/i,
  skills: /\b(skills|technical\s+skills|core\s+competencies|competencies|expertise)\b/i,
  projects: /\b(projects|selected\s+projects|portfolio)\b/i,
  certifications: /\b(certifications?|licenses?|credentials)\b/i,
  languages: /\b(languages)\b/i,
  awards: /\b(awards?|honors?|achievements)\b/i,
  publications: /\b(publications?|research)\b/i,
};

function yearsFrom(entries: { start: string; end: string; current: boolean }[]): number {
  let min = Infinity;
  let max = -Infinity;
  for (const e of entries) {
    const s = Number((e.start || "").match(/(19|20)\d{2}/)?.[0]);
    const en = e.current ? new Date().getFullYear() : Number((e.end || "").match(/(19|20)\d{2}/)?.[0]);
    if (Number.isFinite(s) && s > 1950 && s < 2100) min = Math.min(min, s);
    if (Number.isFinite(en) && en > 1950 && en < 2100) max = Math.max(max, en);
  }
  if (!Number.isFinite(min)) return 0;
  if (!Number.isFinite(max)) max = new Date().getFullYear();
  return Math.max(0, max - min);
}

function buildCtxFromResume(d: ResumeData, fileType: string): Ctx {
  const bullets = d.experience.flatMap((e) => e.bullets.map((b) => b.trim()).filter(Boolean));
  const parts: string[] = [
    d.fullName,
    d.headline,
    d.location,
    d.email,
    d.phone,
    d.linkedin,
    d.website,
    d.summary,
    ...d.experience.flatMap((e) => [e.role, e.company, e.location, ...e.bullets]),
    ...d.education.flatMap((e) => [e.degree, e.field, e.school, e.details]),
    ...d.skills.flatMap((s) => [s.group, ...s.items]),
    ...d.projects.flatMap((p) => [p.name, p.description, p.tech]),
    ...d.certifications.flatMap((c) => [c.name, c.issuer]),
    ...d.languages.map((l) => `${l.name} (${l.level})`),
  ];
  const sections = Object.entries(SECTION_WORDS)
    .filter(([key]) => {
      if (key === "summary") return d.summary.trim().length > 0;
      if (key === "experience") return d.experience.some((e) => e.company || e.role);
      if (key === "education") return d.education.some((e) => e.school);
      if (key === "skills") return d.skills.some((s) => s.items.length > 0);
      if (key === "projects") return d.projects.length > 0;
      if (key === "certifications") return d.certifications.length > 0;
      if (key === "languages") return d.languages.length > 0;
      return false;
    })
    .map(([k]) => k);
  return {
    text: parts.filter(Boolean).join("\n"),
    bullets,
    fileType,
    jd: d.jobDescription || "",
    years: yearsFrom(d.experience),
    sections,
    contact: {
      email: EMAIL_RE.test(d.email),
      phone: PHONE_RE.test(d.phone),
      linkedin: !!d.linkedin && /linkedin/i.test(d.linkedin),
      location: d.location.trim().length > 1,
    },
    entries: d.experience.filter((e) => e.company || e.role).length,
    datedEntries: d.experience.filter((e) => e.start && (e.end || e.current)).length,
    skillsCount: d.skills.reduce((n, g) => n + g.items.filter(Boolean).length, 0),
    skillGroups: d.skills.filter((g) => g.items.filter(Boolean).length > 0).length,
    suspicious: [],
  };
}

/** Analyze text extracted from an uploaded PDF/DOCX. */
export function buildCtxFromText(raw: string, fileType: string, jd = ""): Ctx {
  const text = raw.replace(/\r/g, "");
  const lines = text.split("\n");
  const bullets: string[] = [];
  for (const line of lines) {
    const t = line.trim();
    if (!t) continue;
    if (/^([•\-\*\u2022\u25CF\u25AA\u25E6]|\d+[.)])\s+/.test(t) && t.length > 20) {
      bullets.push(t.replace(/^([•\-\*\u2022\u25CF\u25AA\u25E6]|\d+[.)])\s+/, ""));
    }
  }
  if (bullets.length < 2) {
    for (const line of lines) {
      const t = line.trim();
      if (t.length > 55 && t.length < 320 && !/[@|]/.test(t.slice(0, 12))) bullets.push(t);
    }
  }
  const sections = Object.entries(SECTION_WORDS)
    .filter(([, re]) => re.test(text))
    .map(([k]) => k);
  const suspicious: string[] = [];
  const tabbed = lines.filter((l) => /\t/.test(l)).length;
  const multiSpace = lines.filter((l) => /\S {2,}\S/.test(l)).length;
  const pipes = (text.match(/\|/g) || []).length;
  if (tabbed > 3) suspicious.push(`${tabbed} lines use tab stops (table or column layout)`);
  if (multiSpace > 8) suspicious.push(`${multiSpace} lines rely on multiple spaces to align text`);
  if (pipes > 6) suspicious.push(`${pipes} pipe separators — often a table converted to text`);
  const iconGlyphs = (text.match(/[\uE000-\uF8FF]/g) || []).length;
  if (iconGlyphs > 0) suspicious.push(`${iconGlyphs} private-use icon glyphs found (font icons)`);
  const email = text.match(EMAIL_RE)?.[0];
  const phone = text.match(PHONE_RE)?.[1];
  const years = text.match(/\b(19|20)\d{2}\b/g)?.map(Number).filter((y) => y > 1950 && y < 2100) ?? [];
  const datedEntries = text.match(/\b(19|20)\d{2}\b\s*[-–—to]+\s*((19|20)\d{2}|present|current)/gi)?.length ?? 0;
  const skillHits = text.match(/\b(?:javascript|python|sql|excel|figma|salesforce|aws|azure|react|management|marketing|analysis)\b/gi)?.length ?? 0;
  return {
    text,
    bullets,
    fileType,
    jd,
    years: years.length ? Math.max(...years) - Math.min(...years) : 0,
    sections,
    contact: {
      email: !!email,
      phone: !!phone,
      linkedin: LINKEDIN_RE.test(text),
      location: /\b[A-Z][a-zA-Z .]+,\s?(?:[A-Z]{2}|[A-Z][a-z]+)\b/.test(text.slice(0, 400)),
    },
    entries: datedEntries || Math.max(1, Math.round(bullets.length / 4)),
    datedEntries,
    skillsCount: Math.min(40, skillHits),
    skillGroups: 0,
    suspicious,
  };
}

function scoreStructure(c: Ctx): number {
  let s = 0;
  if (c.contact.email) s += 16;
  if (c.contact.phone) s += 12;
  if (c.contact.linkedin) s += 8;
  if (c.contact.location) s += 6;
  if (c.sections.includes("summary")) s += 14;
  if (c.sections.includes("experience")) s += 18;
  if (c.sections.includes("education")) s += 12;
  if (c.sections.includes("skills")) s += 14;
  return clamp(s);
}

function scoreImpact(c: Ctx): number {
  if (c.bullets.length === 0) return 0;
  const starts = c.bullets.filter((b) => ACTION_VERBS.has(b.trim().split(/\s+/)[0].toLowerCase().replace(/[^a-z]/g, "")));
  const quantified = c.bullets.filter((b) => /\d/.test(b));
  const avgLen = c.bullets.reduce((n, b) => n + b.split(/\s+/).length, 0) / c.bullets.length;
  const verbPct = starts.length / c.bullets.length;
  const quantPct = quantified.length / c.bullets.length;
  let s = verbPct * 45 + Math.min(1, quantPct / 0.6) * 40;
  s += avgLen >= 10 && avgLen <= 30 ? 15 : avgLen < 8 ? 4 : 8;
  const weak = c.bullets.filter((b) => WEAK_PHRASES.some((w) => b.toLowerCase().includes(w))).length;
  s -= Math.min(25, weak * 8);
  return clamp(s);
}

function scoreExperience(c: Ctx): number {
  let s = 0;
  if (c.entries >= 3) s += 45;
  else if (c.entries === 2) s += 34;
  else if (c.entries === 1) s += 20;
  const perEntry = c.entries ? c.bullets.length / c.entries : 0;
  s += Math.min(20, perEntry * 7);
  if (c.datedEntries >= 2) s += 15;
  else if (c.datedEntries === 1) s += 8;
  if (c.years >= 5) s += 20;
  else if (c.years >= 2) s += 14;
  else if (c.years >= 1) s += 8;
  return clamp(s);
}

function scoreAts(c: Ctx): number {
  const words = normalize(c.text).split(/\s+/).filter(Boolean).length;
  let s = 60;
  if (words >= 350 && words <= 900) s += 25;
  else if (words >= 220 && words < 350) s += 12;
  else if (words > 900 && words <= 1200) s += 10;
  else if (words < 120) s -= 35;
  if (c.sections.includes("experience")) s += 8;
  if (c.contact.email) s += 7;
  if (c.suspicious?.length) s -= Math.min(30, c.suspicious.length * 10);
  return clamp(s);
}

function findingsFor(c: Ctx, dims: Dimension[], kwMissing: string[]): Finding[] {
  const f: Finding[] = [];
  const add = (severity: Severity, category: string, title: string, detail: string, fix: string) =>
    f.push({ id: `f${f.length + 1}`, severity, category, title, detail, fix });

  const words = normalize(c.text).split(/\s+/).filter(Boolean).length;

  if (!c.contact.email || !c.contact.phone)
    add(
      "high",
      "Contact",
      "Contact block is incomplete",
      `Email ${c.contact.email ? "found" : "missing"}, phone ${c.contact.phone ? "found" : "missing"}. Recruiters and parsers both rely on this block.`,
      "Put name, email, phone, city and LinkedIn on separate lines at the top, with no icons or text boxes."
    );
  if (!c.sections.includes("summary"))
    add(
      "medium",
      "Content",
      "No professional summary",
      "A 2–3 line summary at the top is the highest-leverage space on the page and is where most keyword matching happens.",
      "Write 2–3 lines naming your target role, years of experience, 2 core skills and one measurable win."
    );
  if (!c.sections.includes("skills"))
    add(
      "high",
      "ATS",
      "No skills section found",
      "ATS keyword filters score against an explicit skills section. Without one, relevant terms may never register.",
      "Add a 'Skills' section with 10–16 tools and competencies copied from the job posting's wording."
    );
  if (c.bullets.length < 6)
    add(
      "medium",
      "Content",
      "Too few achievement bullets",
      `Only ${c.bullets.length} bullet${c.bullets.length === 1 ? "" : "s"} detected. Recruiters scan for outcomes, not duties.`,
      "Aim for 3–5 bullets per role, each starting with an action verb and containing a number."
    );
  const quantPct = c.bullets.length ? c.bullets.filter((b) => /\d/.test(b)).length / c.bullets.length : 0;
  if (quantPct < 0.5)
    add(
      "high",
      "Impact",
      "Achievements are not quantified",
      `${Math.round(quantPct * 100)}% of bullets contain a number. Quantified impact is the strongest single predictor of interview rate.`,
      "Add scale or outcome to each bullet: %, $, users, hours saved, headcount, conversion rate."
    );
  const weak = c.bullets.filter((b) => WEAK_PHRASES.some((w) => b.toLowerCase().includes(w)));
  if (weak.length)
    add(
      "medium",
      "Wording",
      "Passive, duty-style phrasing",
      `${weak.length} bullet${weak.length === 1 ? "" : "s"} use phrases like "responsible for" or "helped with".`,
      "Lead with the verb: 'Responsible for reporting' → 'Built weekly revenue reporting used by 3 teams'."
    );
  const longBullets = c.bullets.filter((b) => b.split(/\s+/).length > 34);
  if (longBullets.length)
    add(
      "low",
      "Formatting",
      "Some bullets are too long",
      `${longBullets.length} bullet${longBullets.length === 1 ? "" : "s"} exceed 34 words, which hurts skimming and print layout.`,
      "Split into two bullets or cut filler — one idea per line, 12–26 words."
    );
  if (words > 1100)
    add(
      "low",
      "Length",
      "Resume is long",
      `${words} words. Most ATS screens and recruiter scans favour 400–900 words for a resume.`,
      "Move older roles to a one-line summary and keep detail for the last 10 years."
    );
  if (words < 260)
    add(
      "high",
      "Content",
      "Not enough content to rank",
      `${words} words detected. Keyword coverage and depth both score low at this length.`,
      "Add a summary, 3+ bullets per role and a skills section before exporting."
    );
  if (kwMissing.length)
    add(
      "high",
      "Keywords",
      "Missing job-description keywords",
      `Not found in your resume: ${kwMissing.slice(0, 8).join(", ")}.`,
      "Work the top 5 missing terms into your summary and most recent role, only where you genuinely have that experience."
    );
  if (c.suspicious?.length)
    add(
      "high",
      "ATS",
      "Layout will confuse the parser",
      c.suspicious.join("; ") + ".",
      "Rebuild in a single-column template so text reads top-to-bottom in one flow."
    );
  if (c.fileType === "pdf-scanned")
    add(
      "high",
      "ATS",
      "PDF contains no machine-readable text",
      "This looks like a scanned or image-only PDF, so most ATS platforms read it as blank.",
      "Export a text-based PDF or DOCX from the builder instead of scanning a printed copy."
    );

  const order: Record<Severity, number> = { high: 0, medium: 1, low: 2 };
  return f.sort((a, b) => order[a.severity] - order[b.severity]).slice(0, 9);
}

function gradeFor(score: number): Analysis["grade"] {
  if (score >= 85) return "Excellent";
  if (score >= 70) return "Strong";
  if (score >= 55) return "Fair";
  return "Needs work";
}

function finalize(c: Ctx, dims: Dimension[], kw: ReturnType<typeof matchKeywords> | null): Analysis {
  const total = dims.reduce((s, d) => s + d.score * d.weight, 0) / 100;
  const score = round(clamp(total));
  const stats = {
    words: normalize(c.text).split(/\s+/).filter(Boolean).length,
    bullets: c.bullets.length,
    quantifiedPct: c.bullets.length
      ? round((c.bullets.filter((b) => /\d/.test(b)).length / c.bullets.length) * 100)
      : 0,
    actionVerbPct: c.bullets.length
      ? round(
          (c.bullets.filter((b) => ACTION_VERBS.has(b.trim().split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, "") ?? ""))
            .length /
            c.bullets.length) *
            100
        )
      : 0,
    weakPhrases: [...new Set(c.bullets.flatMap((b) => WEAK_PHRASES.filter((w) => b.toLowerCase().includes(w))))],
    avgBulletWords: c.bullets.length
      ? round(c.bullets.reduce((n, b) => n + b.split(/\s+/).length, 0) / c.bullets.length)
      : 0,
    yearsExperience: c.years,
  };
  return {
    score,
    grade: gradeFor(score),
    dimensions: dims,
    findings: findingsFor(c, dims, kw?.missing ?? []),
    keywords: kw,
    stats,
    parse: {
      fileType: c.fileType,
      hasEmail: c.contact.email,
      hasPhone: c.contact.phone,
      hasLinkedin: c.contact.linkedin,
      sections: c.sections,
      suspiciousArtifacts: [],
    },
  };
}

export function analyzeResume(data: ResumeData): Analysis {
  const c = buildCtxFromResume(data, "builder");
  const kw = data.jobDescription && data.jobDescription.length > 60 ? matchKeywords(c.text, data.jobDescription) : null;
  const kwScore = kw
    ? clamp(kw.coverage * 1.15)
    : clamp(
        (c.skillsCount >= 14 ? 90 : c.skillsCount >= 10 ? 78 : c.skillsCount >= 6 ? 62 : c.skillsCount >= 3 ? 45 : 20) +
          Math.min(10, c.skillGroups * 4)
      );
  const dims: Dimension[] = [
    { key: "structure", label: "Structure & contact", score: scoreStructure(c), weight: 18, hint: "Parsers need standard sections in a predictable order." },
    { key: "impact", label: "Impact & wording", score: scoreImpact(c), weight: 26, hint: "Action verbs plus numbers beat duty lists." },
    { key: "keywords", label: kw ? "Job keyword match" : "Skills & keywords", score: kwScore, weight: 20, hint: kw ? `${kw.matched.length}/${kw.all.length} target keywords present.` : "Breadth and grouping of hard skills." },
    { key: "experience", label: "Experience depth", score: scoreExperience(c), weight: 16, hint: "Recent, dated and detailed roles." },
    { key: "ats", label: "ATS readability", score: scoreAts(c), weight: 20, hint: "Length, single-flow text, no layout traps." },
  ];
  const out = finalize(c, dims, kw);
  return out;
}

export function analyzeText(raw: string, fileType: string, jd = ""): Analysis {
  const c = buildCtxFromText(raw, fileType, jd);
  const kw = jd && jd.length > 60 ? matchKeywords(c.text, jd) : null;
  const dims: Dimension[] = [
    { key: "structure", label: "Structure & contact", score: scoreStructure(c), weight: 18, hint: "Standard headings and a complete contact block." },
    { key: "impact", label: "Impact & wording", score: scoreImpact(c), weight: 26, hint: "Action verbs plus numbers beat duty lists." },
    { key: "keywords", label: kw ? "Job keyword match" : "Skills & keywords", score: kw ? clamp(kw.coverage * 1.15) : clamp(30 + c.skillsCount * 5), weight: 20, hint: kw ? `${kw.matched.length}/${kw.all.length} target keywords present.` : "Recognisable hard skills in the text." },
    { key: "experience", label: "Experience depth", score: scoreExperience(c), weight: 16, hint: "Dated roles with several bullets each." },
    { key: "ats", label: "ATS readability", score: scoreAts(c), weight: 20, hint: "Single-flow text, sane length, no table artefacts." },
  ];
  const analysis = finalize(c, dims, kw);
  analysis.parse.suspiciousArtifacts = c.suspicious ?? [];
  return analysis;
}

/** Convenience for UI: short label for the role cluster used by AI helpers. */
export function roleCluster(role: string) {
  return clusterForRole(role);
}

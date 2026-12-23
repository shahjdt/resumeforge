import type { CoverData, DocData, ResumeData } from "./types";

/** Neutral, renderer-agnostic layout model shared by PDF and DOCX export. */
export type Block =
  | { kind: "header"; name: string; headline: string; contacts: string[] }
  | { kind: "section"; title: string }
  | { kind: "role"; role: string; org: string; meta: string }
  | { kind: "para"; text: string; italic?: boolean }
  | { kind: "bullets"; items: string[] }
  | { kind: "kv"; label: string; value: string }
  | { kind: "spacer"; size: number };

const fmtMonth = (v: string) => {
  if (!v) return "";
  const m = v.match(/^(\d{4})-(\d{1,2})$/);
  if (!m) return v;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, 1);
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
};

export function dateRange(start: string, end: string, current: boolean): string {
  const s = fmtMonth(start);
  const e = current ? "Present" : fmtMonth(end);
  if (!s && !e) return "";
  if (!s) return e;
  if (!e) return s;
  return `${s} – ${e}`;
}

export function longDate(v: string): string {
  if (!v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export function resumeBlocks(d: ResumeData): Block[] {
  const contacts = [d.location, d.phone, d.email, d.linkedin, d.website].filter(Boolean);
  const blocks: Block[] = [
    { kind: "header", name: d.fullName || "Your name", headline: d.headline, contacts },
  ];

  if (d.summary.trim()) {
    blocks.push({ kind: "section", title: "Professional Summary" });
    blocks.push({ kind: "para", text: d.summary.trim() });
  }

  const exp = d.experience.filter((e) => e.company || e.role);
  if (exp.length) {
    blocks.push({ kind: "section", title: "Professional Experience" });
    for (const e of exp) {
      const meta = [e.location, dateRange(e.start, e.end, e.current)].filter(Boolean).join("  |  ");
      blocks.push({ kind: "role", role: e.role || "Role", org: e.company, meta });
      const bullets = e.bullets.map((b) => b.trim()).filter(Boolean);
      if (bullets.length) blocks.push({ kind: "bullets", items: bullets });
    }
  }

  const proj = d.projects.filter((p) => p.name);
  if (proj.length) {
    blocks.push({ kind: "section", title: "Projects" });
    for (const p of proj) {
      const meta = [p.tech, p.link].filter(Boolean).join("  |  ");
      blocks.push({ kind: "role", role: p.name, org: "", meta });
      if (p.description.trim()) blocks.push({ kind: "para", text: p.description.trim() });
    }
  }

  const edu = d.education.filter((e) => e.school || e.degree);
  if (edu.length) {
    blocks.push({ kind: "section", title: "Education" });
    for (const e of edu) {
      const degree = [e.degree, e.field].filter(Boolean).join(", ");
      blocks.push({
        kind: "role",
        role: degree || e.school,
        org: degree ? e.school : "",
        meta: dateRange(e.start, e.end, false),
      });
      if (e.details.trim()) blocks.push({ kind: "para", text: e.details.trim() });
    }
  }

  const skills = d.skills.filter((g) => g.items.filter(Boolean).length);
  if (skills.length) {
    blocks.push({ kind: "section", title: "Skills" });
    for (const g of skills) {
      blocks.push({ kind: "kv", label: g.group || "Skills", value: g.items.filter(Boolean).join(", ") });
    }
  }

  const certs = d.certifications.filter((c) => c.name);
  if (certs.length) {
    blocks.push({ kind: "section", title: "Certifications" });
    for (const c of certs) {
      blocks.push({
        kind: "kv",
        label: c.year || "",
        value: [c.name, c.issuer].filter(Boolean).join(" — "),
      });
    }
  }

  const langs = d.languages.filter((l) => l.name);
  if (langs.length) {
    blocks.push({ kind: "section", title: "Languages" });
    blocks.push({
      kind: "kv",
      label: "Languages",
      value: langs.map((l) => `${l.name}${l.level ? ` (${l.level})` : ""}`).join(", "),
    });
  }

  return blocks;
}

export function coverBlocks(d: CoverData): Block[] {
  const contacts = [d.location, d.phone, d.email].filter(Boolean);
  const blocks: Block[] = [
    { kind: "header", name: d.fullName || "Your name", headline: "", contacts },
    { kind: "spacer", size: 10 },
    { kind: "para", text: longDate(d.date) },
    { kind: "spacer", size: 6 },
    { kind: "para", text: [d.hiringManager || "Hiring Manager", d.company].filter(Boolean).join("\n") },
    { kind: "spacer", size: 12 },
    { kind: "para", text: `Dear ${d.hiringManager?.trim() || "Hiring Manager"},` },
    ...d.paragraphs.filter((p) => p.trim()).map((p): Block => ({ kind: "para", text: p.trim() })),
    { kind: "spacer", size: 8 },
    { kind: "para", text: d.closing || "Sincerely," },
    { kind: "para", text: d.signature || d.fullName },
  ];
  return blocks;
}

export function blocksFor(data: DocData): Block[] {
  return data.kind === "cover" ? coverBlocks(data) : resumeBlocks(data);
}

export function plainText(data: DocData): string {
  const out: string[] = [];
  for (const b of blocksFor(data)) {
    if (b.kind === "header") out.push(b.name, b.headline, b.contacts.join(" | "));
    else if (b.kind === "section") out.push("", b.title.toUpperCase());
    else if (b.kind === "role") out.push([b.role, b.org, b.meta].filter(Boolean).join(" — "));
    else if (b.kind === "para") out.push(b.text);
    else if (b.kind === "bullets") out.push(...b.items.map((i) => `• ${i}`));
    else if (b.kind === "kv") out.push(`${b.label}: ${b.value}`);
  }
  return out.filter((l) => l !== undefined).join("\n");
}

export function safeFileName(name: string, ext: string): string {
  const base = (name || "resume")
    .replace(/[^\w\s.-]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 60);
  return `${base || "resume"}.${ext}`;
}

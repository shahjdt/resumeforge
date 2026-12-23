import type { CoverData, DocData, DocType, ResumeData } from "./types";
import { emptyCover, emptyResume, rid } from "./defaults";

const s = (v: unknown, max = 400): string => (typeof v === "string" ? v.slice(0, max) : "");
const arr = (v: unknown, max: number): unknown[] => (Array.isArray(v) ? v.slice(0, max) : []);

export function coerceResume(raw: Record<string, unknown>): ResumeData {
  const base = emptyResume();
  return {
    kind: "resume",
    fullName: s(raw.fullName, 120),
    headline: s(raw.headline, 160),
    email: s(raw.email, 160),
    phone: s(raw.phone, 60),
    location: s(raw.location, 120),
    website: s(raw.website, 200),
    linkedin: s(raw.linkedin, 200),
    summary: s(raw.summary, 2000),
    experience: arr(raw.experience, 20).map((e) => {
      const x = (e ?? {}) as Record<string, unknown>;
      return {
        id: s(x.id, 40) || rid(),
        company: s(x.company, 160),
        role: s(x.role, 160),
        location: s(x.location, 120),
        start: s(x.start, 20),
        end: s(x.end, 20),
        current: Boolean(x.current),
        bullets: arr(x.bullets, 15).map((b) => s(b, 800)).filter((b) => b.trim().length > 0),
      };
    }),
    education: arr(raw.education, 10).map((e) => {
      const x = (e ?? {}) as Record<string, unknown>;
      return {
        id: s(x.id, 40) || rid(),
        school: s(x.school, 160),
        degree: s(x.degree, 160),
        field: s(x.field, 160),
        location: s(x.location, 120),
        start: s(x.start, 20),
        end: s(x.end, 20),
        details: s(x.details, 400),
      };
    }),
    skills: arr(raw.skills, 12).map((g) => {
      const x = (g ?? {}) as Record<string, unknown>;
      return {
        id: s(x.id, 40) || rid(),
        group: s(x.group, 60) || "Skills",
        items: arr(x.items, 40).map((i) => s(i, 60)).filter(Boolean),
      };
    }),
    projects: arr(raw.projects, 10).map((p) => {
      const x = (p ?? {}) as Record<string, unknown>;
      return {
        id: s(x.id, 40) || rid(),
        name: s(x.name, 160),
        description: s(x.description, 800),
        tech: s(x.tech, 200),
        link: s(x.link, 300),
      };
    }),
    certifications: arr(raw.certifications, 15).map((c) => {
      const x = (c ?? {}) as Record<string, unknown>;
      return {
        id: s(x.id, 40) || rid(),
        name: s(x.name, 200),
        issuer: s(x.issuer, 160),
        year: s(x.year, 12),
      };
    }),
    languages: arr(raw.languages, 10).map((l) => {
      const x = (l ?? {}) as Record<string, unknown>;
      return {
        id: s(x.id, 40) || rid(),
        name: s(x.name, 80),
        level: s(x.level, 60),
      };
    }),
    targetRole: s(raw.targetRole, 160) || base.targetRole,
    jobDescription: s(raw.jobDescription, 12000),
  };
}

export function coerceCover(raw: Record<string, unknown>): CoverData {
  const base = emptyCover();
  return {
    kind: "cover",
    fullName: s(raw.fullName, 120),
    email: s(raw.email, 160),
    phone: s(raw.phone, 60),
    location: s(raw.location, 120),
    role: s(raw.role, 160),
    company: s(raw.company, 160),
    hiringManager: s(raw.hiringManager, 120),
    date: s(raw.date, 20) || base.date,
    tone: s(raw.tone, 30) || "professional",
    paragraphs: arr(raw.paragraphs, 10).map((p) => s(p, 3000)),
    closing: s(raw.closing, 60) || "Sincerely,",
    signature: s(raw.signature, 120),
    jobDescription: s(raw.jobDescription, 12000),
  };
}

export function coerceDocData(type: DocType, raw: unknown): DocData | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (type === "cover") return coerceCover(obj);
  return coerceResume(obj);
}

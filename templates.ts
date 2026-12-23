import type { DocType } from "./types";

export interface TemplateMeta {
  id: string;
  name: string;
  types: DocType[];
  description: string;
  layout: "single" | "sidebar";
  font: "sans" | "serif";
  ats: number;
  tags: string[];
  accent: string;
  premium?: boolean;
}

export const TEMPLATES: TemplateMeta[] = [
  {
    id: "apex",
    name: "Apex",
    types: ["resume", "cv"],
    description: "Single column, clean hierarchy, parses perfectly in every ATS.",
    layout: "single",
    font: "sans",
    ats: 100,
    tags: ["Most popular", "ATS 100%"],
    accent: "#0f766e",
  },
  {
    id: "meridian",
    name: "Meridian",
    types: ["resume", "cv"],
    description: "Quiet two-column layout with a skills rail for dense profiles.",
    layout: "sidebar",
    font: "sans",
    ats: 92,
    tags: ["Modern", "Two column"],
    accent: "#1e3a8a",
  },
  {
    id: "nova",
    name: "Nova",
    types: ["resume"],
    description: "Accent rule and tight typography for product and design roles.",
    layout: "single",
    font: "sans",
    ats: 98,
    tags: ["Design-friendly"],
    accent: "#7c3aed",
  },
  {
    id: "atlas",
    name: "Atlas",
    types: ["resume"],
    description: "Classic serif resume for finance, law and consulting.",
    layout: "single",
    font: "serif",
    ats: 100,
    tags: ["Classic", "Serif"],
    accent: "#111827",
  },
  {
    id: "scholar",
    name: "Scholar",
    types: ["cv"],
    description: "Academic CV with publications-ready spacing and full detail.",
    layout: "single",
    font: "serif",
    ats: 100,
    tags: ["Academic"],
    accent: "#0f172a",
  },
  {
    id: "executive",
    name: "Executive",
    types: ["cv"],
    description: "Senior-level CV with a leadership summary rail.",
    layout: "sidebar",
    font: "sans",
    ats: 94,
    tags: ["Leadership"],
    accent: "#065f46",
  },
  {
    id: "classic",
    name: "Classic",
    types: ["cover"],
    description: "Standard business letter block, one page.",
    layout: "single",
    font: "serif",
    ats: 100,
    tags: ["Standard"],
    accent: "#111827",
  },
  {
    id: "modern",
    name: "Modern",
    types: ["cover"],
    description: "Left-aligned letterhead with a subtle accent line.",
    layout: "single",
    font: "sans",
    ats: 100,
    tags: ["Contemporary"],
    accent: "#0f766e",
  },
];

export function templatesFor(type: DocType): TemplateMeta[] {
  return TEMPLATES.filter((t) => t.types.includes(type));
}

export function getTemplate(id: string): TemplateMeta {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}

export function isTemplateValidFor(id: string, type: DocType): boolean {
  const t = TEMPLATES.find((x) => x.id === id);
  return !!t && t.types.includes(type);
}

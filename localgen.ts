import type { ResumeData } from "./types";
import { ACTION_VERBS, suggestSkills } from "./keywords";

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const strip = (s: string) => clean(s).replace(/^[-•*\u2022]\s*/, "").replace(/[.;]+$/, "");
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const lower = (s: string) => (s ? s[0].toLowerCase() + s.slice(1) : s);

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}
const pick = <T,>(arr: T[], seed: string): T => arr[hash(seed) % arr.length];

export function yearsOfExperience(exp: { start: string; end: string; current: boolean }[]): number {
  let min = Infinity;
  let max = -Infinity;
  for (const e of exp) {
    const s = Number((e.start || "").match(/(19|20)\d{2}/)?.[0]);
    const en = e.current ? new Date().getFullYear() : Number((e.end || "").match(/(19|20)\d{2}/)?.[0]);
    if (Number.isFinite(s) && s > 1950) min = Math.min(min, s);
    if (Number.isFinite(en) && en > 1950) max = Math.max(max, en);
  }
  if (!Number.isFinite(min)) return 0;
  if (!Number.isFinite(max)) max = new Date().getFullYear();
  return Math.max(0, max - min);
}

const METRIC_RE = /\d/;

function bestAchievement(d: ResumeData, skip = 0): string | null {
  const bullets = d.experience
    .flatMap((e) => e.bullets)
    .map(strip)
    .filter((b) => b.length > 25 && METRIC_RE.test(b));
  const sorted = bullets.sort((a, b) => b.length - a.length);
  return sorted[skip] ?? sorted[0] ?? null;
}

function topSkills(d: ResumeData, n = 4): string[] {
  return d.skills
    .flatMap((g) => g.items)
    .map((s) => clean(s))
    .filter(Boolean)
    .slice(0, n);
}

/** Composes a professional summary from real profile data. */
export function localSummary(d: ResumeData): string {
  const role = clean(d.targetRole || d.headline || d.experience[0]?.role || "Professional");
  const years = yearsOfExperience(d.experience);
  const skills = topSkills(d, 4);
  const achievement = bestAchievement(d);
  const industry = d.experience[0]?.company ? "" : "";
  const yearsPhrase = years >= 10 ? `${years}+ years` : years >= 2 ? `${years} years` : years === 1 ? "1 year" : "hands-on";

  const openers = [
    `${role} with ${yearsPhrase} of experience${industry}.`,
    `${cap(role)} with ${yearsPhrase} building and shipping work that moves business metrics.`,
    `${role} with ${yearsPhrase} across product, customer and cross-functional teams.`,
    `${cap(role)} with ${yearsPhrase} of hands-on delivery experience.`,
  ];
  const opener = pick(openers, role + years);

  const acheSentence = achievement
    ? ` Recent impact: ${lower(strip(achievement))}.`
    : " Known for turning ambiguous problems into shipped work with clear measures of success.";

  const skillSentence = skills.length
    ? ` Core strengths include ${skills.slice(0, -1).join(", ")}${skills.length > 1 ? " and " : ""}${skills.slice(-1)}.`
    : "";

  const closers = [
    " Comfortable owning work end-to-end and communicating decisions to non-technical stakeholders.",
    " Works best where research, data and craft all count toward the same outcome.",
    " Looking for a role where scope grows with the business.",
    "",
  ];
  const closer = pick(closers, role + "close");

  return clean(`${opener}${acheSentence}${skillSentence}${closer}`);
}

const VERB_MAP: [RegExp, string][] = [
  [/^(responsible for|in charge of|tasked with|duties included)\s+/i, ""],
  [/^(helped|assisted|supported)\s+(with\s+)?/i, "Partnered on "],
  [/^(worked on|worked with)\s+/i, "Delivered "],
  [/^(participated in|was involved in)\s+/i, "Contributed to "],
  [/^(managed|led)\s+/i, "Led "],
];

const VERB_BY_CONTENT: [RegExp, string][] = [
  [/revenue|sales|arr|pipeline|quota/i, "Drove"],
  [/cost|spend|budget|expense/i, "Reduced"],
  [/launch|campaign|program|initiative/i, "Launched"],
  [/team|people|hire|mentor|manage/i, "Led"],
  [/process|workflow|operation|efficien/i, "Streamlined"],
  [/data|report|dashboard|analysis|analytics/i, "Built"],
  [/design|ux|ui|prototype/i, "Designed"],
  [/api|service|system|platform|code|feature/i, "Built"],
  [/customer|client|account|stakeholder/i, "Partnered with"],
  [/compliance|risk|audit|policy/i, "Strengthened"],
  [/training|onboarding|enablement/i, "Created"],
];

const TIGHTEN: [RegExp, string][] = [
  [/\butiliz(e|ed|ing)\b/gi, "use"],
  [/\bin order to\b/gi, "to"],
  [/\ba variety of\b/gi, "multiple"],
  [/\bvery\s+/gi, ""],
  [/\bsuccessfully\s+/gi, ""],
  [/\bvarious\b/gi, "multiple"],
  [/\bon a daily basis\b/gi, "daily"],
  [/\bteam player\b/gi, "collaborative operator"],
  [/\bresponsible for\b/gi, "owned"],
];

export function localBulletRewrite(
  text: string,
  role = ""
): { after: string; explanation: string; suggestedMetric: string | null } {
  let out = strip(text);
  if (!out) return { after: "", explanation: "Nothing to rewrite yet.", suggestedMetric: null };
  const notes: string[] = [];

  for (const [re, rep] of VERB_MAP) {
    if (re.test(out)) {
      out = out.replace(re, rep);
      notes.push("removed duty-style opener");
      break;
    }
  }
  for (const [re, rep] of TIGHTEN) out = out.replace(re, rep);
  out = clean(out);

  const first = out.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, "") ?? "";
  if (!ACTION_VERBS.has(first)) {
    const verb = VERB_BY_CONTENT.find(([re]) => re.test(out))?.[1] ?? "Delivered";
    out = `${verb} ${lower(out)}`;
    notes.push("led with a strong action verb");
  }

  const hasMetric = METRIC_RE.test(out);
  if (!hasMetric) {
    notes.push("still needs a number");
  }
  const words = out.split(/\s+/).length;
  if (words > 30) {
    notes.push("trimmed for scanning");
    out = out.split(/\s+/).slice(0, 28).join(" ").replace(/[,;:]$/, "");
  }

  const suggestedMetric = hasMetric
    ? null
    : pick(
        [
          `add scale — e.g. "${role ? role.toLowerCase() : "program"} used by 12 teams"`,
          "add an outcome — e.g. saved 6 hours per week",
          "add a rate — e.g. lifted conversion 14%",
          "add a size — e.g. $1.2M budget, 8 people",
        ],
        out
      );

  return {
    after: cap(out),
    explanation: notes.length ? cap(notes.join(", ")) + "." : "Tightened wording and kept the original meaning.",
    suggestedMetric,
  };
}

export function localSkillSuggestions(
  role: string,
  existing: string[],
  jd: string
): { group: string; items: string[] }[] {
  const items = suggestSkills(role, jd, existing, 14);
  const half = Math.ceil(items.length / 2);
  const groups = [
    { group: "Core skills", items: items.slice(0, half) },
    { group: "Tools & platforms", items: items.slice(half) },
  ].filter((g) => g.items.length > 0);
  return groups;
}

export interface CoverInput {
  fullName: string;
  role: string;
  company: string;
  hiringManager?: string;
  resume: ResumeData;
  jd: string;
  tone?: string;
  keywords?: string[];
}

export function localCoverLetter(input: CoverInput): { greeting: string; paragraphs: string[]; closing: string } {
  const { role, company, resume, jd } = input;
  const name = input.fullName || resume.fullName || "Your name";
  const years = yearsOfExperience(resume.experience);
  const skills = topSkills(resume, 3);
  const a1 = bestAchievement(resume, 0);
  const a2 = bestAchievement(resume, 1);
  const kws = (input.keywords ?? []).slice(0, 4);
  const tone = (input.tone || "professional").toLowerCase();
  const targetRole = role || resume.targetRole || "this role";
  const targetCompany = company || "your team";

  const openings: Record<string, string[]> = {
    professional: [
      `I'm writing to apply for the ${targetRole} position at ${targetCompany}. ${years >= 2 ? `With ${years} years of experience` : "With hands-on experience"} in ${skills[0] ?? "this field"}, I'd bring a track record of work that is measured, not just delivered.`,
      `I'd like to apply for the ${targetRole} role at ${targetCompany}. My background combines ${skills.slice(0, 2).join(" and ") || "execution"} with a habit of tying every project to a number the business cares about.`,
    ],
    warm: [
      `I was glad to see the ${targetRole} opening at ${targetCompany} — it lines up almost exactly with the work I've spent the last ${years || "few"} years getting good at.`,
      `The ${targetRole} role at ${targetCompany} caught my attention because it sits right where I've done my best work.`,
    ],
    direct: [
      `I'm applying for the ${targetRole} role at ${targetCompany}. Short version: ${years ? `${years} years` : "hands-on experience"} in ${skills[0] ?? "the field"}, and ${a1 ? "results like this one" : "a delivery record"} to show for it.`,
    ],
    confident: [
      `I want the ${targetRole} role at ${targetCompany}. Here's why I'd be useful on day one: ${years ? `${years} years` : "deep experience"} in ${skills[0] ?? "the domain"}, and a habit of shipping work that shows up in the numbers.`,
    ],
  };
  const opening = pick(openings[tone] ?? openings.professional, name + targetCompany);

  const evidence = a1
    ? `At ${resume.experience[0]?.company || "my current company"} I ${lower(strip(a1))}.${a2 ? ` Earlier, I ${lower(strip(a2))}.` : ""}`
    : `In my most recent role I owned ${skills.slice(0, 3).join(", ") || "core delivery"} end to end, from scoping through launch.`;

  const jdLine = kws.length
    ? ` Your posting calls out ${kws.slice(0, -1).join(", ")}${kws.length > 1 ? ` and ${kws.slice(-1)}` : ""} — that's the work I've been doing, and it's the work I want more of.`
    : "";

  const why = `What draws me to ${targetCompany} specifically is the scope of the problem. I'd rather spend my time on work like this than on something adjacent to it, and I'd want to understand your first-90-days priorities before proposing anything.${jdLine}`;

  const close =
    tone === "confident"
      ? `I'd welcome 30 minutes to walk through how I'd approach the role. I can share a short plan for the first quarter if that's useful.`
      : `I'd welcome the chance to talk through how I could contribute. Thank you for your time and consideration.`;

  return {
    greeting: `Dear ${input.hiringManager?.trim() || "Hiring Manager"},`,
    paragraphs: [opening, `${evidence}${jdLine ? "" : ""}`.trim(), why, close],
    closing: tone === "warm" ? "Warm regards," : "Sincerely,",
  };
}

export function localStrengthsWeaknesses(d: ResumeData) {
  const bullets = d.experience.flatMap((e) => e.bullets).filter((b) => b.trim());
  const quantified = bullets.filter((b) => /\d/.test(b)).length;
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  if (d.summary.length > 120) strengths.push("Summary is substantive and role-targeted");
  else weaknesses.push("Summary is thin — aim for 2–3 lines naming role, years and one measurable win");
  if (bullets.length >= 6) strengths.push(`${bullets.length} achievement bullets across ${d.experience.filter((e) => e.company).length} roles`);
  else weaknesses.push("Not enough bullets to show scope — 3–5 per role is the target");
  if (quantified >= 3) strengths.push(`${quantified} bullets carry a hard number`);
  else weaknesses.push("Most bullets lack a number, so impact is hard to verify");
  if (d.skills.reduce((n, g) => n + g.items.length, 0) >= 10) strengths.push("Skills section covers a useful breadth of tools");
  else weaknesses.push("Skills section is short — mirror the job posting's vocabulary");
  if (d.education.some((e) => e.school)) strengths.push("Education section present and parsable");
  if (!d.linkedin) weaknesses.push("No LinkedIn URL — recruiters check it before calling");
  return { strengths: strengths.slice(0, 5), weaknesses: weaknesses.slice(0, 5) };
}

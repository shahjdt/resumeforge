import { AI } from "./config";
import { analyzeResume } from "./analyze";
import { matchKeywords } from "./keywords";
import {
  localBulletRewrite,
  localCoverLetter,
  localSkillSuggestions,
  localStrengthsWeaknesses,
  localSummary,
  yearsOfExperience,
  type CoverInput,
} from "./localgen";
import type { ResumeData } from "./types";

export type Engine = "llm" | "local";

export interface AiMeta {
  engine: Engine;
  model: string;
  note?: string;
}

const SYSTEM =
  "You are a senior resume writer and ATS specialist who has placed candidates at top companies. " +
  "You write concrete, quantified, non-generic copy. Never invent employers, degrees or metrics the candidate " +
  "did not provide; when a number would help, describe the kind of number rather than fabricating one. " +
  "Reply with strict JSON only — no markdown fences, no prose outside the JSON object.";

async function llmJson<T>(user: string): Promise<T | null> {
  if (!AI.enabled) return null;
  try {
    const res = await fetch(`${AI.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${AI.apiKey}`,
      },
      body: JSON.stringify({
        model: AI.model,
        temperature: 0.7,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: user },
        ],
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content;
    if (!content) return null;
    const cleaned = content.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}

function meta(engine: Engine, note?: string): AiMeta {
  return {
    engine,
    model: engine === "llm" ? AI.model : "built-in engine",
    ...(note ? { note } : {}),
  };
}

function profileBlock(d: ResumeData): string {
  const bullets = d.experience.flatMap((e) => e.bullets).filter(Boolean);
  return [
    `Target role: ${d.targetRole || d.headline || d.experience[0]?.role || "unknown"}`,
    `Current headline: ${d.headline}`,
    `Years of experience: ${yearsOfExperience(d.experience)}`,
    `Skills: ${d.skills.flatMap((g) => g.items).join(", ")}`,
    `Recent roles: ${d.experience
      .filter((e) => e.company || e.role)
      .slice(0, 3)
      .map((e) => `${e.role} at ${e.company} (${e.start}–${e.current ? "present" : e.end})`)
      .join("; ")}`,
    `Existing summary: ${d.summary || "(none)"}`,
    `Bullets: ${bullets.slice(0, 12).map((b) => `- ${b}`).join("\n")}`,
  ].join("\n");
}

/* ------------------------------ summary ------------------------------ */

export async function aiSummary(
  resume: ResumeData
): Promise<AiMeta & { summary: string; alternatives: string[] }> {
  const llm = await llmJson<{ summary: string; alternatives: string[] }>(
    `Write a resume professional summary.\n\n${profileBlock(resume)}\n\n` +
      `Return {"summary": string, "alternatives": [string, string]}. ` +
      `Each 2–3 sentences, 45–70 words, no first person pronouns, no clichés like "results-driven" or "passionate". ` +
      `Name the target role, years of experience, two or three core skills and one measurable achievement if present.`
  );
  if (llm?.summary) {
    return { ...meta("llm"), summary: llm.summary.trim(), alternatives: (llm.alternatives ?? []).slice(0, 2) };
  }
  const summary = localSummary(resume);
  const sentences = summary.split(/(?<=\.)\s+/).filter(Boolean);
  const condensed = sentences.slice(0, 2).join(" ");
  const skills = resume.skills.flatMap((g) => g.items).slice(0, 3).join(", ");
  return {
    ...meta("local", AI.enabled ? "AI provider unavailable — built-in engine used" : undefined),
    summary,
    alternatives: [condensed, skills ? `Core strengths: ${skills}. ${sentences.slice(1).join(" ")}` : condensed].filter(
      (s) => s && s !== summary
    ),
  };
}

/* ------------------------------ bullet ------------------------------ */

export async function aiBullet(
  text: string,
  role: string,
  company: string
): Promise<AiMeta & { after: string; explanation: string; suggestedMetric: string | null }> {
  const llm = await llmJson<{ rewrite: string; explanation: string; suggested_metric: string }>(
    `Rewrite one resume bullet so it passes ATS filters and reads like impact.\n` +
      `Role: ${role || "unknown"} at ${company || "unknown"}. Bullet: "${text}"\n` +
      `Return {"rewrite": string, "explanation": string, "suggested_metric": string}. ` +
      `Start with a strong past-tense action verb, keep it under 28 words, keep every fact the candidate gave, ` +
      `do not invent numbers. If there is no number, suggest in suggested_metric the kind of number they should add (short phrase).`
  );
  if (llm?.rewrite) {
    return {
      ...meta("llm"),
      after: llm.rewrite.trim(),
      explanation: llm.explanation?.trim() || "Rewritten for clarity and impact.",
      suggestedMetric: llm.suggested_metric?.trim() || null,
    };
  }
  const local = localBulletRewrite(text, role);
  return { ...meta("local", AI.enabled ? "AI provider unavailable — built-in engine used" : undefined), ...local };
}

/* ------------------------------ skills ------------------------------ */

export async function aiSkills(
  role: string,
  existing: string[],
  jd: string
): Promise<AiMeta & { groups: { group: string; items: string[] }[] }> {
  const llm = await llmJson<{ groups: { group: string; items: string[] }[] }>(
    `Suggest resume skills for the role "${role}". Already listed: ${existing.join(", ") || "(none)"}.` +
      (jd ? `\nJob description:\n${jd.slice(0, 3000)}` : "") +
      `\nReturn {"groups":[{"group":string,"items":[string]}]} with 2 groups and 6–9 short, specific, hard skills each. ` +
      `Only include skills a hiring manager would search for. No soft-skill filler.`
  );
  if (Array.isArray(llm?.groups) && llm.groups.length) {
    return { ...meta("llm"), groups: llm.groups.slice(0, 3) };
  }
  return {
    ...meta("local", AI.enabled ? "AI provider unavailable — built-in engine used" : undefined),
    groups: localSkillSuggestions(role, existing, jd),
  };
}

/* --------------------------- cover letter --------------------------- */

export async function aiCover(
  input: CoverInput
): Promise<AiMeta & { greeting: string; paragraphs: string[]; closing: string }> {
  const keywords = matchKeywords(
    input.resume.experience.flatMap((e) => e.bullets).join(" ") + " " + input.resume.summary,
    input.jd
  );
  const llm = await llmJson<{ greeting: string; paragraphs: string[]; closing: string }>(
    `Write a one-page cover letter.\n` +
      `Candidate: ${input.fullName || input.resume.fullName}\nTarget role: ${input.role}\nCompany: ${input.company}\n` +
      `Tone: ${input.tone || "professional"}\n\nCandidate profile:\n${profileBlock(input.resume)}\n\n` +
      (input.jd ? `Job description:\n${input.jd.slice(0, 4000)}\n\n` : "") +
      `Return {"greeting": string, "paragraphs": [string, string, string, string], "closing": string}. ` +
      `Four short paragraphs, 260–340 words total, specific to this company and role, no generic openers, ` +
      `reference at least two concrete achievements from the profile, and mirror the job description's language. ` +
      `Do not fabricate employers or metrics.`
  );
  if (Array.isArray(llm?.paragraphs) && llm.paragraphs.length >= 3) {
    return {
      ...meta("llm"),
      greeting: llm.greeting || "Dear Hiring Manager,",
      paragraphs: llm.paragraphs.slice(0, 6),
      closing: llm.closing || "Sincerely,",
    };
  }
  return {
    ...meta("local", AI.enabled ? "AI provider unavailable — built-in engine used" : undefined),
    ...localCoverLetter({ ...input, keywords: keywords.matched.slice(0, 4) }),
  };
}

/* ------------------------------ review ------------------------------ */

export interface ReviewResult extends AiMeta {
  score: number;
  percentile: number;
  strengths: string[];
  weaknesses: string[];
  rewrites: { before: string; after: string; why: string }[];
  summarySuggestion: string;
  nextSteps: string[];
}

export async function aiReview(resume: ResumeData): Promise<ReviewResult> {
  const analysis = analyzeResume(resume);
  const llm = await llmJson<{
    strengths: string[];
    weaknesses: string[];
    rewrites: { before: string; after: string; why: string }[];
    summary: string;
    next_steps: string[];
  }>(
    `Review this resume like a hiring manager screening for the target role. Analysis score: ${analysis.score}/100.\n\n` +
      `${profileBlock(resume)}\n\n` +
      `Return {"strengths":[3 strings],"weaknesses":[3–5 strings],"rewrites":[{"before","after","why"} max 3],"summary":string,"next_steps":[3 strings]}. ` +
      `Each weakness must say what is wrong and what to do instead. Rewrites must use only facts present in the bullets.`
  );
  const fallback = localStrengthsWeaknesses(resume);
  const bullets = resume.experience
    .flatMap((e) => e.bullets.map((b) => ({ b, role: e.role })))
    .filter((x) => x.b.trim());
  const weakest = bullets
    .filter((x) => !/\d/.test(x.b) || /responsible for|helped|worked on/i.test(x.b))
    .slice(0, 3);

  if (llm?.strengths) {
    return {
      ...meta("llm"),
      score: analysis.score,
      percentile: Math.max(5, Math.min(96, Math.round(analysis.score * 0.92))),
      strengths: llm.strengths.slice(0, 5),
      weaknesses: llm.weaknesses.slice(0, 6),
      rewrites: (llm.rewrites ?? []).slice(0, 3),
      summarySuggestion: llm.summary ?? resume.summary,
      nextSteps: (llm.next_steps ?? []).slice(0, 4),
    };
  }

  return {
    ...meta("local", AI.enabled ? "AI provider unavailable — built-in engine used" : undefined),
    score: analysis.score,
    percentile: Math.max(5, Math.min(96, Math.round(analysis.score * 0.92))),
    strengths: fallback.strengths,
    weaknesses: [...fallback.weaknesses, ...analysis.findings.slice(0, 3).map((f) => `${f.title}. ${f.fix}`)].slice(0, 6),
    rewrites: weakest.map((x) => {
      const r = localBulletRewrite(x.b, x.role);
      return { before: x.b, after: r.after, why: r.explanation };
    }),
    summarySuggestion: localSummary(resume),
    nextSteps: [
      "Add a number to every bullet in your most recent role.",
      "Paste the job description into the builder and re-run the keyword check.",
      "Cut anything older than 10 years down to one line.",
    ],
  };
}

/* ------------------------------ tailor ------------------------------ */

export async function aiTailor(
  resume: ResumeData,
  jd: string
): Promise<AiMeta & { summary: string; keywords: string[]; missing: string[]; bullets: { before: string; after: string }[] }> {
  const text = [resume.summary, ...resume.experience.flatMap((e) => e.bullets), ...resume.skills.flatMap((g) => g.items)].join(" ");
  const kw = matchKeywords(text, jd);
  const llm = await llmJson<{ summary: string; bullets: { before: string; after: string }[] }>(
    `Tailor this resume to the job description below. Keep every fact; only sharpen wording and emphasis.\n\n` +
      `Job description:\n${jd.slice(0, 4000)}\n\nProfile:\n${profileBlock(resume)}\n\n` +
      `Return {"summary": string, "bullets":[{"before":string,"after":string}]}. ` +
      `The summary must be 2–3 sentences that name the target role and use the job's own vocabulary where the candidate genuinely has it. ` +
      `Rewrite up to 4 bullets, only ones present in the profile.`
  );

  if (llm?.summary) {
    return {
      ...meta("llm"),
      summary: llm.summary.trim(),
      keywords: kw.matched,
      missing: kw.missing,
      bullets: (llm.bullets ?? []).slice(0, 4),
    };
  }
  const base = localSummary({ ...resume, jobDescription: jd });
  const focus = kw.matched.slice(0, 3);
  const summary = focus.length
    ? `${base.split(/(?<=\.)\s+/).slice(0, 2).join(" ")} Directly relevant to this role: ${focus.join(", ")}.`
    : base;
  const bullets = resume.experience
    .flatMap((e) => e.bullets.map((b) => ({ b, role: e.role })))
    .filter((x) => x.b.trim())
    .slice(0, 3)
    .map((x) => ({ before: x.b, after: localBulletRewrite(x.b, x.role).after }));
  return {
    ...meta("local", AI.enabled ? "AI provider unavailable — built-in engine used" : undefined),
    summary,
    keywords: kw.matched,
    missing: kw.missing,
    bullets,
  };
}

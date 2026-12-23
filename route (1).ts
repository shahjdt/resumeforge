import { NextResponse, type NextRequest } from "next/server";
import { clientIp, jsonError, rateLimit } from "@/lib/auth";
import { coerceCover, coerceResume } from "@/lib/validate";
import { aiBullet, aiCover, aiReview, aiSkills, aiSummary, aiTailor } from "@/lib/ai";
import type { CoverData, ResumeData } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

type Action = "summary" | "bullet" | "skills" | "cover" | "review" | "tailor";

export async function POST(req: NextRequest) {
  if (!rateLimit(`ai:${clientIp(req)}`, 40, 60_000)) {
    return jsonError("You're generating very fast — give it a few seconds.", 429);
  }
  let body: {
    action?: Action;
    data?: Record<string, unknown>;
    text?: string;
    role?: string;
    company?: string;
    tone?: string;
    hiringManager?: string;
    jd?: string;
  };
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }
  const action = body.action;
  if (!action) return jsonError("Missing action", 422);

  try {
    if (action === "summary") {
      const resume = coerceResume(body.data ?? {});
      const out = await aiSummary(resume);
      return NextResponse.json({ ok: true, ...out });
    }

    if (action === "bullet") {
      const text = (body.text ?? "").trim();
      if (text.length < 8) return jsonError("Write a little more before asking AI to rewrite it", 422);
      const out = await aiBullet(text, body.role ?? "", body.company ?? "");
      return NextResponse.json({ ok: true, ...out });
    }

    if (action === "skills") {
      const resume = coerceResume(body.data ?? {});
      const existing = resume.skills.flatMap((g) => g.items);
      const out = await aiSkills(
        body.role || resume.targetRole || resume.headline,
        existing,
        body.jd ?? resume.jobDescription
      );
      return NextResponse.json({ ok: true, ...out });
    }

    if (action === "review") {
      const resume = coerceResume(body.data ?? {});
      const out = await aiReview(resume);
      return NextResponse.json({ ok: true, ...out });
    }

    if (action === "tailor") {
      const resume = coerceResume(body.data ?? {});
      const jd = (body.jd ?? resume.jobDescription ?? "").trim();
      if (jd.length < 80) return jsonError("Paste a job description of at least a few sentences", 422);
      const out = await aiTailor(resume, jd);
      return NextResponse.json({ ok: true, ...out });
    }

    if (action === "cover") {
      const resume = coerceResume(body.data ?? {});
      const cover = coerceCover((body.data ?? {}) as Record<string, unknown>);
      const jd = (body.jd ?? cover.jobDescription ?? resume.jobDescription ?? "").trim();
      if (!cover.role && !cover.company) return jsonError("Add the role and company first", 422);
      const out = await aiCover({
        fullName: cover.fullName || resume.fullName,
        role: cover.role || resume.targetRole,
        company: cover.company,
        hiringManager: body.hiringManager ?? cover.hiringManager,
        tone: body.tone ?? cover.tone,
        jd,
        resume: resume.fullName ? resume : withFallback(resume, cover),
      });
      return NextResponse.json({ ok: true, ...out });
    }

    return jsonError("Unknown action", 422);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Generation failed";
    return jsonError(message, 500);
  }
}

function withFallback(resume: ResumeData, cover: CoverData): ResumeData {
  return {
    ...resume,
    fullName: resume.fullName || cover.fullName,
    email: resume.email || cover.email,
    phone: resume.phone || cover.phone,
    location: resume.location || cover.location,
    targetRole: resume.targetRole || cover.role,
    jobDescription: resume.jobDescription || cover.jobDescription,
  };
}

import { NextResponse, type NextRequest } from "next/server";
import { clientIp, jsonError, rateLimit } from "@/lib/auth";
import { analyzeResume, analyzeText } from "@/lib/analyze";
import { coerceResume } from "@/lib/validate";
import { matchKeywords } from "@/lib/keywords";
import { plainText } from "@/lib/layout";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!rateLimit(`match:${clientIp(req)}`, 40, 60_000)) return jsonError("Slow down a moment", 429);
  let body: { jd?: string; resumeText?: string; data?: Record<string, unknown> };
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }
  const jd = (body.jd ?? "").trim();
  if (jd.length < 80) return jsonError("Paste the full job description (at least a few sentences)", 422);

  let text = (body.resumeText ?? "").trim();
  let atsScore = 0;
  let source: "builder" | "text" = "text";

  if (body.data) {
    const resume = coerceResume({ ...body.data, jobDescription: jd });
    text = plainText(resume);
    const a = analyzeResume(resume);
    atsScore = a.score;
    source = "builder";
  } else if (text.length > 40) {
    const a = analyzeText(text, "txt", jd);
    atsScore = a.score;
  } else {
    return jsonError("Provide resume text or a builder document", 422);
  }

  const kw = matchKeywords(text, jd);
  const matchScore = Math.round(kw.coverage * 0.72 + atsScore * 0.28);
  const mustHave = kw.all.slice(0, 10);

  return NextResponse.json({
    ok: true,
    source,
    matchScore,
    atsScore,
    coverage: kw.coverage,
    matched: kw.matched,
    missing: kw.missing,
    mustHave,
    verdict:
      matchScore >= 80
        ? "Strong match — apply with confidence."
        : matchScore >= 62
          ? "Good match — close the keyword gaps below first."
          : matchScore >= 45
            ? "Partial match — tailor the summary and top role."
            : "Weak match — this posting asks for experience your resume doesn't show yet.",
  });
}

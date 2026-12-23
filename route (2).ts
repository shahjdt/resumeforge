import { NextResponse, type NextRequest } from "next/server";
import { clientIp, jsonError, rateLimit } from "@/lib/auth";
import { coerceResume } from "@/lib/validate";
import { analyzeResume } from "@/lib/analyze";
import { matchKeywords } from "@/lib/keywords";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!rateLimit(`analyze:${clientIp(req)}`, 120, 60_000)) return jsonError("Slow down a moment", 429);
  let body: { data?: Record<string, unknown>; jd?: string };
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }
  const resume = coerceResume(body.data ?? {});
  if (body.jd) resume.jobDescription = body.jd.slice(0, 12000);
  const analysis = analyzeResume(resume);
  return NextResponse.json({ ok: true, analysis });
}

export async function PUT(req: NextRequest) {
  // keyword preview without persisting anything (used while typing a job description)
  const body = (await req.json().catch(() => ({}))) as { text?: string; jd?: string };
  if (!body.text || !body.jd) return jsonError("text and jd are required", 422);
  return NextResponse.json({ ok: true, keywords: matchKeywords(body.text, body.jd) });
}

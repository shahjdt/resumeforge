import { NextResponse, type NextRequest } from "next/server";
import { clientIp, jsonError, rateLimit } from "@/lib/auth";
import { extractDocument } from "@/lib/extract";
import { analyzeText } from "@/lib/analyze";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED = [".pdf", ".docx", ".doc", ".txt"];

export async function POST(req: NextRequest) {
  if (!rateLimit(`ats:${clientIp(req)}`, 20, 60_000)) return jsonError("Too many uploads — try again shortly", 429);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return jsonError("Upload a file using multipart/form-data", 400);
  }
  const file = form.get("file");
  const jd = String(form.get("jd") ?? "").slice(0, 12000);
  if (!(file instanceof File)) return jsonError("No file received", 422);
  if (file.size === 0) return jsonError("The file is empty", 422);
  if (file.size > MAX_BYTES) return jsonError("Files up to 8 MB are supported", 413);

  const name = file.name.toLowerCase();
  if (!ALLOWED.some((ext) => name.endsWith(ext))) {
    return jsonError("Upload a PDF or DOCX file (Word .doc files should be re-saved as .docx)", 415);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  try {
    const extracted = await extractDocument(buffer, file.name);
    if (extracted.chars < 40) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "We couldn't read any text from this file. If it's a scan or an image-only export, save it as a text-based PDF or upload the DOCX instead.",
          code: "no_text",
        },
        { status: 422 }
      );
    }
    const analysis = analyzeText(extracted.text, extracted.fileType, jd);
    return NextResponse.json({
      ok: true,
      analysis,
      file: { name: file.name, size: file.size, type: extracted.fileType, pages: extracted.pages, chars: extracted.chars },
      excerpt: extracted.text.slice(0, 1600),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not parse this file";
    return jsonError(`We couldn't parse this file: ${message}`, 422);
  }
}

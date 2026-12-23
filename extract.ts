import path from "node:path";

export interface ExtractedDoc {
  text: string;
  fileType: "pdf" | "pdf-scanned" | "docx" | "txt";
  pages: number;
  chars: number;
}

function detect(buffer: Buffer, filename: string): "pdf" | "docx" | "txt" {
  if (buffer.subarray(0, 5).toString() === "%PDF-") return "pdf";
  if (buffer.subarray(0, 2).toString() === "PK") return "docx";
  const ext = path.extname(filename).toLowerCase();
  if (ext === ".pdf") return "pdf";
  if (ext === ".docx") return "docx";
  return "txt";
}

/** Group PDF text items into visual lines using their baseline Y coordinate. */
async function extractPdf(buffer: Buffer): Promise<{ text: string; pages: number }> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  // In Node there is no DOM worker: point pdf.js at the real worker module on
  // disk so it runs the "fake worker" in-process instead of trying to resolve
  // a bundled chunk path.
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    const workerPath = path.join(process.cwd(), "node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = workerPath;
  }
  const data = new Uint8Array(buffer);
  const pdf = await pdfjs.getDocument({
    data,
    useSystemFonts: true,
    isEvalSupported: false,
    disableFontFace: true,
  }).promise;
  const lines: string[] = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const rows = new Map<number, { x: number; s: string }[]>();
    for (const item of content.items) {
      const it = item as { str?: string; transform?: number[] };
      if (!it.str || !it.transform) continue;
      const y = Math.round(it.transform[5] / 2) * 2;
      const x = it.transform[4];
      const arr = rows.get(y) ?? [];
      arr.push({ x, s: it.str });
      rows.set(y, arr);
    }
    const ys = [...rows.keys()].sort((a, b) => b - a);
    for (const y of ys) {
      const row = rows.get(y)!.sort((a, b) => a.x - b.x);
      const text = row.map((r) => r.s).join(" ").replace(/\s+/g, " ").trim();
      if (text) lines.push(text);
    }
    lines.push("");
  }
  return { text: lines.join("\n").replace(/\n{3,}/g, "\n\n"), pages: pdf.numPages };
}

export async function extractDocument(buffer: Buffer, filename: string): Promise<ExtractedDoc> {
  const kind = detect(buffer, filename);
  if (kind === "pdf") {
    const { text, pages } = await extractPdf(buffer);
    const clean = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
    return {
      text: clean,
      fileType: clean.replace(/\s/g, "").length < 60 ? "pdf-scanned" : "pdf",
      pages,
      chars: clean.length,
    };
  }
  if (kind === "docx") {
    const mammoth = await import("mammoth");
    const res = await mammoth.extractRawText({ buffer });
    const text = res.value.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n");
    return { text, fileType: "docx", pages: 1, chars: text.length };
  }
  const text = buffer.toString("utf8").slice(0, 200_000);
  return { text, fileType: "txt", pages: 1, chars: text.length };
}

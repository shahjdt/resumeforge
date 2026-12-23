import PDFDocument from "pdfkit";
import { blocksFor } from "./layout";
import { getTemplate } from "./templates";
import type { Block } from "./layout";
import type { DocData } from "./types";

const PAGE = { width: 595.28, height: 841.89, margin: 46 };
const CONTENT_WIDTH = PAGE.width - PAGE.margin * 2;
const SIDEBAR_W = 138;
const GUTTER = 24;

const COLORS = {
  ink: "#14181D",
  body: "#2B3138",
  muted: "#6B7480",
  rule: "#D9D7D0",
};

interface Fonts {
  regular: string;
  bold: string;
  italic: string;
  display: string;
  displayBold: string;
}

function fontsFor(kind: "sans" | "serif"): Fonts {
  return kind === "serif"
    ? { regular: "Times-Roman", bold: "Times-Bold", italic: "Times-Italic", display: "Times-Bold", displayBold: "Times-Bold" }
    : { regular: "Helvetica", bold: "Helvetica-Bold", italic: "Helvetica-Oblique", display: "Helvetica-Bold", displayBold: "Helvetica-Bold" };
}

const SIDEBAR_SECTIONS = new Set(["SKILLS", "CERTIFICATIONS", "LANGUAGES"]);

export async function renderPdf(
  data: DocData,
  templateId: string,
  opts: { watermark?: boolean } = {}
): Promise<Buffer> {
  const tpl = getTemplate(templateId);
  const fonts = fontsFor(tpl.font);
  const accent = tpl.accent || "#0f766e";
  const isCover = data.kind === "cover";
  const twoCol = !isCover && tpl.layout === "sidebar";
  const mainWidth = twoCol ? CONTENT_WIDTH - SIDEBAR_W - GUTTER : CONTENT_WIDTH;
  const sideX = PAGE.margin + mainWidth + GUTTER;

  const doc = new PDFDocument({
    size: "A4",
    margins: { top: PAGE.margin, bottom: PAGE.margin, left: PAGE.margin, right: PAGE.margin },
    bufferPages: true,
    info: {
      Title: data.kind === "cover" ? `Cover letter — ${data.fullName}` : `Resume — ${data.fullName}`,
      Author: data.fullName || "ResumeForge user",
      Creator: "ResumeForge",
    },
  });

  const chunks: Buffer[] = [];
  doc.on("data", (c: Buffer) => chunks.push(c));
  const finished = new Promise<void>((resolve, reject) => {
    doc.on("end", () => resolve());
    doc.on("error", reject);
  });

  const bottom = () => PAGE.height - PAGE.margin - 18;
  let colW = mainWidth;
  let y = PAGE.margin;

  const ensure = (need: number) => {
    if (y + need > bottom()) {
      doc.addPage();
      y = PAGE.margin;
      colW = CONTENT_WIDTH;
    }
  };

  const write = (
    text: string,
    o: {
      font?: string;
      size: number;
      color?: string;
      width?: number;
      x?: number;
      gap?: number;
      lineGap?: number;
      align?: "left" | "right" | "center" | "justify";
    }
  ) => {
    doc.font(o.font ?? fonts.regular).fontSize(o.size).fillColor(o.color ?? COLORS.body);
    doc.text(text, o.x ?? PAGE.margin, y, {
      width: o.width ?? colW,
      align: o.align ?? "left",
      lineGap: o.lineGap ?? 1.2,
    });
    y = doc.y + (o.gap ?? 0);
  };

  const blocks = blocksFor(data);

  /* Split sidebar sections out for two-column templates. */
  const mainBlocks: Block[] = [];
  const sideBlocks: Block[] = [];
  const header = blocks.find((b): b is Extract<Block, { kind: "header" }> => b.kind === "header");
  if (twoCol) {
    if (header?.contacts.length) {
      sideBlocks.push({ kind: "section", title: "CONTACT" });
      for (const c of header.contacts) sideBlocks.push({ kind: "para", text: c });
    }
    let mode: "main" | "side" = "main";
    for (const b of blocks) {
      if (b.kind === "header") continue;
      if (b.kind === "section") mode = SIDEBAR_SECTIONS.has(b.title.toUpperCase()) ? "side" : "main";
      (mode === "side" ? sideBlocks : mainBlocks).push(b);
    }
  }
  const flow: Block[] = twoCol ? [header as Block, ...mainBlocks] : blocks;

  const drawSidebar = (startY: number) => {
    let sy = startY;
    const put = (text: string, o: { font?: string; size: number; color: string; gap?: number; lineGap?: number }) => {
      doc.font(o.font ?? fonts.regular).fontSize(o.size).fillColor(o.color);
      doc.text(text, sideX, sy, { width: SIDEBAR_W, lineGap: o.lineGap ?? 1.6 });
      sy = doc.y + (o.gap ?? 0);
    };
    doc
      .moveTo(sideX - GUTTER / 2, startY - 6)
      .lineTo(sideX - GUTTER / 2, bottom())
      .lineWidth(0.6)
      .strokeColor(COLORS.rule)
      .stroke();
    let first = true;
    for (const b of sideBlocks) {
      if (b.kind === "section") {
        sy += first ? 0 : 13;
        first = false;
        put(b.title.toUpperCase(), { font: fonts.bold, size: 7.8, color: accent, gap: 1.5 });
        doc
          .moveTo(sideX, sy + 1)
          .lineTo(sideX + SIDEBAR_W, sy + 1)
          .lineWidth(0.6)
          .strokeColor(COLORS.rule)
          .stroke();
        sy += 7;
        continue;
      }
      if (b.kind === "para") put(b.text, { size: 8.4, color: COLORS.muted, gap: 2.5 });
      else if (b.kind === "kv") {
        if (b.label) put(b.label, { font: fonts.bold, size: 8.2, color: COLORS.ink, gap: 1 });
        put(b.value, { size: 8.2, color: COLORS.body, gap: 7 });
      } else if (b.kind === "bullets") {
        for (const item of b.items) put(item, { size: 8.2, color: COLORS.body, gap: 4 });
      }
    }
  };

  let firstSection = true;

  for (const b of flow) {
    if (b.kind === "spacer") {
      y += b.size;
      continue;
    }

    if (b.kind === "header") {
      if (isCover) {
        write(b.name, { font: fonts.display, size: 20, color: COLORS.ink, gap: 2 });
        write(b.contacts.join("  ·  "), { size: 9, color: COLORS.muted, gap: 10 });
        doc.moveTo(PAGE.margin, y).lineTo(PAGE.margin + CONTENT_WIDTH, y).lineWidth(1).strokeColor(accent).stroke();
        y += 18;
        continue;
      }
      const nameSize = tpl.font === "serif" ? 24 : 25;
      if (tpl.id === "atlas") {
        write(b.name, { font: fonts.display, size: nameSize, color: COLORS.ink, align: "center", gap: 3 });
        if (b.headline) write(b.headline, { size: 10.5, color: COLORS.muted, align: "center", gap: 3 });
        write(b.contacts.join("  |  "), { size: 8.8, color: COLORS.muted, align: "center", gap: 10 });
        doc.moveTo(PAGE.margin, y).lineTo(PAGE.margin + CONTENT_WIDTH, y).lineWidth(1.2).strokeColor(COLORS.ink).stroke();
        y += 14;
      } else if (tpl.id === "nova") {
        const top = y;
        write(b.name, { font: fonts.display, size: nameSize, color: COLORS.ink, x: PAGE.margin + 12, width: CONTENT_WIDTH - 12, gap: 1 });
        if (b.headline) write(b.headline, { size: 10.5, color: accent, x: PAGE.margin + 12, width: CONTENT_WIDTH - 12, gap: 3 });
        write(b.contacts.join("  ·  "), { size: 8.8, color: COLORS.muted, x: PAGE.margin + 12, width: CONTENT_WIDTH - 12, gap: 14 });
        doc.rect(PAGE.margin, top + 2, 3, Math.max(30, y - top - 14)).fill(accent);
      } else if (twoCol) {
        write(b.name, { font: fonts.display, size: nameSize, color: COLORS.ink, gap: 1 });
        if (b.headline) write(b.headline, { size: 10.5, color: accent, gap: 6 });
        doc.rect(PAGE.margin, y, 34, 2).fill(accent);
        y += 14;
        drawSidebar(y);
      } else {
        write(b.name, { font: fonts.display, size: nameSize, color: COLORS.ink, gap: 2 });
        if (b.headline) write(b.headline, { size: 10.5, color: accent, gap: 3 });
        write(b.contacts.join("  ·  "), { size: 8.8, color: COLORS.muted, gap: 4 });
        doc.moveTo(PAGE.margin, y).lineTo(PAGE.margin + CONTENT_WIDTH, y).lineWidth(0.8).strokeColor(COLORS.rule).stroke();
        y += 14;
      }
      continue;
    }

    if (b.kind === "section") {
      if (!firstSection) y += isCover ? 4 : 11;
      firstSection = false;
      ensure(34);
      write(b.title.toUpperCase(), { font: fonts.bold, size: 9.6, color: tpl.id === "nova" ? accent : COLORS.ink, gap: 2 });
      doc
        .moveTo(PAGE.margin, y + 1)
        .lineTo(PAGE.margin + colW, y + 1)
        .lineWidth(tpl.id === "atlas" ? 0.8 : 0.6)
        .strokeColor(COLORS.rule)
        .stroke();
      y += 9;
      continue;
    }

    if (b.kind === "role") {
      ensure(30);
      write(b.role, { font: fonts.bold, size: 11, color: COLORS.ink, gap: 0.5 });
      const meta = [b.org, b.meta].filter(Boolean).join("  ·  ");
      if (meta) write(meta, { size: 9, color: COLORS.muted, gap: 4 });
      else y += 2;
      continue;
    }

    if (b.kind === "para") {
      ensure(24);
      write(b.text, { size: isCover ? 10.8 : 10, lineGap: isCover ? 4.2 : 2.2, gap: isCover ? 10 : 4 });
      continue;
    }

    if (b.kind === "bullets") {
      for (const item of b.items) {
        const textWidth = colW - 12;
        doc.font(fonts.regular).fontSize(9.8).fillColor(COLORS.body);
        const h = doc.heightOfString(item, { width: textWidth, lineGap: 2 });
        ensure(h + 3);
        doc.circle(PAGE.margin + 2.2, y + 5, 1.6).fill(accent);
        doc.fillColor(COLORS.body).font(fonts.regular).fontSize(9.8);
        doc.text(item, PAGE.margin + 12, y, { width: textWidth, lineGap: 2 });
        y = doc.y + 3.2;
      }
      y += 2;
      continue;
    }

    if (b.kind === "kv") {
      const label = b.label ? `${b.label}: ` : "";
      doc.font(fonts.bold).fontSize(9.8).fillColor(COLORS.ink);
      const labelW = doc.widthOfString(label);
      doc.font(fonts.regular).fontSize(9.8).fillColor(COLORS.body);
      const h = doc.heightOfString(`${label}${b.value}`, { width: colW, lineGap: 2 });
      ensure(h + 2);
      doc.font(fonts.bold).fillColor(COLORS.ink).fontSize(9.8).text(label, PAGE.margin, y, { continued: true });
      doc.font(fonts.regular).fillColor(COLORS.body).text(b.value, { width: colW - labelW, lineGap: 2 });
      y = doc.y + 3;
      continue;
    }
  }

  /* footer + optional preview watermark on every page */
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    const oldBottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;

    if (opts.watermark) {
      doc.save();
      doc.rotate(-32, { origin: [PAGE.width / 2, PAGE.height / 2] });
      doc
        .font(fonts.bold)
        .fontSize(58)
        .fillColor("#0F172A")
        .opacity(0.055)
        .text("PREVIEW", PAGE.width / 2 - 220, PAGE.height / 2 - 20, { width: 440, align: "center" });
      doc.opacity(1);
      doc.restore();
      doc
        .font(fonts.regular)
        .fontSize(8)
        .fillColor("#B42318")
        .text("PREVIEW ONLY — export unlocks after a one-time $5 payment", PAGE.margin, PAGE.height - 30, {
          width: CONTENT_WIDTH,
          align: "center",
          lineBreak: false,
        });
    } else {
      doc
        .font(fonts.regular)
        .fontSize(7.5)
        .fillColor("#9AA1AA")
        .text(
          `${data.fullName || "ResumeForge"}  ·  ${i + 1} / ${range.count}  ·  resumeforge.app`,
          PAGE.margin,
          PAGE.height - 28,
          { width: CONTENT_WIDTH, align: "right", lineBreak: false }
        );
    }
    doc.page.margins.bottom = oldBottom;
  }

  doc.end();
  await finished;
  return Buffer.concat(chunks);
}

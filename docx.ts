import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
  TabStopType,
} from "docx";
import { blocksFor } from "./layout";
import { getTemplate } from "./templates";
import type { DocData } from "./types";

const INK = "14181D";
const MUTED = "5B6470";
const A4_CONTENT_TWIPS = 9746;

export async function renderDocx(data: DocData, templateId: string): Promise<Buffer> {
  const tpl = getTemplate(templateId);
  const serif = tpl.font === "serif";
  const accent = (tpl.accent || "#0f766e").replace("#", "").toUpperCase();
  const body = 22; // half-points → 11pt
  const isCover = data.kind === "cover";
  const children: Paragraph[] = [];

  for (const b of blocksFor(data)) {
    if (b.kind === "spacer") {
      children.push(new Paragraph({ spacing: { after: b.size * 12 }, children: [] }));
      continue;
    }
    if (b.kind === "header") {
      children.push(
        new Paragraph({
          alignment: isCover ? AlignmentType.LEFT : AlignmentType.LEFT,
          spacing: { after: 40 },
          children: [
            new TextRun({
              text: b.name,
              bold: true,
              size: isCover ? 36 : 40,
              color: INK,
              font: serif ? "Georgia" : "Calibri",
            }),
          ],
        })
      );
      if (b.headline) {
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [new TextRun({ text: b.headline, size: 22, color: accent, font: serif ? "Georgia" : "Calibri" })],
          })
        );
      }
      if (b.contacts.length) {
        children.push(
          new Paragraph({
            spacing: { after: 200 },
            border: {
              bottom: { color: "D9D7D0", size: 6, style: BorderStyle.SINGLE, space: 6 },
            },
            children: [
              new TextRun({
                text: b.contacts.join("  |  "),
                size: 18,
                color: MUTED,
                font: serif ? "Georgia" : "Calibri",
              }),
            ],
          })
        );
      }
      continue;
    }
    if (b.kind === "section") {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 260, after: 90 },
          border: {
            bottom: { color: "D9D7D0", size: 4, style: BorderStyle.SINGLE, space: 4 },
          },
          children: [
            new TextRun({
              text: b.title.toUpperCase(),
              bold: true,
              size: 19,
              color: INK,
              characterSpacing: 8,
              font: serif ? "Georgia" : "Calibri",
            }),
          ],
        })
      );
      continue;
    }
    if (b.kind === "role") {
      const meta = [b.org, b.meta].filter(Boolean).join("  ·  ");
      children.push(
        new Paragraph({
          spacing: { before: 100, after: 30 },
          tabStops: [{ type: TabStopType.RIGHT, position: A4_CONTENT_TWIPS }],
          children: [
            new TextRun({ text: b.role, bold: true, size: 22, color: INK, font: serif ? "Georgia" : "Calibri" }),
            new TextRun({ text: meta ? `\t${meta}` : "", size: 18, color: MUTED, font: serif ? "Georgia" : "Calibri" }),
          ],
        })
      );
      continue;
    }
    if (b.kind === "para") {
      children.push(
        new Paragraph({
          spacing: { after: isCover ? 200 : 80, line: 276 },
          alignment: isCover ? AlignmentType.JUSTIFIED : AlignmentType.LEFT,
          children: [
            new TextRun({
              text: b.text,
              size: isCover ? 22 : body,
              color: "2B3138",
              font: serif ? "Georgia" : "Calibri",
            }),
          ],
        })
      );
      continue;
    }
    if (b.kind === "bullets") {
      for (const item of b.items) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 50, line: 264 },
            children: [new TextRun({ text: item, size: body, color: "2B3138", font: serif ? "Georgia" : "Calibri" })],
          })
        );
      }
      continue;
    }
    if (b.kind === "kv") {
      children.push(
        new Paragraph({
          spacing: { after: 50, line: 264 },
          children: [
            new TextRun({
              text: b.label ? `${b.label}: ` : "",
              bold: true,
              size: body,
              color: INK,
              font: serif ? "Georgia" : "Calibri",
            }),
            new TextRun({ text: b.value, size: body, color: "2B3138", font: serif ? "Georgia" : "Calibri" }),
          ],
        })
      );
    }
  }

  const document = new Document({
    creator: "ResumeForge",
    title: `ResumeForge — ${data.fullName || "document"}`,
    description: "Generated with ResumeForge",
    styles: {
      default: {
        document: { run: { font: serif ? "Georgia" : "Calibri", size: body, color: "2B3138" } },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 900, right: 1080, bottom: 900, left: 1080 },
          },
        },
        children: children.length ? children : [new Paragraph({ children: [new TextRun("Empty document")] })],
      },
    ],
  });

  return (await Packer.toBuffer(document)) as Buffer;
}

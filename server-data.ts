import { creditCount, hasAnyPaidExport } from "./billing";
import { listDocuments } from "./docs";
import type { DocType } from "./types";
import type { DocCardItem } from "@/components/dashboard/doc-card";

export function docCards(userId: string, type?: DocType): DocCardItem[] {
  return listDocuments(userId, type).map((d) => ({
    id: d.id,
    type: d.type,
    title: d.title,
    template: d.template,
    score: d.score,
    updatedAt: d.updatedAt,
    data: d.data,
    paid: hasAnyPaidExport(userId, d.id),
    credits: creditCount(userId, d.id),
  }));
}

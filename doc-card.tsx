"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, relativeTime } from "@/lib/client";
import ScaledDoc from "@/components/scaled-doc";
import type { DocData, DocRecord } from "@/lib/types";
import { useState } from "react";

export interface DocCardItem {
  id: string;
  type: string;
  title: string;
  template: string;
  score: number;
  updatedAt: string;
  data: DocData;
  paid: boolean;
  credits: number;
}

export default function DocCard({ doc }: { doc: DocCardItem }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!window.confirm("Delete this document? This can’t be undone.")) return;
    setBusy(true);
    try {
      await api(`/api/docs/${doc.id}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="doc-card">
      <div className="preview">
        <ScaledDoc data={doc.data} template={doc.template} maxHeight={210} />
      </div>
      <div className="meta">
        <div className="row between gap-8">
          <span className="t" title={doc.title}>{doc.title}</span>
          {doc.credits > 0 ? (
            <span className="badge badge-green" style={{ fontSize: 10, padding: "2px 7px" }}>Export ready</span>
          ) : doc.paid ? (
            <span className="badge" style={{ fontSize: 10, padding: "2px 7px" }}>Paid</span>
          ) : null}
        </div>
        <div className="row between gap-8">
          <span className="s">Edited {relativeTime(doc.updatedAt)}{doc.type !== "cover" ? ` · score ${doc.score}` : ""}</span>
        </div>
        <div className="row gap-6" style={{ marginTop: 6 }}>
          <Link href={`/builder?type=${doc.type}&id=${doc.id}`} className="btn btn-sm btn-subtle grow">
            Open
          </Link>
          <button type="button" className="btn btn-sm btn-ghost" onClick={remove} disabled={busy} title="Delete">
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

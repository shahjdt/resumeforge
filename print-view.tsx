"use client";

import { useEffect } from "react";
import DocView from "@/components/doc-view";
import type { DocData } from "@/lib/types";

export default function PrintView({ data, template, title }: { data: DocData; template: string; title: string }) {
  useEffect(() => {
    const t = setTimeout(() => window.print(), 700);
    return () => clearTimeout(t);
  }, []);

  return (
    <div>
      <div
        className="no-print"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          padding: "12px 20px",
          borderBottom: "1px solid var(--line)",
          background: "#fff",
          position: "sticky",
          top: 0,
          zIndex: 5,
        }}
      >
        <div>
          <div style={{ fontSize: 13, fontWeight: 550 }}>{title}</div>
          <div className="tiny muted">Print unlocked for this document · A4 · margins set to none</div>
        </div>
        <div className="row gap-8">
          <button type="button" className="btn btn-sm btn-primary" onClick={() => window.print()}>
            Print again
          </button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => window.close()}>
            Close
          </button>
        </div>
      </div>

      <div className="print-root" style={{ display: "flex", justifyContent: "center", padding: "28px 16px 48px", background: "#eceae4" }}>
        <div style={{ boxShadow: "0 10px 40px -20px rgba(11,15,20,.4)" }}>
          <DocView data={data} template={template} />
        </div>
      </div>
    </div>
  );
}

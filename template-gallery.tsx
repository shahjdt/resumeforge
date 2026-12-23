"use client";

import Link from "next/link";
import { useState } from "react";
import ScaledDoc from "@/components/scaled-doc";
import { TEMPLATES } from "@/lib/templates";
import { sampleCover, sampleResume } from "@/lib/defaults";
import type { DocType } from "@/lib/types";

const FILTERS: { id: "all" | DocType; label: string }[] = [
  { id: "all", label: "All" },
  { id: "resume", label: "Resumes" },
  { id: "cv", label: "CVs" },
  { id: "cover", label: "Cover letters" },
];

export default function TemplateGallery() {
  const [filter, setFilter] = useState<"all" | DocType>("all");
  const sample = sampleResume();
  const cover = sampleCover();
  const shown = TEMPLATES.filter((t) => filter === "all" || t.types.includes(filter));

  return (
    <>
      <div className="row between wrap gap-16 mb-24">
        <div className="pill-tabs">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`pill-tab ${filter === f.id ? "active" : ""}`}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <span className="tiny muted">{shown.length} templates · switch any time without retyping</span>
      </div>

      <div className="tpl-grid" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
        {shown.map((t) => (
          <div className="tpl-card" key={t.id}>
            <div className="tpl-thumb">
              <ScaledDoc data={t.types.includes("cover") ? cover : sample} template={t.id} />
            </div>
            <div className="tpl-meta" style={{ flexDirection: "column", alignItems: "flex-start", gap: 6 }}>
              <div className="row between" style={{ width: "100%" }}>
                <span className="name">{t.name}</span>
                <span className="tag">{t.ats}% ATS</span>
              </div>
              <p className="tiny muted" style={{ lineHeight: 1.45 }}>{t.description}</p>
              <div className="row gap-6 wrap" style={{ marginTop: 2 }}>
                {t.tags.map((tag) => (
                  <span className="badge" key={tag} style={{ fontSize: 10, padding: "1px 7px" }}>{tag}</span>
                ))}
              </div>
              <Link
                href={`/builder?type=${t.types[0]}&template=${t.id}`}
                className="btn btn-sm btn-subtle"
                style={{ width: "100%", marginTop: 6 }}
              >
                Use {t.name}
              </Link>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

import Link from "next/link";
import DocCard from "./doc-card";
import { docCards } from "@/lib/server-data";
import type { DocType } from "@/lib/types";

export default function DocListPage({
  userId,
  type,
  title,
  description,
  emptyTitle,
  emptyText,
}: {
  userId: string;
  type: DocType;
  title: string;
  description: string;
  emptyTitle: string;
  emptyText: string;
}) {
  const docs = docCards(userId, type);
  const paid = docs.filter((d) => d.paid).length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <Link href={`/builder?type=${type}`} className="btn btn-primary">
          New {type === "cover" ? "cover letter" : type === "cv" ? "CV" : "resume"}
        </Link>
      </div>

      {docs.length > 0 && (
        <div className="row gap-8 wrap mb-24">
          <span className="badge">{docs.length} total</span>
          <span className="badge badge-green">{paid} paid</span>
          <span className="badge">{docs.length - paid} unpaid drafts</span>
          <span className="tiny muted">Editing any of these is free.</span>
        </div>
      )}

      {docs.length ? (
        <div className="doc-grid">
          {docs.map((d) => (
            <DocCard key={d.id} doc={d} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <h3>{emptyTitle}</h3>
          <p>{emptyText}</p>
          <div className="row gap-8" style={{ justifyContent: "center" }}>
            <Link href={`/builder?type=${type}`} className="btn btn-primary">Start one now</Link>
            <Link href="/templates" className="btn btn-ghost">Browse templates</Link>
          </div>
        </div>
      )}
    </>
  );
}

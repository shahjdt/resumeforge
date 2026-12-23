import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PrintView from "@/components/print-view";
import { getDocument } from "@/lib/docs";
import { verifyGrant } from "@/lib/grants";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Print", robots: { index: false } };

export default async function PrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ grant?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const doc = getDocument(id);
  if (!doc) notFound();

  const grant = verifyGrant(sp.grant);
  const unlocked = !!grant && grant.docId === doc.id && !!doc.userId && grant.uid === doc.userId;

  if (!unlocked) {
    return (
      <div className="container" style={{ padding: "80px 24px", maxWidth: 560 }}>
        <div className="empty">
          <h3>This print view is locked</h3>
          <p>
            Printing is a paid delivery. Unlock it for this document with a one-time{" "}
            <strong>$5 payment</strong> — editing and previewing stay free.
          </p>
          <Link href={`/checkout?doc=${doc.id}&action=print`} className="btn btn-primary">
            Unlock print · $5
          </Link>
          <p className="tiny muted" style={{ marginTop: 14 }}>
            Already paid? Open the document and press Print again — the credit is still on it.
          </p>
        </div>
      </div>
    );
  }

  return <PrintView data={doc.data} template={doc.template} title={doc.title} />;
}

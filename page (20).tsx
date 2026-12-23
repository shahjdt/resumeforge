import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader, { SiteFooter } from "@/components/site-chrome";
import CheckoutClient from "@/components/checkout-client";
import { getGuestId, getSessionUser } from "@/lib/auth";
import { canAccess, getDocument } from "@/lib/docs";
import { creditCount } from "@/lib/billing";
import { APP, STRIPE } from "@/lib/config";
import type { ExportAction } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

const ACTIONS: ExportAction[] = ["pdf", "docx", "print", "email"];

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ doc?: string; action?: string; canceled?: string }>;
}) {
  const sp = await searchParams;
  const user = await getSessionUser();
  const guestId = await getGuestId();
  const doc = sp.doc ? getDocument(sp.doc) : null;
  const action = (ACTIONS.includes(sp.action as ExportAction) ? sp.action : "pdf") as ExportAction;

  if (!doc || !canAccess(doc, user?.id ?? null, guestId)) {
    return (
      <>
        <SiteHeader />
        <div className="container" style={{ padding: "80px 24px", maxWidth: 620 }}>
          <div className="empty">
            <h3>We couldn&apos;t find that document</h3>
            <p>
              The link may have expired, or the draft belongs to a different browser. Guest drafts live for 7 days —
              start a new one and it will be here.
            </p>
            <Link href="/builder?type=resume" className="btn btn-primary">
              Start a document
            </Link>
          </div>
        </div>
        <SiteFooter />
      </>
    );
  }

  const hasCredit = user ? creditCount(user.id, doc.id) > 0 : false;

  return (
    <>
      <SiteHeader />
      <div className="container" style={{ padding: "40px 24px 72px" }}>
        {sp.canceled && (
          <div className="card card-pad mb-24" style={{ borderColor: "#f4e0c3", background: "var(--amber-soft)" }}>
            <div className="small">
              <strong>Payment canceled.</strong> Nothing was charged. Your document is still here and still free to
              edit.
            </div>
          </div>
        )}
        <CheckoutClient
          documentId={doc.id}
          documentTitle={doc.title}
          action={action}
          priceCents={APP.priceCents}
          authed={!!user}
          email={user?.email ?? ""}
          hasCredit={hasCredit}
          provider={STRIPE.enabled ? "stripe" : "sandbox"}
        />
      </div>
      <SiteFooter />
    </>
  );
}

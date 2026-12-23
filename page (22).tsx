import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import SiteHeader, { SiteFooter } from "@/components/site-chrome";
import FulfillExport from "@/components/fulfill-export";
import { getSessionUser } from "@/lib/auth";
import { verifyCheckoutSession } from "@/lib/billing-flow";
import { getDocument } from "@/lib/docs";
import { formatMoney } from "@/lib/format";
import { APP } from "@/lib/config";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Payment confirmed", robots: { index: false } };

export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ session?: string }> }) {
  const sp = await searchParams;
  const session = sp.session ?? "";
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/checkout/success?session=${encodeURIComponent(session)}`);

  const result = session ? await verifyCheckoutSession(session, user.id) : { paid: false, payment: null, message: "Missing session" as string };
  const payment = result.payment;
  const doc = payment ? getDocument(payment.documentId) : null;
  const builderHref = doc ? `/builder?type=${doc.type}&id=${doc.id}` : "/dashboard";

  if (!result.paid) {
    return (
      <>
        <SiteHeader />
        <div className="container" style={{ padding: "64px 24px", maxWidth: 620 }}>
          <div className="empty">
            <h3>Payment not confirmed yet</h3>
            <p>
              {result.message ?? "We could not confirm this payment with the provider."} If you were charged, it will
              appear in your payment history within a minute — nothing is lost.
            </p>
            <div className="row gap-8" style={{ justifyContent: "center" }}>
              {doc && (
                <Link href={`/checkout?doc=${doc.id}&action=${payment?.action ?? "pdf"}`} className="btn btn-primary">
                  Try the payment again
                </Link>
              )}
              <Link href="/dashboard/payments" className="btn btn-ghost">Payment history</Link>
            </div>
          </div>
        </div>
        <SiteFooter />
      </>
    );
  }

  return (
    <>
      <SiteHeader />
      <div className="container" style={{ padding: "56px 24px 72px", maxWidth: 760 }}>
        <div className="card card-pad" style={{ padding: 36 }}>
          <div className="row gap-12" style={{ alignItems: "center" }}>
            <span
              style={{
                width: 44,
                height: 44,
                borderRadius: "50%",
                background: "var(--accent-soft)",
                color: "var(--accent-strong)",
                display: "grid",
                placeItems: "center",
                fontSize: 20,
              }}
            >
              ✓
            </span>
            <div>
              <h1 style={{ fontSize: 26 }}>Payment confirmed</h1>
              <p className="small muted">
                {formatMoney(payment!.amountCents, payment!.currency)} charged once · no subscription started
              </p>
            </div>
          </div>

          <div className="divider" style={{ margin: "24px 0" }} />

          <div className="row between wrap gap-16">
            <div>
              <div className="tiny muted">Document</div>
              <div style={{ fontWeight: 550 }}>{doc?.title ?? "Document"}</div>
              <div className="tiny muted" style={{ marginTop: 2 }}>
                {payment!.action === "pdf"
                  ? "PDF download"
                  : payment!.action === "docx"
                    ? "DOCX download"
                    : payment!.action === "print"
                      ? "Print view"
                      : "Email delivery"}{" "}
                · receipt {payment!.id}
              </div>
            </div>
            <Link href={`/receipt/${payment!.id}`} className="btn btn-ghost btn-sm">
              View receipt
            </Link>
          </div>

          <div style={{ marginTop: 24 }}>
            <FulfillExport documentId={payment!.documentId} action={payment!.action} builderHref={builderHref} />
          </div>

          <div className="divider" style={{ margin: "24px 0" }} />

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
            <Link href={builderHref} className="btn btn-ghost btn-sm">Keep editing</Link>
            <Link href="/dashboard/resumes" className="btn btn-ghost btn-sm">My documents</Link>
            <Link href="/dashboard/payments" className="btn btn-ghost btn-sm">Payment history</Link>
          </div>

          <p className="tiny muted" style={{ marginTop: 18, lineHeight: 1.6 }}>
            Editing this document stays free. A new export (for example after you change a bullet) is a new{" "}
            {formatMoney(APP.priceCents)} payment — that is the only thing we charge for.{" "}
            {payment!.provider === "sandbox" && "This payment was processed in sandbox mode because Stripe keys are not configured on this deployment."}
          </p>
        </div>
      </div>
      <SiteFooter />
    </>
  );
}

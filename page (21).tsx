import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { paymentForSession } from "@/lib/billing-flow";
import { getDocument } from "@/lib/docs";
import { STRIPE } from "@/lib/config";
import SandboxCheckout from "@/components/sandbox-checkout";

export const dynamic = "force-dynamic";

export default async function SandboxPage({ searchParams }: { searchParams: Promise<{ session?: string }> }) {
  const sp = await searchParams;
  const session = sp.session ?? "";
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/checkout/sandbox?session=${encodeURIComponent(session)}`);
  const payment = paymentForSession(session);
  if (!payment || payment.userId !== user.id) notFound();
  if (STRIPE.enabled) {
    return (
      <div className="container" style={{ padding: 80, maxWidth: 560 }}>
        <h1 style={{ fontSize: 22 }}>Sandbox payments are disabled</h1>
        <p className="muted mt-8">This deployment has Stripe configured, so test payments are blocked by design.</p>
      </div>
    );
  }
  const doc = getDocument(payment.documentId);

  return (
    <SandboxCheckout
      sessionId={session}
      amountCents={payment.amountCents}
      title={doc?.title ?? "Document export"}
      action={payment.action}
      email={user.email}
    />
  );
}

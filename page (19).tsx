import type { Metadata } from "next";
import { getGuestId, getSessionUser } from "@/lib/auth";
import { canAccess, getDocument } from "@/lib/docs";
import { creditCount, hasAnyPaidExport } from "@/lib/billing";
import { APP } from "@/lib/config";
import BuilderApp from "@/components/builder/builder-app";
import type { DocType } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Builder",
  description: "Build an ATS-ready resume, CV or cover letter. Free to draft, $5 once to export.",
};

const TYPES: DocType[] = ["resume", "cv", "cover"];

export default async function BuilderPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; id?: string; template?: string }>;
}) {
  const sp = await searchParams;
  const queryType = (TYPES.includes(sp.type as DocType) ? sp.type : "resume") as DocType;

  const user = await getSessionUser();
  const guestId = await getGuestId();
  const doc = sp.id ? getDocument(sp.id) : null;
  const accessible = doc && canAccess(doc, user?.id ?? null, guestId) ? doc : null;

  const billing =
    user && accessible
      ? { credits: creditCount(user.id, accessible.id), paidOnce: hasAnyPaidExport(user.id, accessible.id) }
      : { credits: 0, paidOnce: false };

  return (
    <BuilderApp
      initialDoc={accessible}
      initialBilling={billing}
      type={accessible?.type ?? queryType}
      initialTemplate={sp.template ?? null}
      user={user ? { id: user.id, email: user.email, fullName: user.fullName } : null}
      priceCents={APP.priceCents}
    />
  );
}

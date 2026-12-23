import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { countUserDocuments } from "@/lib/docs";
import { paymentStats } from "@/lib/billing";
import { publicConfig } from "@/lib/config";

export const runtime = "nodejs";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: true, user: null, config: publicConfig() });
  return NextResponse.json({
    ok: true,
    user: { id: user.id, email: user.email, fullName: user.fullName },
    counts: countUserDocuments(user.id),
    payments: paymentStats(user.id),
    config: publicConfig(),
  });
}

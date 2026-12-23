import type { Metadata } from "next";
import Link from "next/link";
import AuthForm from "@/components/auth-form";
import { Logo } from "@/components/site-chrome";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Log in" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getSessionUser();
  const sp = await searchParams;
  if (user && !sp.next) redirect("/dashboard");

  return (
    <div className="auth-wrap">
      <div className="auth-art">
        <Logo />
        <div style={{ position: "relative", zIndex: 1 }}>
          <h2>Your documents are exactly where you left them.</h2>
          <p>
            Saved resumes, CVs and cover letters stay editable forever. You only pay again when you export a new
            version.
          </p>
        </div>
        <div className="row gap-8" style={{ position: "relative", zIndex: 1, flexWrap: "wrap" }}>
          <span className="badge" style={{ background: "rgba(255,255,255,.1)", borderColor: "rgba(255,255,255,.18)", color: "#fff" }}>
            No subscription
          </span>
          <span className="badge" style={{ background: "rgba(255,255,255,.1)", borderColor: "rgba(255,255,255,.18)", color: "#fff" }}>
            $5 per export
          </span>
          <span className="badge" style={{ background: "rgba(255,255,255,.1)", borderColor: "rgba(255,255,255,.18)", color: "#fff" }}>
            Stripe checkout
          </span>
        </div>
      </div>
      <div className="auth-form-wrap">
        <div className="auth-card">
          <AuthForm mode="login" next={sp.next} />
          <p className="tiny muted" style={{ textAlign: "center", marginTop: 20 }}>
            <Link href="/">← Back to resumeforge.app</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

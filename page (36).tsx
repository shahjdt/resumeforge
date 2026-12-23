import type { Metadata } from "next";
import Link from "next/link";
import AuthForm from "@/components/auth-form";
import { Logo } from "@/components/site-chrome";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Create account" };
export const dynamic = "force-dynamic";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getSessionUser();
  const sp = await searchParams;
  if (user && !sp.next) redirect("/dashboard");

  return (
    <div className="auth-wrap">
      <div className="auth-art">
        <Logo />
        <div style={{ position: "relative", zIndex: 1 }}>
          <h2>Keep the draft you just built.</h2>
          <p>
            Anything you created in this browser moves into your account the moment you sign up. No retyping, no
            restarting.
          </p>
        </div>
        <div className="stack gap-10" style={{ position: "relative", zIndex: 1 }}>
          {[
            "Free account, no card required",
            "Guest drafts claimed automatically",
            "Payment history and receipts in one place",
          ].map((t) => (
            <div className="row gap-8 small" key={t} style={{ color: "rgba(255,255,255,.8)" }}>
              <span style={{ color: "#5eead4" }}>✓</span> {t}
            </div>
          ))}
        </div>
      </div>
      <div className="auth-form-wrap">
        <div className="auth-card">
          <AuthForm mode="register" next={sp.next} />
          <p className="tiny muted" style={{ textAlign: "center", marginTop: 20 }}>
            <Link href="/">← Back to resumeforge.app</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

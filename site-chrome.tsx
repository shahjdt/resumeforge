import Link from "next/link";
import { getSessionUser } from "@/lib/auth";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="logo" aria-label="ResumeForge home">
      <span className="logo-mark" aria-hidden>
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
          <path d="M3 2.2h6.2L13 6v7.8H3V2.2Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M9 2.4V6h3.6" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M5.2 9.2h5M5.2 11.4h3.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      </span>
      ResumeForge
    </Link>
  );
}

export default async function SiteHeader({ variant = "marketing" }: { variant?: "marketing" | "app" }) {
  const user = await getSessionUser();
  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Logo href={variant === "app" ? "/" : "/"} />
        <nav className="nav" aria-label="Main">
          <Link href="/templates">Templates</Link>
          <Link href="/ats-checker">ATS checker</Link>
          <Link href="/job-match">Job match</Link>
          <Link href="/#pricing">Pricing</Link>
        </nav>
        <div className="row gap-8 header-actions">
          {user ? (
            <>
              <Link href="/dashboard" className="btn btn-ghost btn-sm">
                Dashboard
              </Link>
              <Link href="/builder" className="btn btn-primary btn-sm">
                New document
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost btn-sm">
                Log in
              </Link>
              <Link href="/builder?type=resume" className="btn btn-primary btn-sm">
                Start free
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-col">
            <Logo />
            <p className="small muted" style={{ marginTop: 12, maxWidth: 280 }}>
              ATS-ready resumes, CVs and cover letters. Free to build, $5 once to export. No subscriptions, no
              recurring billing.
            </p>
            <div className="row gap-8 mt-16">
              <span className="badge badge-green">
                <span className="dot" /> Pay per document
              </span>
            </div>
          </div>
          <div className="footer-col">
            <h5>Product</h5>
            <Link href="/builder?type=resume">Resume builder</Link>
            <Link href="/builder?type=cv">CV generator</Link>
            <Link href="/builder?type=cover">Cover letters</Link>
            <Link href="/templates">Templates</Link>
          </div>
          <div className="footer-col">
            <h5>Tools</h5>
            <Link href="/ats-checker">ATS checker</Link>
            <Link href="/builder?type=resume">Resume scoring</Link>
            <Link href="/job-match">Job matching</Link>
            <Link href="/dashboard">Dashboard</Link>
          </div>
          <div className="footer-col">
            <h5>Company</h5>
            <Link href="/#pricing">Pricing</Link>
            <Link href="/#faq">FAQ</Link>
            <Link href="/login">Log in</Link>
            <Link href="/register">Create account</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} ResumeForge. Built for people who’d rather not pay monthly.</span>
          <span className="row gap-16">
            <span>Secure checkout</span>
            <span>Privacy</span>
            <span>Terms</span>
          </span>
        </div>
      </div>
    </footer>
  );
}

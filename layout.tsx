import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { countUserDocuments } from "@/lib/docs";
import { Logo } from "@/components/site-chrome";
import DashboardNav from "@/components/dashboard/nav";
import { LogoutButton } from "@/components/dashboard/side-actions";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/dashboard");
  const counts = countUserDocuments(user.id);

  return (
    <div className="app-shell">
      <aside className="app-side">
        <Logo href="/" />
        <DashboardNav counts={{ resume: counts.resume, cv: counts.cv, cover: counts.cover }} />
        <div style={{ marginTop: "auto", borderTop: "1px solid var(--line)", paddingTop: 12 }}>
          <div style={{ padding: "0 10px 8px" }}>
            <div style={{ fontSize: 13, fontWeight: 550, overflow: "hidden", textOverflow: "ellipsis" }}>
              {user.fullName || "Your account"}
            </div>
            <div className="tiny muted" style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{user.email}</div>
          </div>
          <LogoutButton />
        </div>
      </aside>

      <div className="app-main">
        <div className="app-top">
          <div className="row gap-10">
            <span className="tiny muted">Pay as you go</span>
            <span className="badge badge-green"><span className="dot" /> $5 per export</span>
          </div>
          <div className="row gap-8">
            <Link href="/ats-checker" className="btn btn-ghost btn-sm">ATS check</Link>
            <Link href="/builder?type=resume" className="btn btn-primary btn-sm">New document</Link>
          </div>
        </div>
        <div className="app-body">{children}</div>
      </div>
    </div>
  );
}

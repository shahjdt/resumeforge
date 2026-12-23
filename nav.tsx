"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const SECTIONS: { label: string; items: { href: string; label: string; icon: string; key?: string }[] }[] = [
  {
    label: "Documents",
    items: [
      { href: "/dashboard", label: "Overview", icon: "◧" },
      { href: "/dashboard/resumes", label: "My Resumes", icon: "▤", key: "resume" },
      { href: "/dashboard/cvs", label: "My CVs", icon: "▥", key: "cv" },
      { href: "/dashboard/covers", label: "My Cover Letters", icon: "✉", key: "cover" },
    ],
  },
  {
    label: "Create",
    items: [
      { href: "/builder?type=resume", label: "Resume Builder", icon: "✎" },
      { href: "/builder?type=cv", label: "CV Builder", icon: "◫" },
      { href: "/builder?type=cover", label: "Cover Letter", icon: "✐" },
    ],
  },
  {
    label: "Tools",
    items: [
      { href: "/ats-checker", label: "ATS Checker", icon: "⌗" },
      { href: "/dashboard/scoring", label: "Resume Scoring", icon: "◎" },
      { href: "/job-match", label: "Job Matching", icon: "⇄" },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/dashboard/payments", label: "Payment History", icon: "$" },
      { href: "/dashboard/settings", label: "Account Settings", icon: "⚙" },
    ],
  },
];

export default function DashboardNav({ counts }: { counts: Record<string, number> }) {
  const pathname = usePathname();
  return (
    <nav className="side-nav" aria-label="Dashboard">
      {SECTIONS.map((section) => (
        <div key={section.label}>
          <div className="side-label">{section.label}</div>
          {section.items.map((item) => {
            const active = pathname === item.href.split("?")[0] && !item.href.includes("?");
            return (
              <Link key={item.href + item.label} href={item.href} className={`side-link ${active ? "active" : ""}`}>
                <span className="ico" aria-hidden>{item.icon}</span>
                <span>{item.label}</span>
                {item.key && counts[item.key] > 0 ? <span className="side-count">{counts[item.key]}</span> : null}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

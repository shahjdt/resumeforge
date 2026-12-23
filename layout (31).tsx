import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ResumeForge — ATS-ready resumes, CVs and cover letters. Pay $5 once.",
    template: "%s · ResumeForge",
  },
  description:
    "Build an ATS-friendly resume, CV or cover letter with AI. Free to create, edit and preview. $5 once when you export — no subscription, ever.",
  keywords: ["resume builder", "ATS resume", "CV generator", "cover letter", "resume checker"],
  openGraph: {
    title: "ResumeForge — pay $5 once, not $29 a month",
    description: "AI resume builder, ATS checker and cover letter generator. Free to draft, $5 to export.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#faf9f6",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}

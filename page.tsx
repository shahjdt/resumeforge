import type { Metadata } from "next";
import SiteHeader, { SiteFooter } from "@/components/site-chrome";
import AtsChecker from "@/components/ats-checker";

export const metadata: Metadata = {
  title: "ATS resume checker",
  description:
    "Upload a PDF or DOCX resume and see exactly what an applicant tracking system reads, how it scores, and what to fix.",
};

export default function AtsPage() {
  return (
    <>
      <SiteHeader />
      <section className="section-tight" style={{ paddingTop: 44 }}>
        <div className="container">
          <div className="section-head mb-24">
            <span className="eyebrow">ATS checker</span>
            <h1 className="h2">See your resume the way the software does.</h1>
            <p className="lead">
              Upload a PDF or DOCX. We extract the text, measure structure, impact, keywords, experience and
              readability, then show you the exact characters a parser would read.
            </p>
          </div>
          <AtsChecker />
        </div>
      </section>
      <SiteFooter />
    </>
  );
}

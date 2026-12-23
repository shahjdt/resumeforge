import type { Metadata } from "next";
import SiteHeader, { SiteFooter } from "@/components/site-chrome";
import JobMatch from "@/components/job-match";

export const metadata: Metadata = {
  title: "Job match",
  description: "Compare your resume with any job description and see exactly which keywords you are missing.",
};

export default function JobMatchPage() {
  return (
    <>
      <SiteHeader />
      <section className="section-tight" style={{ paddingTop: 44 }}>
        <div className="container">
          <div className="section-head mb-24">
            <span className="eyebrow">Job matching</span>
            <h1 className="h2">One resume, compared against the posting.</h1>
            <p className="lead">
              Paste the job description and we extract the terms that matter, check which ones your resume already
              proves, and show the gap in a single number.
            </p>
          </div>
          <JobMatch />
        </div>
      </section>
      <SiteFooter />
    </>
  );
}

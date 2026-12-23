import type { Metadata } from "next";
import SiteHeader, { SiteFooter } from "@/components/site-chrome";
import TemplateGallery from "@/components/template-gallery";

export const metadata: Metadata = {
  title: "Templates",
  description:
    "Eight ATS-safe resume, CV and cover letter templates. Single-flow text, standard headings, no layout traps.",
};

export default function TemplatesPage() {
  return (
    <>
      <SiteHeader />
      <section className="section-tight" style={{ paddingTop: 48 }}>
        <div className="container">
          <div className="section-head mb-24">
            <span className="eyebrow">Templates</span>
            <h1 className="h2">Every layout, designed for parsing first.</h1>
            <p className="lead">
              Single-column text order, standard section headings, real bullets — the things applicant tracking systems
              actually check. Switch templates at any point; your content stays.
            </p>
          </div>
          <TemplateGallery />
          <div className="card card-pad mt-32" style={{ display: "flex", gap: 20, justifyContent: "space-between", flexWrap: "wrap", alignItems: "center" }}>
            <div>
              <div style={{ fontWeight: 550 }}>Not sure which to pick?</div>
              <p className="small muted" style={{ marginTop: 4, maxWidth: 520 }}>
                Apex is the safest default for corporate roles, Nova suits product and design, Atlas fits finance and
                law, Meridian is for dense profiles. All four export as clean, single-flow PDFs.
              </p>
            </div>
            <a href="/builder?type=resume" className="btn btn-primary">Start with Apex</a>
          </div>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}

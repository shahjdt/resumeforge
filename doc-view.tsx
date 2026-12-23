import type { CoverData, DocData, EducationItem, ExperienceItem, ResumeData } from "@/lib/types";
import { dateRange, longDate } from "@/lib/layout";

function Contact({ items, column }: { items: string[]; column?: boolean }) {
  if (!items.length) return null;
  return (
    <div className="doc-contact" style={column ? { flexDirection: "column", gap: 3 } : undefined}>
      {items.map((c, i) => (
        <span key={i}>{c}</span>
      ))}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="doc-section">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

function Role({ role, org, meta, bullets, children }: {
  role: string;
  org?: string;
  meta?: string;
  bullets?: string[];
  children?: React.ReactNode;
}) {
  return (
    <div className="doc-role">
      <div className="doc-role-head">
        <span className="r">{role}</span>
        {meta ? <span className="d">{meta}</span> : null}
      </div>
      {org ? <div className="doc-org">{org}</div> : null}
      {children}
      {bullets && bullets.length ? (
        <ul className="doc-list">
          {bullets.map((b, i) => (
            <li key={i}>{b}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function ExperienceBlocks({ items }: { items: ExperienceItem[] }) {
  return (
    <>
      {items.map((e) => (
        <Role
          key={e.id}
          role={e.role || "Role title"}
          org={[e.company, e.location].filter(Boolean).join(" · ")}
          meta={dateRange(e.start, e.end, e.current)}
          bullets={e.bullets.filter(Boolean)}
        />
      ))}
    </>
  );
}

function EducationBlocks({ items }: { items: EducationItem[] }) {
  return (
    <>
      {items.map((e) => (
        <Role
          key={e.id}
          role={[e.degree, e.field].filter(Boolean).join(", ") || e.school}
          org={e.degree || e.field ? e.school : ""}
          meta={dateRange(e.start, e.end, false)}
        >
          {e.details ? <div className="doc-para" style={{ fontSize: 11.8, color: "#5c6670", marginTop: 2 }}>{e.details}</div> : null}
        </Role>
      ))}
    </>
  );
}

function SkillLines({ data, aside }: { data: ResumeData; aside?: boolean }) {
  const groups = data.skills.filter((g) => g.items.filter(Boolean).length);
  if (!groups.length) return null;
  if (aside) {
    return (
      <Section title="Skills">
        {groups.map((g) => (
          <div key={g.id} style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 10.5, fontWeight: 650, textTransform: "uppercase", letterSpacing: "0.06em", color: "inherit", opacity: 0.7, marginBottom: 2 }}>
              {g.group}
            </div>
            <div style={{ fontSize: 11.6, lineHeight: 1.5 }}>{g.items.filter(Boolean).join(", ")}</div>
          </div>
        ))}
      </Section>
    );
  }
  return (
    <Section title="Skills">
      {groups.map((g) => (
        <div className="doc-kv" key={g.id}>
          <b>{g.group}:</b> {g.items.filter(Boolean).join(", ")}
        </div>
      ))}
    </Section>
  );
}

function ResumeSingle({ data, template }: { data: ResumeData; template: string }) {
  const contacts = [data.location, data.phone, data.email, data.linkedin, data.website].filter(Boolean);
  const serif = template === "atlas" || template === "scholar";
  return (
    <div className={`doc-page ${template}${serif ? " serif" : ""}`}>
      <header className="doc-head">
        <h1>{data.fullName || "Your name"}</h1>
        {data.headline ? <div className="doc-headline">{data.headline}</div> : null}
        <Contact items={contacts} />
      </header>

      {data.summary ? (
        <Section title="Professional Summary">
          <p className="doc-para">{data.summary}</p>
        </Section>
      ) : null}

      {data.experience.some((e) => e.company || e.role) ? (
        <Section title="Professional Experience">
          <ExperienceBlocks items={data.experience.filter((e) => e.company || e.role)} />
        </Section>
      ) : null}

      {data.projects.some((p) => p.name) ? (
        <Section title="Projects">
          {data.projects
            .filter((p) => p.name)
            .map((p) => (
              <Role key={p.id} role={p.name} org={[p.tech, p.link].filter(Boolean).join(" · ")}>
                {p.description ? <div className="doc-para" style={{ marginTop: 3 }}>{p.description}</div> : null}
              </Role>
            ))}
        </Section>
      ) : null}

      {data.education.some((e) => e.school) ? (
        <Section title="Education">
          <EducationBlocks items={data.education.filter((e) => e.school)} />
        </Section>
      ) : null}

      <SkillLines data={data} />

      {data.certifications.some((c) => c.name) ? (
        <Section title="Certifications">
          {data.certifications
            .filter((c) => c.name)
            .map((c) => (
              <div className="doc-kv" key={c.id}>
                <b>{c.name}</b>
                {c.issuer ? ` — ${c.issuer}` : ""}
                {c.year ? ` (${c.year})` : ""}
              </div>
            ))}
        </Section>
      ) : null}

      {data.languages.some((l) => l.name) ? (
        <Section title="Languages">
          <div className="doc-kv">{data.languages.map((l) => `${l.name}${l.level ? ` (${l.level})` : ""}`).join(" · ")}</div>
        </Section>
      ) : null}
    </div>
  );
}

function ResumeSidebar({ data, template }: { data: ResumeData; template: string }) {
  const contacts = [data.location, data.phone, data.email, data.linkedin, data.website].filter(Boolean);
  return (
    <div className={`doc-page ${template}`}>
      <div className="doc-main">
        <header>
          <h1>{data.fullName || "Your name"}</h1>
          {data.headline ? <div className="doc-headline">{data.headline}</div> : null}
          <div style={{ width: 34, height: 2, background: template === "executive" ? "#34d399" : "#0e7c5a", marginTop: 8 }} />
        </header>

        {data.summary ? (
          <Section title="Professional Summary">
            <p className="doc-para">{data.summary}</p>
          </Section>
        ) : null}

        {data.experience.some((e) => e.company || e.role) ? (
          <Section title="Professional Experience">
            <ExperienceBlocks items={data.experience.filter((e) => e.company || e.role)} />
          </Section>
        ) : null}

        {data.projects.some((p) => p.name) ? (
          <Section title="Projects">
            {data.projects
              .filter((p) => p.name)
              .map((p) => (
                <Role key={p.id} role={p.name} org={[p.tech, p.link].filter(Boolean).join(" · ")}>
                  {p.description ? <div className="doc-para" style={{ marginTop: 3 }}>{p.description}</div> : null}
                </Role>
              ))}
          </Section>
        ) : null}

        {data.education.some((e) => e.school) ? (
          <Section title="Education">
            <EducationBlocks items={data.education.filter((e) => e.school)} />
          </Section>
        ) : null}
      </div>

      <aside className="doc-aside">
        <Section title="Contact">
          <Contact items={contacts} column />
        </Section>
        <SkillLines data={data} aside />
        {data.certifications.some((c) => c.name) ? (
          <Section title="Certifications">
            {data.certifications
              .filter((c) => c.name)
              .map((c) => (
                <div key={c.id} style={{ fontSize: 11.4, marginBottom: 6 }}>
                  {c.name}
                  {c.issuer ? <div style={{ opacity: 0.75 }}>{c.issuer}{c.year ? ` · ${c.year}` : ""}</div> : null}
                </div>
              ))}
          </Section>
        ) : null}
        {data.languages.some((l) => l.name) ? (
          <Section title="Languages">
            <div style={{ fontSize: 11.4 }}>{data.languages.map((l) => `${l.name}${l.level ? ` (${l.level})` : ""}`).join(", ")}</div>
          </Section>
        ) : null}
      </aside>
    </div>
  );
}

function CoverView({ data, template }: { data: CoverData; template: string }) {
  return (
    <div className={`doc-page cover ${template}`}>
      <div className="letter-head">
        <h1>{data.fullName || "Your name"}</h1>
        <div className="letter-meta">{[data.location, data.phone, data.email].filter(Boolean).join("  ·  ")}</div>
      </div>
      <div className="letter-top">
        <div>{longDate(data.date)}</div>
        <div style={{ marginTop: 14 }}>
          {data.hiringManager?.trim() || "Hiring Manager"}
          {data.company ? <div>{data.company}</div> : null}
        </div>
      </div>
      <p className="body" style={{ marginTop: 4 }}>
        Dear {data.hiringManager?.trim() || "Hiring Manager"},
      </p>
      {data.paragraphs.filter((p) => p.trim()).map((p, i) => (
        <p className="body" key={i}>
          {p}
        </p>
      ))}
      <div style={{ marginTop: 20 }}>{data.closing || "Sincerely,"}</div>
      <div style={{ marginTop: 14 }}>{data.signature || data.fullName}</div>
    </div>
  );
}

export function DocView({ data, template }: { data: DocData; template: string }) {
  if (data.kind === "cover") return <CoverView data={data} template={template} />;
  if (template === "meridian" || template === "executive") return <ResumeSidebar data={data} template={template} />;
  return <ResumeSingle data={data} template={template} />;
}

export default DocView;

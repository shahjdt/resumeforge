import type { CoverData, ResumeData } from "./types";

let seq = 0;
export const rid = () => `i${(++seq).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function emptyResume(): ResumeData {
  return {
    kind: "resume",
    fullName: "",
    headline: "",
    email: "",
    phone: "",
    location: "",
    website: "",
    linkedin: "",
    summary: "",
    experience: [
      {
        id: rid(),
        company: "",
        role: "",
        location: "",
        start: "",
        end: "",
        current: true,
        bullets: [""],
      },
    ],
    education: [
      { id: rid(), school: "", degree: "", field: "", location: "", start: "", end: "", details: "" },
    ],
    skills: [{ id: rid(), group: "Core skills", items: [] }],
    projects: [],
    certifications: [],
    languages: [],
    targetRole: "",
    jobDescription: "",
  };
}

export function emptyCover(): CoverData {
  return {
    kind: "cover",
    fullName: "",
    email: "",
    phone: "",
    location: "",
    role: "",
    company: "",
    hiringManager: "",
    date: new Date().toISOString().slice(0, 10),
    tone: "professional",
    paragraphs: [""],
    closing: "Sincerely,",
    signature: "",
    jobDescription: "",
  };
}

export function sampleResume(): ResumeData {
  return {
    kind: "resume",
    fullName: "Maya Chen",
    headline: "Senior Product Marketing Manager",
    email: "maya.chen@example.com",
    phone: "+1 (415) 555-0148",
    location: "San Francisco, CA",
    website: "mayachen.co",
    linkedin: "linkedin.com/in/mayachen",
    summary:
      "Senior product marketing manager with 8 years of experience launching B2B SaaS products in fintech and developer tools. Led go-to-market for 11 product launches that generated $24M in new ARR, and built positioning that lifted win rates by 19% in enterprise deals. Known for pairing customer research with crisp messaging that sales teams actually use.",
    experience: [
      {
        id: rid(),
        company: "Northwind Financial",
        role: "Senior Product Marketing Manager",
        location: "San Francisco, CA",
        start: "2021-03",
        end: "",
        current: true,
        bullets: [
          "Led go-to-market strategy for 6 product launches across lending and payments, generating $18.4M in new ARR within 12 months.",
          "Rebuilt positioning and sales enablement for the enterprise segment, lifting competitive win rate from 41% to 60%.",
          "Built a customer research program with 40+ interviews per quarter that shaped the 2024 roadmap and reduced early churn by 12%.",
          "Partnered with demand generation on 9 campaigns that produced 2,300 qualified pipeline opportunities and $7.1M in influenced revenue.",
        ],
      },
      {
        id: rid(),
        company: "Brightline Analytics",
        role: "Product Marketing Manager",
        location: "Seattle, WA",
        start: "2018-06",
        end: "2021-02",
        current: false,
        bullets: [
          "Launched the company's first self-serve tier, growing signups from 400 to 3,100 per month in two quarters.",
          "Wrote messaging and 30+ sales assets adopted by a 45-person revenue team, cutting new-rep ramp time by 3 weeks.",
          "Ran win/loss analysis across 120 closed deals that reframed pricing and improved average contract value by 22%.",
        ],
      },
      {
        id: rid(),
        company: "Corvus Labs",
        role: "Marketing Associate",
        location: "Remote",
        start: "2016-08",
        end: "2018-05",
        current: false,
        bullets: [
          "Managed a content calendar of 24 posts per quarter, growing organic traffic 63% year over year.",
          "Coordinated 14 webinars with an average of 380 registrants and 42% attendance rate.",
        ],
      },
    ],
    education: [
      {
        id: rid(),
        school: "University of Washington",
        degree: "Bachelor of Arts",
        field: "Communication",
        location: "Seattle, WA",
        start: "2012",
        end: "2016",
        details: "Minor in Informatics. Dean's List 2015.",
      },
    ],
    skills: [
      {
        id: rid(),
        group: "Core",
        items: [
          "Product marketing",
          "Go-to-market strategy",
          "Positioning & messaging",
          "Competitive analysis",
          "Customer research",
          "Pricing",
        ],
      },
      {
        id: rid(),
        group: "Tools",
        items: ["Salesforce", "HubSpot", "Amplitude", "Figma", "Looker", "Asana"],
      },
      { id: rid(), group: "Analytics", items: ["SQL", "A/B testing", "Win/loss analysis", "Cohort analysis"] },
    ],
    projects: [
      {
        id: rid(),
        name: "Pricing teardown series",
        description:
          "Published a six-part analysis of SaaS pricing models that became the top organic acquisition asset for two consecutive quarters.",
        tech: "Looker, Webflow",
        link: "",
      },
    ],
    certifications: [{ id: rid(), name: "Pragmatic Institute Certified: Product Marketing", issuer: "Pragmatic Institute", year: "2022" }],
    languages: [
      { id: rid(), name: "English", level: "Native" },
      { id: rid(), name: "Mandarin", level: "Professional" },
    ],
    targetRole: "Director of Product Marketing",
    jobDescription: "",
  };
}

export function sampleCover(): CoverData {
  return {
    kind: "cover",
    fullName: "Maya Chen",
    email: "maya.chen@example.com",
    phone: "+1 (415) 555-0148",
    location: "San Francisco, CA",
    role: "Director of Product Marketing",
    company: "Lattice",
    hiringManager: "Hiring Manager",
    date: new Date().toISOString().slice(0, 10),
    tone: "professional",
    paragraphs: [
      "I'm applying for the Director of Product Marketing role at Lattice. For the past four years I've built go-to-market engines for B2B SaaS products in fintech, and the chance to do that for the category leader in people management is exactly the problem I want to work on next.",
      "At Northwind Financial I led go-to-market for six launches that generated $18.4M in new ARR, and I rebuilt enterprise positioning in a way that lifted our competitive win rate from 41% to 60%. That work started with 40+ customer interviews per quarter — the same research-first approach I'd bring to Lattice's performance and engagement portfolio.",
      "What draws me to Lattice specifically is the shift from HR tooling to manager effectiveness. I've spent the last two years studying how managers adopt new software, and I'd want to build messaging around measurable management outcomes rather than feature lists.",
      "I'd welcome the chance to walk through how I'd approach your first 90 days. Thank you for your time and consideration.",
    ],
    closing: "Sincerely,",
    signature: "Maya Chen",
    jobDescription: "",
  };
}

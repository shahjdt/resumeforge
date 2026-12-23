/** Keyword extraction + matching used by the ATS checker, scoring and job matching. */

export const STOPWORDS = new Set(
  `a about above after again against all also am an and any are as at be because been before being below between both but by
  can cannot could did do does doing down during each few for from further had has have having he her here hers herself him
  himself his how i if in into is it its itself just me more most my myself no nor not now of off on once only or other ought
  our ours ourselves out over own same she should so some such than that the their theirs them themselves then there these
  they this those through to too under until up very was we were what when where which while who whom why will with would you
  your yours yourself yourselves across ability able etc via per within without across among around candidate candidates role
  roles job jobs work working works team teams year years month months day days new including include includes strong plus
  preferred required requirement requirements responsibilities responsibility qualifications experience skills knowledge
  company companies business position applicant applications apply please looking someone who you'll we're our us
  will be is are the a an to of and for with as on at by in that this from or your their`.split(/\s+/)
);

export interface LexEntry {
  term: string;
  cluster: string;
}

const L = (cluster: string, terms: string): LexEntry[] =>
  terms.split(",").map((t) => ({ term: t.trim(), cluster }));

export const LEXICON: LexEntry[] = [
  ...L("engineering", `javascript,typescript,python,java,golang,go lang,rust,c++,c#,ruby,php,swift,kotlin,scala,react,next.js,node.js,express,vue,angular,svelte,html,css,tailwind,graphql,rest api,grpc,microservices,docker,kubernetes,terraform,aws,azure,gcp,ci/cd,jenkins,github actions,linux,postgresql,mysql,mongodb,redis,elasticsearch,kafka,rabbitmq,serverless,devops,sre,unit testing,integration testing,tdd,agile,scrum,git,webpack,vite,websockets,oauth,system design,distributed systems,api design,observability,prometheus,grafana`),
  ...L("data", `sql,python, r, pandas,numpy,scikit-learn,tensorflow,pytorch,machine learning,deep learning,nlp,computer vision,llm,data pipeline,etl,elt,dbt,airflow,snowflake,bigquery,redshift,databricks,tableau,power bi,looker,data modeling,a/b testing,statistics,forecasting,experimentation,data warehouse,spark,hadoop,mlops,feature engineering`),
  ...L("product", `product management,product strategy,roadmap,user research,product discovery,okrs,agile,scrum,jira,prd,stakeholder management,prioritization,product analytics,mixpanel,amplitude,product-led growth,plg,go-to-market,gtm,customer journey,wireframing,prototyping,backlog grooming,acceptance criteria,product vision`),
  ...L("marketing", `product marketing,go-to-market strategy,positioning,messaging,competitive analysis,demand generation,content marketing,seo,sem,paid media,email marketing,marketing automation,marketo,hubspot,salesforce,campaign management,brand strategy,customer research,win/loss analysis,webinars,social media,analytics,conversion rate optimization,cro,copywriting,pricing,market research`),
  ...L("design", `figma,sketch,adobe xd,photoshop,illustrator,after effects,user experience,ux,ui design,interaction design,design system,prototyping,usability testing,accessibility,wcag,information architecture,visual design,motion design,wireframes,user flows,research synthesis,storyboarding`),
  ...L("sales", `b2b sales,enterprise sales,salesforce,account management,quota,prospecting,cold outreach,pipeline management,negotiation,closing,upselling,cross-selling,crm,sales enablement,territory management,forecasting,meddic,solution selling,key accounts,revenue operations`),
  ...L("finance", `financial modeling,valuation,dcf,forecasting,budgeting,fp&a,accounting,gaap,ifrs,excel,financial analysis,variance analysis,audit,tax,risk management,compliance,reconciliation,p&l,working capital,erp,sap,quickbooks,consolidation`),
  ...L("operations", `operations management,supply chain,logistics,inventory,procurement,vendor management,process improvement,lean,six sigma,quality assurance,sop,capacity planning,cost reduction,project management,pmp,stakeholder management,change management,erp,kpi reporting`),
  ...L("hr", `recruiting,talent acquisition,onboarding,employee relations,performance management,compensation,benefits,hr operations,hris,workday,succession planning,dei,learning and development,people analytics,employment law,workforce planning`),
  ...L("healthcare", `patient care,clinical,emr,epic,cerner,hipaa,care coordination,triage,phlebotomy,bls,acls,medication administration,charting,icu,telemetry,home health,clinical documentation`),
  ...L("education", `curriculum,lesson planning,classroom management,assessment,instruction,student engagement,iep,differentiated instruction,professional development,education technology,pedagogy,literacy,stem education`),
  ...L("legal", `contract negotiation,litigation,legal research,compliance,regulatory,corporate law,intellectual property,gdpr,due diligence,legal drafting,dispute resolution,privacy law`),
  ...L("general", `project management,leadership,cross-functional collaboration,communication,problem solving,strategic planning,stakeholder management,budget management,mentoring,process improvement,time management,data analysis,customer service,presentation,negotiation,risk management,vendor management,documentation,training,reporting`),
];

export const ACTION_VERBS = new Set(
  `accelerated achieved acquired adapted administered advised analyzed architected audited authored automated balanced benchmarked boosted built
  championed coached collaborated conceptualized consolidated converted coordinated created cut delivered designed developed devised directed
  doubled drove earned elevated eliminated enabled engineered established evaluated executed expanded facilitated forecasted founded generated
  grew guided halved hired identified implemented improved increased influenced initiated innovated inspected instituted integrated introduced
  invented launched led leveraged managed mentored migrated modernized negotiated optimized orchestrated organized overhauled owned partnered
  pioneered planned produced programmed promoted proposed prototyped published quadrupled ranked rebuilt recommend recruited reduced redesigned
  refined reorganized resolved restructured revitalized scaled secured shaped shipped simplified spearheaded standardized steered streamlined
  strengthened structured supervised supported surpassed synthesized tested trained transformed tripled uncovered unified upgraded validated
  wrote`.split(/\s+/)
);

export const WEAK_PHRASES = [
  "responsible for",
  "duties included",
  "worked on",
  "helped with",
  "assisted with",
  "in charge of",
  "team player",
  "hard worker",
  "go-getter",
  "think outside the box",
  "various tasks",
  "familiar with",
  "participated in",
  "involved in",
];

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function normalize(text: string): string {
  return text
    .replace(/[\u2022\u25CF\u25AA\u25E6\u2043\u2219]/g, " ")
    .replace(/[|•·]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hasTerm(text: string, term: string): boolean {
  // multi-word terms: allow any whitespace, slash or hyphen between words
  const parts = term.split(/\s+/).map(escapeRe);
  const body = parts.join("[\\s/\\-]+");
  const re = new RegExp(`(^|[^a-z0-9+#])${body}([^a-z0-9+#]|$)`, "i");
  return re.test(text);
}

export function countTerm(text: string, term: string): number {
  const parts = term.split(/\s+/).map(escapeRe);
  const body = parts.join("[\\s/\\-]+");
  const re = new RegExp(`(^|[^a-z0-9+#])${body}([^a-z0-9+#]|$)`, "gi");
  return (text.match(re) || []).length;
}

const CLUSTER_BY_ROLE: [RegExp, string][] = [
  [/engineer|developer|swe|software|backend|frontend|full.?stack|devops|sre|architect|mobile/i, "engineering"],
  [/data|ml|machine learning|analyst|scientist|bi\b/i, "data"],
  [/product manager|product owner|product lead|pm\b|product marketing/i, "product"],
  [/marketing|growth|brand|content|seo|communications|demand gen/i, "marketing"],
  [/design|ux|ui|creative|art director/i, "design"],
  [/sales|account executive|business development|revenue/i, "sales"],
  [/finance|accountant|controller|fp&a|audit|treasury/i, "finance"],
  [/operations|supply|logistics|program manager|project manager/i, "operations"],
  [/recruit|talent|hr|people|human resources/i, "hr"],
  [/nurse|clinical|health|medical|patient/i, "healthcare"],
  [/teacher|professor|instructor|education|curriculum/i, "education"],
  [/legal|counsel|attorney|paralegal|compliance/i, "legal"],
];

export function clusterForRole(role: string): string {
  for (const [re, cluster] of CLUSTER_BY_ROLE) if (re.test(role)) return cluster;
  return "general";
}

export interface ExtractedKeyword {
  term: string;
  count: number;
  weight: number;
  mustHave: boolean;
}

/** Extract the hiring signals from a job description. */
export function extractJobKeywords(jd: string, limit = 20): ExtractedKeyword[] {
  const text = normalize(jd);
  if (text.length < 20) return [];
  const lower = text.toLowerCase();
  const picked = new Map<string, ExtractedKeyword>();

  for (const entry of LEXICON) {
    if (hasTerm(lower, entry.term)) {
      const c = countTerm(lower, entry.term);
      picked.set(entry.term, { term: entry.term, count: c, weight: 3 + Math.min(c, 3) * 0.4, mustHave: false });
    }
  }

  // proper nouns / tool names written in original case (Salesforce, Kubernetes)
  const proper = text.match(/\b([A-Z][a-zA-Z0-9.+#/-]{2,}(?:\s+[A-Z][a-zA-Z0-9.+#/-]{2,})?)\b/g) || [];
  for (const raw of proper) {
    const term = raw.trim();
    const low = term.toLowerCase();
    if (STOPWORDS.has(low) || term.length < 3) continue;
    if (/^(the|and|our|you|we|this|that|with|for|from|your|their|they)\b/i.test(term)) continue;
    if (!picked.has(low)) {
      const c = countTerm(lower, low);
      if (c >= 1) picked.set(low, { term, count: c, weight: 2, mustHave: false });
    }
  }

  // repeated bigrams (soft skills, domain phrases)
  const words = lower.split(/[^a-z0-9+#&./-]+/).filter(Boolean);
  const bigrams = new Map<string, number>();
  for (let i = 0; i < words.length - 1; i++) {
    const a = words[i];
    const b = words[i + 1];
    if (STOPWORDS.has(a) || STOPWORDS.has(b) || a.length < 3 || b.length < 3) continue;
    const bg = `${a} ${b}`;
    bigrams.set(bg, (bigrams.get(bg) ?? 0) + 1);
  }
  for (const [bg, c] of bigrams) {
    if (c >= 2 && !picked.has(bg)) picked.set(bg, { term: bg, count: c, weight: 1.6, mustHave: false });
  }

  // must-have signals: "required", "must have", "experience with X"
  const mustSection = lower.match(
    /(must have|required|requirements|you have|qualifications)([\s\S]{0,600})/
  )?.[2];
  const list = [...picked.values()].sort((a, b) => b.weight - a.weight || b.count - a.count);
  for (const k of list) {
    if (mustSection && hasTerm(mustSection, k.term)) k.mustHave = true;
  }

  // drop keywords contained inside another selected keyword
  const deduped: ExtractedKeyword[] = [];
  for (const k of list) {
    const covered = deduped.some(
      (d) => d.term.toLowerCase().includes(k.term.toLowerCase()) && d.term.length > k.term.length
    );
    if (!covered) deduped.push(k);
  }
  return deduped.slice(0, limit);
}

export function matchKeywords(resumeText: string, jd: string) {
  const terms = extractJobKeywords(jd);
  const text = normalize(resumeText).toLowerCase();
  const matched: string[] = [];
  const missing: string[] = [];
  for (const t of terms) {
    if (hasTerm(text, t.term.toLowerCase())) matched.push(t.term);
    else missing.push(t.term);
  }
  const totalWeight = terms.reduce((s, t) => s + t.weight, 0) || 1;
  const gotWeight = terms
    .filter((t) => matched.includes(t.term))
    .reduce((s, t) => s + t.weight, 0);
  return {
    matched,
    missing,
    all: terms.map((t) => ({ term: t.term, count: t.count, inResume: matched.includes(t.term) })),
    coverage: Math.round((gotWeight / totalWeight) * 100),
  };
}

/** Skills to suggest for a role, ordered by relevance to the job description. */
export function suggestSkills(role: string, jd: string, existing: string[], limit = 12): string[] {
  const cluster = clusterForRole(role);
  const have = new Set(existing.map((s) => s.toLowerCase().trim()));
  const jdTerms = extractJobKeywords(jd, 40).map((k) => k.term.toLowerCase());
  const candidates = LEXICON.filter((e) => e.cluster === cluster).map((e) => e.term);
  const scored = candidates.map((c) => ({
    term: c,
    score: (jdTerms.includes(c) ? 3 : 0) + (CLUSTER_BY_ROLE.find(([re]) => re.test(role))?.[1] === cluster ? 1 : 0),
  }));
  const ordered = [
    ...scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score).map((s) => s.term),
    ...scored.filter((s) => s.score === 0).map((s) => s.term),
  ];
  const out: string[] = [];
  for (const t of ordered) {
    if (have.has(t)) continue;
    if (out.some((o) => o.toLowerCase() === t)) continue;
    out.push(t);
    if (out.length >= limit) break;
  }
  return out.map((t) => t.replace(/\b\w/g, (m) => m.toUpperCase()).replace(/\b(Aws|Gcp|Sql|Seo|Sem|Api|Crm|Erp|Hris|Ml|Nlp|Llm|Ci\/Cd|Ui|Ux|Kpi|Okrs|Prd|Sop|Emr|Icu|B2b|Fp&A|Dcf|Gaap|Ifrs|P&L|Plg|Gtm)\b/g, (m) => m.toUpperCase()));
}

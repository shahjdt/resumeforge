export type DocType = "resume" | "cv" | "cover";
export type ExportAction = "pdf" | "docx" | "print" | "email";

export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  location: string;
  start: string;
  end: string;
  current: boolean;
  bullets: string[];
}

export interface EducationItem {
  id: string;
  school: string;
  degree: string;
  field: string;
  location: string;
  start: string;
  end: string;
  details: string;
}

export interface SkillGroup {
  id: string;
  group: string;
  items: string[];
}

export interface ProjectItem {
  id: string;
  name: string;
  description: string;
  tech: string;
  link: string;
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  year: string;
}

export interface LanguageItem {
  id: string;
  name: string;
  level: string;
}

export interface ResumeData {
  kind: "resume";
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
  summary: string;
  experience: ExperienceItem[];
  education: EducationItem[];
  skills: SkillGroup[];
  projects: ProjectItem[];
  certifications: CertificationItem[];
  languages: LanguageItem[];
  targetRole: string;
  jobDescription: string;
}

export interface CoverData {
  kind: "cover";
  fullName: string;
  email: string;
  phone: string;
  location: string;
  role: string;
  company: string;
  hiringManager: string;
  date: string;
  tone: string;
  paragraphs: string[];
  closing: string;
  signature: string;
  jobDescription: string;
}

export type DocData = ResumeData | CoverData;

export interface DocRecord {
  id: string;
  userId: string | null;
  guestId: string | null;
  type: DocType;
  title: string;
  template: string;
  data: DocData;
  score: number;
  createdAt: string;
  updatedAt: string;
  claimedAt: string | null;
}

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  headline: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  userId: string;
  documentId: string;
  action: ExportAction;
  status: "pending" | "paid" | "failed" | "expired";
  amountCents: number;
  currency: string;
  provider: "stripe" | "sandbox";
  checkoutId: string | null;
  paymentIntent: string | null;
  receiptEmail: string | null;
  createdAt: string;
  paidAt: string | null;
  usedAt: string | null;
  usedAction: string | null;
  meta: string | null;
}

export type Severity = "high" | "medium" | "low";

export interface Finding {
  id: string;
  severity: Severity;
  category: string;
  title: string;
  detail: string;
  fix: string;
}

export interface Dimension {
  key: string;
  label: string;
  score: number;
  weight: number;
  hint: string;
}

export interface KeywordReport {
  matched: string[];
  missing: string[];
  all: { term: string; count: number; inResume: boolean }[];
  coverage: number;
}

export interface Analysis {
  score: number;
  grade: "Excellent" | "Strong" | "Fair" | "Needs work";
  dimensions: Dimension[];
  findings: Finding[];
  keywords: KeywordReport | null;
  stats: {
    words: number;
    bullets: number;
    quantifiedPct: number;
    actionVerbPct: number;
    weakPhrases: string[];
    avgBulletWords: number;
    yearsExperience: number;
  };
  parse: {
    fileType: string;
    hasEmail: boolean;
    hasPhone: boolean;
    hasLinkedin: boolean;
    sections: string[];
    suspiciousArtifacts: string[];
  };
}

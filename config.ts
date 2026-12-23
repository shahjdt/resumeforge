import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
export const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(ROOT, "data");

export function ensureDataDir(): string {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  return DATA_DIR;
}

/** Stable server secret. Persisted to disk when APP_SECRET is not provided. */
function resolveSecret(): string {
  if (process.env.APP_SECRET && process.env.APP_SECRET.length >= 16) {
    return process.env.APP_SECRET;
  }
  const file = path.join(ensureDataDir(), ".app-secret");
  try {
    if (fs.existsSync(file)) {
      const s = fs.readFileSync(file, "utf8").trim();
      if (s.length >= 32) return s;
    }
  } catch {
    /* ignore */
  }
  const secret = crypto.randomBytes(32).toString("hex");
  try {
    fs.writeFileSync(file, secret, { mode: 0o600 });
  } catch {
    /* read-only fs: fall back to ephemeral secret */
  }
  return secret;
}

export const APP_SECRET = resolveSecret();

export const APP = {
  name: "ResumeForge",
  tagline: "Land the interview. Pay once.",
  priceCents: 500,
  currency: "USD",
  priceLabel: "$5",
  supportEmail: "support@resumeforge.app",
  sessionCookie: "rf_session",
  guestCookie: "rf_guest",
  sessionDays: 30,
  guestDocTtlDays: 7,
  maxGuestDocs: 5,
  maxDocsPerUser: 100,
};

export const STRIPE = {
  secretKey: process.env.STRIPE_SECRET_KEY ?? "",
  webhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? "",
  publishableKey: process.env.STRIPE_PUBLISHABLE_KEY ?? "",
  get enabled() {
    return this.secretKey.startsWith("sk_");
  },
};

export const AI = {
  apiKey: process.env.LLM_API_KEY ?? process.env.OPENAI_API_KEY ?? "",
  baseUrl: (process.env.LLM_BASE_URL ?? "https://api.openai.com/v1").replace(/\/$/, ""),
  model: process.env.LLM_MODEL ?? "gpt-4o-mini",
  get enabled() {
    return this.apiKey.length > 10;
  },
};

export const MAIL = {
  resendKey: process.env.RESEND_API_KEY ?? "",
  from: process.env.MAIL_FROM ?? "ResumeForge <documents@resumeforge.app>",
};

export function publicConfig() {
  return {
    appName: APP.name,
    priceCents: APP.priceCents,
    priceLabel: APP.priceLabel,
    currency: APP.currency,
    stripeMode: STRIPE.enabled ? "live" : "sandbox",
    aiEngine: AI.enabled ? AI.model : "local",
  };
}

import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { redirect } from "next/navigation";
import { APP, APP_SECRET } from "./config";
import { db, nowIso } from "./db";
import type { UserRecord } from "./types";

export function hashPassword(pw: string): string {
  // scrypt: no native deps, memory-hard, stable across platforms.
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw.normalize("NFKC"), salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export function verifyPassword(pw: string, stored: string): boolean {
  try {
    const [scheme, saltHex, hashHex] = stored.split("$");
    if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
    const expected = Buffer.from(hashHex, "hex");
    const actual = crypto.scryptSync(pw.normalize("NFKC"), Buffer.from(saltHex, "hex"), expected.length, {
      N: 16384,
      r: 8,
      p: 1,
    });
    return crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

interface SessionPayload {
  uid: string;
  email: string;
  iat: number;
  exp: number;
}

export function signSession(user: Pick<UserRecord, "id" | "email">): string {
  const payload: SessionPayload = {
    uid: user.id,
    email: user.email,
    iat: Date.now(),
    exp: Date.now() + APP.sessionDays * 864e5,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", APP_SECRET).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function readSession(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", APP_SECRET).update(body).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as SessionPayload;
    if (!payload.uid || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function sessionCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

/** For app pages: returns the signed-in user or sends the visitor to /login. */
export async function requireUser(next = "/dashboard"): Promise<UserRecord> {
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export const GUEST_RE = /^g_[a-f0-9]{24}$/;

export function newGuestId(): string {
  return "g_" + crypto.randomBytes(12).toString("hex");
}

/** Reads the current session user (server components + route handlers). */
export async function getSessionUser(): Promise<UserRecord | null> {
  const jar = await cookies();
  const payload = readSession(jar.get(APP.sessionCookie)?.value);
  if (!payload) return null;
  const row = db
    .prepare(`SELECT * FROM users WHERE id = ?`)
    .get(payload.uid) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    id: row.id as string,
    email: row.email as string,
    passwordHash: row.password_hash as string,
    fullName: row.full_name as string,
    headline: row.headline as string,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export async function getGuestId(): Promise<string | null> {
  const jar = await cookies();
  const gid = jar.get(APP.guestCookie)?.value;
  return gid && GUEST_RE.test(gid) ? gid : null;
}

export function jsonError(message: string, status = 400, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status });
}

export function requireUserResponse(user: UserRecord | null) {
  return user ? null : jsonError("Authentication required", 401, { code: "auth_required" });
}

export function createUser(email: string, password: string, fullName: string): UserRecord {
  const id = "u_" + crypto.randomBytes(10).toString("hex");
  const ts = nowIso();
  db.prepare(
    `INSERT INTO users (id, email, password_hash, full_name, headline, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?)`
  ).run(id, email.toLowerCase().trim(), hashPassword(password), fullName.trim(), "", ts, ts);
  return {
    id,
    email: email.toLowerCase().trim(),
    passwordHash: "",
    fullName: fullName.trim(),
    headline: "",
    createdAt: ts,
    updatedAt: ts,
  };
}

export function findUserByEmail(email: string): (UserRecord & { passwordHash: string }) | null {
  const row = db
    .prepare(`SELECT * FROM users WHERE email = ?`)
    .get(email.toLowerCase().trim()) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    id: row.id as string,
    email: row.email as string,
    passwordHash: row.password_hash as string,
    fullName: row.full_name as string,
    headline: row.headline as string,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/* ---------------- naive fixed-window rate limiter ---------------- */
const buckets = new Map<string, { count: number; reset: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  b.count += 1;
  if (buckets.size > 5000) buckets.clear();
  return b.count <= limit;
}

export function clientIp(req: Request): string {
  const h = req.headers;
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "local"
  );
}

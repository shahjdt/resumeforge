import { NextResponse, type NextRequest } from "next/server";
import { APP } from "@/lib/config";
import {
  clientIp,
  createUser,
  findUserByEmail,
  getGuestId,
  jsonError,
  rateLimit,
  sessionCookieOptions,
  signSession,
  verifyPassword,
} from "@/lib/auth";
import { claimGuestDocuments } from "@/lib/docs";
import { logEvent } from "@/lib/db";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: NextRequest) {
  if (!rateLimit(`register:${clientIp(req)}`, 8, 60_000)) {
    return jsonError("Too many attempts. Try again in a minute.", 429);
  }
  let body: { email?: string; password?: string; fullName?: string };
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";
  const fullName = (body.fullName ?? "").trim();

  if (!EMAIL_RE.test(email)) return jsonError("Enter a valid email address", 422);
  if (password.length < 8) return jsonError("Password must be at least 8 characters", 422);
  if (findUserByEmail(email)) return jsonError("An account with this email already exists. Log in instead.", 409);

  const user = createUser(email, password, fullName);
  const guestId = await getGuestId();
  const claimed = guestId ? claimGuestDocuments(guestId, user.id) : 0;
  logEvent("user.registered", { userId: user.id, meta: { claimed } });

  const res = NextResponse.json({
    ok: true,
    user: { id: user.id, email: user.email, fullName: user.fullName },
    claimed,
  });
  res.cookies.set(APP.sessionCookie, signSession(user), sessionCookieOptions(APP.sessionDays * 86400));
  return res;
}

export async function PUT(req: NextRequest) {
  // login is handled at /api/auth/login; PUT kept as an alias for older clients
  const body = await req.json().catch(() => ({}));
  const user = findUserByEmail(body.email ?? "");
  if (!user || !verifyPassword(body.password ?? "", user.passwordHash)) {
    return jsonError("Email or password is incorrect", 401);
  }
  const guestId = await getGuestId();
  const claimed = guestId ? claimGuestDocuments(guestId, user.id) : 0;
  const res = NextResponse.json({ ok: true, claimed });
  res.cookies.set(APP.sessionCookie, signSession(user), sessionCookieOptions(APP.sessionDays * 86400));
  return res;
}

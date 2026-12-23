import { NextResponse, type NextRequest } from "next/server";
import { APP } from "@/lib/config";
import {
  clientIp,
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

export async function POST(req: NextRequest) {
  if (!rateLimit(`login:${clientIp(req)}`, 12, 60_000)) {
    return jsonError("Too many attempts. Try again in a minute.", 429);
  }
  let body: { email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";
  if (!email || !password) return jsonError("Email and password are required", 422);

  const user = findUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return jsonError("Email or password is incorrect", 401);
  }

  const guestId = await getGuestId();
  const claimed = guestId ? claimGuestDocuments(guestId, user.id) : 0;
  logEvent("user.login", { userId: user.id, meta: { claimed } });

  const res = NextResponse.json({
    ok: true,
    user: { id: user.id, email: user.email, fullName: user.fullName },
    claimed,
  });
  res.cookies.set(APP.sessionCookie, signSession(user), sessionCookieOptions(APP.sessionDays * 86400));
  return res;
}

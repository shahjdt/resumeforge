import { NextResponse } from "next/server";
import { APP } from "@/lib/config";

export const runtime = "nodejs";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(APP.sessionCookie, "", { path: "/", maxAge: 0, httpOnly: true, sameSite: "lax" });
  return res;
}

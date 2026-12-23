import { NextResponse, type NextRequest } from "next/server";

const GUEST_RE = /^g_[a-f0-9]{24}$/;

/**
 * Every visitor gets an anonymous guest id so documents can be created before
 * signup. The cookie is httpOnly and high-entropy; drafts are only readable
 * with it, and are claimed by the account that registers in the same browser.
 */
export function middleware(req: NextRequest) {
  const res = NextResponse.next();
  const existing = req.cookies.get("rf_guest")?.value;
  if (!existing || !GUEST_RE.test(existing)) {
    const bytes = crypto.getRandomValues(new Uint8Array(12));
    const id = "g_" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    res.cookies.set("rf_guest", id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.png$|.*\\.svg$).*)"],
};

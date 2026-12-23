import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser, jsonError, hashPassword, verifyPassword } from "@/lib/auth";
import { db, nowIso } from "@/lib/db";

export const runtime = "nodejs";

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return jsonError("Authentication required", 401, { code: "auth_required" });

  let body: { fullName?: string; headline?: string; currentPassword?: string; newPassword?: string };
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  if (body.newPassword) {
    if (body.newPassword.length < 8) return jsonError("New password must be at least 8 characters", 422);
    if (!body.currentPassword) return jsonError("Enter your current password to change it", 422);
    const row = db.prepare(`SELECT password_hash FROM users WHERE id = ?`).get(user.id) as { password_hash: string };
    if (!verifyPassword(body.currentPassword, row.password_hash)) return jsonError("Current password is incorrect", 403);
    db.prepare(`UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`).run(
      hashPassword(body.newPassword),
      nowIso(),
      user.id
    );
  }

  if (typeof body.fullName === "string" || typeof body.headline === "string") {
    db.prepare(`UPDATE users SET full_name = ?, headline = ?, updated_at = ? WHERE id = ?`).run(
      (body.fullName ?? user.fullName).slice(0, 120),
      (body.headline ?? user.headline).slice(0, 160),
      nowIso(),
      user.id
    );
  }

  return NextResponse.json({ ok: true });
}

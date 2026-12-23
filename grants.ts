import crypto from "node:crypto";
import { APP_SECRET } from "./config";

interface GrantPayload {
  docId: string;
  uid: string;
  action: "print";
  exp: number;
}

export function signGrant(docId: string, uid: string, ttlMs = 15 * 60_000): string {
  const payload: GrantPayload = { docId, uid, action: "print", exp: Date.now() + ttlMs };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", APP_SECRET).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyGrant(token: string | undefined | null): GrantPayload | null {
  if (!token || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", APP_SECRET).update(body).digest("base64url");
  const a = Buffer.from(sig ?? "");
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as GrantPayload;
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

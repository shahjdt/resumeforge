"use client";

export interface ApiError {
  error: string;
  code?: string;
  status: number;
  documentId?: string;
  action?: string;
}

export async function api<T = unknown>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init.body ? { "content-type": "application/json" } : {}),
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  if (!res.ok) {
    const body = (json ?? {}) as Record<string, unknown>;
    const err: ApiError = {
      error: (body.error as string) || `Request failed (${res.status})`,
      code: body.code as string | undefined,
      status: res.status,
      documentId: body.documentId as string | undefined,
      action: body.action as string | undefined,
    };
    throw err;
  }
  return json as T;
}

export const isApiError = (e: unknown): e is ApiError =>
  typeof e === "object" && e !== null && "error" in e && "status" in e;

export { formatDate, formatMoney, relativeTime } from "./format";


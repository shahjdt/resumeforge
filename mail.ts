import fs from "node:fs";
import path from "node:path";
import { DATA_DIR, MAIL } from "./config";
import { db, newId, nowIso } from "./db";

export interface SendResult {
  status: "sent" | "queued";
  id: string;
  note?: string;
}

/**
 * Sends the generated document by email.
 * With RESEND_API_KEY the file is delivered for real; otherwise it is written to
 * a local outbox and the user is told delivery is queued (never silently dropped).
 */
export async function sendDocumentEmail(opts: {
  to: string;
  subject: string;
  message: string;
  fileName: string;
  buffer: Buffer;
  userId: string;
  documentId: string;
}): Promise<SendResult> {
  const id = "mail_" + newId();
  let status: "sent" | "queued" = "queued";
  let providerId: string | null = null;
  let error: string | null = null;
  let filePath: string | null = null;

  if (MAIL.resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          authorization: `Bearer ${MAIL.resendKey}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          from: MAIL.from,
          to: [opts.to],
          subject: opts.subject,
          text: opts.message,
          attachments: [{ filename: opts.fileName, content: opts.buffer.toString("base64") }],
        }),
        signal: AbortSignal.timeout(20_000),
      });
      const json = (await res.json()) as { id?: string; message?: string };
      if (res.ok && json.id) {
        status = "sent";
        providerId = json.id;
      } else {
        error = json.message ?? `provider status ${res.status}`;
      }
    } catch (e) {
      error = e instanceof Error ? e.message : "send failed";
    }
  } else {
    error = "SMTP/Resend not configured — queued locally";
  }

  if (status === "queued") {
    const dir = path.join(DATA_DIR, "outbox");
    fs.mkdirSync(dir, { recursive: true });
    filePath = path.join(dir, `${id}-${opts.fileName}`);
    fs.writeFileSync(filePath, opts.buffer);
  }

  db.prepare(
    `INSERT INTO mail_outbox (id, user_id, document_id, to_email, subject, message, file_name, file_path, status, provider_id, error, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
  ).run(
    id,
    opts.userId,
    opts.documentId,
    opts.to,
    opts.subject,
    opts.message,
    opts.fileName,
    filePath,
    status,
    providerId,
    error,
    nowIso()
  );

  return {
    status,
    id,
    note:
      status === "sent"
        ? `Sent to ${opts.to}`
        : "Delivery queued: no mail provider is configured on this deployment, so the file was saved to the outbox.",
  };
}

export function getOutboxItem(id: string) {
  return db.prepare(`SELECT * FROM mail_outbox WHERE id = ?`).get(id) as
    | {
        id: string;
        to_email: string;
        subject: string;
        file_name: string;
        file_path: string | null;
        status: string;
        created_at: string;
      }
    | undefined;
}

-- ResumeForge schema (SQLite, WAL)
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name     TEXT NOT NULL DEFAULT '',
  headline      TEXT NOT NULL DEFAULT '',
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS documents (
  id          TEXT PRIMARY KEY,
  user_id     TEXT,
  guest_id    TEXT,
  type        TEXT NOT NULL CHECK (type IN ('resume','cv','cover')),
  title       TEXT NOT NULL DEFAULT 'Untitled',
  template    TEXT NOT NULL DEFAULT 'apex',
  data        TEXT NOT NULL,
  score       INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  claimed_at  TEXT,
  deleted_at  TEXT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_documents_user ON documents(user_id, deleted_at);
CREATE INDEX IF NOT EXISTS idx_documents_guest ON documents(guest_id);

-- Each row is one $5 one-time payment ("export credit"). A credit is
-- single-use: it unlocks exactly one export, print or email delivery.
CREATE TABLE IF NOT EXISTS payments (
  id                TEXT PRIMARY KEY,
  user_id           TEXT NOT NULL,
  document_id       TEXT NOT NULL,
  action            TEXT NOT NULL,               -- pdf | docx | print | email
  status            TEXT NOT NULL,               -- pending | paid | failed | expired
  amount_cents      INTEGER NOT NULL,
  currency          TEXT NOT NULL,
  provider          TEXT NOT NULL,               -- stripe | sandbox
  checkout_id       TEXT UNIQUE,                 -- provider session id (idempotency key)
  payment_intent    TEXT,
  receipt_email     TEXT,
  created_at        TEXT NOT NULL,
  paid_at           TEXT,
  used_at           TEXT,
  used_action       TEXT,
  meta              TEXT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_payments_user ON payments(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_payments_doc ON payments(document_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);

-- Outbox for emailed documents. Real delivery when RESEND_API_KEY is set,
-- otherwise the generated file is queued and downloadable here.
CREATE TABLE IF NOT EXISTS mail_outbox (
  id          TEXT PRIMARY KEY,
  user_id     TEXT,
  document_id TEXT,
  to_email    TEXT NOT NULL,
  subject     TEXT NOT NULL,
  message     TEXT,
  file_name   TEXT,
  file_path   TEXT,
  status      TEXT NOT NULL,                    -- sent | queued
  provider_id TEXT,
  error       TEXT,
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
  id          TEXT PRIMARY KEY,
  user_id     TEXT,
  document_id TEXT,
  type        TEXT NOT NULL,
  meta        TEXT,
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_user ON events(user_id, created_at);

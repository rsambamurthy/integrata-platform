-- The kit's own tables (server-kit 0.11.0). Run with runKitMigrations(); recorded in kit_migrations.

-- Sign-in sessions: the cookie holds a random token; the table holds its SHA-256.
CREATE TABLE IF NOT EXISTS kit_sessions (
  id            TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL,
  tenant_id     TEXT,
  mfa_done      BOOLEAN NOT NULL DEFAULT false,
  amr           TEXT[] NOT NULL DEFAULT '{}',
  sso           BOOLEAN NOT NULL DEFAULT false,
  platform      BOOLEAN NOT NULL DEFAULT false,
  user_agent    TEXT NOT NULL DEFAULT '',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at    TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS kit_sessions_user ON kit_sessions (user_id);
CREATE INDEX IF NOT EXISTS kit_sessions_expires ON kit_sessions (expires_at);

-- The audit log: append-only. Products should also REVOKE UPDATE, DELETE on it from the app's role where they can.
CREATE TABLE IF NOT EXISTS kit_audit_log (
  id            BIGSERIAL PRIMARY KEY,
  tenant_id     TEXT,
  at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  actor_type    TEXT NOT NULL,
  actor_id      TEXT,
  actor_name    TEXT,
  action        TEXT NOT NULL,
  subject_type  TEXT,
  subject_id    TEXT,
  detail        JSONB,
  ip            TEXT
);
CREATE INDEX IF NOT EXISTS kit_audit_tenant_at ON kit_audit_log (tenant_id, at DESC);
CREATE INDEX IF NOT EXISTS kit_audit_subject ON kit_audit_log (tenant_id, subject_type, subject_id, at DESC);

-- Stop the audit log being changed even by mistake in the app's code: updates and deletes raise an error.
-- Retention sweeps go through kit_audit_purge(), which is the only way rows are removed.
CREATE OR REPLACE FUNCTION kit_audit_no_change() RETURNS trigger AS $$
BEGIN
  IF current_setting('kit.audit_purge', true) = 'on' AND TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RAISE EXCEPTION 'kit_audit_log is append-only';
END $$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS kit_audit_no_change ON kit_audit_log;
CREATE TRIGGER kit_audit_no_change BEFORE UPDATE OR DELETE ON kit_audit_log FOR EACH ROW EXECUTE FUNCTION kit_audit_no_change();

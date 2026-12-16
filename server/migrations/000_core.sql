-- 000_core.sql: shared tables (DESIGN.md Sections 5, 6, 7, 8).
--
-- The user-id columns below (updated_by, changed_by, user_id, owner_id) are plain
-- INTEGERs, not REFERENCES user(id): the user table is created later, in 001_iam.sql,
-- and SQLite refuses every insert into a table whose foreign key names a missing
-- table. Services check that the user exists.

-- Settings (DESIGN.md Section 5). Keys are "<module>.<name>"; values are JSON.
CREATE TABLE setting (
  key         TEXT PRIMARY KEY,
  value_json  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  updated_by  INTEGER
);

CREATE TABLE setting_history (
  id          INTEGER PRIMARY KEY,
  key         TEXT NOT NULL,
  old_json    TEXT,
  new_json    TEXT NOT NULL,
  changed_at  TEXT NOT NULL,
  changed_by  INTEGER
);
CREATE INDEX setting_history_key ON setting_history(key, changed_at);
-- @append-only setting_history

-- Every published event, so ops can trace what happened (DESIGN.md Section 6.1).
CREATE TABLE domain_event (
  id           INTEGER PRIMARY KEY,
  type         TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  created_at   TEXT NOT NULL
);
CREATE INDEX domain_event_type ON domain_event(type, created_at);
-- @append-only domain_event

-- Scheduler runs (DESIGN.md Section 6.2). run_key makes a job run at most once per key.
CREATE TABLE job_run (
  id           INTEGER PRIMARY KEY,
  job          TEXT NOT NULL,
  run_key      TEXT NOT NULL,
  status       TEXT NOT NULL CHECK (status IN ('RUNNING','DONE','FAILED')),
  attempts     INTEGER NOT NULL DEFAULT 1,
  started_at   TEXT NOT NULL,
  finished_at  TEXT,
  error        TEXT,
  UNIQUE (job, run_key)
);
CREATE INDEX job_run_job ON job_run(job, started_at);

-- In-app notification feed (DESIGN.md Section 7).
CREATE TABLE notification (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL,
  kind        TEXT NOT NULL,
  title       TEXT NOT NULL,
  body        TEXT NOT NULL DEFAULT '',
  ref_type    TEXT,
  ref_id      TEXT,
  created_at  TEXT NOT NULL,
  read_at     TEXT
);
CREATE INDEX notification_user ON notification(user_id, id);
CREATE INDEX notification_unread ON notification(user_id) WHERE read_at IS NULL;

-- Uploaded photos (DESIGN.md Section 8): JPEG/PNG only, at most 5 MB, stored outside
-- the web root and served only through GET /api/v1/uploads/:id.
CREATE TABLE upload (
  id          TEXT PRIMARY KEY,            -- UUID
  owner_id    INTEGER NOT NULL,
  mime        TEXT NOT NULL CHECK (mime IN ('image/jpeg','image/png')),
  size_bytes  INTEGER NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 5242880),
  sha256      TEXT NOT NULL,
  created_at  TEXT NOT NULL
);
CREATE INDEX upload_owner ON upload(owner_id);

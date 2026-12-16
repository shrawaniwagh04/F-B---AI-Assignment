-- 001_iam.sql: MOD-01 IAM, Identity & Accounts (IAM design Section 4).
-- Accounts with one role each (Q-38 default), phone + OTP login (Q-36 default),
-- server sessions stored as token hashes (IAM-SEC-05), and the identity keys
-- MOD-04 uses for "one trial per person" (Q-07 default, IAM-SEC-08: hashes only).

CREATE TABLE user (
  id             INTEGER PRIMARY KEY,
  role           TEXT NOT NULL CHECK (role IN ('SUBSCRIBER','COOK','RIDER','OPS','FINANCE')),
  name           TEXT NOT NULL,
  phone          TEXT NOT NULL UNIQUE,          -- E.164, e.g. +919812345678 (login identifier)
  email          TEXT,
  status         TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','DEACTIVATED')),
  created_at     TEXT NOT NULL,
  created_by     INTEGER REFERENCES user(id),   -- NULL for self sign-up and the seeded first ops user
  deactivated_at TEXT,
  deactivated_by INTEGER REFERENCES user(id)
);
CREATE INDEX user_role_status ON user(role, status);

CREATE TABLE otp_challenge (
  id             INTEGER PRIMARY KEY,
  phone          TEXT NOT NULL,
  purpose        TEXT NOT NULL CHECK (purpose IN ('SIGNUP','LOGIN')),
  code_hash      TEXT NOT NULL,                 -- SHA-256(code + id)
  expires_at     TEXT NOT NULL,
  attempts       INTEGER NOT NULL DEFAULT 0,
  consumed_at    TEXT,
  created_at     TEXT NOT NULL
);
CREATE INDEX otp_phone ON otp_challenge(phone, created_at);

CREATE TABLE session (
  id             INTEGER PRIMARY KEY,
  user_id        INTEGER NOT NULL REFERENCES user(id),
  token_hash     TEXT NOT NULL UNIQUE,          -- SHA-256 of the bearer token
  app            TEXT NOT NULL CHECK (app IN ('CUSTOMER','COOK','RIDER','OPS')),
  device_id_hash TEXT,
  created_at     TEXT NOT NULL,
  last_seen_at   TEXT NOT NULL,
  expires_at     TEXT NOT NULL,
  ended_at       TEXT,
  end_reason     TEXT CHECK (end_reason IN ('LOGOUT','DEACTIVATED','OPS_REVOKED','EXPIRED'))
);
CREATE INDEX session_user ON session(user_id) WHERE ended_at IS NULL;

CREATE TABLE identity_key (                    -- used by MOD-04 trial check
  id             INTEGER PRIMARY KEY,
  user_id        INTEGER NOT NULL REFERENCES user(id),
  kind           TEXT NOT NULL CHECK (kind IN ('PHONE','DEVICE','PAYMENT')),
  value_hash     TEXT NOT NULL,                 -- SHA-256 of normalised value
  created_at     TEXT NOT NULL,
  UNIQUE (user_id, kind, value_hash)
);
CREATE INDEX identity_key_lookup ON identity_key(kind, value_hash);

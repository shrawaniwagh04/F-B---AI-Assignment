-- 003_sub.sql: MOD-03 SUB, Discovery & Subscription (SUB design Section 4).
-- Calendar-month lunch subscriptions (Q-41 default) with a frozen price (D-09, D-12), groups as
-- members of one subscription (Q-04 default), and the purchase unit FIN collects payment for.

CREATE TABLE saved_address (
  id             INTEGER PRIMARY KEY,
  user_id        INTEGER NOT NULL REFERENCES user(id),
  label          TEXT NOT NULL,                 -- "Office", "Home"
  address        TEXT NOT NULL,
  lat            REAL NOT NULL,
  lng            REAL NOT NULL,
  drop_note      TEXT,                          -- FR-42
  reception_only INTEGER NOT NULL DEFAULT 0 CHECK (reception_only IN (0,1)),
  created_at     TEXT NOT NULL,
  deleted_at     TEXT                           -- hidden from the list; kept because meals and subscriptions refer to it
);
CREATE INDEX saved_address_user ON saved_address(user_id);

CREATE TABLE dietary_need (
  user_id   INTEGER NOT NULL REFERENCES user(id),
  code      TEXT NOT NULL,                      -- JAIN | VEG | PEANUT | TREE_NUT | DAIRY | GLUTEN | SOY | SESAME | EGG
  PRIMARY KEY (user_id, code)
);
CREATE TABLE dietary_note (
  user_id    INTEGER PRIMARY KEY REFERENCES user(id),
  note       TEXT CHECK (note IS NULL OR length(note) <= 200),
  updated_at TEXT NOT NULL
);

CREATE TABLE subscription (
  id                 INTEGER PRIMARY KEY,
  owner_id           INTEGER NOT NULL REFERENCES user(id),
  cook_id            INTEGER NOT NULL REFERENCES cook_profile(user_id),
  period_month       TEXT NOT NULL,             -- 'YYYY-MM'
  start_date         TEXT NOT NULL,
  end_date           TEXT NOT NULL,             -- last day of period_month
  address_id         INTEGER NOT NULL REFERENCES saved_address(id),
  price_version_id   INTEGER NOT NULL REFERENCES price_version(id),
  cook_price_paise   INTEGER NOT NULL,          -- frozen (D-12)
  commission_paise   INTEGER NOT NULL,          -- frozen (D-09)
  meal_price_paise   INTEGER NOT NULL,          -- cook + commission
  diet_mismatch_ack  INTEGER NOT NULL DEFAULT 0,
  renewed_from_id    INTEGER REFERENCES subscription(id),
  status             TEXT NOT NULL CHECK (status IN ('PENDING_PAYMENT','ACTIVE','ENDED','CANCELLED')),
  cancel_reason      TEXT CHECK (cancel_reason IS NULL OR cancel_reason IN ('PAYMENT_FAILED','HOLD_EXPIRED','OPS_ENDED')),
  created_at         TEXT NOT NULL,
  activated_at       TEXT
);
CREATE INDEX sub_owner ON subscription(owner_id, period_month);
CREATE INDEX sub_cook  ON subscription(cook_id, period_month, status);

CREATE TABLE subscription_member (              -- owner is always a member
  subscription_id  INTEGER NOT NULL REFERENCES subscription(id),
  user_id          INTEGER NOT NULL REFERENCES user(id),
  from_date        TEXT NOT NULL,               -- first meal date for this member
  status           TEXT NOT NULL CHECK (status IN ('PENDING_PAYMENT','ACTIVE','CANCELLED')),
  PRIMARY KEY (subscription_id, user_id)
);
CREATE INDEX sub_member_user ON subscription_member(user_id);

CREATE TABLE subscription_purchase (            -- the unit MOD-13 collects payment for
  id                   INTEGER PRIMARY KEY,
  subscription_id      INTEGER NOT NULL REFERENCES subscription(id),
  kind                 TEXT NOT NULL CHECK (kind IN ('INITIAL','ADD_MEMBER')),
  member_ids_json      TEXT NOT NULL,
  working_days         INTEGER NOT NULL,
  meals                INTEGER NOT NULL,        -- members × working days
  gross_paise          INTEGER NOT NULL,        -- meals × meal_price
  credit_applied_paise INTEGER NOT NULL,
  due_paise            INTEGER NOT NULL,        -- gross − credit
  hold_expires_at      TEXT NOT NULL,
  status               TEXT NOT NULL CHECK (status IN ('PENDING','PAID','FAILED','EXPIRED')),
  created_at           TEXT NOT NULL
);
CREATE INDEX purchase_hold ON subscription_purchase(status, hold_expires_at);

CREATE TABLE group_invite (
  id               INTEGER PRIMARY KEY,
  owner_id         INTEGER NOT NULL REFERENCES user(id),
  subscription_id  INTEGER REFERENCES subscription(id),
  phone            TEXT NOT NULL,
  token_hash       TEXT NOT NULL UNIQUE,
  expires_at       TEXT NOT NULL,               -- 72 hours
  accepted_by      INTEGER REFERENCES user(id),
  accepted_at      TEXT
);
CREATE INDEX group_invite_owner ON group_invite(owner_id);

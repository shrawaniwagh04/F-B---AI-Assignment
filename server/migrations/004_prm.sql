-- 004_prm.sql: MOD-04 PRM tables (PRM design Section 4). Pulled forward into slot 3 (PRM-T-01)
-- because meal.trial_id references trial (PLAN.md Section 3).

CREATE TABLE trial (
  id           INTEGER PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES user(id),
  cook_id      INTEGER NOT NULL REFERENCES cook_profile(user_id),
  address_id   INTEGER NOT NULL REFERENCES saved_address(id),
  start_date   TEXT NOT NULL,
  end_date     TEXT NOT NULL,                -- same as start_date when trialMeals = 1
  status       TEXT NOT NULL CHECK (status IN ('ACTIVE','ENDED','CONVERTED')),
  granted_at   TEXT NOT NULL,
  converted_subscription_id INTEGER REFERENCES subscription(id)
);
CREATE INDEX trial_user ON trial(user_id);

CREATE TABLE trial_identity (                -- keys captured at grant time (PRM-WF-01 step 5)
  trial_id    INTEGER NOT NULL REFERENCES trial(id),
  kind        TEXT NOT NULL CHECK (kind IN ('PHONE','DEVICE','PAYMENT')),
  value_hash  TEXT NOT NULL,
  PRIMARY KEY (trial_id, kind, value_hash)
);
CREATE INDEX trial_identity_lookup ON trial_identity(kind, value_hash);

CREATE TABLE trial_refusal (                 -- abuse visibility for ops (PRM-SEC-01)
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,
  matched_kind TEXT NOT NULL,
  matched_trial_id INTEGER,
  created_at TEXT NOT NULL
);

CREATE TABLE referral_code (
  user_id    INTEGER PRIMARY KEY REFERENCES user(id),
  code       TEXT NOT NULL UNIQUE,           -- 10 chars, Crockford base32, random
  created_at TEXT NOT NULL
);

CREATE TABLE referral (
  id            INTEGER PRIMARY KEY,
  referrer_id   INTEGER NOT NULL REFERENCES user(id),
  referee_id    INTEGER NOT NULL UNIQUE REFERENCES user(id),   -- one referral per friend
  status        TEXT NOT NULL CHECK (status IN ('PENDING','QUALIFIED','REWARDED','REJECTED')),
  reject_reason TEXT,
  reward_paise  INTEGER,
  reward_to     TEXT,                        -- REFERRER | REFEREE | BOTH
  qualified_at  TEXT,
  qualifying_subscription_id INTEGER REFERENCES subscription(id),
  ledger_entry_ids_json TEXT,
  created_at    TEXT NOT NULL
);

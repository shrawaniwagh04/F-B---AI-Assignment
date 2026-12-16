-- 013_fin.sql: MOD-13 FIN, payments, ledger and payouts (FIN design Section 4).
-- Pulled forward into slot 3 (FIN-T-01). Ledger and gateway events are insert-only (FIN-RL-05,
-- FIN-SEC-06); every transaction's lines sum to 0 (checked in modules/fin/ledger.js and R-0).

CREATE TABLE payment (
  id                 INTEGER PRIMARY KEY,
  purchase_id        INTEGER NOT NULL REFERENCES subscription_purchase(id),
  gateway            TEXT NOT NULL,
  gateway_order_id   TEXT UNIQUE,
  gateway_payment_id TEXT UNIQUE,
  amount_paise       INTEGER NOT NULL CHECK (amount_paise > 0),
  status             TEXT NOT NULL CHECK (status IN ('CREATED','SUCCEEDED','FAILED','REFUNDED','PARTIALLY_REFUNDED')),
  idempotency_key    TEXT NOT NULL UNIQUE,
  created_at         TEXT NOT NULL,
  updated_at         TEXT NOT NULL
);
CREATE INDEX payment_purchase ON payment(purchase_id);

CREATE TABLE payment_event (
  id               INTEGER PRIMARY KEY,
  payment_id       INTEGER,
  gateway_event_id TEXT UNIQUE,
  type             TEXT NOT NULL,
  body_json        TEXT NOT NULL,
  signature_ok     INTEGER NOT NULL,
  received_at      TEXT NOT NULL
);
-- @append-only payment_event

CREATE TABLE refund (
  id                INTEGER PRIMARY KEY,
  subscriber_id     INTEGER NOT NULL,
  payment_id        INTEGER NOT NULL REFERENCES payment(id),
  amount_paise      INTEGER NOT NULL CHECK (amount_paise > 0),
  gateway_refund_id TEXT,
  idempotency_key   TEXT NOT NULL UNIQUE,
  status            TEXT NOT NULL CHECK (status IN ('REQUESTED','SUCCEEDED','FAILED')),
  requested_by      INTEGER NOT NULL,
  created_at        TEXT NOT NULL
);

CREATE TABLE ledger_txn (
  id              INTEGER PRIMARY KEY,
  type            TEXT NOT NULL CHECK (type IN ('ADVANCE','MEAL_CHARGE','NON_BILLABLE_CREDIT','COOK_EARNING_UNBILLED',
                     'TRIAL_COST','COMPENSATION','FAULT_DEDUCTION','REFERRAL_REWARD','PAYOUT','REFUND','BOX_CHARGE','REVERSAL')),
  source_type     TEXT NOT NULL,
  source_id       INTEGER NOT NULL,
  reversal_of     INTEGER REFERENCES ledger_txn(id),
  idempotency_key TEXT NOT NULL UNIQUE,
  note            TEXT,                    -- reason of a hand-made txn (reversal), FIN-TC-37; not in design 4
  created_at      TEXT NOT NULL,
  created_by      INTEGER REFERENCES user(id)
);
CREATE INDEX ledger_txn_created ON ledger_txn(created_at);
CREATE INDEX ledger_txn_source ON ledger_txn(source_type, source_id);
-- @append-only ledger_txn

CREATE TABLE ledger_line (
  id            INTEGER PRIMARY KEY,
  txn_id        INTEGER NOT NULL REFERENCES ledger_txn(id),
  account       TEXT NOT NULL,
  party_id      INTEGER,
  amount_paise  INTEGER NOT NULL
);
CREATE INDEX ledger_line_acct ON ledger_line(account, party_id);
CREATE INDEX ledger_line_txn ON ledger_line(txn_id);
-- @append-only ledger_line

CREATE TABLE payout (
  id               INTEGER PRIMARY KEY,
  cook_id          INTEGER NOT NULL REFERENCES cook_profile(user_id),
  period_start     TEXT NOT NULL,
  period_end       TEXT NOT NULL,
  earnings_paise   INTEGER NOT NULL,
  deductions_paise INTEGER NOT NULL,
  carried_in_paise INTEGER NOT NULL,
  net_paise        INTEGER NOT NULL CHECK (net_paise >= 0),
  status           TEXT NOT NULL CHECK (status IN ('PENDING','PAID','SKIPPED_ZERO')),
  payment_reference TEXT,
  paid_at          TEXT,
  paid_by          INTEGER REFERENCES user(id),
  UNIQUE (cook_id, period_start)
);

CREATE TABLE cook_bank (
  cook_id        INTEGER PRIMARY KEY REFERENCES cook_profile(user_id),
  account_name   TEXT NOT NULL,
  account_number TEXT NOT NULL,
  ifsc           TEXT NOT NULL,
  updated_at     TEXT NOT NULL,
  updated_by     INTEGER NOT NULL
);

CREATE TABLE rider_liability (                   -- memo only (Q-48)
  id           INTEGER PRIMARY KEY,
  rider_id     INTEGER NOT NULL,
  incident_id  INTEGER NOT NULL UNIQUE,
  amount_paise INTEGER NOT NULL,
  created_at   TEXT NOT NULL,
  reversed_at  TEXT
);

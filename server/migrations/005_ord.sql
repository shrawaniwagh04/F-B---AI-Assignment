-- 005_ord.sql: MOD-06 ORD, the meal table and its history (ORD design Section 4).
-- Pulled forward into slot 3 (ORD-T-01). One lunch, one person, one working day; only
-- ord.transition writes meal.status; meal_event is insert-only.
--
-- Doc conflict (reported): design 4 makes `code` UNIQUE but builds it from a *daily* sequence
-- (design 5.2), which repeats every day. Built as UNIQUE (date, code).

CREATE TABLE meal (
  id                  INTEGER PRIMARY KEY,
  code                TEXT NOT NULL,                 -- box label, e.g. 'D7K2-0142'
  date                TEXT NOT NULL,                 -- working day, IST
  subscription_id     INTEGER REFERENCES subscription(id),
  purchase_id         INTEGER REFERENCES subscription_purchase(id),
  trial_id            INTEGER REFERENCES trial(id),
  subscriber_id       INTEGER NOT NULL REFERENCES user(id),
  cook_id             INTEGER NOT NULL REFERENCES cook_profile(user_id),
  original_cook_id    INTEGER NOT NULL REFERENCES cook_profile(user_id),
  delivery_address_id INTEGER NOT NULL REFERENCES saved_address(id),
  cutoff_at           TEXT NOT NULL,
  diet_snapshot_json  TEXT NOT NULL,
  cook_price_paise    INTEGER NOT NULL,
  commission_paise    INTEGER NOT NULL,
  meal_price_paise    INTEGER NOT NULL,
  current_cook_price_paise INTEGER NOT NULL,
  status              TEXT NOT NULL CHECK (status IN ('HELD','SCHEDULED','SKIPPED','PAUSED','LOCKED',
                         'CANCELLED_LATE','READY','OUT_FOR_DELIVERY','DELIVERED','FAILED','UNFULFILLED','CANCELLED_BY_OPS')),
  ready_at            TEXT,
  rider_arrived_at    TEXT,
  picked_up_at        TEXT,
  delivered_at        TEXT,
  delivered_to        TEXT CHECK (delivered_to IN ('PERSON','RECEPTION')),
  rider_id            INTEGER REFERENCES user(id),
  settled_at          TEXT,
  created_at          TEXT NOT NULL,
  updated_at          TEXT NOT NULL,
  UNIQUE (subscriber_id, date),
  UNIQUE (date, code)
);
CREATE INDEX meal_cook_date ON meal(cook_id, date, status);
CREATE INDEX meal_cutoff    ON meal(status, cutoff_at);
CREATE INDEX meal_sub       ON meal(subscription_id);
CREATE INDEX meal_purchase  ON meal(purchase_id);

CREATE TABLE meal_event (
  id          INTEGER PRIMARY KEY,
  meal_id     INTEGER NOT NULL,                      -- no FK: HELD rows are deleted on release, their history stays
  from_status TEXT,
  to_status   TEXT NOT NULL,
  at          TEXT NOT NULL,
  actor_id    INTEGER REFERENCES user(id),
  source      TEXT NOT NULL,
  note        TEXT
);
CREATE INDEX meal_event_meal ON meal_event(meal_id);
-- @append-only meal_event

CREATE TABLE cook_rank (
  cook_id     INTEGER PRIMARY KEY REFERENCES cook_profile(user_id),
  score       REAL NOT NULL,
  rating_part REAL NOT NULL,
  boost_part  REAL NOT NULL,
  updated_at  TEXT NOT NULL
);

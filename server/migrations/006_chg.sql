-- 006_chg.sql: MOD-05 CHG, subscription changes (CHG design Section 4).
-- Every change request, accepted or refused, is one insert-only meal_change row (CHG-RL-06, CHG-SEC-04).
-- meal_change.meal_id has no foreign key, like meal_event: a refused change may name a HELD meal
-- that is later deleted when its purchase is released.

CREATE TABLE pause (
  id              INTEGER PRIMARY KEY,
  subscription_id INTEGER NOT NULL REFERENCES subscription(id),
  user_id         INTEGER NOT NULL REFERENCES user(id),
  from_date       TEXT NOT NULL,
  to_date         TEXT NOT NULL,
  status          TEXT NOT NULL CHECK (status IN ('ACTIVE','ENDED_EARLY','CANCELLED')),
  created_at      TEXT NOT NULL,
  created_by      INTEGER NOT NULL REFERENCES user(id)
);
CREATE INDEX pause_sub ON pause(subscription_id, user_id);

CREATE TABLE meal_change (
  id             INTEGER PRIMARY KEY,
  meal_id        INTEGER NOT NULL,
  type           TEXT NOT NULL CHECK (type IN ('SKIP','UNDO_SKIP','PAUSE','RESUME','ADDRESS_CHANGE','UNDO_ADDRESS','LATE_CANCEL')),
  pause_id       INTEGER REFERENCES pause(id),
  requested_by   INTEGER NOT NULL REFERENCES user(id),
  requested_at   TEXT NOT NULL,
  cutoff_at      TEXT NOT NULL,
  accepted       INTEGER NOT NULL CHECK (accepted IN (0,1)),
  refusal_code   TEXT,
  from_status    TEXT,
  to_status      TEXT,
  new_address_id INTEGER REFERENCES saved_address(id)
);
CREATE INDEX meal_change_meal ON meal_change(meal_id);
CREATE INDEX meal_change_pause ON meal_change(pause_id);
-- @append-only meal_change

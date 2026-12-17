-- 007_bkp.sql: MOD-07 BKP, cook days off and backup decisions (BKP design Section 4).
-- backup_assignment is insert-only: one row per decision, with the candidates considered.

CREATE TABLE cook_unavailability (
  id           INTEGER PRIMARY KEY,
  cook_id      INTEGER NOT NULL REFERENCES cook_profile(user_id),
  date         TEXT NOT NULL,
  reason       TEXT NOT NULL CHECK (reason IN ('SICK','GAS_EMPTY','FESTIVAL','OTHER','DEACTIVATED')),
  note         TEXT,
  reported_at  TEXT NOT NULL,
  reported_by  INTEGER NOT NULL REFERENCES user(id),
  status       TEXT NOT NULL CHECK (status IN ('ACTIVE','WITHDRAWN')),
  withdrawn_at TEXT,
  processed_at TEXT                                -- backup run finished
);
CREATE UNIQUE INDEX unavail_active ON cook_unavailability(cook_id, date) WHERE status = 'ACTIVE';
CREATE INDEX unavail_date ON cook_unavailability(date);

CREATE TABLE backup_assignment (
  id                  INTEGER PRIMARY KEY,
  meal_id             INTEGER NOT NULL REFERENCES meal(id),
  unavailability_id   INTEGER REFERENCES cook_unavailability(id),
  original_cook_id    INTEGER NOT NULL,
  backup_cook_id      INTEGER,                     -- NULL when UNFULFILLED
  distance_km         REAL,
  candidates_json     TEXT NOT NULL,               -- cooks considered and why each was dropped
  method              TEXT NOT NULL CHECK (method IN ('AUTO','OPS_MANUAL')),
  reason_not_assigned TEXT CHECK (reason_not_assigned IN ('NO_DIET_MATCH','NO_CAPACITY','NONE_IN_RANGE','NO_ACTIVE_COOK')),
  decided_at          TEXT NOT NULL,
  decided_by          INTEGER REFERENCES user(id)  -- NULL = system
);
-- @append-only backup_assignment
CREATE INDEX backup_meal ON backup_assignment(meal_id);
CREATE INDEX backup_unavail ON backup_assignment(unavailability_id);

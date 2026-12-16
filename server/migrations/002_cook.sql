-- 002_cook.sql: MOD-02 COOK, Cook Profile, Menu & Pricing (COOK design Section 4).
-- One dish per working day (Q-14 default, D-16), meals per day (Q-15 default), a per-meal
-- price in whole rupees (D-08). Capacity and price versions are insert-only, which keeps the
-- history required by COOK-AC-04 and COOK-SEC-02.

CREATE TABLE cook_profile (
  user_id             INTEGER PRIMARY KEY REFERENCES user(id),
  display_name        TEXT NOT NULL,
  bio                 TEXT,
  kitchen_address     TEXT,                      -- full address: riders and ops only (Q-57 default)
  area_name           TEXT,                      -- shown to subscribers
  lat                 REAL,
  lng                 REAL,
  cooking_start_time  TEXT NOT NULL DEFAULT '09:00',   -- HH:MM IST (D-10, Q-11b)
  prev_start_time     TEXT,                      -- start time before the last change; used up to start_time_from
  start_time_from     TEXT,                      -- first date the current start time applies (today's cut-off never moves, ORD design 5.3)
  joined_at           TEXT NOT NULL,             -- FR-62
  status              TEXT NOT NULL DEFAULT 'INACTIVE' CHECK (status IN ('ACTIVE','INACTIVE')),
  updated_at          TEXT NOT NULL
);
CREATE INDEX cook_profile_status ON cook_profile(status);

CREATE TABLE cook_diet_capability (
  cook_id   INTEGER NOT NULL REFERENCES cook_profile(user_id),
  code      TEXT NOT NULL,                       -- JAIN | VEG | NO_PEANUT | … (setting cook.dietCapabilityCodes, Q-05)
  PRIMARY KEY (cook_id, code)
);

CREATE TABLE weekly_menu (
  id            INTEGER PRIMARY KEY,
  cook_id       INTEGER NOT NULL REFERENCES cook_profile(user_id),
  week_start    TEXT NOT NULL,                   -- Monday, YYYY-MM-DD
  status        TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','PUBLISHED')),
  published_at  TEXT,
  UNIQUE (cook_id, week_start)
);

CREATE TABLE menu_day (
  menu_id       INTEGER NOT NULL REFERENCES weekly_menu(id),
  date          TEXT NOT NULL,                   -- Mon..Fri of that week
  dish_name     TEXT NOT NULL CHECK (length(dish_name) BETWEEN 1 AND 80),
  description   TEXT CHECK (description IS NULL OR length(description) <= 300),
  updated_at    TEXT NOT NULL,
  PRIMARY KEY (menu_id, date)
);

CREATE TABLE capacity_version (
  id              INTEGER PRIMARY KEY,
  cook_id         INTEGER NOT NULL REFERENCES cook_profile(user_id),
  meals_per_day   INTEGER NOT NULL CHECK (meals_per_day >= 0),
  effective_from  TEXT NOT NULL,                 -- YYYY-MM-DD
  created_at      TEXT NOT NULL,
  created_by      INTEGER NOT NULL REFERENCES user(id)
);
CREATE INDEX capacity_cook ON capacity_version(cook_id, effective_from);
-- @append-only capacity_version

CREATE TABLE price_version (
  id              INTEGER PRIMARY KEY,
  cook_id         INTEGER NOT NULL REFERENCES cook_profile(user_id),
  price_paise     INTEGER NOT NULL CHECK (price_paise > 0 AND price_paise % 100 = 0),  -- whole rupees, per meal
  effective_at    TEXT NOT NULL,                 -- applies to purchases from this instant
  created_at      TEXT NOT NULL,
  created_by      INTEGER NOT NULL REFERENCES user(id)
);
CREATE INDEX price_cook ON price_version(cook_id, effective_at);
-- @append-only price_version

# MOD-02 COOK — Cook Profile, Menu & Pricing: Design

| Field | Value |
|---|---|
| Module | MOD-02 · Code `COOK` |
| Spec | [`spec.md`](spec.md) |
| Shared design | [`../DESIGN.md`](../DESIGN.md) (read first) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Summary

The cook keeps a profile (kitchen location, cooking start time, dietary capabilities), publishes one dish per working day per week, declares meals per day, and sets their own price. Price and capacity keep full history. Other modules read these values through `cook.service`.

## 2. Spec Deltas (v0.3)

| Spec item | v0.3 decision | Design |
|---|---|---|
| COOK-WF-04 step 1 (Q-02) | D-08: priced **per meal** × working days | `price_version.price_paise` is a **per-meal** price |
| COOK-WF-04 step 4 (Q-16a) | D-09: 10% **added on top**; cook gets 100% of their price | Customer sees `mealPrice = cookPrice + 10%` |
| COOK-WF-04 step 3, COOK-RL-03, COOK-EC-04 (Q-16b, C-4) | D-12: new price applies to existing subscribers **from their next month** | New price applies at once to new purchases and renewals. Every subscription freezes the price it was bought at (MOD-03), so paid months never change |
| COOK-WF-02 step 1 (Q-34) | D-16: Monday–Friday | Menu has 5 days, Mon–Fri |
| (new) | D-10: cut-off is 15 min before the cook starts cooking | Profile gets `cooking_start_time` (Q-11b default: per cook) |
| (new) | D-13, D-15: backup is nearest cook whose menu matches the diet | Profile keeps location and diet capabilities used by MOD-07 |

## 3. Interim Defaults

| Q | Default |
|---|---|
| Q-01 | Kitchen location is a map pin (lat/lng). Distance is straight-line (haversine) |
| Q-05 | Cook ticks which dietary needs they can always meet, from the fixed list in DESIGN.md Section 9 |
| Q-11b | Each cook sets `cooking_start_time`; default `09:00`; allowed `06:00`–`11:00` |
| Q-14 | One dish per working day, same for all subscribers. Next week due Friday 18:00. A day can be edited until that day's cut-off |
| Q-15 | Capacity is meals **per day**, same for every working day, from an effective date. Lowering below committed meals is refused |
| Q-57 | Subscribers see area name and distance, not the street address |

## 4. Data Model

```sql
CREATE TABLE cook_profile (
  user_id             INTEGER PRIMARY KEY REFERENCES user(id),
  display_name        TEXT NOT NULL,
  bio                 TEXT,
  kitchen_address     TEXT,                      -- full address: riders and ops only
  area_name           TEXT,                      -- shown to subscribers
  lat                 REAL,
  lng                 REAL,
  cooking_start_time  TEXT NOT NULL DEFAULT '09:00',   -- HH:MM IST (D-10, Q-11b)
  joined_at           TEXT NOT NULL,             -- FR-62
  status              TEXT NOT NULL DEFAULT 'INACTIVE' CHECK (status IN ('ACTIVE','INACTIVE')),
  updated_at          TEXT NOT NULL
);

CREATE TABLE cook_diet_capability (
  cook_id   INTEGER NOT NULL REFERENCES cook_profile(user_id),
  code      TEXT NOT NULL,                       -- JAIN | VEG | NO_PEANUT | NO_TREE_NUT | NO_DAIRY | NO_GLUTEN | NO_SOY | NO_SESAME | NO_EGG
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
  dish_name     TEXT NOT NULL,                   -- max 80 chars
  description   TEXT,                            -- max 300 chars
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

CREATE TABLE price_version (
  id              INTEGER PRIMARY KEY,
  cook_id         INTEGER NOT NULL REFERENCES cook_profile(user_id),
  price_paise     INTEGER NOT NULL CHECK (price_paise > 0 AND price_paise % 100 = 0),  -- whole rupees, per meal
  effective_at    TEXT NOT NULL,                 -- applies to purchases from this instant
  created_at      TEXT NOT NULL,
  created_by      INTEGER NOT NULL REFERENCES user(id)
);
CREATE INDEX price_cook ON price_version(cook_id, effective_at);
```

`capacity_version` and `price_version` are insert-only, which gives the history required by COOK-AC-04 and COOK-SEC-02.

## 5. Logic

### 5.1 Service functions used by other modules

| Function | Returns | Used by |
|---|---|---|
| `capacityOn(cookId, date)` | `meals_per_day` of the latest version with `effective_from ≤ date`, or 0 | ORD |
| `currentPrice(cookId)` | `{ priceVersionId, cookPricePaise, commissionPaise, mealPricePaise }` | SUB, PRM |
| `cutoffAt(cookId, date)` | `date + cooking_start_time − settings.cutoff.minutesBeforeCooking` as UTC instant | CHG, ORD |
| `dietMatches(cookId, needs[])` | true if every need maps to a capability the cook has | SUB, BKP |
| `menuFor(cookId, weekStart)` | published menu or null | SUB, ORD |
| `activeCooks()` | list with location, used by search and backup | SUB, BKP |

**Price split (D-09):** `commissionPaise = round_half_up(cookPricePaise × settings.fin.commissionPercent / 100)`, with `fin.commissionPercent = 10`. Because the cook price is whole rupees, the result is exact. `mealPricePaise = cookPricePaise + commissionPaise`.

**Diet need → capability map:** `JAIN → JAIN`, `VEG → VEG` (Jain implies veg), allergy `PEANUT → NO_PEANUT`, and so on. The free-text note is shown to the cook but is not matched.

### 5.2 Profile and activation (COOK-WF-01)
A cook profile becomes `ACTIVE` automatically when it has: lat/lng, kitchen address, area name, a capacity version, a price version. Until then it does not appear in search. Ops can set it `INACTIVE` (shown as "Hidden from search"); existing meals are unaffected.
A published menu is **not** an activation requirement: `activationMissing` lists only the five items above, and the setup checklist (COOK-S01) shows next week's menu as a separate step. (Decided 2026-12-16.)

### 5.3 Publish weekly menu (COOK-WF-02)
1. `PUT /cook/menus/:weekStart` saves a draft with up to 5 days (Mon–Fri). `weekStart` must be a Monday not in the past.
2. `POST …/publish` needs all 5 days filled. Sets `PUBLISHED`, `published_at`.
3. Editing a published day: allowed only while `now < cutoffAt(cook, date)`, else `409 AFTER_CUTOFF`. The day's meals show the new dish because MOD-06 reads the dish from the menu, not a copy.
4. Job `menuDeadline` (Friday 18:00, setting `cook.menuPublishDeadline`): every `ACTIVE` cook with no published menu for next week → event `menu.missing` (OPS alert). Subscribers see "Menu coming soon" for days with no published dish (COOK-EC-02).

### 5.4 Declare capacity (COOK-WF-03)
`POST /cook/capacity { mealsPerDay, effectiveFrom? }` (default `effectiveFrom = today`):
1. Validate whole number ≥ 0 (COOK-AC-02). Max 200 (sanity cap).
2. In `BEGIN IMMEDIATE`: `peak = ord.maxCommittedFrom(cookId, effectiveFrom)` (highest committed meal count on any working day from that date on).
3. If `mealsPerDay < peak` → `409 CAPACITY_BELOW_COMMITTED` with `details: { peak, days: [{date, committed}] }` (COOK-AC-03, COOK-EC-01).
4. Else insert the version. Capacity 0 is allowed when nothing is committed (COOK-EC-03).

### 5.5 Set price (COOK-WF-04)
`POST /cook/prices { priceRupees }` inserts a `price_version` with `effective_at = now`. Existing subscriptions keep their frozen snapshot (D-12). The screen shows: "New subscribers pay ₹X from now. Your current subscribers pay the new price from their next month."

## 6. API

| Method & path | Roles | Body / query | Result |
|---|---|---|---|
| `GET /cook/profile` | COOK | — | profile + capabilities + current capacity + current price + `activationMissing[]` |
| `PUT /cook/profile` | COOK | `{ displayName, bio, kitchenAddress, areaName, lat, lng, cookingStartTime }` | profile |
| `PUT /cook/diet-capabilities` | COOK | `{ codes: [] }` | list |
| `GET /cook/menus/:weekStart` | COOK | — | menu with days |
| `PUT /cook/menus/:weekStart` | COOK | `{ days: [{ date, dishName, description }] }` | menu |
| `POST /cook/menus/:weekStart/publish` | COOK | — | menu |
| `PATCH /cook/menus/:weekStart/days/:date` | COOK | `{ dishName, description }` | day |
| `GET /cook/capacity` | COOK | — | `{ current, history[] }` |
| `POST /cook/capacity` | COOK | `{ mealsPerDay, effectiveFrom? }` | version, or 409 |
| `GET /cook/prices` | COOK | — | `{ current, history[] }` |
| `POST /cook/prices` | **COOK only** | `{ priceRupees }` | version |
| `GET /cooks/:id` | SUBSCRIBER, OPS | — | public profile (area, distance, mealPrice, rating, capabilities) |
| `GET /cooks/:id/menu?week=` | SUBSCRIBER, OPS | — | published menu |
| `GET /ops/cooks` | OPS, FINANCE | `?status=` | list with capacity, price, address |
| `PATCH /ops/cooks/:id/status` | OPS | `{ status }` | profile |

There is no route by which ops can change a cook's price, menu or capacity (COOK-RL-01, COOK-AC-05).

## 7. Events and Jobs

| Event / job | Detail |
|---|---|
| `user.created` (listen) | Role COOK → insert empty `cook_profile` with `joined_at = now` |
| `cook.capacityChanged`, `cook.priceChanged` | Published after insert; OPS overview refresh |
| `menu.missing` | From job `menuDeadline` |

## 8. Screens

| ID | App | Screen | Contents |
|---|---|---|---|
| COOK-S01 | Cook | Setup checklist | Steps left before going live (location, price, capacity, menu) |
| COOK-S02 | Cook | Profile | Name, bio, address, area, map pin, cooking start time, dietary capabilities (checkboxes) |
| COOK-S03 | Cook | Weekly menu | Week picker; 5 rows (Mon–Fri) with dish and description; Publish; locked rows after cut-off |
| COOK-S04 | Cook | Capacity | Meals per day, effective date; on refusal shows "You already have 12 meals on Wed 23 Dec" |
| COOK-S05 | Cook | Price | Current price, customer price (+10%), history table, change form with the next-month note |
| COOK-S06 | Customer | Cook page (shared with SUB-S02) | Menu for this and next week |
| COOK-S07 | Ops | Cooks list | Status, capacity, price, menu published?, hide/show |

## 9. Security

| Spec control | Design |
|---|---|
| COOK-SEC-01 | Cook routes always use `req.user.id` as `cook_id`; no cook id in the path |
| COOK-SEC-02 | History tables are insert-only with `created_by` |
| COOK-SEC-03 | Public cook API omits `kitchen_address`, `lat`, `lng`; returns `areaName` and `distanceKm` (rounded to 0.1) |
| COOK-SEC-04 | Length limits; React escaping |

## 10. Acceptance Criteria → Tests

| AC | Test (`cook.test.js`) |
|---|---|
| COOK-AC-01 | Cook publishes menu → `GET /cooks/:id/menu` as subscriber returns 5 dishes |
| COOK-AC-02 | Capacity `-1`, `2.5`, `"x"` → 400 |
| COOK-AC-03 | Cook with 5 meals on a future Tuesday sets capacity 4 → 409 with `peak: 5` |
| COOK-AC-04 | Two price changes → history has 3 versions with dates; existing subscription's `priceSnapshot` unchanged |
| COOK-AC-05 | OPS token on `POST /cook/prices` → 403 |
| extra | Editing a dish after its cut-off → 409 |
| extra | `cutoffAt` for cook with start 08:30 on a date → 08:15 IST |

## 11. Open Items

Q-05, Q-11b, Q-14, Q-15 use defaults. Map tiles: OpenStreetMap via Leaflet (no geocoding API chosen).

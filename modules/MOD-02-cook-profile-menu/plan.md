# MOD-02 COOK — Cook Profile, Menu & Pricing: Build Plan

| Field | Value |
|---|---|
| Module | MOD-02 · Code `COOK` |
| Spec | [`spec.md`](spec.md) |
| Design | [`design.md`](design.md) |
| Shared plan | [`../PLAN.md`](../PLAN.md) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Goal

Cook profile (location, cooking start time, diet capabilities), one dish per working day per week, meals per day, and the cook's own per-meal price, with full history for capacity and price. Expose `cook.service` read functions that SUB, CHG, ORD, BKP, PRM and FIN use.

Follows v0.3: per-meal price (D-08), 10% added on top (D-09), new price from the subscriber's next month (D-12), Monday–Friday (D-16), cut-off from the cook's start time (D-10).

## 2. Prerequisites

| Needs | Why |
|---|---|
| MOD-01 IAM | Cook accounts, `auth()`, `guard()`, `user.created` event |
| CORE-T-09 | `core/calendar.js` (Mondays, working days, IST) |
| CORE-T-10 | `core/geo.js` (haversine distance) |
| CORE-T-08 | `core/money.js` (`roundHalfUp`) |
| Stub | `ord.maxCommittedFrom()` returns 0 until ORD-T-05 replaces it |

## 3. Build Order

1. Schema → 2. Read service for other modules → 3. Profile and activation → 4. Menu → 5. Capacity → 6. Price → 7. Public and ops routes → 8. Job → 9. Screens.

## 4. Tasks

| ID | Task | Files | Traces | Depends on |
|---|---|---|---|---|
| COOK-T-01 | Migration `002_cook.sql`: `cook_profile`, `cook_diet_capability`, `weekly_menu`, `menu_day`, `capacity_version`, `price_version`; insert-only triggers on the two version tables | `server/migrations/002_cook.sql` | design 4, COOK-SEC-02 | IAM-T-01 |
| COOK-T-02 | Settings: `cook.defaultCookingStartTime = 09:00`, `cook.menuPublishDeadline = FRI 18:00`, `cutoff.minutesBeforeCooking = 15`, `fin.commissionPercent = 10`; diet code list | `server/seed/settings.js` | Q-11b, Q-14, D-02, D-09 | CORE-T-04 |
| COOK-T-03 | Listen to `user.created`: role COOK → empty `cook_profile` (`INACTIVE`, `joined_at = now`) | `modules/cook/service.js` | COOK-WF-01 step 3, FR-62 | IAM-T-12 |
| COOK-T-04 | Service reads: `capacityOn`, `currentPrice` (commission split per D-09), `cutoffAt`, `dietMatches` (need → capability map, Jain implies veg), `menuFor`, `activeCooks` | `modules/cook/service.js`, `repo.js` | design 5.1 | COOK-T-01 |
| COOK-T-05 | `GET/PUT /cook/profile`, `PUT /cook/diet-capabilities`; validate start time 06:00–11:00; return `activationMissing[]` | `routes.js` | COOK-WF-01 | COOK-T-04 |
| COOK-T-06 | Auto-activation when lat/lng, address, area, a capacity version and a price version exist; `PATCH /ops/cooks/:id/status` to hide or show | `service.js` | design 5.2 | COOK-T-05 |
| COOK-T-07 | Menu draft `PUT /cook/menus/:weekStart` (Monday, not in the past, Mon–Fri only, length limits 80/300) and `GET` | `routes.js`, `service.js` | COOK-WF-02, COOK-SEC-04 | COOK-T-04 |
| COOK-T-08 | `POST …/publish` (all 5 days required) and `PATCH …/days/:date` (refused with 409 `AFTER_CUTOFF` at or after `cutoffAt`) | `service.js` | COOK-WF-02, D-10 | COOK-T-07 |
| COOK-T-09 | `POST /cook/capacity`, `GET /cook/capacity`: whole number 0–200; in `BEGIN IMMEDIATE` compare with `ord.maxCommittedFrom`; 409 `CAPACITY_BELOW_COMMITTED` with `peak` and `days[]`; publish `cook.capacityChanged` | `service.js` | COOK-WF-03, COOK-RL-02, COOK-EC-01, -03 | COOK-T-04 |
| COOK-T-10 | `POST /cook/prices` (COOK only, whole rupees > 0), `GET /cook/prices` with history; publish `cook.priceChanged` | `service.js` | COOK-WF-04, COOK-RL-01, -03, D-12 | COOK-T-04 |
| COOK-T-11 | Public routes `GET /cooks/:id`, `GET /cooks/:id/menu?week=`: no street address or lat/lng; `areaName`, `distanceKm` (0.1), `mealPricePaise` | `routes.js` | FR-04, COOK-SEC-03, Q-57 default | COOK-T-04 |
| COOK-T-12 | Ops list `GET /ops/cooks` (OPS, FINANCE) with capacity, price, address, menu-published flag | `routes.js` | design 6 | COOK-T-04 |
| COOK-T-13 | Job `menuDeadline` (setting `cook.menuPublishDeadline`): ACTIVE cooks with no published menu for next week → `menu.missing` | `modules/cook/jobs.js` | COOK-EC-02 | CORE-T-07 |
| COOK-T-14 | Seed: 3 cooks with location, price, capacity, diet capabilities, published menus for this and next week | `server/seed/cook.js` | — | IAM-T-16 |
| COOK-T-15 | Screens COOK-S01 to S05 (setup checklist, profile with map pin, weekly menu with locked rows, capacity with refusal text, price with customer price and next-month note) | `web/src/cook/` | COOK-WF-01 – 04 | CORE-T-14 |
| COOK-T-16 | Screen COOK-S07 ops cooks list with hide/show; COOK-S06 is built in SUB-T (shared cook page) | `web/src/ops/cooks/` | design 8 | COOK-T-12 |
| COOK-T-17 | Tests in `cook.test.js` (Section 5) | `modules/cook/cook.test.js` | COOK-AC-01 – 05 | all above |

## 5. Tests

| AC | Test | Task |
|---|---|---|
| COOK-AC-01 | Cook publishes menu → subscriber `GET /cooks/:id/menu` returns 5 dishes | COOK-T-08, T-11 |
| COOK-AC-02 | Capacity `-1`, `2.5`, `"x"` → 400 | COOK-T-09 |
| COOK-AC-03 | 5 meals on a future Tuesday, set capacity 4 → 409 with `peak: 5` (uses ORD once built; until then a fixture inserts meals) | COOK-T-09 |
| COOK-AC-04 | Two price changes → 3 versions with dates; an existing subscription's price snapshot is unchanged | COOK-T-10 |
| COOK-AC-05 | OPS token on `POST /cook/prices` → 403; no ops route edits price, menu or capacity | COOK-T-10 |
| extra | Editing a dish after its cut-off → 409 | COOK-T-08 |
| extra | `cutoffAt` for start 08:30 → 08:15 IST | COOK-T-04 |
| extra | `currentPrice` for ₹120 → cook 12000, commission 1200, meal 13200 paise | COOK-T-04 |

## 6. Settings and Seed

| Key | Default |
|---|---|
| `cook.defaultCookingStartTime` | `09:00` |
| `cook.menuPublishDeadline` | `FRI 18:00` |
| `cutoff.minutesBeforeCooking` | 15 |
| `fin.commissionPercent` | 10 |

## 7. Open Items Affecting the Build

| Q | Built as |
|---|---|
| Q-05 | Fixed diet list; cook ticks what they can always meet |
| Q-11b | Per-cook start time, default 09:00 |
| Q-14 | One dish a day; due Friday 18:00; editable until the day's cut-off |
| Q-15 | Meals per day; lowering below committed is refused |
| Q-57 | Subscribers see area and distance only |
| Map | OpenStreetMap via Leaflet; no geocoding API chosen |

## 8. Done When

- All COOK-AC tests pass.
- `cook.service` functions in design 5.1 are in place and used by SUB and later modules.
- The `ord.maxCommittedFrom` stub is replaced once ORD-T-05 is done, and COOK-AC-03 runs against real meals.

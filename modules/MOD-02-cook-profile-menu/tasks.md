# MOD-02 COOK — Cook Profile, Menu & Pricing: Task List

| Field | Value |
|---|---|
| Module | MOD-02 · Code `COOK` |
| Plan | [`plan.md`](plan.md) (files, traces and full task wording) |
| Spec / Design | [`spec.md`](spec.md) · [`design.md`](design.md) |
| Build slot | 2 (see [`../PLAN.md`](../PLAN.md) Section 2) |
| Size | 17 build tasks · 8 acceptance tests |
| Status | Slot 2 built (17 / 17); COOK-AC-04 snapshot check (COOK-TC-08) waits for SUB, COOK-AC-03 re-runs on real meals after ORD-T-05 |

Tick a box when the task is merged and its tests pass. This list adds no requirements; each item is a task from `plan.md` with the same ID. Generated from `plan.md`: if the plan changes, update this list to match.

## 1. Build Order

1. Schema → 2. Read service for other modules → 3. Profile and activation → 4. Menu → 5. Capacity → 6. Price → 7. Public and ops routes → 8. Job → 9. Screens.

## 2. Tasks

- [x] **COOK-T-01** Migration `002_cook.sql`: `cook_profile`, `cook_diet_capability`, `weekly_menu`, `menu_day`, `capacity_version`, `price_version`; insert-only triggers on the two version tables — needs IAM-T-01
- [x] **COOK-T-02** Settings: `cook.defaultCookingStartTime = 09:00`, `cook.menuPublishDeadline = FRI 18:00`, `cutoff.minutesBeforeCooking = 15`, `fin.commissionPercent = 10`; diet code list — needs CORE-T-04
- [x] **COOK-T-03** Listen to `user.created`: role COOK → empty `cook_profile` (`INACTIVE`, `joined_at = now`) — needs IAM-T-12
- [x] **COOK-T-04** Service reads: `capacityOn`, `currentPrice` (commission split per D-09), `cutoffAt`, `dietMatches` (need → capability map, Jain implies veg), `menuFor`, `activeCooks` — needs COOK-T-01
- [x] **COOK-T-05** `GET/PUT /cook/profile`, `PUT /cook/diet-capabilities`; validate start time 06:00–11:00; return `activationMissing[]` — needs COOK-T-04
- [x] **COOK-T-06** Auto-activation when lat/lng, address, area, a capacity version and a price version exist; `PATCH /ops/cooks/:id/status` to hide or show — needs COOK-T-05
- [x] **COOK-T-07** Menu draft `PUT /cook/menus/:weekStart` (Monday, not in the past, Mon–Fri only, length limits 80/300) and `GET` — needs COOK-T-04
- [x] **COOK-T-08** `POST …/publish` (all 5 days required) and `PATCH …/days/:date` (refused with 409 `AFTER_CUTOFF` at or after `cutoffAt`) — needs COOK-T-07
- [x] **COOK-T-09** `POST /cook/capacity`, `GET /cook/capacity`: whole number 0–200; in `BEGIN IMMEDIATE` compare with `ord.maxCommittedFrom`; 409 `CAPACITY_BELOW_COMMITTED` with `peak` and `days[]`; publish `cook.capacityChanged` — needs COOK-T-04
- [x] **COOK-T-10** `POST /cook/prices` (COOK only, whole rupees > 0), `GET /cook/prices` with history; publish `cook.priceChanged` — needs COOK-T-04
- [x] **COOK-T-11** Public routes `GET /cooks/:id`, `GET /cooks/:id/menu?week=`: no street address or lat/lng; `areaName`, `distanceKm` (0.1), `mealPricePaise` — needs COOK-T-04
- [x] **COOK-T-12** Ops list `GET /ops/cooks` (OPS, FINANCE) with capacity, price, address, menu-published flag — needs COOK-T-04
- [x] **COOK-T-13** Job `menuDeadline` (setting `cook.menuPublishDeadline`): ACTIVE cooks with no published menu for next week → `menu.missing` — needs CORE-T-07
- [x] **COOK-T-14** Seed: 3 cooks with location, price, capacity, diet capabilities, published menus for this and next week — needs IAM-T-16
- [x] **COOK-T-15** Screens COOK-S01 to S05 (setup checklist, profile with map pin, weekly menu with locked rows, capacity with refusal text, price with customer price and next-month note) — needs CORE-T-14
- [x] **COOK-T-16** Screen COOK-S07 ops cooks list with hide/show; COOK-S06 is built in SUB-T (shared cook page) — needs COOK-T-12
- [x] **COOK-T-17** Tests in `cook.test.js` (Section 5) — needs all above

## 3. Acceptance Tests

One test per row, in `server/src/modules/cook/cook.test.js` unless the task says otherwise.

- [x] **COOK-AC-01** Cook publishes menu → subscriber `GET /cooks/:id/menu` returns 5 dishes (COOK-T-08, T-11)
- [x] **COOK-AC-02** Capacity `-1`, `2.5`, `"x"` → 400 (COOK-T-09)
- [x] **COOK-AC-03** 5 meals on a future Tuesday, set capacity 4 → 409 with `peak: 5` (uses ORD once built; until then a fixture inserts meals) (COOK-T-09)
- [ ] **COOK-AC-04** Two price changes → 3 versions with dates; an existing subscription's price snapshot is unchanged (COOK-T-10)
- [x] **COOK-AC-05** OPS token on `POST /cook/prices` → 403; no ops route edits price, menu or capacity (COOK-T-10)
- [x] **Extra** Editing a dish after its cut-off → 409 (COOK-T-08)
- [x] **Extra** `cutoffAt` for start 08:30 → 08:15 IST (COOK-T-04)
- [x] **Extra** `currentPrice` for ₹120 → cook 12000, commission 1200, meal 13200 paise (COOK-T-04)

## 4. Done When

- [x] All COOK-AC tests pass (COOK-AC-03 on the stub fixture; COOK-AC-04's subscription part waits for SUB).
- [ ] `cook.service` functions in design 5.1 are in place and used by SUB and later modules.
- [ ] The `ord.maxCommittedFrom` stub is replaced once ORD-T-05 is done, and COOK-AC-03 runs against real meals.

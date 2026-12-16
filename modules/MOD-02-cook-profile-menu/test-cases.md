# MOD-02 COOK — Cook Profile & Menu: Test Cases

| Field | Value |
|---|---|
| Module | MOD-02 · Code `COOK` |
| Sources | [`spec.md`](spec.md) Sections 4, 6, 7, 8, 11 · [`design.md`](design.md) Sections 2, 3, 6, 10 · [`plan.md`](plan.md) Section 5 |
| Test file | `server/src/modules/cook/cook.test.js` |
| Harness | CORE-T-13: fresh database per file, fake clock, HTTP helper, factories, login helper |
| Status | Draft, written before code |

## 1. Conventions

Same as [`MOD-01 test-cases.md`](../MOD-01-identity-accounts/test-cases.md) Section 1: `COOK-TC-nn`; types `API`, `Unit`, `Web`, `Conc`; P1 = AC, P2 = rule / edge case / security / v0.3 decision, P3 = interim default (**Until Q-xx**). Money in integer paise. Times on the fake clock, IST.

## 2. Test Data

| Name | Setup |
|---|---|
| `cook1` | `COOK`, profile complete, kitchen at a set lat/lng, `cooking_start_time 09:00`, price ₹120, capacity 10 per day |
| `cook2` | Second `COOK`, used for ownership checks |
| `sub1` | `SUBSCRIBER` with an active subscription to `cook1`, price snapshot ₹120 |
| `ops1` | `OPS` |
| Clock | Wednesday 2026-12-16 10:00 IST unless stated; "next week" starts Monday 2026-12-21 |

## 3. Test Cases

### 3.1 Acceptance criteria

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| COOK-TC-01 | Cook publishes weekly menu; subscriber sees it | COOK-AC-01, COOK-WF-02, D-16 | API | P1 | No menu for next week | 1. `cook1`: `PUT /cook/menus/2026-12-21` with 5 days 2. `POST …/publish` 3. `sub1`: `GET /cooks/:id/menu?week=2026-12-21` | 3 returns 5 dishes, Mon 21 to Fri 25, each with dish name and description |
| COOK-TC-02 | Unpublished menu is not visible | COOK-AC-01, COOK-EC-02 | API | P1 | Menu saved, not published | `sub1`: `GET /cooks/:id/menu?week=2026-12-21` | No menu returned for that week |
| COOK-TC-03 | Invalid capacity refused | COOK-AC-02, COOK-WF-03 step 2 | API | P1 | — | `POST /cook/capacity` with `-1`, `2.5`, `"x"`, missing | 400 for each; capacity unchanged |
| COOK-TC-04 | Valid capacity saved | COOK-AC-02 | API | P1 | — | `POST /cook/capacity {mealsPerDay: 12}` | 201; `GET /cook/capacity` shows current 12 and old 10 in history |
| COOK-TC-05 | Lowering below committed meals refused with count | COOK-AC-03, COOK-EC-01, Until Q-15 | API | P1 | 5 meals committed on future Tuesday (fixture until ORD exists) | `POST /cook/capacity {mealsPerDay: 4}` | 409 with `peak: 5`; capacity stays 10 |
| COOK-TC-06 | Lowering to exactly the committed peak allowed | COOK-AC-03 | API | P1 | As COOK-TC-05 | `POST /cook/capacity {mealsPerDay: 5}` | 201; capacity 5 |
| COOK-TC-07 | Price change keeps history | COOK-AC-04, COOK-WF-04 step 2 | API | P1 | Price ₹120 | `POST /cook/prices {priceRupees: 130}` then `{140}`; `GET /cook/prices` | 3 versions with `effectiveFrom` dates; current ₹140 |
| COOK-TC-08 | Existing subscription keeps its price | COOK-AC-04, COOK-RL-03, COOK-EC-04, D-12 | API | P1 | As COOK-TC-07 | Read `sub1` subscription | `priceSnapshot` still 12000 paise; a new purchase quotes the new price |
| COOK-TC-09 | Ops cannot change a cook's price | COOK-AC-05, COOK-RL-01 | API | P1 | `ops1` token | `POST /cook/prices` with ops token | 403; price unchanged |
| COOK-TC-10 | No ops route edits price, menu or capacity | COOK-AC-05, COOK-SEC-01 | Unit | P1 | — | List all registered routes with `OPS` in their guard | None writes `price_version`, `weekly_menu`, `menu_day` or `capacity_version` |

### 3.2 Rules, decisions and edge cases

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| COOK-TC-11 | Commission added on top of cook price | D-09, COOK-WF-04 step 4 | Unit | P2 | Price ₹120 | Call `currentPrice(cook1)` | cook 12000, commission 1200, meal 13200 paise |
| COOK-TC-12 | Subscriber sees meal price, not cook price | D-09 | API | P2 | Price ₹120 | `sub1`: `GET /cooks/:id` | `mealPrice` 13200 paise |
| COOK-TC-13 | Cut-off is start time − 15 min | D-10 | Unit | P2 | `cooking_start_time 08:30` | `cutoffAt(cook1, 2026-12-21)` | 08:15 IST on 2026-12-21 (stored as UTC 02:45) |
| COOK-TC-14 | Dish edit before cut-off allowed | Until Q-14 | API | P3 | Published menu; clock 2026-12-21 08:44 IST, start 09:00 | `PATCH /cook/menus/2026-12-21/days/2026-12-21` | 200; subscriber sees new dish |
| COOK-TC-15 | Dish edit at or after cut-off refused | Until Q-14 | API | P3 | Clock 2026-12-21 08:45 IST | Same PATCH | 409; dish unchanged |
| COOK-TC-16 | Capacity 0 allowed | COOK-EC-03 | API | P2 | No future meals | `POST /cook/capacity {mealsPerDay: 0}` | 201; new meals for `cook1` are refused by MOD-06 |
| COOK-TC-17 | Capacity 0 with commitments refused | COOK-EC-03, COOK-EC-01 | API | P2 | 2 future meals | `POST /cook/capacity {mealsPerDay: 0}` | 409 with `peak: 2` |
| COOK-TC-18 | Menu has Monday–Friday only | D-16 | API | P2 | — | `PUT /cook/menus/2026-12-21` with a Saturday day | 400 |
| COOK-TC-19 | Cooking start time outside range refused | Until Q-11b | API | P3 | — | `PUT /cook/profile {cookingStartTime: "05:30"}` and `"11:30"` | 400 both; `"06:00"` and `"11:00"` accepted |
| COOK-TC-20 | Kitchen location stored for search | COOK-WF-01 step 2, Until Q-01 | API | P2 | — | `PUT /cook/profile` with lat/lng | Stored; distance from a subscriber address uses straight-line km |
| COOK-TC-21 | `joinedAt` set once | COOK-WF-01 step 3 | Unit | P2 | Profile created | Update profile twice | `joinedAt` unchanged |
| COOK-TC-22 | Diet capabilities only from fixed list | Until Q-05 | API | P3 | — | `PUT /cook/diet-capabilities {codes:["JAIN","BACON"]}` | 400; `["JAIN","VEG"]` accepted |
| COOK-TC-23 | Activation shows what is missing | design Section 6 (`activationMissing`) | API | P2 | New cook, no price or menu | `GET /cook/profile` | `activationMissing` lists location, kitchen address, area name, capacity, price; the menu is shown as a separate setup step, not an activation item (design 5.2, decided 2026-12-16) |

### 3.3 Security

| ID | Title | Traces | Type | Pri | Steps | Expected |
|---|---|---|---|---|---|---|
| COOK-TC-24 | Cook cannot edit another cook's menu | COOK-SEC-01 | API | P2 | `cook2` token: `PATCH` a day on `cook1`'s menu (by id) | 403 or 404; menu unchanged |
| COOK-TC-25 | Subscriber sees area and distance only | COOK-SEC-03, Until Q-57 | API | P3 | `sub1`: `GET /cooks/:id` | Has `areaName`, distance; no `kitchenAddress`, lat or lng |
| COOK-TC-26 | Menu text cannot carry script | COOK-SEC-04 | Web | P2 | Dish name `<script>alert(1)</script>`; open subscriber menu page | Text shown literally; no script runs |
| COOK-TC-27 | Price and capacity changes record who and when | COOK-SEC-02 (essentials only) | Unit | P2 | Change price and capacity | Each version row has `created_by` and `created_at`; old rows kept |

## 4. Coverage

| AC | Test cases |
|---|---|
| COOK-AC-01 | COOK-TC-01, COOK-TC-02 |
| COOK-AC-02 | COOK-TC-03, COOK-TC-04 |
| COOK-AC-03 | COOK-TC-05, COOK-TC-06 |
| COOK-AC-04 | COOK-TC-07, COOK-TC-08 |
| COOK-AC-05 | COOK-TC-09, COOK-TC-10 |

## 5. Not Tested

| Item | Why |
|---|---|
| Ops alert for a missing menu (COOK-EC-02) | Belongs to MOD-12 tests |
| Full audit log (COOK-SEC-02) | Out of scope (DESIGN.md Section 8); version history checked instead |
| Cook bank details (COOK-SEC-05) | MOD-13 |

# MOD-07 BKP — Cook Unavailability & Backup: Test Cases

| Field | Value |
|---|---|
| Module | MOD-07 · Code `BKP` |
| Sources | [`spec.md`](spec.md) Sections 4, 6, 7, 8, 11 · [`design.md`](design.md) Sections 2, 3, 6, 10 · [`plan.md`](plan.md) Section 5 |
| Test file | `server/src/modules/bkp/bkp.test.js` |
| Harness | CORE-T-13: fresh database per file, fake clock, HTTP helper, factories, login helper |
| Status | Draft, written before code |

## 1. Conventions

Same as [`MOD-01 test-cases.md`](../MOD-01-identity-accounts/test-cases.md) Section 1: `BKP-TC-nn`; types `API`, `Unit`, `Web`, `Conc`; P1 = AC, P2 = rule / edge case / security / v0.3 decision, P3 = interim default (**Until Q-xx**). Money in integer paise. Times on the fake clock, IST.

## 2. Test Data

| Name | Setup |
|---|---|
| `cookA` | 10 meals on Wed 2026-12-23, price ₹100 (meal price 11000 paise) |
| `cookB` | 10 meals on Wed 2026-12-23 |
| `cookC`, `cookD` | 6 spare each on Wed; diet capabilities VEG only |
| `cookJ` | Spare 2 on Wed, JAIN + PEANUT-free capable, 6 km from the subscriber, price ₹130 |
| `cookN` | Spare 5, 2 km from the subscriber, rank 3.9, no JAIN |
| `cookR` | Spare 5, 4 km from the subscriber, rank 4.8, no JAIN |
| `subJ` | Subscriber of `cookA`, diet JAIN + PEANUT |
| Clock | Wednesday 2026-12-23 07:00 IST unless stated |

## 3. Test Cases

### 3.1 Acceptance criteria

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| BKP-TC-01 | Day off reassigns every meal with no ops action | BKP-AC-01, BKP-WF-01, BKP-WF-02, BKP-RL-04 | API | P1 | `cookA` 10 meals Wed | `cookA`: `POST /cook/unavailability {dates:[Wed], reason: SICK}` | Every one of the 10 meals now has another cook or is `UNFULFILLED`; no ops request made |
| BKP-TC-02 | Two cooks drop out together | BKP-AC-02, BKP-RL-01, BKP-EC-02 | API | P1 | `cookA`, `cookB` 10 each; only `cookC`, `cookD` have room (6 each) | Both report Wed | `cookC` and `cookD` end exactly at capacity; 8 meals `UNFULFILLED`; no cook above capacity |
| BKP-TC-03 | Two reports in parallel | BKP-AC-02, BKP-EC-02 | Conc | P1 | As BKP-TC-02 | Both reports at once on separate connections | Same totals as BKP-TC-02 |
| BKP-TC-04 | Diet mismatch skipped even if nearer | BKP-AC-03, BKP-RL-02, BKP-EC-03, D-15 | API | P1 | `subJ` meal; `cookN` (2 km, no JAIN) and `cookJ` (6 km, JAIN) have room | `cookA` reports Wed | `subJ` meal goes to `cookJ` |
| BKP-TC-05 | No matching cook → unfulfilled | BKP-AC-03, BKP-EC-03 | API | P1 | As BKP-TC-04 but `cookJ` full | `cookA` reports Wed | `subJ` meal `UNFULFILLED`, not given to `cookN` |
| BKP-TC-06 | Unfulfilled is not billed and alerts ops | BKP-AC-04, BKP-WF-03, BKP-RL-03, D-05 | API | P1 | After BKP-TC-05 | Read meal; `GET /ops/alerts` | `billable` false; open `NO_BACKUP` alert for the meal |
| BKP-TC-07 | Unfulfilled meal is refunded | BKP-AC-04, D-14, Until Q-13 | API | P1 | After BKP-TC-05 | Read `subJ` credit balance | +11000 paise credit |
| BKP-TC-08 | Subscriber sees the change | BKP-AC-05, BKP-WF-04 | API | P1 | After BKP-TC-04 and BKP-TC-05 (separate runs) | `subJ`: `GET /meals?from=Wed&to=Wed` | Shows backup cook name; or `unfulfilled: true` |
| BKP-TC-09 | Original cook kept; price rules | BKP-AC-06, BKP-RL-05, D-19 | API | P1 | After BKP-TC-04 | Read meal | `original_cook_id` = `cookA`; `meal_price_paise` 11000 unchanged; `current_cook_price_paise` 13000 (`cookJ`'s price) |

### 3.2 Rules, decisions and edge cases

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| BKP-TC-10 | Nearest cook wins over higher rank | D-13 | Unit | P2 | Non-diet meal; `cookN` 2 km rank 3.9; `cookR` 4 km rank 4.8 | Run backup | `cookN` chosen |
| BKP-TC-11 | Rank breaks a distance tie | D-13, Until Q-27 | Unit | P2 | Two cooks at the same distance, ranks 4.0 and 4.5 | Run backup | Rank 4.5 chosen |
| BKP-TC-12 | Distance measured from delivery address | Until Q-19c | Unit | P3 | Meal has a one-day address B; cook X nearer to default A, cook Y nearer to B | Run backup | Y chosen |
| BKP-TC-13 | Cooks beyond max distance not used | Until (new) `bkp.maxDistanceKm` | Unit | P3 | Only room is at a cook 9 km away | Run backup; then set `bkp.maxDistanceKm = 0` and rerun on a fresh meal | First: `UNFULFILLED`. Second: assigned to the 9 km cook |
| BKP-TC-14 | Unavailable cooks are not candidates | BKP-WF-02 step 1 | Unit | P2 | `cookC` also reported Wed | `cookA` reports Wed | No meal goes to `cookC` |
| BKP-TC-15 | Report after cut-off still reassigns | BKP-EC-01 | API | P2 | Clock Wed 09:30 (meals `LOCKED`) | `cookA` reports Wed | Meals moved where room exists; the rest `UNFULFILLED` |
| BKP-TC-16 | Whole week off runs per date | BKP-EC-04 | API | P2 | `cookA` has meals Mon–Fri next week | Report 5 dates | 5 unavailability rows; each date reassigned on its own |
| BKP-TC-17 | Dates in range accepted | Until Q-18 | API | P3 | — | Report today; report today + 60; report today + 61; report yesterday | First two accepted; last two 400 |
| BKP-TC-18 | Withdraw keeps reassignments | BKP-WF-05, Until Q-61 | API | P3 | After BKP-TC-01 | `POST /cook/unavailability/:id/withdraw` | Moved meals stay with backup cooks; `cookA` can again receive new assignments for Wed |
| BKP-TC-19 | Withdraw restores dates with nothing moved | Until Q-61 | API | P3 | `cookA` reports Thu and Fri; Fri had no meals | Withdraw | Fri available again; Thu's moved meals stay |
| BKP-TC-20 | Ops manual assign respects capacity | BKP-WF-03 step 4, BKP-SEC-03 | API | P2 | `UNFULFILLED` meal; `cookC` full | `POST /ops/meals/:id/assign {cookId: cookC}` | 409; meal unchanged |
| BKP-TC-21 | Ops manual assign respects diet | BKP-RL-02 | API | P2 | `subJ` unfulfilled meal; `cookN` has room | Assign to `cookN` | 422 diet mismatch |
| BKP-TC-22 | Ops manual assign succeeds | BKP-WF-03 step 4 | API | P2 | `cookJ` has room | Assign `subJ` meal to `cookJ` | Meal `LOCKED`/`SCHEDULED` with `cookJ`; billable again; alert closed |
| BKP-TC-23 | Ops reports on cook's behalf | Until Q-37 | API | P3 | — | `POST /ops/cooks/:cookA/unavailability` | Same result as BKP-TC-01; `reported_by` = ops user |
| BKP-TC-24 | Deactivating a cook runs backup | IAM-EC-03, plan extra | API | P2 | `cookA` has future meals | Ops deactivates `cookA` | Backup runs for each future date |
| BKP-TC-25 | Drop-out count for last 30 days | Until Q-18 | API | P3 | `cookA` reported 3 dates in 30 days, 1 older | `GET /ops/cooks/:id/dropouts` | 3 |
| BKP-TC-26 | Subscriber cannot refuse backup | Until Q-45 | API | P3 | — | Look for a refuse route | None |

### 3.3 Security

| ID | Title | Traces | Type | Pri | Steps | Expected |
|---|---|---|---|---|---|---|
| BKP-TC-27 | Cook reports only for self | BKP-SEC-01 | API | P2 | `cookB` posts a report with `cookId: cookA` in the body | Report applies to `cookB` only (body id ignored) or 403 |
| BKP-TC-28 | Backup cook sees only dish and diet | BKP-SEC-02, Until Q-57 | API | P2 | `cookJ` reads Wed list | Moved meal shows meal code and diet; no name, phone, address or original cook's price |
| BKP-TC-29 | Manual assign records who | BKP-SEC-03 (essentials only) | API | P2 | After BKP-TC-22 | Backup decision row has ops user and time |

## 4. Coverage

| AC | Test cases |
|---|---|
| BKP-AC-01 | BKP-TC-01 |
| BKP-AC-02 | BKP-TC-02, BKP-TC-03 |
| BKP-AC-03 | BKP-TC-04, BKP-TC-05 |
| BKP-AC-04 | BKP-TC-06, BKP-TC-07 |
| BKP-AC-05 | BKP-TC-08 |
| BKP-AC-06 | BKP-TC-09 |

## 5. Not Tested

| Item | Why |
|---|---|
| Notification channel to subscriber (push, SMS) | Not discussed (requirement Section 8); in-app status only |
| BKP-EC-05 delivery routing for a far backup cook | MOD-08 tests (rider runs per kitchen) |

# MOD-06 ORD — Daily Orders & Capacity Allocation: Build Plan

| Field | Value |
|---|---|
| Module | MOD-06 · Code `ORD` |
| Spec | [`spec.md`](spec.md) |
| Design | [`design.md`](design.md) |
| Shared plan | [`../PLAN.md`](../PLAN.md) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Goal

Own the `meal` table and its status machine. `ord.transition` is the only writer of `meal.status`; `ord.tryAssign` is the only way to put a meal on a cook, with the capacity count and the write in one `BEGIN IMMEDIATE`. Lock meals at cut-off, give the cook the final list with diet groups, record "ready", and rank cooks for search and backup tie-breaks.

Follows v0.3: lock at cook start − 15 min (D-10); `CANCELLED_LATE` counts as committed (D-11); Mon–Fri (D-16); backup picks the nearest cook and uses rank only as tie-break (D-13). Adds `HELD` and `CANCELLED_BY_OPS` (design 2).

**Split build:** ORD-T-01 to ORD-T-06 are built **with MOD-03** (SUB needs them to hold meals). The rest is built in this module's normal slot.

## 2. Prerequisites

| Needs | Why |
|---|---|
| MOD-02 COOK | `capacityOn`, `cutoffAt`, `currentPrice`, cook status |
| MOD-03 SUB tables, PRM `trial` table | Foreign keys from `meal`: migrations 003 and 004 must exist before 005, so PRM-T-01 is pulled forward into the SUB slot |
| CORE-T-02, -03, -06, -07 | `BEGIN IMMEDIATE` helper, clock, bus, scheduler |
| Later | MOD-11 RAT for real ratings (rank uses the default mean until then) |

## 3. Build Order

1. Schema → 2. Status machine → 3. Capacity check and wrappers → 4. Diet snapshots (end of SUB slot) → 5. Lock job → 6. Cook list and ready → 7. Ranking → 8. Read APIs → 9. Screens.

## 4. Tasks

| ID | Task | Files | Traces | Depends on |
|---|---|---|---|---|
| ORD-T-01 | Migration `005_ord.sql`: `meal` (incl. `UNIQUE(subscriber_id, date)`, all indexes), `meal_event` with no-update/no-delete triggers, `cook_rank` | `server/migrations/005_ord.sql` | design 4 | SUB-T-01, PRM-T-01 (`meal.trial_id` references `trial`) |
| ORD-T-02 | `ord.transition(mealId, to, { actorId, source, note })`: allowed-moves table from design 4.1, 409 `INVALID_STATE` otherwise, write `meal_event`, publish `meal.statusChanged` after commit | `modules/ord/status.js` | design 4.1, ORD-RL-03 | ORD-T-01, CORE-T-06 |
| ORD-T-03 | `tryAssign(tx, cookId, date, opts)`: cook ACTIVE; unavailability check when `forBackup`; cut-off check unless `allowAfterCutoff`; count `COMMITTED` statuses; refuse `CAPACITY_FULL`. No capacity bypass flag exists | `modules/ord/capacity.js` | ORD-WF-02, ORD-RL-01, -02, ORD-EC-01, -02, ORD-SEC-02 | ORD-T-01 |
| ORD-T-04 | Wrappers over `tryAssign`: `holdMeal`, `confirmHeld`, `releaseHeld`, `assignMeal` (trial), `reschedule` (undo skip / resume), `moveToCook` (recompute `cutoff_at`, set `current_cook_price_paise`), `setDayAddress` | `capacity.js` | design 5.1, ORD-WF-01 | ORD-T-02, ORD-T-03 |
| ORD-T-05 | Read helpers `committed`, `spare`, `maxCommittedFrom`; replace the COOK stub so COOK-AC-03 uses real meals | `capacity.js` | design 5.1, COOK-WF-03 | ORD-T-03 |
| ORD-T-06 | Meal creation details: meal `code` (4-char cook code + daily sequence), `diet_snapshot_json` from the member's needs, frozen price split, `cutoff_at`; `refreshDietSnapshots(userId)` on `diet.changed` (only `HELD`/`SCHEDULED`) | `modules/ord/meals.js` | ORD-WF-01, SUB-RL-04 | ORD-T-04 |
| ORD-T-07 | Job `lockMeals` (every tick): in one transaction `SCHEDULED` with `cutoff_at ≤ now` → `LOCKED` + `meal_event`; publish `meal.locked` per cook/date; idempotent and catches up after downtime | `modules/ord/jobs.js` | ORD-WF-03, NFR-03 | ORD-T-02, CORE-T-07 |
| ORD-T-08 | On `cooking_start_time` change: recompute `cutoff_at` for that cook's `SCHEDULED` meals from tomorrow; today never moves. Same on `cutoff.minutesBeforeCooking` change | `meals.js` | D-10, CHG-AC-06 | ORD-T-06 |
| ORD-T-09 | Job `mealIntegrityCheck` (00:05): every active member has a meal on every working day to `end_date`; gaps → event for OPS alert `MEAL_GAP`, never filled silently | `jobs.js` | ORD-WF-01 | ORD-T-06 |
| ORD-T-10 | `GET /cook/days/:date` (final flag, dish from menu, `toCook`, `byStatus`, `dietGroups`, meal codes, `backupFor`) and `GET /cook/days?from&to` forecast; `cook_id = me`; no names, phones or addresses | `modules/ord/routes.js` | ORD-WF-04, ORD-SEC-01, Q-44, Q-57 | ORD-T-02 |
| ORD-T-11 | `POST /cook/days/:date/ready { mealCodes? }`: `LOCKED → READY`, `ready_at = now`; only on the meal's date | `routes.js` | ORD-WF-05, FR-52 | ORD-T-02 |
| ORD-T-12 | Ranking: smoothed rating + new-cook boost (design 5.6), `cook_rank` cache, `rankScore(cookId)`; rebuild on `rating.changed`, nightly job `rebuildRanking` (00:15) and on `ord.rank.*` setting change; replace the SUB stub | `modules/ord/rank.js` | ORD-WF-06, ORD-RL-04, FR-61, FR-62, ORD-EC-05 | ORD-T-01 |
| ORD-T-13 | `GET /meals?from&to` for subscribers (own, plus members' if owner): `cutoffAt`, `canChange`, dish, cook, status, backup info | `routes.js` | design 6 | CHG-T-03 |
| ORD-T-14 | Ops reads: `GET /ops/meals`, `GET /ops/meals/:id` (with `meal_event` history), `GET /ops/capacity?date`, `GET /ops/ranking` | `routes.js` | design 6 | ORD-T-05 |
| ORD-T-15 | Settings `ord.rank.priorWeight = 5`, `ord.rank.newCookBoost = 0.5`, `ord.rank.newCookDays = 30` | `server/seed/settings.js` | Q-27 default, ORD-SEC-03 | CORE-T-04 |
| ORD-T-16 | Cook screens ORD-S01 (today: final/forecast, count, diet groups, codes, "Mark all ready") and ORD-S02 (upcoming days vs capacity) | `web/src/cook/days/` | design 8 | ORD-T-10, T-11 |
| ORD-T-17 | Ops screens ORD-S03 (capacity board, red when full) and ORD-S04 (meal detail) | `web/src/ops/meals/` | design 8 | ORD-T-14 |
| ORD-T-18 | Tests in `ord.test.js` (Section 5) | `modules/ord/ord.test.js` | ORD-AC-01 – 06 | all above |

## 5. Tests

| AC | Test | Task |
|---|---|---|
| ORD-AC-01 | Activate Jan 2027 subscription from 1 Jan → 21 meals, Mon–Fri only | ORD-T-04, T-06 |
| ORD-AC-02 | Capacity 3: 3 subscribers, then trial, undo-skip, resume and backup into that cook → all refused; committed never > 3 | ORD-T-03, T-04 |
| ORD-AC-03 | 10 parallel `tryAssign` for the last slot on separate connections → exactly 1 meal | ORD-T-03 |
| ORD-AC-04 | Clock past cut-off → job locks; cook list `final: true` with diet groups | ORD-T-07, T-10 |
| ORD-AC-05 | Mark ready → `ready_at` set, `meal_event` written | ORD-T-11 |
| ORD-AC-06 | A (4.8, 20), B (3.9, 20), C (new, 0) → A > B; C present with score ≥ mean | ORD-T-12 |
| extra | `DELIVERED → SKIPPED` → 409 | ORD-T-02 |
| extra | Server down over cut-off → first tick after start locks the meals | ORD-T-07 |
| extra | Start time changed today → today's `cutoff_at` unchanged, tomorrow's moved | ORD-T-08 |

## 6. Settings

| Key | Default |
|---|---|
| `ord.rank.priorWeight` | 5 |
| `ord.rank.newCookBoost` | 0.5 |
| `ord.rank.newCookDays` | 30 |

## 7. Open Items Affecting the Build

| Q | Built as |
|---|---|
| Q-15 | Capacity per day |
| Q-27 | Smoothed rating + decaying new-cook boost; all weights settings |
| Q-44 | Live forecast any time; final at lock |
| Q-57 | Cooks see codes, counts and diet only |

## 8. Done When

- All ORD-AC tests pass, including the parallel last-slot test.
- A code search finds no `UPDATE meal SET status` outside `status.js`, and no meal insert or cook change outside `capacity.js`.
- `lockMeals` is safe to run twice and after downtime.

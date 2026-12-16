# MOD-06 ORD — Daily Orders & Capacity Allocation: Task List

| Field | Value |
|---|---|
| Module | MOD-06 · Code `ORD` |
| Plan | [`plan.md`](plan.md) (files, traces and full task wording) |
| Spec / Design | [`spec.md`](spec.md) · [`design.md`](design.md) |
| Build slot | 5 (see [`../PLAN.md`](../PLAN.md) Section 2) |
| Size | 18 build tasks · 9 acceptance tests |
| Status | Not started |

Tick a box when the task is merged and its tests pass. This list adds no requirements; each item is a task from `plan.md` with the same ID. Generated from `plan.md`: if the plan changes, update this list to match.

## 1. Build Order

1. Schema → 2. Status machine → 3. Capacity check and wrappers → 4. Diet snapshots (end of SUB slot) → 5. Lock job → 6. Cook list and ready → 7. Ranking → 8. Read APIs → 9. Screens.

**Built in another slot:** ORD-T-01 (slot 3, with SUB), ORD-T-02 (slot 3, with SUB), ORD-T-03 (slot 3, with SUB), ORD-T-04 (slot 3, with SUB), ORD-T-05 (slot 3, with SUB), ORD-T-06 (slot 3, with SUB).

## 2. Tasks

- [x] **ORD-T-01** *(build in slot 3 with SUB)* Migration `005_ord.sql`: `meal` (incl. `UNIQUE(subscriber_id, date)`, all indexes), `meal_event` with no-update/no-delete triggers, `cook_rank` — needs SUB-T-01, PRM-T-01 (`meal.trial_id` references `trial`)
- [x] **ORD-T-02** *(build in slot 3 with SUB)* `ord.transition(mealId, to, { actorId, source, note })`: allowed-moves table from design 4.1, 409 `INVALID_STATE` otherwise, write `meal_event`, publish `meal.statusChanged` after commit — needs ORD-T-01, CORE-T-06
- [x] **ORD-T-03** *(build in slot 3 with SUB)* `tryAssign(tx, cookId, date, opts)`: cook ACTIVE; unavailability check when `forBackup`; cut-off check unless `allowAfterCutoff`; count `COMMITTED` statuses; refuse `CAPACITY_FULL`. No capacity bypass flag exists — needs ORD-T-01
- [x] **ORD-T-04** *(build in slot 3 with SUB)* Wrappers over `tryAssign`: `holdMeal`, `confirmHeld`, `releaseHeld`, `assignMeal` (trial), `reschedule` (undo skip / resume), `moveToCook` (recompute `cutoff_at`, set `current_cook_price_paise`), `setDayAddress` — needs ORD-T-02, ORD-T-03
- [x] **ORD-T-05** *(build in slot 3 with SUB)* Read helpers `committed`, `spare`, `maxCommittedFrom`; replace the COOK stub so COOK-AC-03 uses real meals — needs ORD-T-03
- [x] **ORD-T-06** *(build in slot 3 with SUB)* Meal creation details: meal `code` (4-char cook code + daily sequence), `diet_snapshot_json` from the member's needs, frozen price split, `cutoff_at`; `refreshDietSnapshots(userId)` on `diet.changed` (only `HELD`/`SCHEDULED`) — needs ORD-T-04
- [x] **ORD-T-07** Job `lockMeals` (every tick): in one transaction `SCHEDULED` with `cutoff_at ≤ now` → `LOCKED` + `meal_event`; publish `meal.locked` per cook/date; idempotent and catches up after downtime — needs ORD-T-02, CORE-T-07
- [x] **ORD-T-08** On `cooking_start_time` change: recompute `cutoff_at` for that cook's `SCHEDULED` meals from tomorrow; today never moves. Same on `cutoff.minutesBeforeCooking` change — needs ORD-T-06
- [x] **ORD-T-09** Job `mealIntegrityCheck` (00:05): every active member has a meal on every working day to `end_date`; gaps → event for OPS alert `MEAL_GAP`, never filled silently — needs ORD-T-06
- [x] **ORD-T-10** `GET /cook/days/:date` (final flag, dish from menu, `toCook`, `byStatus`, `dietGroups`, meal codes, `backupFor`) and `GET /cook/days?from&to` forecast; `cook_id = me`; no names, phones or addresses — needs ORD-T-02
- [x] **ORD-T-11** `POST /cook/days/:date/ready { mealCodes? }`: `LOCKED → READY`, `ready_at = now`; only on the meal's date — needs ORD-T-02
- [x] **ORD-T-12** Ranking: smoothed rating + new-cook boost (design 5.6), `cook_rank` cache, `rankScore(cookId)`; rebuild on `rating.changed`, nightly job `rebuildRanking` (00:15) and on `ord.rank.*` setting change; replace the SUB stub — needs ORD-T-01
- [x] **ORD-T-13** `GET /meals?from&to` for subscribers (own, plus members' if owner): `cutoffAt`, `canChange`, dish, cook, status, backup info — needs CHG-T-03
- [x] **ORD-T-14** Ops reads: `GET /ops/meals`, `GET /ops/meals/:id` (with `meal_event` history), `GET /ops/capacity?date`, `GET /ops/ranking` — needs ORD-T-05
- [x] **ORD-T-15** Settings `ord.rank.priorWeight = 5`, `ord.rank.newCookBoost = 0.5`, `ord.rank.newCookDays = 30` — needs CORE-T-04
- [x] **ORD-T-16** Cook screens ORD-S01 (today: final/forecast, count, diet groups, codes, "Mark all ready") and ORD-S02 (upcoming days vs capacity) — needs ORD-T-10, T-11
- [x] **ORD-T-17** Ops screens ORD-S03 (capacity board, red when full) and ORD-S04 (meal detail) — needs ORD-T-14
- [x] **ORD-T-18** Tests in `ord.test.js` (Section 5) — needs all above

## 3. Acceptance Tests

One test per row, in `server/src/modules/ord/ord.test.js` unless the task says otherwise.

- [ ] **ORD-AC-01** Activate Jan 2027 subscription from 1 Jan → 21 meals, Mon–Fri only (ORD-T-04, T-06)
- [ ] **ORD-AC-02** Capacity 3: 3 subscribers, then trial, undo-skip, resume and backup into that cook → all refused; committed never > 3 (ORD-T-03, T-04)
- [ ] **ORD-AC-03** 10 parallel `tryAssign` for the last slot on separate connections → exactly 1 meal (ORD-T-03)
- [ ] **ORD-AC-04** Clock past cut-off → job locks; cook list `final: true` with diet groups (ORD-T-07, T-10)
- [ ] **ORD-AC-05** Mark ready → `ready_at` set, `meal_event` written (ORD-T-11)
- [ ] **ORD-AC-06** A (4.8, 20), B (3.9, 20), C (new, 0) → A > B; C present with score ≥ mean (ORD-T-12)
- [ ] **Extra** `DELIVERED → SKIPPED` → 409 (ORD-T-02)
- [ ] **Extra** Server down over cut-off → first tick after start locks the meals (ORD-T-07)
- [ ] **Extra** Start time changed today → today's `cutoff_at` unchanged, tomorrow's moved (ORD-T-08)

## 4. Done When

- [ ] All ORD-AC tests pass, including the parallel last-slot test.
- [ ] A code search finds no `UPDATE meal SET status` outside `status.js`, and no meal insert or cook change outside `capacity.js`.
- [ ] `lockMeals` is safe to run twice and after downtime.

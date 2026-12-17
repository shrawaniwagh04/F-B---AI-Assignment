# MOD-07 BKP — Cook Unavailability & Backup: Task List

| Field | Value |
|---|---|
| Module | MOD-07 · Code `BKP` |
| Plan | [`plan.md`](plan.md) (files, traces and full task wording) |
| Spec / Design | [`spec.md`](spec.md) · [`design.md`](design.md) |
| Build slot | 7 (see [`../PLAN.md`](../PLAN.md) Section 2) |
| Size | 14 build tasks · 9 acceptance tests |
| Status | Not started |

Tick a box when the task is merged and its tests pass. This list adds no requirements; each item is a task from `plan.md` with the same ID. Generated from `plan.md`: if the plan changes, update this list to match.

## 1. Build Order

1. Schema → 2. Report and withdraw → 3. Backup engine → 4. Unfulfilled and manual assign → 5. Other triggers → 6. Subscriber notices → 7. Screens.

## 2. Tasks

- [x] **BKP-T-01** Migration `007_bkp.sql`: `cook_unavailability` (unique active per cook/date), `backup_assignment` (insert-only triggers) — needs ORD-T-01
- [x] **BKP-T-02** Settings `bkp.distanceFrom = DELIVERY_ADDRESS`, `bkp.maxDistanceKm = 8` (0 disables) — needs CORE-T-04
- [x] **BKP-T-03** `POST /cook/unavailability { dates[], reason, note }`: working days, today to +60, duplicates ignored, one row per date; run backup per date in order; publish `cook.unavailable`; return moved / unfulfilled per date. `GET /cook/unavailability` — needs BKP-T-01
- [x] **BKP-T-04** `POST /ops/cooks/:id/unavailability` (OPS) with `reported_by` = ops user — needs BKP-T-03
- [x] **BKP-T-05** `runBackup(unavailabilityId)`: meals `SCHEDULED`/`LOCKED`; most restrictive diet first; per meal one `BEGIN IMMEDIATE`; filters in order (other active cooks, not unavailable → diet → spare → distance ≤ max); sort distance then rank; `tryAssign` then `moveToCook('AUTO')`; else `UNFULFILLED`; write `backup_assignment` with candidates and main reason; set `processed_at`; publish `meal.reassigned` / `meal.unfulfilled` — needs BKP-T-01, ORD-T-04
- [x] **BKP-T-06** No-backup path: `UNFULFILLED` is not billable (FIN credits the meal price); `meal.unfulfilled` feeds OPS alert `NO_BACKUP` — needs BKP-T-05
- [x] **BKP-T-07** `POST /ops/meals/:id/assign { cookId }` for `SCHEDULED`, `LOCKED`, `UNFULFILLED` before 12:30: diet check (422 `DIET_MISMATCH`, no override) and `tryAssign` (409 `CAPACITY_FULL`); `UNFULFILLED → LOCKED`; logged `OPS_MANUAL` with `decided_by` — needs BKP-T-05
- [x] **BKP-T-08** Listeners: `user.deactivated` (cook) → `DEACTIVATED` rows for every future working day with meals, then backup; `subscription.activated` → backup for new meals on a day already reported off — needs BKP-T-05
- [x] **BKP-T-09** `POST /cook/unavailability/:id/withdraw` → `WITHDRAWN`; moved meals stay where they are — needs BKP-T-03
- [x] **BKP-T-10** Subscriber notices: in-app notification and meal banner text (moved / unfulfilled with refund amount); `GET /meals` gets `backup: { fromCookName, reason }` or `unfulfilled: true` — needs BKP-T-05, ORD-T-13
- [x] **BKP-T-11** Ops reads: `GET /ops/unavailability?date`, `GET /ops/backup-assignments`, `GET /ops/cooks/:id/dropouts` (last 30 days) — needs BKP-T-05
- [x] **BKP-T-12** Cook screens BKP-S01 (can't cook, multi-date, reasons, result) and BKP-S02 (days off, withdraw) — needs BKP-T-03, T-09
- [x] **BKP-T-13** Customer banner BKP-S03; ops screens BKP-S04 (drop-outs today) and BKP-S05 (assign by hand with candidate distance and spare) — needs BKP-T-07, T-10
- [x] **BKP-T-14** Tests in `bkp.test.js` (Section 5) — needs all above

## 3. Acceptance Tests

One test per row, in `server/src/modules/bkp/bkp.test.js` unless the task says otherwise.

- [x] **BKP-AC-01** Cook A (10 meals) reports Wed → each meal on another cook or `UNFULFILLED`; no ops call (BKP-T-05)
- [x] **BKP-AC-02** A and B (10 each) report the same day; C and D spare 6 each → C and D exactly full; 8 `UNFULFILLED` (BKP-T-05)
- [x] **BKP-AC-03** Jain + peanut meal; nearest cook has room but no JAIN → skipped (BKP-T-05)
- [ ] **BKP-AC-04** `UNFULFILLED` → not billable; `NO_BACKUP` alert open (BKP-T-06, OPS-T-05) — not-billable part passes; the alert waits for OPS-T-05 (slot 13)
- [x] **BKP-AC-05** Subscriber `GET /meals` shows backup cook name or `unfulfilled: true` (BKP-T-10)
- [x] **BKP-AC-06** Moved meal keeps `original_cook_id` and `meal_price_paise`; `current_cook_price_paise` = backup's price (BKP-T-05)
- [x] **Extra** Candidates 2 km (rank 3.9) and 4 km (rank 4.8) → 2 km chosen (BKP-T-05)
- [x] **Extra** Ops manual assign to a full cook → 409 (BKP-T-07)
- [x] **Extra** Deactivating a cook with future meals runs backup for those days (BKP-T-08)

## 4. Done When

- [x] All BKP-AC tests pass, including two cooks dropping out together.
- [x] Every backup decision has a `backup_assignment` row with its candidates.
- [x] No path moves a meal without `ord.tryAssign`.

# MOD-07 BKP — Cook Unavailability & Backup: Build Plan

| Field | Value |
|---|---|
| Module | MOD-07 · Code `BKP` |
| Spec | [`spec.md`](spec.md) |
| Design | [`design.md`](design.md) |
| Shared plan | [`../PLAN.md`](../PLAN.md) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Goal

A cook (or ops for them) reports days they cannot cook. The system moves each of that cook's meals to the **nearest** cook who meets the subscriber's diet and has spare capacity, with no ops action. If none qualifies, the meal becomes `UNFULFILLED`, is refunded and raises a HIGH alert. Ops can assign by hand, under the same capacity and diet rules. Every decision is logged with the candidates considered.

Follows v0.3: nearest cook first, rank breaks ties (D-13); refund when no backup (D-14); diet mismatch is skipped even if nearer (D-15); customer pays the original price, backup cook gets their own (D-19); capacity wins over the lunch guarantee (D-05).

## 2. Prerequisites

| Needs | Why |
|---|---|
| MOD-02 COOK | `activeCooks`, `dietMatches`, `currentPrice`, `cutoffAt` |
| MOD-06 ORD | `tryAssign` (`forBackup`, `allowAfterCutoff`), `moveToCook`, `transition`, `spare`, `cook_rank` |
| MOD-05 CHG | `chg.billable` (`UNFULFILLED` not billable) |
| MOD-01 IAM | `user.deactivated` event |
| CORE-T-10, CORE-T-11 | Distance; in-app notification feed |

## 3. Build Order

1. Schema → 2. Report and withdraw → 3. Backup engine → 4. Unfulfilled and manual assign → 5. Other triggers → 6. Subscriber notices → 7. Screens.

## 4. Tasks

| ID | Task | Files | Traces | Depends on |
|---|---|---|---|---|
| BKP-T-01 | Migration `007_bkp.sql`: `cook_unavailability` (unique active per cook/date), `backup_assignment` (insert-only triggers) | `server/migrations/007_bkp.sql` | design 4 | ORD-T-01 |
| BKP-T-02 | Settings `bkp.distanceFrom = DELIVERY_ADDRESS`, `bkp.maxDistanceKm = 8` (0 disables) | `server/seed/settings.js` | Q-19c default, design 3 | CORE-T-04 |
| BKP-T-03 | `POST /cook/unavailability { dates[], reason, note }`: working days, today to +60, duplicates ignored, one row per date; run backup per date in order; publish `cook.unavailable`; return moved / unfulfilled per date. `GET /cook/unavailability` | `modules/bkp/routes.js`, `service.js` | BKP-WF-01, BKP-EC-01, -04, BKP-SEC-01, Q-18 default | BKP-T-01 |
| BKP-T-04 | `POST /ops/cooks/:id/unavailability` (OPS) with `reported_by` = ops user | `routes.js` | Q-37 default | BKP-T-03 |
| BKP-T-05 | `runBackup(unavailabilityId)`: meals `SCHEDULED`/`LOCKED`; most restrictive diet first; per meal one `BEGIN IMMEDIATE`; filters in order (other active cooks, not unavailable → diet → spare → distance ≤ max); sort distance then rank; `tryAssign` then `moveToCook('AUTO')`; else `UNFULFILLED`; write `backup_assignment` with candidates and main reason; set `processed_at`; publish `meal.reassigned` / `meal.unfulfilled` | `modules/bkp/engine.js` | BKP-WF-02, BKP-RL-01, -02, -04, -05, BKP-EC-02, -03, D-13, D-15, D-19 | BKP-T-01, ORD-T-04 |
| BKP-T-06 | No-backup path: `UNFULFILLED` is not billable (FIN credits the meal price); `meal.unfulfilled` feeds OPS alert `NO_BACKUP` | `engine.js` | BKP-WF-03, BKP-RL-03, D-14 | BKP-T-05 |
| BKP-T-07 | `POST /ops/meals/:id/assign { cookId }` for `SCHEDULED`, `LOCKED`, `UNFULFILLED` before 12:30: diet check (422 `DIET_MISMATCH`, no override) and `tryAssign` (409 `CAPACITY_FULL`); `UNFULFILLED → LOCKED`; logged `OPS_MANUAL` with `decided_by` | `service.js` | BKP-WF-03 step 4, BKP-SEC-03, OPS-RL-03 | BKP-T-05 |
| BKP-T-08 | Listeners: `user.deactivated` (cook) → `DEACTIVATED` rows for every future working day with meals, then backup; `subscription.activated` → backup for new meals on a day already reported off | `service.js` | IAM-EC-03, design 5.5 | BKP-T-05 |
| BKP-T-09 | `POST /cook/unavailability/:id/withdraw` → `WITHDRAWN`; moved meals stay where they are | `service.js` | BKP-WF-05, Q-61 default | BKP-T-03 |
| BKP-T-10 | Subscriber notices: in-app notification and meal banner text (moved / unfulfilled with refund amount); `GET /meals` gets `backup: { fromCookName, reason }` or `unfulfilled: true` | `modules/bkp/notify.js`, ORD `GET /meals` | BKP-WF-04, BKP-AC-05, Q-45 default | BKP-T-05, ORD-T-13 |
| BKP-T-11 | Ops reads: `GET /ops/unavailability?date`, `GET /ops/backup-assignments`, `GET /ops/cooks/:id/dropouts` (last 30 days) | `routes.js` | Q-18 default | BKP-T-05 |
| BKP-T-12 | Cook screens BKP-S01 (can't cook, multi-date, reasons, result) and BKP-S02 (days off, withdraw) | `web/src/cook/unavailability/` | design 8 | BKP-T-03, T-09 |
| BKP-T-13 | Customer banner BKP-S03; ops screens BKP-S04 (drop-outs today) and BKP-S05 (assign by hand with candidate distance and spare) | `web/src/customer/meals/`, `web/src/ops/backup/` | design 8 | BKP-T-07, T-10 |
| BKP-T-14 | Tests in `bkp.test.js` (Section 5) | `modules/bkp/bkp.test.js` | BKP-AC-01 – 06 | all above |

## 5. Tests

| AC | Test | Task |
|---|---|---|
| BKP-AC-01 | Cook A (10 meals) reports Wed → each meal on another cook or `UNFULFILLED`; no ops call | BKP-T-05 |
| BKP-AC-02 | A and B (10 each) report the same day; C and D spare 6 each → C and D exactly full; 8 `UNFULFILLED` | BKP-T-05 |
| BKP-AC-03 | Jain + peanut meal; nearest cook has room but no JAIN → skipped | BKP-T-05 |
| BKP-AC-04 | `UNFULFILLED` → not billable; `NO_BACKUP` alert open | BKP-T-06, OPS-T-05 |
| BKP-AC-05 | Subscriber `GET /meals` shows backup cook name or `unfulfilled: true` | BKP-T-10 |
| BKP-AC-06 | Moved meal keeps `original_cook_id` and `meal_price_paise`; `current_cook_price_paise` = backup's price | BKP-T-05 |
| extra | Candidates 2 km (rank 3.9) and 4 km (rank 4.8) → 2 km chosen | BKP-T-05 |
| extra | Ops manual assign to a full cook → 409 | BKP-T-07 |
| extra | Deactivating a cook with future meals runs backup for those days | BKP-T-08 |

## 6. Settings

| Key | Default |
|---|---|
| `bkp.distanceFrom` | `DELIVERY_ADDRESS` |
| `bkp.maxDistanceKm` | 8 |

## 7. Open Items Affecting the Build

| Q | Built as |
|---|---|
| Q-18 | No minimum notice; drop-out count shown to ops |
| Q-19c | Distance from the delivery address |
| Q-45 | Subscriber told, cannot refuse |
| Q-61 | Withdraw does not bring meals back |
| `bkp.maxDistanceKm` | Design proposal, to confirm with the client |

## 8. Done When

- All BKP-AC tests pass, including two cooks dropping out together.
- Every backup decision has a `backup_assignment` row with its candidates.
- No path moves a meal without `ord.tryAssign`.

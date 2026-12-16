# MOD-05 CHG — Subscription Changes & Cut-off: Build Plan

| Field | Value |
|---|---|
| Module | MOD-05 · Code `CHG` |
| Spec | [`spec.md`](spec.md) |
| Design | [`design.md`](design.md) |
| Shared plan | [`../PLAN.md`](../PLAN.md) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Goal

Skip a day, pause a range, resume, change the address for one day, undo, and cancel late with a charge. Every change checks the meal's server-side cut-off (cook start − 15 min, D-10), goes through ORD for the status write, and is logged in the insert-only `meal_change` table, accepted or refused. Also owns `chg.billable(meal)`, the one rule FIN uses to decide what is charged.

Follows v0.3: one cut-off for all change types (D-02, D-10); a request **at** the cut-off is late; late-cancelled meals are not delivered and the cook is paid in full (D-11); late or wrong delivered meals are billable then refunded (D-20).

## 2. Prerequisites

| Needs | Why |
|---|---|
| MOD-03 SUB | Subscriptions, members, saved addresses |
| ORD-T-01 to ORD-T-05 | `meal.cutoff_at`, `ord.transition`, `ord.tryAssign`, `ord.reschedule`, `ord.setDayAddress` |
| CORE-T-03 | `clock.now()` only; never the phone's time |

## 3. Build Order

1. Schema → 2. Common change pipeline → 3. Skip / undo → 4. Address / undo → 5. Late cancel → 6. Pause / resume → 7. `billable` → 8. Screens.

## 4. Tasks

| ID | Task | Files | Traces | Depends on |
|---|---|---|---|---|
| CHG-T-01 | Migration `006_chg.sql`: `pause`, `meal_change` with no-update and no-delete triggers | `server/migrations/006_chg.sql` | design 4, CHG-RL-06, CHG-SEC-04 | ORD-T-01 |
| CHG-T-02 | Setting `chg.pauseMaxWorkingDays = 20` | `server/seed/settings.js` | Q-09 default | CORE-T-04 |
| CHG-T-03 | `isBeforeCutoff(meal) = clock.now() < meal.cutoff_at`; `canChange` and `cutoffAt` added to every meal sent to the Customer app | `modules/chg/cutoff.js` | CHG-RL-01, -02, CHG-EC-01 | ORD-T-01 |
| CHG-T-04 | Common pipeline: ownership (own meal or subscription owner) → `BEGIN IMMEDIATE` → re-read → status and cut-off check → on refusal still write `meal_change` with `accepted = 0` and code → on success `ord.transition` + `meal_change` → commit → publish | `modules/chg/service.js` | design 5.2, CHG-SEC-01, Q-04 default | CHG-T-01, CHG-T-03 |
| CHG-T-05 | `POST /meals/:id/skip`: `SCHEDULED` → `SKIPPED` before cut-off; after → 409 `AFTER_CUTOFF` with `lateCancelAllowed` and the charge | `routes.js`, `service.js` | CHG-WF-01, CHG-RL-03 | CHG-T-04 |
| CHG-T-06 | `POST /meals/:id/unskip`: `SKIPPED` → `SCHEDULED` through `ord.reschedule` (capacity check) or 409 `CAPACITY_FULL` | `service.js` | CHG-WF-06, Q-43 default | CHG-T-04, ORD-T-04 |
| CHG-T-07 | `POST /meals/:id/address` and `DELETE /meals/:id/address`: saved address of the caller within `sub.searchRadiusKm` of the meal's current cook, else 422 `OUT_OF_AREA`; subscription address unchanged | `service.js` | CHG-WF-04, CHG-EC-05, Q-10 default | CHG-T-04 |
| CHG-T-08 | `POST /meals/:id/late-cancel`: from `SCHEDULED` (cut-off passed, not locked yet), `LOCKED`, `READY`; needs `confirmCharge: true` else 422 with `chargePaise`; before cut-off it becomes a free skip; refused once `OUT_FOR_DELIVERY` | `service.js` | CHG-WF-05, CHG-RL-04, D-03, D-11 | CHG-T-04 |
| CHG-T-09 | `POST /pauses`: 1–20 working days; pause each `SCHEDULED` meal before its cut-off, return `paused[]` and `notPaused[]` with reasons | `modules/chg/pause.js` | CHG-WF-02, CHG-EC-02 | CHG-T-04 |
| CHG-T-10 | `POST /pauses/:id/resume { fromDate }`: each `PAUSED` meal from that date, before cut-off, via `ord.reschedule`; full days stay paused in `full[]`; pause `ENDED_EARLY` | `pause.js` | CHG-WF-03, CHG-EC-03 | CHG-T-09 |
| CHG-T-11 | `chg.billable(meal)` from the final status table in design 5.6 (incl. trial meals) | `modules/chg/billable.js` | CHG-RL-05, FR-15, D-11, D-14, D-20 | ORD-T-01 |
| CHG-T-12 | `GET /meals/:id/changes` (own, OPS, FINANCE) and `GET /ops/meal-changes` with filters | `routes.js` | CHG-RL-06 | CHG-T-04 |
| CHG-T-13 | Customer screens CHG-S01 to S04 (calendar countdown, day sheet, late-cancel warning, pause with result list) inside SUB-S05 | `web/src/customer/meals/` | design 8 | SUB-T-17 |
| CHG-T-14 | Ops screen CHG-S05 change log | `web/src/ops/meals/` | design 8 | CHG-T-12 |
| CHG-T-15 | Tests in `chg.test.js` (Section 5) | `modules/chg/chg.test.js` | CHG-AC-01 – 07 | all above |

## 5. Tests

| AC | Test | Task |
|---|---|---|
| CHG-AC-01 | Clock 08:00, start 09:00 → skip → `SKIPPED`, cook list −1, not billable | CHG-T-05, T-11 |
| CHG-AC-02 | Clock exactly 08:45:00 → skip → 409 `AFTER_CUTOFF`, `lateCancelAllowed` | CHG-T-05 |
| CHG-AC-03 | Late cancel without confirm → 422 with `chargePaise`; with confirm → `CANCELLED_LATE`, billable | CHG-T-08 |
| CHG-AC-04 | Pause Mon–Fri on Monday 08:50 → Mon not paused, Tue–Fri `PAUSED`, none billable | CHG-T-09 |
| CHG-AC-05 | Address change on Wed → only Wed's meal changes | CHG-T-07 |
| CHG-AC-06 | Change cook start to 10:00, or `cutoff.minutesBeforeCooking` to 30 → new checks use the new cut-off, no code change | CHG-T-03, ORD-T-08 |
| CHG-AC-07 | `FAILED`, `UNFULFILLED`, `CANCELLED_BY_OPS` → not billable | CHG-T-11 |
| extra | Refused skip writes `meal_change` with `accepted = 0` | CHG-T-04 |
| extra | Undo skip after the slot filled → 409 `CAPACITY_FULL` | CHG-T-06 |
| extra | `UPDATE meal_change` → error | CHG-T-01 |

## 6. Settings

| Key | Default |
|---|---|
| `chg.pauseMaxWorkingDays` | 20 |

Uses `cutoff.minutesBeforeCooking` (MOD-02) and `sub.searchRadiusKm` (MOD-03).

## 7. Open Items Affecting the Build

| Q | Built as |
|---|---|
| Q-04 | Member changes own meals; owner changes any member's |
| Q-09 | 1–20 working days; paused meals credited; end date unchanged |
| Q-10 | Any saved address within radius of the meal's cook; no charge |
| Q-43 | Undo before cut-off; undoing a skip or pause needs capacity |
| Q-13 | Credit vs refund applied in MOD-13 |

## 8. Done When

- All CHG-AC tests pass with a fake clock, including the exact cut-off instant.
- No route accepts a time from the app.
- FIN uses `chg.billable` as its only billing rule.

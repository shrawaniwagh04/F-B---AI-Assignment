# MOD-05 CHG — Subscription Changes & Cut-off: Task List

| Field | Value |
|---|---|
| Module | MOD-05 · Code `CHG` |
| Plan | [`plan.md`](plan.md) (files, traces and full task wording) |
| Spec / Design | [`spec.md`](spec.md) · [`design.md`](design.md) |
| Build slot | 4 (see [`../PLAN.md`](../PLAN.md) Section 2) |
| Size | 15 build tasks · 10 acceptance tests |
| Status | Not started |

Tick a box when the task is merged and its tests pass. This list adds no requirements; each item is a task from `plan.md` with the same ID. Generated from `plan.md`: if the plan changes, update this list to match.

## 1. Build Order

1. Schema → 2. Common change pipeline → 3. Skip / undo → 4. Address / undo → 5. Late cancel → 6. Pause / resume → 7. `billable` → 8. Screens.

## 2. Tasks

- [x] **CHG-T-01** Migration `006_chg.sql`: `pause`, `meal_change` with no-update and no-delete triggers — needs ORD-T-01
- [x] **CHG-T-02** Setting `chg.pauseMaxWorkingDays = 20` — needs CORE-T-04
- [x] **CHG-T-03** `isBeforeCutoff(meal) = clock.now() < meal.cutoff_at`; `canChange` and `cutoffAt` added to every meal sent to the Customer app — needs ORD-T-01
- [x] **CHG-T-04** Common pipeline: ownership (own meal or subscription owner) → `BEGIN IMMEDIATE` → re-read → status and cut-off check → on refusal still write `meal_change` with `accepted = 0` and code → on success `ord.transition` + `meal_change` → commit → publish — needs CHG-T-01, CHG-T-03
- [x] **CHG-T-05** `POST /meals/:id/skip`: `SCHEDULED` → `SKIPPED` before cut-off; after → 409 `AFTER_CUTOFF` with `lateCancelAllowed` and the charge — needs CHG-T-04
- [x] **CHG-T-06** `POST /meals/:id/unskip`: `SKIPPED` → `SCHEDULED` through `ord.reschedule` (capacity check) or 409 `CAPACITY_FULL` — needs CHG-T-04, ORD-T-04
- [x] **CHG-T-07** `POST /meals/:id/address` and `DELETE /meals/:id/address`: saved address of the caller within `sub.searchRadiusKm` of the meal's current cook, else 422 `OUT_OF_AREA`; subscription address unchanged — needs CHG-T-04
- [x] **CHG-T-08** `POST /meals/:id/late-cancel`: from `SCHEDULED` (cut-off passed, not locked yet), `LOCKED`, `READY`; needs `confirmCharge: true` else 422 with `chargePaise`; before cut-off it becomes a free skip; refused once `OUT_FOR_DELIVERY` — needs CHG-T-04
- [x] **CHG-T-09** `POST /pauses`: 1–20 working days; pause each `SCHEDULED` meal before its cut-off, return `paused[]` and `notPaused[]` with reasons — needs CHG-T-04
- [x] **CHG-T-10** `POST /pauses/:id/resume { fromDate }`: each `PAUSED` meal from that date, before cut-off, via `ord.reschedule`; full days stay paused in `full[]`; pause `ENDED_EARLY` — needs CHG-T-09
- [x] **CHG-T-11** `chg.billable(meal)` from the final status table in design 5.6 (incl. trial meals) — needs ORD-T-01
- [x] **CHG-T-12** `GET /meals/:id/changes` (own, OPS, FINANCE) and `GET /ops/meal-changes` with filters — needs CHG-T-04
- [x] **CHG-T-13** Customer screens CHG-S01 to S04 (calendar countdown, day sheet, late-cancel warning, pause with result list) inside SUB-S05 — needs SUB-T-17
- [x] **CHG-T-14** Ops screen CHG-S05 change log — needs CHG-T-12
- [x] **CHG-T-15** Tests in `chg.test.js` (Section 5) — needs all above

## 3. Acceptance Tests

One test per row, in `server/src/modules/chg/chg.test.js` unless the task says otherwise.

- [ ] **CHG-AC-01** Clock 08:00, start 09:00 → skip → `SKIPPED`, cook list −1, not billable (CHG-T-05, T-11)
- [ ] **CHG-AC-02** Clock exactly 08:45:00 → skip → 409 `AFTER_CUTOFF`, `lateCancelAllowed` (CHG-T-05)
- [ ] **CHG-AC-03** Late cancel without confirm → 422 with `chargePaise`; with confirm → `CANCELLED_LATE`, billable (CHG-T-08)
- [ ] **CHG-AC-04** Pause Mon–Fri on Monday 08:50 → Mon not paused, Tue–Fri `PAUSED`, none billable (CHG-T-09)
- [ ] **CHG-AC-05** Address change on Wed → only Wed's meal changes (CHG-T-07)
- [ ] **CHG-AC-06** Change cook start to 10:00, or `cutoff.minutesBeforeCooking` to 30 → new checks use the new cut-off, no code change (CHG-T-03, ORD-T-08)
- [ ] **CHG-AC-07** `FAILED`, `UNFULFILLED`, `CANCELLED_BY_OPS` → not billable (CHG-T-11)
- [ ] **Extra** Refused skip writes `meal_change` with `accepted = 0` (CHG-T-04)
- [ ] **Extra** Undo skip after the slot filled → 409 `CAPACITY_FULL` (CHG-T-06)
- [ ] **Extra** `UPDATE meal_change` → error (CHG-T-01)

## 4. Done When

- [ ] All CHG-AC tests pass with a fake clock, including the exact cut-off instant.
- [ ] No route accepts a time from the app.
- [ ] FIN uses `chg.billable` as its only billing rule.

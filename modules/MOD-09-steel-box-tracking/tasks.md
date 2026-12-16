# MOD-09 BOX — Steel Box Tracking: Task List

| Field | Value |
|---|---|
| Module | MOD-09 · Code `BOX` |
| Plan | [`plan.md`](plan.md) (files, traces and full task wording) |
| Spec / Design | [`spec.md`](spec.md) · [`design.md`](design.md) |
| Build slot | 9 (see [`../PLAN.md`](../PLAN.md) Section 2) |
| Size | 11 build tasks · 6 acceptance tests |
| Status | Not started |

Tick a box when the task is merged and its tests pass. This list adds no requirements; each item is a task from `plan.md` with the same ID. Generated from `plan.md`: if the plan changes, update this list to match.

## 1. Build Order

1. Schema → 2. Automatic moves from rider actions → 3. Collect and return → 4. Ops moves → 5. Overdue job → 6. Reads and screens.

## 2. Tasks

- [ ] **BOX-T-01** Migration `009_box.sql`: `box_movement` (TEXT id, insert-only triggers), view `box_holding`, `box_status`, inactive per-box `box` table — needs DLV-T-01
- [ ] **BOX-T-02** Settings `box.trackingMode = COUNT`, `box.perMeal = 1`, `box.overdueWorkingDays = 3` — needs CORE-T-04
- [ ] **BOX-T-03** Hook into DLV action processing, same transaction: `PICKUP` n meals → kitchen → rider (n × `perMeal`); `DELIVERED`/`DELIVERED_RECEPTION` → rider → subscriber (also for reception); `FAILED` → no move — needs DLV-T-07
- [ ] **BOX-T-04** New rider action types handled: `BOX_COLLECTED { subscriberId, count }` → subscriber → rider; `BOX_RETURNED { cookId, count }` → rider → kitchen; negative holding still recorded and `box.mismatch` published — needs BOX-T-03
- [ ] **BOX-T-05** Run download adds each drop's expected empty boxes and a "Collect only" list (subscribers with boxes held and no meal today on the rider's kitchens) — needs DLV-T-06
- [ ] **BOX-T-06** Ops moves: `POST /ops/boxes/lost` (reason required, `recorded_by`), `/stock`, `/adjust` — needs BOX-T-01
- [ ] **BOX-T-07** Job `boxOverdue` (19:00): FIFO per subscriber (deliveries minus collected/lost), overdue = delivered more than 3 working days ago; write `box_status`; publish `box.overdue` when a count goes from 0 to > 0; list ended subscriptions still holding boxes — needs BOX-T-03, CORE-T-07
- [ ] **BOX-T-08** Reads: `GET /ops/boxes/summary`, `/holders?type&overdueOnly`, `/movements?holderType&holderId`; `GET /me/boxes` for subscribers — needs BOX-T-07
- [ ] **BOX-T-09** Rider screens BOX-S01 (collect stepper on drop) and BOX-S02 (return count on kitchen), recorded through the DLV offline queue — needs DLV-T-18
- [ ] **BOX-T-10** Customer BOX-S03 (boxes held, overdue reminder) and ops BOX-S04 (totals, overdue list, holder history, mark lost, add stock) — needs BOX-T-08
- [ ] **BOX-T-11** Tests in `box.test.js` (Section 5) — needs all above

## 3. Acceptance Tests

One test per row, in `server/src/modules/box/box.test.js` unless the task says otherwise.

- [ ] **BOX-AC-01** Pickup 3 + deliver 1 → subscriber 1, rider 2, kitchen −3 (BOX-T-03)
- [ ] **BOX-AC-02** Offline `BOX_COLLECTED 1` synced later → subscriber 0, rider +1 (BOX-T-04)
- [ ] **BOX-AC-03** Deliveries on Mon, nothing collected, job on Fri → `overdue_count` 1; listed (BOX-T-07, T-08)
- [ ] **BOX-AC-04** Mark 2 lost with reason → `LOST` movement with the ops user (BOX-T-06)
- [ ] **Extra** Collect 3 while 1 held → recorded and `box.mismatch` raised (BOX-T-04)
- [ ] **Extra** Same `BOX_COLLECTED` action sent twice → one movement (BOX-T-04)

## 4. Done When

- [ ] All BOX-AC tests pass.
- [ ] Every box movement has `recorded_by` and comes from a rider action on the rider's own run or an ops route.

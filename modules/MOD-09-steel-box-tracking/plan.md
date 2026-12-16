# MOD-09 BOX — Steel Box Tracking: Build Plan

| Field | Value |
|---|---|
| Module | MOD-09 · Code `BOX` |
| Spec | [`spec.md`](spec.md) |
| Design | [`design.md`](design.md) |
| Shared plan | [`../PLAN.md`](../PLAN.md) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Goal

Track reusable steel boxes **by count** as they move kitchen → rider → subscriber → rider → kitchen, through an insert-only `box_movement` table. Moves come automatically from rider actions (offline-first, via MOD-08) and from ops (lost, stock, adjust). A nightly job ages outstanding boxes and flags overdue holders for ops.

No v0.3 decision changes this module; Q-21 and Q-47 use defaults (count mode, 1 box per meal, overdue after 3 working days, Dabba owns all boxes).

## 2. Prerequisites

| Needs | Why |
|---|---|
| MOD-08 DLV | Accepted rider actions (`PICKUP`, `DELIVERED*`, `BOX_COLLECTED`, `BOX_RETURNED`), run download, offline queue |
| MOD-06 ORD | Meal's subscriber and cook |
| CORE-T-09 | Working-day counting for overdue |

## 3. Build Order

1. Schema → 2. Automatic moves from rider actions → 3. Collect and return → 4. Ops moves → 5. Overdue job → 6. Reads and screens.

## 4. Tasks

| ID | Task | Files | Traces | Depends on |
|---|---|---|---|---|
| BOX-T-01 | Migration `009_box.sql`: `box_movement` (TEXT id, insert-only triggers), view `box_holding`, `box_status`, inactive per-box `box` table | `server/migrations/009_box.sql` | design 4 | DLV-T-01 |
| BOX-T-02 | Settings `box.trackingMode = COUNT`, `box.perMeal = 1`, `box.overdueWorkingDays = 3` | `server/seed/settings.js` | Q-21 default | CORE-T-04 |
| BOX-T-03 | Hook into DLV action processing, same transaction: `PICKUP` n meals → kitchen → rider (n × `perMeal`); `DELIVERED`/`DELIVERED_RECEPTION` → rider → subscriber (also for reception); `FAILED` → no move | `modules/box/service.js` | BOX-WF-01, BOX-RL-01, BOX-EC-02 | DLV-T-07 |
| BOX-T-04 | New rider action types handled: `BOX_COLLECTED { subscriberId, count }` → subscriber → rider; `BOX_RETURNED { cookId, count }` → rider → kitchen; negative holding still recorded and `box.mismatch` published | `service.js` | BOX-WF-02, -03, BOX-RL-02, BOX-EC-03 | BOX-T-03 |
| BOX-T-05 | Run download adds each drop's expected empty boxes and a "Collect only" list (subscribers with boxes held and no meal today on the rider's kitchens) | DLV `runs.js` | BOX-WF-02 | DLV-T-06 |
| BOX-T-06 | Ops moves: `POST /ops/boxes/lost` (reason required, `recorded_by`), `/stock`, `/adjust` | `modules/box/routes.js` | BOX-WF-05, BOX-SEC-01, -03, BOX-AC-04 | BOX-T-01 |
| BOX-T-07 | Job `boxOverdue` (19:00): FIFO per subscriber (deliveries minus collected/lost), overdue = delivered more than 3 working days ago; write `box_status`; publish `box.overdue` when a count goes from 0 to > 0; list ended subscriptions still holding boxes | `modules/box/jobs.js` | BOX-WF-04, BOX-EC-01, -04 | BOX-T-03, CORE-T-07 |
| BOX-T-08 | Reads: `GET /ops/boxes/summary`, `/holders?type&overdueOnly`, `/movements?holderType&holderId`; `GET /me/boxes` for subscribers | `routes.js` | BOX-AC-03 | BOX-T-07 |
| BOX-T-09 | Rider screens BOX-S01 (collect stepper on drop) and BOX-S02 (return count on kitchen), recorded through the DLV offline queue | `web/src/rider/` | BOX-RL-02 | DLV-T-18 |
| BOX-T-10 | Customer BOX-S03 (boxes held, overdue reminder) and ops BOX-S04 (totals, overdue list, holder history, mark lost, add stock) | `web/src/customer/boxes/`, `web/src/ops/boxes/` | design 8 | BOX-T-08 |
| BOX-T-11 | Tests in `box.test.js` (Section 5) | `modules/box/box.test.js` | BOX-AC-01 – 04 | all above |

## 5. Tests

| AC | Test | Task |
|---|---|---|
| BOX-AC-01 | Pickup 3 + deliver 1 → subscriber 1, rider 2, kitchen −3 | BOX-T-03 |
| BOX-AC-02 | Offline `BOX_COLLECTED 1` synced later → subscriber 0, rider +1 | BOX-T-04 |
| BOX-AC-03 | Deliveries on Mon, nothing collected, job on Fri → `overdue_count` 1; listed | BOX-T-07, T-08 |
| BOX-AC-04 | Mark 2 lost with reason → `LOST` movement with the ops user | BOX-T-06 |
| extra | Collect 3 while 1 held → recorded and `box.mismatch` raised | BOX-T-04 |
| extra | Same `BOX_COLLECTED` action sent twice → one movement | BOX-T-04 |

## 6. Settings

| Key | Default |
|---|---|
| `box.trackingMode` | `COUNT` |
| `box.perMeal` | 1 |
| `box.overdueWorkingDays` | 3 |

## 7. Open Items Affecting the Build

| Q | Built as |
|---|---|
| Q-21 | Count mode, no charge to subscribers; per-box tables exist but are unused (switching needs printed codes and a scan step) |
| Q-47 | Dabba owns all boxes; any kitchen can take them back |
| BOX-RL-03 | A box charge, if ever decided, goes through FIN as `BOX_CHARGE`; not built now |

## 8. Done When

- All BOX-AC tests pass.
- Every box movement has `recorded_by` and comes from a rider action on the rider's own run or an ops route.

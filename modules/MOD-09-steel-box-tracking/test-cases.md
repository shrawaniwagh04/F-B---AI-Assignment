# MOD-09 BOX — Steel Box Tracking: Test Cases

| Field | Value |
|---|---|
| Module | MOD-09 · Code `BOX` |
| Sources | [`spec.md`](spec.md) Sections 5, 7, 8, 9, 12 · [`design.md`](design.md) Sections 3, 6, 10 · [`plan.md`](plan.md) Section 5 |
| Test files | `server/src/modules/box/box.test.js`; Playwright for the offline case |
| Harness | CORE-T-13: fresh database per file, fake clock, HTTP helper, factories, login helper |
| Status | Draft, written before code |

## 1. Conventions

Same as [`MOD-01 test-cases.md`](../MOD-01-identity-accounts/test-cases.md) Section 1: `BOX-TC-nn`; types `API`, `Unit`, `Web`, `Conc`; P1 = AC, P2 = rule / edge case / security, P3 = interim default (**Until Q-xx**). No v0.3 decision covers this module, so the count-based tracking, one box per meal and the 3-working-day overdue limit are all **Until Q-21 / Q-47**.

## 2. Test Data

| Name | Setup |
|---|---|
| `cook1` | Kitchen stock 20 boxes |
| `cook2` | Kitchen stock 10 boxes |
| `rider1` | Run with `cook1` |
| `sub1`, `sub2`, `sub3` | 3 meals from `cook1` today; `sub1` office with reception |
| `ops1` | `OPS` |
| Clock | Monday 2026-12-14 11:00 IST unless stated |

## 3. Test Cases

### 3.1 Acceptance criteria

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| BOX-TC-01 | Subscriber holds the box after delivery | BOX-AC-01, BOX-WF-01, BOX-RL-01 | API | P1 | — | `rider1` PICKUP 3 meals from `cook1`; DELIVERED to `sub2` | `sub2` holds 1; `rider1` holds 2; `cook1` stock 17 |
| BOX-TC-02 | Subscriber sees own boxes | BOX-AC-01 | API | P1 | After BOX-TC-01 | `sub2`: `GET /me/boxes` | `{held: 1, overdue: false}` with the hand-back message |
| BOX-TC-03 | Offline collection updates after sync | BOX-AC-02, BOX-WF-02, BOX-RL-02 | Web | P1 | `sub2` holds 1; rider offline | Next day: record `BOX_COLLECTED 1` at `sub2`; go online | Before sync: shown "Saved on phone". After: `sub2` 0, `rider1` +1 |
| BOX-TC-04 | Ops sees holdings and overdue | BOX-AC-03, BOX-WF-04 | API | P1 | Delivery to `sub3` Mon; nothing collected | Clock Fri 2026-12-18; run overdue job; `GET /ops/boxes/holders?type=SUBSCRIBER` | `sub3` held 1, oldest date Mon, overdue true; summary `overdue_count` 1 |
| BOX-TC-05 | Not overdue at exactly 3 working days | BOX-AC-03, Until Q-21 | Unit | P1 | As BOX-TC-04 | Run job on Thu 2026-12-17 | Not overdue |
| BOX-TC-06 | Ops sees rider and kitchen holdings | BOX-AC-03 | API | P1 | After BOX-TC-01 | `GET /ops/boxes/holders?type=RIDER` and `type=KITCHEN`; `GET /ops/boxes/summary` | `rider1` 2; `cook1` 17; totals by holder type add up to total stock |
| BOX-TC-07 | Ops marks boxes lost | BOX-AC-04, BOX-WF-05 | API | P1 | `sub3` holds 2 | `POST /ops/boxes/lost {holderType: SUBSCRIBER, holderId: sub3, count: 2, reason: "moved out"}` | `LOST` movement with `ops1`, reason, time; `sub3` holds 0; summary "lost this month" +2 |
| BOX-TC-08 | Lost needs a reason | BOX-AC-04 | API | P1 | — | Same call without reason | 400 |

### 3.2 Rules, edge cases and defaults

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| BOX-TC-09 | Return to any kitchen | BOX-WF-03, Until Q-47 | API | P3 | `rider1` holds 3 | `BOX_RETURNED 3` at `cook2` | `cook2` stock 13; `rider1` 0 |
| BOX-TC-10 | Reception drop: box held by subscriber | BOX-EC-02 | API | P2 | — | DELIVERED to `sub1` at RECEPTION | `sub1` holds 1 (not reception) |
| BOX-TC-11 | Paused subscriber's box keeps ageing | BOX-EC-01 | Unit | P2 | `sub2` holds 1 from Mon; pauses Tue–Fri | Run job Fri | `sub2` overdue |
| BOX-TC-12 | Collecting more than held is recorded and flagged | BOX-EC-03 | API | P2 | `sub2` holds 1 | `BOX_COLLECTED 3` | Movement of 3 recorded; `sub2` shows 0 (not negative); `box.mismatch` alert for ops |
| BOX-TC-13 | Duplicate collection recorded once | DLV-RL-04, plan extra | API | P2 | — | Same `BOX_COLLECTED` action id sent twice | One movement |
| BOX-TC-14 | Ended subscription with boxes listed | BOX-EC-04 | API | P2 | `sub3` subscription ended, holds 1 | `GET /ops/boxes/holders?type=SUBSCRIBER` | `sub3` listed with 1 box |
| BOX-TC-15 | Every box has a holder | BOX-RL-01 | Unit | P2 | Run a full day (pickup, delivery, collect, return, lost) | Sum holdings + lost | Equals starting stock |
| BOX-TC-16 | Movements are append-only | DESIGN data rule (`box_movement`) | Unit | P2 | A movement row | `UPDATE` and `DELETE` | Both fail |
| BOX-TC-17 | Ops stock and adjust | design Section 6 | API | P2 | — | `POST /ops/boxes/stock {cookId: cook1, count: 5}`; `POST /ops/boxes/adjust` with reason | Stock 25; adjust movement recorded with reason |
| BOX-TC-18 | No charge to subscribers | Until Q-21, BOX-RL-03 | API | P3 | After BOX-TC-07 | Read `sub3` ledger | No box charge entry |
| BOX-TC-19 | Overdue limit is a setting | Until Q-21 | Unit | P3 | Set `box.overdueWorkingDays = 1` | Run job Wed for a Mon delivery | Overdue |
| BOX-TC-20 | Boxes per meal setting | Until Q-21 | Unit | P3 | Set `box.perMeal = 2` | Deliver 1 meal | Subscriber holds 2 |

### 3.3 Security

| ID | Title | Traces | Type | Pri | Steps | Expected |
|---|---|---|---|---|---|---|
| BOX-TC-21 | Only riders and ops move boxes | BOX-SEC-01 | API | P2 | Cook and subscriber tokens call box action and ops box routes | 403 |
| BOX-TC-22 | Movement records who made it | BOX-SEC-01, BOX-SEC-03 (essentials only) | Unit | P2 | Read movements from BOX-TC-01 and BOX-TC-07 | Each has the rider or ops user id |
| BOX-TC-23 | Subscriber sees only own boxes | SEC-B02 | API | P2 | `sub2` `GET /me/boxes` | Only `sub2`'s count |

## 4. Coverage

| AC | Test cases |
|---|---|
| BOX-AC-01 | BOX-TC-01, BOX-TC-02 |
| BOX-AC-02 | BOX-TC-03 |
| BOX-AC-03 | BOX-TC-04, BOX-TC-05, BOX-TC-06 |
| BOX-AC-04 | BOX-TC-07, BOX-TC-08 |

## 5. Not Tested

| Item | Why |
|---|---|
| BOX-SEC-02 unknown box codes | Default is count mode (Q-21); add when codes are switched on |
| Box charges (BOX-RL-03) | No charge in v1 (Q-21); BOX-TC-18 checks none is posted |
| Overdue alert content | MOD-12 tests |

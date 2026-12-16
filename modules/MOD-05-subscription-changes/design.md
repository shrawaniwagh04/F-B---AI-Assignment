# MOD-05 CHG — Subscription Changes & Cut-off: Design

| Field | Value |
|---|---|
| Module | MOD-05 · Code `CHG` |
| Spec | [`spec.md`](spec.md) |
| Shared design | [`../DESIGN.md`](../DESIGN.md) (read first) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Summary

Skip a day, pause a range, resume early, send one day's lunch to another address, and cancel late (charged). Every request is checked against the meal's cut-off on **server time** and recorded as an immutable `meal_change`, accepted or refused. This module also owns the **billable rule** per meal status, which MOD-13 uses.

## 2. Spec Deltas (v0.3)

| Spec item | v0.3 decision | Design |
|---|---|---|
| Section 4, CHG-RL-01 (Q-11a, P1) | D-10: 15 minutes **before the cook starts cooking**; D-02: same 15 minutes for skip, pause and address change | `cutoffAt = date + cook.cooking_start_time − 15 min`, one cut-off for all change types. 15 is `cutoff.minutesBeforeCooking`; the start time is per cook (Q-11b default). CHG-AC-06 is met by both being data, not code |
| CHG-WF-05 step 4 (Q-12a) | D-11: late-cancelled meal **not delivered**; **cook paid in full** | `CANCELLED_LATE` is removed from the rider's run; it counts as committed for the cook and is billable; cook earns their full price |
| Section 6 "Late or wrong but delivered" (Q-24) | D-20: full refund of that meal | Billable, then compensated in full by MOD-10/13 |
| Spec "the cut-off instant" (part of Q-11a) | Not stated | A request received **at or after** `cutoffAt` is late |

## 3. Interim Defaults

| Q | Default |
|---|---|
| Q-04 | A member can change their own meals; the owner can change any member's meals |
| Q-09 | Pause 1 to 20 working days (`chg.pauseMaxWorkingDays`); paused meals are credited (Q-13), end date unchanged |
| Q-10 | Any address within `sub.searchRadiusKm` of that meal's cook; no charge |
| Q-43 | Undo allowed before the cut-off; undoing a skip or pause needs capacity again |

## 4. Data Model

```sql
CREATE TABLE pause (
  id             INTEGER PRIMARY KEY,
  subscription_id INTEGER NOT NULL REFERENCES subscription(id),
  user_id        INTEGER NOT NULL REFERENCES user(id),    -- whose meals are paused
  from_date      TEXT NOT NULL,
  to_date        TEXT NOT NULL,
  status         TEXT NOT NULL CHECK (status IN ('ACTIVE','ENDED_EARLY','CANCELLED')),
  created_at     TEXT NOT NULL,
  created_by     INTEGER NOT NULL REFERENCES user(id)
);

CREATE TABLE meal_change (                       -- insert only (CHG-RL-06, CHG-SEC-04)
  id             INTEGER PRIMARY KEY,
  meal_id        INTEGER NOT NULL REFERENCES meal(id),
  type           TEXT NOT NULL CHECK (type IN ('SKIP','UNDO_SKIP','PAUSE','RESUME','ADDRESS_CHANGE','UNDO_ADDRESS','LATE_CANCEL')),
  pause_id       INTEGER REFERENCES pause(id),
  requested_by   INTEGER NOT NULL REFERENCES user(id),
  requested_at   TEXT NOT NULL,                  -- server receive time (CHG-RL-02)
  cutoff_at      TEXT NOT NULL,                  -- cut-off in force at that moment
  accepted       INTEGER NOT NULL,
  refusal_code   TEXT,                           -- AFTER_CUTOFF | CAPACITY_FULL | INVALID_STATE | OUT_OF_AREA
  from_status    TEXT,
  to_status      TEXT,
  new_address_id INTEGER REFERENCES saved_address(id)
);
CREATE INDEX meal_change_meal ON meal_change(meal_id);
CREATE TRIGGER meal_change_no_update BEFORE UPDATE ON meal_change BEGIN SELECT RAISE(ABORT,'immutable'); END;
CREATE TRIGGER meal_change_no_delete BEFORE DELETE ON meal_change BEGIN SELECT RAISE(ABORT,'immutable'); END;
```

Meal status and the one-day address live on `meal` (MOD-06): `status`, `delivery_address_id`, `cutoff_at`. This module changes them only through `ord.transition(...)` and `ord.setDayAddress(...)`.

## 5. Logic

### 5.1 Cut-off
`cutoff_at` is stored on each meal by MOD-06 (`cook.cutoffAt(cookId, date)`), and recomputed if the meal moves to a backup cook. `isBeforeCutoff(meal) = clock.now() < meal.cutoff_at`. The phone's clock is never used (CHG-RL-02, CHG-EC-01).

### 5.2 Common steps for every change
1. Load the meal; check ownership: `meal.subscriber_id = me`, or I am the subscription owner (Q-04 default). Else 403.
2. Open `BEGIN IMMEDIATE`. Re-read the meal inside the transaction.
3. Check status and cut-off (per type below).
4. On refusal: still insert a `meal_change` with `accepted = 0` and the code; commit; return 409/422 with the code.
5. On success: transition via ORD, insert `meal_change` with `accepted = 1`, commit, publish `meal.statusChanged`.

### 5.3 Rules per change type

| Type | Allowed from status | Cut-off | Result | Billable |
|---|---|---|---|---|
| `SKIP` (CHG-WF-01) | `SCHEDULED` | before | `SKIPPED`; frees capacity | No |
| `UNDO_SKIP` (Q-43) | `SKIPPED` | before | `SCHEDULED` if `ord.tryAssign` finds capacity, else `CAPACITY_FULL` | — |
| `PAUSE` (CHG-WF-02) | `SCHEDULED` | before | `PAUSED` | No |
| `RESUME` (CHG-WF-03) | `PAUSED` | before | `SCHEDULED` if capacity, else stays `PAUSED` | — |
| `ADDRESS_CHANGE` (CHG-WF-04) | `SCHEDULED` | before | `delivery_address_id` = new address for that meal only | — |
| `UNDO_ADDRESS` | `SCHEDULED` | before | back to the subscription's address | — |
| `LATE_CANCEL` (CHG-WF-05) | `SCHEDULED` (cut-off passed, lock job not yet run), `LOCKED`, `READY` | **after** | `CANCELLED_LATE`; removed from the rider's run | **Yes** (D-03) |

- `SKIP` after the cut-off → `409 AFTER_CUTOFF` with `details.lateCancelAllowed = true` and the charge amount, so the app offers late cancellation (CHG-AC-02).
- `LATE_CANCEL` needs `confirmCharge: true` in the body; without it → `422` with the amount to show in the warning (CHG-AC-03). Not allowed once the meal is `OUT_FOR_DELIVERY` or later (the rider has it).
- `LATE_CANCEL` before the cut-off is turned into a `SKIP` (free), so a subscriber is never charged when a skip was possible.

### 5.4 Pause (range)
`POST /pauses { subscriptionId, userId, fromDate, toDate }`:
1. Count working days in the range; 1 to `chg.pauseMaxWorkingDays`, else 400.
2. Insert `pause`. For each of that user's meals in the range: if `SCHEDULED` and before cut-off → `PAUSED` with a `PAUSE` change; otherwise leave it and add it to `notPaused[]` with the reason (CHG-WF-02 step 3, CHG-EC-02).
3. Response lists paused and not-paused dates.

`POST /pauses/:id/resume { fromDate }` (end early): for each `PAUSED` meal of that pause from `fromDate`, before cut-off: `ord.tryAssign` → `SCHEDULED`, else stays `PAUSED` and is listed in `full[]` (CHG-EC-03). Pause status `ENDED_EARLY`.

### 5.5 Address change
New address must be a saved address of the caller (so it has a pin and drop note), within `sub.searchRadiusKm` of the meal's **current** cook, else `422 OUT_OF_AREA` (CHG-EC-05). The subscription's default address does not change (CHG-AC-05).

### 5.6 Billable rule (Section 6 of the spec, updated to v0.3)
`chg.billable(meal)` is the single source MOD-13 uses:

| Final meal status | Billable to customer | Cook earns | Ref |
|---|---|---|---|
| `DELIVERED` (on time) | Yes | Yes | FR-15 |
| `DELIVERED` late or wrong | Yes, then full refund as compensation (MOD-10) | Yes, minus fault deduction if cook at fault | D-20 |
| `CANCELLED_LATE` | **Yes** | **Yes, in full** | D-03, D-11 |
| `SKIPPED`, `PAUSED` | No | No | FR-15 |
| `FAILED` | No | Yes, **unless** the cook is at fault (decided in MOD-10; the cook made the meal, BR-07) | FR-15, BR-07 |
| `UNFULFILLED` | No (refund of that meal, D-14) | No | D-05, D-14 |
| `CANCELLED_BY_OPS` | No | No | Q-03 default |
| Trial meal, any status | No | Yes if `DELIVERED` (Dabba pays) | MOD-04 |

## 6. API

| Method & path | Roles | Body | Result |
|---|---|---|---|
| `POST /meals/:id/skip` | SUBSCRIBER | — | meal, or 409 `AFTER_CUTOFF` (+ late-cancel offer) |
| `POST /meals/:id/unskip` | SUBSCRIBER | — | meal, or 409 |
| `POST /meals/:id/address` | SUBSCRIBER | `{ addressId }` | meal |
| `DELETE /meals/:id/address` | SUBSCRIBER | — | meal |
| `POST /meals/:id/late-cancel` | SUBSCRIBER | `{ confirmCharge: true }` | meal, or 422 with `chargePaise` |
| `POST /pauses` | SUBSCRIBER | `{ subscriptionId, userId, fromDate, toDate }` | `{ pause, paused[], notPaused[] }` |
| `POST /pauses/:id/resume` | SUBSCRIBER | `{ fromDate }` | `{ resumed[], full[] }` |
| `GET /meals/:id/changes` | SUBSCRIBER (own), OPS, FINANCE | — | change history |
| `GET /ops/meal-changes` | OPS, FINANCE | `?date=&type=&accepted=` | list |

Every meal returned to the Customer app includes `cutoffAt` and `canChange` (server-computed) so the app can show a countdown. The server re-checks anyway.

## 7. Events and Jobs

| Item | Detail |
|---|---|
| `meal.statusChanged` | Published through ORD for every accepted change |
| Job | None. Locking at cut-off is ORD's `lockMeals` job |

## 8. Screens

| ID | App | Screen | Contents |
|---|---|---|---|
| CHG-S01 | Customer | Meal calendar (inside SUB-S05) | Each day: status chip, dish, "Change by 08:45" countdown |
| CHG-S02 | Customer | Day sheet | Skip, Change address (pick saved address), Undo; after cut-off only "Cancel (you will be charged)" |
| CHG-S03 | Customer | Late-cancel warning | "Your cook has already bought ingredients. You will be charged ₹110 for this lunch and it won't be delivered." Confirm / Keep lunch |
| CHG-S04 | Customer | Pause | Date range, result list "Paused 8 days; 17 Dec not paused (past change time)" |
| CHG-S05 | Ops | Meal change log | Filter by date/type/refused |

## 9. Security

| Spec control | Design |
|---|---|
| CHG-SEC-01 | Ownership check in 5.2 |
| CHG-SEC-02 | `clock.now()` only; no time field accepted from the app |
| CHG-SEC-03 | One-day address goes to the rider's run only for that date (MOD-08) |
| CHG-SEC-04 | `meal_change` immutable by triggers |

## 10. Acceptance Criteria → Tests

| AC | Test (`chg.test.js`) |
|---|---|
| CHG-AC-01 | Clock 08:00, cook start 09:00 → skip → `SKIPPED`, cook's list count −1, `chg.billable` false |
| CHG-AC-02 | Clock 08:45:00 exactly → skip → 409 `AFTER_CUTOFF`, `lateCancelAllowed` true |
| CHG-AC-03 | Late cancel without confirm → 422 with `chargePaise`; with confirm → `CANCELLED_LATE`, billable, cook earning posted at settlement |
| CHG-AC-04 | Pause Mon–Fri on Monday 08:50 → Mon not paused, Tue–Fri `PAUSED`, none billable |
| CHG-AC-05 | Address change on Wed → only Wed's meal has the new address; subscription address unchanged |
| CHG-AC-06 | Change cook start to 10:00 (or `cutoff.minutesBeforeCooking` to 30) → new checks use the new cut-off, no code change |
| CHG-AC-07 | Meals ending `FAILED`, `UNFULFILLED`, `CANCELLED_BY_OPS` → `billable` false |
| extra | Refused skip writes a `meal_change` with `accepted = 0` |
| extra | Undo skip when cook filled the slot → 409 `CAPACITY_FULL` |

## 11. Open Items

Q-04, Q-09, Q-10, Q-43 use defaults. Q-13 (credit vs refund) is applied in MOD-13.

# MOD-06 ORD — Daily Orders & Capacity Allocation: Design

| Field | Value |
|---|---|
| Module | MOD-06 · Code `ORD` |
| Spec | [`spec.md`](spec.md) |
| Shared design | [`../DESIGN.md`](../DESIGN.md) (read first) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Summary

Owns the `meal` table (one lunch, one person, one working day) and its status machine. Every assignment of a meal to a cook, from any module, goes through one function, `tryAssign`, which checks capacity inside the same write transaction. A job locks meals at their cut-off; the cook then sees the final list with dietary notes and marks meals ready. A ranking score orders cooks for search and breaks ties for backup.

## 2. Spec Deltas (v0.3)

| Spec item | v0.3 decision | Design |
|---|---|---|
| ORD-WF-03 (Q-11a) | D-10: lock at 15 min before the cook starts cooking | Each meal stores `cutoff_at`; job locks when `now ≥ cutoff_at` |
| ORD-WF-02 step 1 (Q-12a) | D-11: late-cancelled meal not delivered, cook paid in full | `CANCELLED_LATE` counts as committed (the cook has bought for it) |
| Q-34, ORD-EC-04 | D-16: Mon–Fri; holidays not excluded | Meals on every Mon–Fri in the period |
| ORD-WF-06 step 3 (Q-27, part) | D-13: backup = **nearest** cook | Ranking orders search; for backup it is only a tie-breaker after distance |
| (design) | Payment hold (MOD-03) and ops ending a subscription | Two statuses added: `HELD`, `CANCELLED_BY_OPS` |

## 3. Interim Defaults

| Q | Default |
|---|---|
| Q-15 | Capacity per day (`cook.capacityOn(cookId, date)`) |
| Q-27 | Smoothed rating plus a decaying boost for new cooks (5.6). All weights are settings |
| Q-44 | The cook sees a live forecast for any day; the list is final once locked |
| Q-57 | Cooks see meal codes, counts and dietary needs only; no names, phones or addresses |

## 4. Data Model

```sql
CREATE TABLE meal (
  id                  INTEGER PRIMARY KEY,
  code                TEXT NOT NULL UNIQUE,          -- short label for the box, e.g. 'D7K2-0142'
  date                TEXT NOT NULL,                 -- working day, IST
  subscription_id     INTEGER REFERENCES subscription(id),
  purchase_id         INTEGER REFERENCES subscription_purchase(id),
  trial_id            INTEGER REFERENCES trial(id),
  subscriber_id       INTEGER NOT NULL REFERENCES user(id),
  cook_id             INTEGER NOT NULL REFERENCES cook_profile(user_id),   -- current cook
  original_cook_id    INTEGER NOT NULL REFERENCES cook_profile(user_id),   -- = cook_id unless backup
  delivery_address_id INTEGER NOT NULL REFERENCES saved_address(id),       -- default or one-day override
  cutoff_at           TEXT NOT NULL,                 -- from the current cook (D-10)
  diet_snapshot_json  TEXT NOT NULL,                 -- {"codes":["JAIN","PEANUT"],"note":"…"}
  cook_price_paise    INTEGER NOT NULL,              -- original cook's price (frozen)
  commission_paise    INTEGER NOT NULL,
  meal_price_paise    INTEGER NOT NULL,              -- what the customer pays (D-19: never changes on backup)
  current_cook_price_paise INTEGER NOT NULL,         -- price paid to the cook who makes it (backup's own price, D-19)
  status              TEXT NOT NULL CHECK (status IN ('HELD','SCHEDULED','SKIPPED','PAUSED','LOCKED',
                         'CANCELLED_LATE','READY','OUT_FOR_DELIVERY','DELIVERED','FAILED','UNFULFILLED','CANCELLED_BY_OPS')),
  ready_at            TEXT,                          -- cook marked ready (FR-52)
  rider_arrived_at    TEXT,                          -- from DLV WAITING_AT_KITCHEN (device time)
  picked_up_at        TEXT,                          -- device time
  delivered_at        TEXT,                          -- device time
  delivered_to        TEXT CHECK (delivered_to IN ('PERSON','RECEPTION')),
  rider_id            INTEGER REFERENCES user(id),
  settled_at          TEXT,                          -- set by MOD-13
  created_at          TEXT NOT NULL,
  updated_at          TEXT NOT NULL,
  UNIQUE (subscriber_id, date)                       -- one lunch per person per day
);
CREATE INDEX meal_cook_date ON meal(cook_id, date, status);
CREATE INDEX meal_cutoff    ON meal(status, cutoff_at);
CREATE INDEX meal_sub       ON meal(subscription_id);

CREATE TABLE meal_event (                            -- status history, insert only
  id          INTEGER PRIMARY KEY,
  meal_id     INTEGER NOT NULL REFERENCES meal(id),
  from_status TEXT,
  to_status   TEXT NOT NULL,
  at          TEXT NOT NULL,                         -- server time
  actor_id    INTEGER REFERENCES user(id),           -- NULL = system
  source      TEXT NOT NULL,                         -- SUB | CHG | ORD | BKP | DLV | CMP | OPS
  note        TEXT
);
CREATE INDEX meal_event_meal ON meal_event(meal_id);

CREATE TABLE cook_rank (                             -- cache, rebuilt on rating.changed and nightly
  cook_id     INTEGER PRIMARY KEY REFERENCES cook_profile(user_id),
  score       REAL NOT NULL,
  rating_part REAL NOT NULL,
  boost_part  REAL NOT NULL,
  updated_at  TEXT NOT NULL
);
```

The spec's single `billable` column is not stored; `chg.billable(meal)` derives it from the final status (MOD-05 design 5.6), so it can never disagree with the status.

### 4.1 Status machine

```
            (purchase pending)
 HELD ───────────────► SCHEDULED ──► SKIPPED / PAUSED ──(undo/resume, capacity)──► SCHEDULED
   │ payment fails          │  └──► CANCELLED_BY_OPS
   ▼                        │ cut-off (lock job)
 (row deleted)              ▼
                         LOCKED ──► READY ──► OUT_FOR_DELIVERY ──► DELIVERED
                          │  │        │                       └──► FAILED
                          │  │        └──► CANCELLED_LATE
                          │  └──► CANCELLED_LATE
                          └──► UNFULFILLED   (cook out, no backup) ──(ops assigns by hand)──► LOCKED
 SCHEDULED/LOCKED ──(backup)──► same status, new cook_id
```

`ord.transition(mealId, to, { actorId, source, note })` is the only writer of `meal.status`. It refuses any move not in this table with `409 INVALID_STATE` and writes a `meal_event`.

| From | Allowed to |
|---|---|
| HELD | SCHEDULED (delete on release) |
| SCHEDULED | SKIPPED, PAUSED, LOCKED, CANCELLED_LATE (cut-off passed, not yet locked), CANCELLED_BY_OPS, UNFULFILLED |
| SKIPPED, PAUSED | SCHEDULED |
| LOCKED | READY, CANCELLED_LATE, UNFULFILLED, OUT_FOR_DELIVERY (rider picks up before cook marks ready; `ready_at` stays empty) |
| READY | OUT_FOR_DELIVERY, CANCELLED_LATE |
| OUT_FOR_DELIVERY | DELIVERED, FAILED |
| UNFULFILLED | LOCKED (only by ops manual assignment, BKP-WF-03 step 4, and only before 12:30) |
| DELIVERED, FAILED, CANCELLED_LATE, CANCELLED_BY_OPS | — (final) |

## 5. Logic

### 5.1 Capacity check (ORD-WF-02) — the hard rule

```
COMMITTED = HELD, SCHEDULED, LOCKED, READY, OUT_FOR_DELIVERY, DELIVERED, FAILED, CANCELLED_LATE

tryAssign(tx, cookId, date, opts):          // caller has opened BEGIN IMMEDIATE
  require cook ACTIVE
  if opts.forBackup and an ACTIVE cook_unavailability exists for (cookId, date): refuse COOK_UNAVAILABLE
  if not opts.allowAfterCutoff and now ≥ cook.cutoffAt(cookId, date): refuse AFTER_CUTOFF
  committed = SELECT COUNT(*) FROM meal WHERE cook_id=? AND date=? AND status IN COMMITTED
  if committed + 1 > cook.capacityOn(cookId, date): refuse CAPACITY_FULL
  return ok
```

- `FAILED` counts because the cook did cook it.
- Purchases do not check unavailability, so a subscription is not refused because the cook is off on one day. MOD-07 moves meals created on a cook's day off to a backup straight after activation (BKP design 5.5).
- The count and the insert/update happen in the same `BEGIN IMMEDIATE` transaction. SQLite allows only one writer, so two requests can never both see the last free slot (ORD-AC-03, ORD-EC-01).
- There is **no** flag to skip the capacity test. `allowAfterCutoff` (backup and ops manual assignment only) relaxes the time check, never the count (ORD-RL-01, ORD-RL-03, ORD-EC-02).

Wrappers used by other modules (all call `tryAssign`):

| Function | Caller | Effect |
|---|---|---|
| `holdMeal(tx, {purchaseId, subscriberId, cookId, date, addressId, price})` | SUB | insert `HELD` |
| `confirmHeld(tx, purchaseId)` / `releaseHeld(tx, purchaseId)` | SUB | `HELD → SCHEDULED` / delete `HELD` rows |
| `assignMeal(tx, {...})` | PRM | insert `SCHEDULED` |
| `reschedule(tx, mealId)` | CHG (undo skip, resume) | `SKIPPED/PAUSED → SCHEDULED` |
| `moveToCook(tx, mealId, newCookId, method)` | BKP, OPS | change `cook_id`, recompute `cutoff_at`, set `current_cook_price_paise` |
| `maxCommittedFrom(cookId, fromDate)` | COOK (capacity reduction) | highest committed count on any day ≥ date |
| `spare(cookId, date)` | SUB, BKP | `capacity − committed` (≥ 0) |

### 5.2 Creating meals (ORD-WF-01)
On purchase (MOD-03) one meal per member per working day from `start_date` (or the member's `from_date`) to `end_date`. Each copies: subscriber, cook (as `cook_id` and `original_cook_id`), address, `diet_snapshot_json` from the member's dietary needs, the frozen price split, `cutoff_at`. `code` = 4-char cook code + 4-digit daily sequence. All-or-nothing per purchase (ORD-AC-01).

Job `mealIntegrityCheck` (00:05 daily): for each `ACTIVE` subscription member, every working day from tomorrow to `end_date` must have a meal. Gaps are reported to ops as an alert; they are not filled silently.

### 5.3 Lock at cut-off (ORD-WF-03)
Job `lockMeals`, every tick:
```
BEGIN IMMEDIATE
  rows = SELECT id, cook_id, date FROM meal WHERE status='SCHEDULED' AND cutoff_at <= now
  UPDATE meal SET status='LOCKED' WHERE id IN rows ; insert meal_event per row (source ORD)
COMMIT
publish meal.locked { cookId, date, count } per cook/date
```
Idempotent: re-running finds nothing. If the server was down at cut-off, the first tick after start-up locks them (NFR-03). Any change request after `cutoff_at` is refused by MOD-05 even before the job runs, because the check uses `cutoff_at`, not the status.

When a cook changes `cooking_start_time`, `cutoff_at` is recomputed for their `SCHEDULED` meals from **tomorrow** on; today's cut-off never moves.

### 5.4 Cook's daily list (ORD-WF-04)
`GET /cook/days/:date` returns:
```json
{ "date": "2026-12-17", "final": true, "cutoffAt": "...", "dish": "Rajma chawal",
  "toCook": 14,
  "byStatus": { "LOCKED": 12, "READY": 0, "CANCELLED_LATE": 2 },
  "dietGroups": [ { "codes": [], "count": 9 }, { "codes": ["JAIN"], "count": 3 }, { "codes": ["PEANUT"], "count": 2 } ],
  "meals": [ { "code": "D7K2-0142", "status": "LOCKED", "diet": ["JAIN"], "note": "less spicy", "backupFor": null } ] }
```
`toCook` counts `LOCKED` + `READY`; `CANCELLED_LATE` is listed separately ("cancelled — paid, not collected"). Before the cut-off `final` is false and the numbers are a forecast (Q-44). Backup meals show `backupFor: "<original cook's area>"`.

### 5.5 Mark ready (ORD-WF-05)
`POST /cook/days/:date/ready { mealCodes?: [] }` (all locked meals if omitted): `LOCKED → READY`, `ready_at = now` (server time). This is the kitchen's evidence for fault decisions (FR-52, D-21). Only on the meal's date.

### 5.6 Ranking (ORD-WF-06)

```
m   = mean of all ratings across cooks (default 4.0 when none)
C   = ord.rank.priorWeight            (default 5)
R   = (C × m + Σscores) / (C + n)     smoothed rating; n = cook's rating count
age = days since joined_at
B   = ord.rank.newCookBoost × max(0, 1 − age / ord.rank.newCookDays)   (defaults 0.5, 30)
score = R + B
```

- A cook with no ratings has `R = m`, so they sit in the middle, not at the bottom, and a new cook gets up to +0.5 on top (FR-62).
- With equal rating counts, a higher average gives a higher `R` (FR-61, ORD-AC-06).
- Used: search order (SUB); backup tie-break after distance (BKP). Rebuilt on `rating.changed` for that cook, nightly for all (age changes daily), and on any `ord.rank.*` setting change.

## 6. API

| Method & path | Roles | Query / body | Result |
|---|---|---|---|
| `GET /meals` | SUBSCRIBER | `from, to` | own meals (and members' if owner) with `cutoffAt`, `canChange`, dish, cook, status |
| `GET /cook/days/:date` | COOK | — | 5.4 |
| `GET /cook/days` | COOK | `from, to` | counts per day (forecast) |
| `POST /cook/days/:date/ready` | COOK | `{ mealCodes? }` | updated meals |
| `GET /ops/meals` | OPS | `date, cookId?, status?, riderId?` | list |
| `GET /ops/meals/:id` | OPS, FINANCE | — | meal + `meal_event` history |
| `GET /ops/capacity` | OPS | `date` | per cook: capacity, committed, spare |
| `GET /ops/ranking` | OPS | — | `cook_rank` rows with parts |

## 7. Events and Jobs

| Item | Detail |
|---|---|
| `meal.statusChanged` | Every transition `{ mealId, from, to, source }` |
| `meal.locked` | Per cook/date after lock |
| Listen `rating.changed` | Rebuild that cook's rank |
| Listen `diet.changed` | Refresh `diet_snapshot_json` on that user's `HELD`/`SCHEDULED` meals |
| Job `lockMeals` | Every tick |
| Job `mealIntegrityCheck` | 00:05 |
| Job `rebuildRanking` | 00:15 |

Settings: `ord.rank.priorWeight = 5`, `ord.rank.newCookBoost = 0.5`, `ord.rank.newCookDays = 30`.

## 8. Screens

| ID | App | Screen | Contents |
|---|---|---|---|
| ORD-S01 | Cook | Today | Final/forecast badge, dish, big "to cook" count, diet groups ("3 Jain", "2 no peanut"), meal codes for box labels, "Mark all ready" |
| ORD-S02 | Cook | Upcoming days | Next 10 working days: forecast count vs capacity |
| ORD-S03 | Ops | Capacity board | Cooks × next 5 days: committed / capacity, red when full |
| ORD-S04 | Ops | Meal detail | Status history, prices, addresses, links to changes, rider actions, incident |

## 9. Security

| Spec control | Design |
|---|---|
| ORD-SEC-01 | Cook list returns codes, counts and diet only; `cook_id = me` always |
| ORD-SEC-02 | `tryAssign` is the only path to put a meal on a cook; it has no bypass |
| ORD-SEC-03 | Ranking settings are normal settings, so changes go to `setting_history` |

## 10. Acceptance Criteria → Tests

| AC | Test (`ord.test.js`) |
|---|---|
| ORD-AC-01 | Activate Jan 2027 subscription from 1 Jan → 21 meals, Mon–Fri only |
| ORD-AC-02 | Capacity 3: subscribe 3 people, then trial, undo-skip, resume and backup into that cook → all refused; committed never > 3 |
| ORD-AC-03 | `Promise.all` of 10 `tryAssign` requests for the last slot (separate connections) → exactly 1 meal |
| ORD-AC-04 | Advance clock past cut-off → job turns `SCHEDULED` into `LOCKED`; cook list `final: true` with diet groups |
| ORD-AC-05 | Mark ready → `ready_at` set, `meal_event` written |
| ORD-AC-06 | Cooks A (4.8, 20 ratings), B (3.9, 20 ratings), C (new, 0 ratings) → A > B; C present with score ≥ m |
| extra | Illegal transition `DELIVERED → SKIPPED` → 409 |
| extra | Server down over cut-off → first tick after start locks the meals |

## 11. Open Items

Q-15, Q-27, Q-44, Q-57 use defaults.

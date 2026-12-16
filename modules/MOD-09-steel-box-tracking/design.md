# MOD-09 BOX — Steel Box Tracking: Design

| Field | Value |
|---|---|
| Module | MOD-09 · Code `BOX` |
| Spec | [`spec.md`](spec.md) |
| Shared design | [`../DESIGN.md`](../DESIGN.md) (read first) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Summary

Boxes are tracked as **movements** between holders (kitchen, rider, subscriber, lost). Pickup and delivery move boxes automatically from the rider actions in MOD-08. The rider records empty boxes collected and returned using the same offline queue. Holdings are the sum of movements. A nightly job ages each subscriber's boxes (oldest first) and flags overdue ones for ops.

## 2. Spec Deltas (v0.3)

None of D-08 to D-22 changes this module. Q-21 and Q-47 are still open; defaults below.

## 3. Interim Defaults

| Q | Default | Setting |
|---|---|---|
| Q-21 IDs | **Per count** (no box codes). Per-box tables are designed so codes can be switched on later | `box.trackingMode = "COUNT"` |
| Q-21 boxes per meal | 1 | `box.perMeal = 1` |
| Q-21 collection | Rider collects empties at the next drop to that subscriber | — |
| Q-21 overdue | Oldest box held more than 3 working days | `box.overdueWorkingDays = 3` |
| Q-21 charge | None; ops follows up by hand | — |
| Q-47 | Dabba owns all boxes; any kitchen can take them back | — |

## 4. Data Model

```sql
CREATE TABLE box_movement (                       -- insert only
  id            TEXT PRIMARY KEY,                 -- UUID (phone-made for rider moves)
  kind          TEXT NOT NULL CHECK (kind IN ('STOCK_IN','PICKUP','DELIVERY','COLLECTED','RETURNED',
                    'FAILED_RETURN','LOST','ADJUSTMENT')),
  from_type     TEXT CHECK (from_type IN ('KITCHEN','RIDER','SUBSCRIBER','STOCK')),
  from_id       INTEGER,
  to_type       TEXT NOT NULL CHECK (to_type IN ('KITCHEN','RIDER','SUBSCRIBER','LOST')),
  to_id         INTEGER,
  count         INTEGER NOT NULL CHECK (count > 0),
  box_id        TEXT REFERENCES box(id),          -- per-box mode only
  meal_id       INTEGER REFERENCES meal(id),
  rider_action_id TEXT REFERENCES rider_action(id),
  device_time   TEXT,
  server_time   TEXT NOT NULL,
  recorded_by   INTEGER NOT NULL REFERENCES user(id),
  reason        TEXT                              -- LOST / ADJUSTMENT note
);
CREATE INDEX box_mv_to   ON box_movement(to_type, to_id);
CREATE INDEX box_mv_from ON box_movement(from_type, from_id);

CREATE VIEW box_holding AS
  SELECT holder_type, holder_id, SUM(delta) AS held FROM (
    SELECT to_type AS holder_type, to_id AS holder_id, count AS delta FROM box_movement
    UNION ALL
    SELECT from_type, from_id, -count FROM box_movement WHERE from_type IS NOT NULL AND from_type <> 'STOCK'
  ) GROUP BY holder_type, holder_id;

CREATE TABLE box_status (                         -- rebuilt nightly, per subscriber
  subscriber_id     INTEGER PRIMARY KEY REFERENCES user(id),
  held              INTEGER NOT NULL,
  oldest_out_date   TEXT,
  overdue_count     INTEGER NOT NULL,
  updated_at        TEXT NOT NULL
);

-- per-box mode (inactive while box.trackingMode = COUNT)
CREATE TABLE box (
  id          TEXT PRIMARY KEY,                   -- printed QR code
  holder_type TEXT NOT NULL, holder_id INTEGER,
  status      TEXT NOT NULL CHECK (status IN ('IN_USE','OVERDUE','LOST','RETIRED')),
  updated_at  TEXT NOT NULL
);
```

The spec's `Box.owner` field is dropped because Dabba owns every box (Q-47 default).

## 5. Logic

### 5.1 Automatic moves (BOX-WF-01)
Listener on accepted rider actions (MOD-08), in the same transaction as the action:

| Rider action | Movement |
|---|---|
| `PICKUP` of n meals at kitchen K | `PICKUP` K → rider, count n × `box.perMeal` |
| `DELIVERED` / `DELIVERED_RECEPTION` | `DELIVERY` rider → subscriber (meal's subscriber, also for reception, BOX-EC-02) |
| `FAILED` | no move: the box stays with the rider until returned |

### 5.2 Collection and return (BOX-WF-02, BOX-WF-03)
- Drop screen shows "Empty boxes to collect: 2" (subscriber's `held` from the last run download) with a − / + stepper. Saving creates a `BOX_COLLECTED` rider action `{ subscriberId, count }` (offline-first, MOD-08) → movement `COLLECTED` subscriber → rider. A collection can also be recorded at an address where today's meal was skipped (rider can open the subscriber from the run's "Collect only" list: subscribers with boxes held and no meal today, on the rider's area).
- Kitchen screen has "Return empty boxes" with a count → `BOX_RETURNED { cookId, count }` → movement `RETURNED` rider → kitchen.
- If a collected count makes the subscriber's holding negative, the movement is still recorded and an alert `BOX_MISMATCH` (LOW) is raised (BOX-EC-03).

### 5.3 Ageing and overdue (BOX-WF-04)
Job `boxOverdue` (19:00): for each subscriber with movements, walk their `DELIVERY` movements oldest first and remove `COLLECTED`/`LOST` counts from the oldest (first in, first out). What is left are outstanding boxes with their delivery dates. Overdue = outstanding boxes delivered more than `box.overdueWorkingDays` working days ago. Write `box_status`; for each subscriber whose `overdue_count` went from 0 to > 0, publish `box.overdue` (alert `BOX_NOT_RETURNED`, LOW). Pausing does not stop ageing (BOX-EC-01). Ended subscriptions with `held > 0` are listed for follow-up (BOX-EC-04).

### 5.4 Lost and stock (BOX-WF-05)
- `POST /ops/boxes/lost { holderType, holderId, count, reason }` → movement holder → `LOST`, `recorded_by` = ops user (BOX-AC-04). No charge (Q-21); if a charge is decided later it goes through MOD-13 as `BOX_CHARGE` (BOX-RL-03).
- `POST /ops/boxes/stock { cookId, count }` → `STOCK_IN` to a kitchen (new boxes).
- `POST /ops/boxes/adjust { holderType, holderId, delta, reason }` → `ADJUSTMENT` for stock counts.

## 6. API

| Method & path | Roles | Body / query | Result |
|---|---|---|---|
| (rider) `POST /rider/actions/batch` | RIDER | `BOX_COLLECTED`, `BOX_RETURNED` actions | via MOD-08 |
| `GET /ops/boxes/summary` | OPS | — | totals by holder type, lost this month, overdue subscribers |
| `GET /ops/boxes/holders` | OPS | `type, overdueOnly?` | holders with `held`, oldest date, overdue |
| `GET /ops/boxes/movements` | OPS | `holderType, holderId` | history |
| `POST /ops/boxes/lost` · `/stock` · `/adjust` | OPS | 5.4 | movement |
| `GET /me/boxes` | SUBSCRIBER | — | `{ held, overdue }` ("You have 2 Dabba boxes. Please hand them to the rider.") |

## 7. Events and Jobs

| Item | Detail |
|---|---|
| `box.overdue` | `{ subscriberId, overdueCount }` |
| `box.mismatch` | `{ subscriberId, held }` |
| Job `boxOverdue` | 19:00 daily |

## 8. Screens

| ID | App | Screen | Contents |
|---|---|---|---|
| BOX-S01 | Rider | Drop: collect boxes | Stepper with expected count |
| BOX-S02 | Rider | Kitchen: return boxes | Count field |
| BOX-S03 | Customer | My boxes | Count held, reminder if overdue |
| BOX-S04 | Ops | Boxes | Totals (kitchens / riders / subscribers / lost), overdue list, holder detail with movements, Mark lost, Add stock |

## 9. Security

| Spec control | Design |
|---|---|
| BOX-SEC-01 | Movements only from authenticated rider actions on their own run, or ops routes; `recorded_by` always set |
| BOX-SEC-02 | Per-box mode: unknown codes refused (when enabled) |
| BOX-SEC-03 | `LOST` movements record the ops user and reason; table is insert only |

## 10. Acceptance Criteria → Tests

| AC | Test (`box.test.js`) |
|---|---|
| BOX-AC-01 | Pickup 3 + deliver 1 → subscriber `held` = 1, rider = 2, kitchen −3 from stock |
| BOX-AC-02 | Offline `BOX_COLLECTED 1` synced later → subscriber 0, rider +1 |
| BOX-AC-03 | Deliveries on Mon, nothing collected, job on Fri → `overdue_count` 1; holders list shows it |
| BOX-AC-04 | Mark 2 lost with reason → `LOST` movement with ops user |
| extra | Collect 3 when held 1 → recorded, `box.mismatch` raised |

## 11. Open Items

Q-21 and Q-47 use defaults. Switching to per-box mode needs printed codes and a scan step in DLV-S02/S03.

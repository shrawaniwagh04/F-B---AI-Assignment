# MOD-10 CMP — Service Failures & Compensation: Design

| Field | Value |
|---|---|
| Module | MOD-10 · Code `CMP` |
| Spec | [`spec.md`](spec.md) |
| Shared design | [`../DESIGN.md`](../DESIGN.md) (read first) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Summary

An incident opens automatically when a meal fails or is delivered after 12:45, or when the subscriber reports a problem. The system builds a timeline from recorded timestamps and **decides fault automatically** with fixed rules (D-21); cases the rules cannot settle go to ops. The customer gets a full refund of that meal (D-20). The party at fault bears the cost: a cook through a deduction from their next weekly payout; a rider through a recorded liability (rider pay not yet decided). Cooks and riders can dispute within 48 hours.

## 2. Spec Deltas (v0.3)

| Spec item | v0.3 decision | Design |
|---|---|---|
| Section 4 `LATE` (Q-24, Q-20) | D-17, D-18: late = delivered after **12:45** (12:30 + 15 min) | `minutesLate = delivered_at − 12:45` (> 0 means late) |
| CMP-WF-04 step 2 (Q-24, P1) | D-20: **full refund of that meal** for late, wrong and missing alike | `compensation = meal_price_paise`, once per meal |
| CMP-WF-03 step 2 (Q-25, P1) | D-21: fault decided **automatically from app timestamps** | Rule engine in 5.3; ops decides only `NEEDS_REVIEW` cases and disputes |
| CMP-EC-01 | Still open (Q-25a) | Single party, by the "would it have been on time" test (5.3) |

## 3. Interim Defaults

| Q | Default | Setting |
|---|---|---|
| Q-24a | `WRONG` sub-types: `WRONG_DISH`, `DIET_VIOLATION`, `SPILLED_DAMAGED`; reported in-app, photo optional | — |
| Q-25a disputes | Cook or rider may dispute within 48 h of the decision; ops reviews; deduction held meanwhile | `cmp.disputeWindowHours = 48` |
| Q-25a missing times | Rules in 5.3; if still undecidable → `NEEDS_REVIEW` for ops | — |
| Q-48 | Rider fault → `RIDER_LIABILITY` entry for reporting; Dabba pays the customer | — |
| Q-49 | Reports accepted until 24 h after the day's 12:30 deadline | `cmp.reportWindowHours = 24` |
| Q-55 | No second approval | — |
| (cost basis) | Cook at fault on a delivered meal: deduction = the cook's own price for that meal; Dabba bears the commission part | `cmp.cookDeductionBasis = "COOK_PRICE"` (or `"MEAL_PRICE"`) |

## 4. Data Model

```sql
CREATE TABLE incident (
  id               INTEGER PRIMARY KEY,
  meal_id          INTEGER NOT NULL UNIQUE REFERENCES meal(id),   -- one incident per meal
  type             TEXT NOT NULL CHECK (type IN ('LATE','WRONG','MISSING')),
  sub_type         TEXT CHECK (sub_type IN ('WRONG_DISH','DIET_VIOLATION','SPILLED_DAMAGED')),
  severity         TEXT NOT NULL CHECK (severity IN ('HIGH','MEDIUM','LOW')),
  opened_by_type   TEXT NOT NULL CHECK (opened_by_type IN ('SYSTEM','SUBSCRIBER')),
  opened_by        INTEGER REFERENCES user(id),
  opened_at        TEXT NOT NULL,
  customer_note    TEXT,
  minutes_late     INTEGER,
  status           TEXT NOT NULL CHECK (status IN ('OPEN','NEEDS_REVIEW','DECIDED','DISPUTED','CLOSED')),
  fault            TEXT CHECK (fault IN ('COOK','RIDER','OTHER')),
  fault_party_id   INTEGER REFERENCES user(id),                   -- cook or rider
  compensation_paise INTEGER,
  deduction_paise  INTEGER,
  decided_at       TEXT,
  dispute_until    TEXT,
  closed_at        TEXT
);

CREATE TABLE incident_report (                    -- each customer report (may add to a system incident)
  id INTEGER PRIMARY KEY, incident_id INTEGER NOT NULL REFERENCES incident(id),
  type TEXT NOT NULL, sub_type TEXT, note TEXT, reported_by INTEGER NOT NULL, reported_at TEXT NOT NULL
);
CREATE TABLE incident_photo (
  id INTEGER PRIMARY KEY, incident_id INTEGER NOT NULL REFERENCES incident(id),
  path TEXT NOT NULL, uploaded_by INTEGER NOT NULL, uploaded_at TEXT NOT NULL
);

CREATE TABLE fault_decision (                     -- insert only; latest row is current
  id             INTEGER PRIMARY KEY,
  incident_id    INTEGER NOT NULL REFERENCES incident(id),
  fault          TEXT,                            -- NULL with method AUTO = undecidable
  method         TEXT NOT NULL CHECK (method IN ('AUTO','OPS','DISPUTE_UPHELD','DISPUTE_CHANGED')),
  rule           TEXT,                            -- e.g. 'LATE_KITCHEN_WAIT'
  inputs_json    TEXT NOT NULL,                   -- the timestamps used
  decided_by     INTEGER REFERENCES user(id),     -- NULL = system
  decided_at     TEXT NOT NULL,
  note           TEXT
);

CREATE TABLE incident_dispute (
  id INTEGER PRIMARY KEY, incident_id INTEGER NOT NULL REFERENCES incident(id),
  raised_by INTEGER NOT NULL, raised_at TEXT NOT NULL, note TEXT NOT NULL,
  outcome TEXT CHECK (outcome IN ('UPHELD','CHANGED')), resolved_by INTEGER, resolved_at TEXT, resolution_note TEXT
);
```

## 5. Logic

### 5.1 Open (CMP-WF-01)

| Trigger | Incident |
|---|---|
| `meal.statusChanged` to `FAILED` | `MISSING`, SYSTEM |
| `delivery.late` (delivered after 12:45) | `LATE`, SYSTEM, `minutes_late` |
| Subscriber `POST /meals/:id/report` | Type and sub-type from the report |

- Subscriber reports are allowed for own meals that are `DELIVERED` (late, wrong, missing "rider marked delivered but I didn't get it"), or still `OUT_FOR_DELIVERY` after 12:45 (missing), until `date 12:30 + cmp.reportWindowHours` (Q-49).
- If the meal already has an incident, the report is added as an `incident_report` and photos are attached; the type is upgraded if more serious (`WRONG` > `MISSING` > `LATE`). The customer is never compensated twice.
- Severity: `DIET_VIOLATION` → `HIGH` (possible health risk); `MISSING` → `MEDIUM`; others `LOW`. Publish `incident.opened` (ops alert; diet violation is a HIGH alert at once, CMP-AC-06).

### 5.2 Timeline (CMP-WF-02)
`GET /ops/incidents/:id/timeline` merges, sorted by time:

| Item | Source |
|---|---|
| Meal created, changes, cut-off and lock | `meal_event`, `meal_change`, `meal.cutoff_at` |
| Backup move | `backup_assignment` |
| Cook marked ready | `meal.ready_at` |
| Rider arrived / picked up / delivered / failed | `rider_action` with device time, server time and `time_flags` |
| Delivery proof | receptionist name, photo |
| Customer reports and photos | `incident_report`, `incident_photo` |
| Decisions and disputes | `fault_decision`, `incident_dispute` |

### 5.3 Automatic fault rules (CMP-WF-03, D-21)
Run when the incident opens and again whenever the meal changes, until decided. Times are **device times** (Q-25 default); an action with `FUTURE` or `LARGE_SKEW` flags uses its server time instead and the rule result is sent to `NEEDS_REVIEW`.

**LATE** (meal delivered, `minutesLate > 0`):
```
arrival   = rider_arrived_at ?? picked_up_at
ready     = ready_at ?? picked_up_at                  // not marking ready = ready at pickup
readyBy   = date + dlv.readyByTime (11:45)
kitchenWaitMin = max(0, ready − max(arrival, readyBy))   // rider kept waiting after food was due
if kitchenWaitMin ≥ minutesLate  → COOK   rule LATE_KITCHEN_WAIT   // on time if food had been ready
else                             → RIDER  rule LATE_RIDER
```
Example: ready-by 11:45, rider arrived 11:40, cook ready 12:10 → wait 25 min; delivered 12:55 → 10 min late → **COOK**. If the rider arrived at 12:20 instead, wait is 0 → **RIDER**.

**WRONG:** `WRONG_DISH`, `DIET_VIOLATION` → **COOK**; `SPILLED_DAMAGED` → **RIDER**.

**MISSING:**

| Situation | Fault | Rule |
|---|---|---|
| `FAILED`, reason `FOOD_NOT_READY` | COOK | `MISSING_KITCHEN` |
| `FAILED`, reason `DAMAGED_IN_TRANSIT` or `OTHER` | RIDER | `MISSING_RIDER` |
| `FAILED`, reason `ADDRESS_CLOSED`, `RECEPTION_REFUSED`, `SUBSCRIBER_UNREACHABLE` | OTHER | `MISSING_AT_ADDRESS` |
| `DELIVERED` but customer says not received | — | `NEEDS_REVIEW` (ops) |
| Meal still `OUT_FOR_DELIVERY` (rider unsynced) | wait | Re-run on sync; at 17:00 job `incidentStale` moves it to `NEEDS_REVIEW` (CMP-EC-02) |

`fault_party_id` = meal's **current** `cook_id` for COOK (so a backup cook is responsible for their own meal, CMP-EC-05), meal's `rider_id` for RIDER.

Each decision inserts a `fault_decision` with the rule and the exact inputs (CMP-RL-03, CMP-AC-04). Ops decides `NEEDS_REVIEW` incidents with `POST /ops/incidents/:id/decide { fault, note }` (method `OPS`, `decided_by`).

### 5.4 Compensation and cost (CMP-WF-04, CMP-WF-05)
On decision, in one transaction with MOD-13:

| Meal outcome | Customer | Cook | Rider / Dabba |
|---|---|---|---|
| Delivered, LATE or WRONG | `COMPENSATION` = full meal price (D-20) | Earns their price; if COOK at fault, `FAULT_DEDUCTION` = cook price (setting) on next payout | RIDER at fault → `RIDER_LIABILITY`; Dabba pays |
| Delivered, customer-reported MISSING (decided) | Same as above | Same | Same |
| `FAILED` (MISSING) | Already not billable: the meal price comes back as the normal non-billable credit (FIN-WF-02). No second refund | Earns their price **unless** COOK at fault | RIDER at fault → `RIDER_LIABILITY` |

`incident.decided` carries `{ fault, faultPartyId, compensationPaise, deductionPaise }`. Status `DECIDED`, `dispute_until = now + 48 h`.

### 5.5 Dispute (CMP-WF-06)
- `POST /incidents/:id/dispute { note }` by the cook or rider at fault, before `dispute_until` → `DISPUTED`. MOD-13 holds the deduction from payouts while disputed.
- Ops resolves: `POST /ops/incidents/:id/dispute/resolve { outcome: UPHELD | CHANGED, fault?, note }`. `CHANGED` inserts a new `fault_decision` and MOD-13 posts reversal entries for the old deduction or liability and new ones for the new party. Customer compensation is never taken back.
- Job `closeIncidents` (hourly): `DECIDED` incidents past `dispute_until` → `CLOSED`.

## 6. API

| Method & path | Roles | Body / query | Result |
|---|---|---|---|
| `POST /meals/:id/report` | SUBSCRIBER (own meal) | `{ type, subType?, note? }` | incident |
| `PUT /incidents/:id/photos` | SUBSCRIBER (own) | JPEG/PNG ≤ 5 MB | photo |
| `GET /incidents/mine` | SUBSCRIBER, COOK, RIDER | — | own incidents (cook/rider: incidents where they are the party) |
| `GET /incidents/:id` | owner, party, OPS, FINANCE | — | incident + timeline (party sees their own meal only) |
| `POST /incidents/:id/dispute` | COOK, RIDER (party) | `{ note }` | incident |
| `GET /ops/incidents` | OPS, FINANCE | `status, type, date` | list |
| `GET /ops/incidents/:id/timeline` | OPS, FINANCE | — | 5.2 |
| `POST /ops/incidents/:id/decide` | OPS | `{ fault, note }` | incident |
| `POST /ops/incidents/:id/dispute/resolve` | OPS | `{ outcome, fault?, note }` | incident |

## 7. Events and Jobs

| Item | Detail |
|---|---|
| Listen `meal.statusChanged`, `delivery.late` | Open / re-evaluate |
| `incident.opened` | Ops alert (HIGH for diet violation) |
| `incident.decided`, `incident.faultChanged` | MOD-13 posts money |
| Job `incidentStale` | 17:00: undecidable open incidents → `NEEDS_REVIEW` |
| Job `closeIncidents` | Hourly |

## 8. Screens

| ID | App | Screen | Contents |
|---|---|---|---|
| CMP-S01 | Customer | Report a problem | On a delivered meal: Late / Wrong (dish, diet problem, spilled) / Didn't get it; note; photo |
| CMP-S02 | Customer | Problem status | "Refunded ₹110 to your Dabba balance" |
| CMP-S03 | Cook, Rider | My incidents | Incident, fault, timeline of own meal, amount, Dispute button until deadline |
| CMP-S04 | Ops | Incidents | Queue filtered by `NEEDS_REVIEW` / `DISPUTED` first, diet violations pinned |
| CMP-S05 | Ops | Incident detail | Timeline (with device/server times and flags), photos, automatic decision and rule, Decide / Resolve dispute |

## 9. Security

| Spec control | Design |
|---|---|
| CMP-SEC-01 | Report only on meals where `subscriber_id = me` |
| CMP-SEC-02 | JPEG/PNG ≤ 5 MB, stored outside web root, served to ops, the subscriber and the party only |
| CMP-SEC-03 | Evidence tables (`rider_action`, `meal_event`, `fault_decision`, reports, photos) are insert only |
| CMP-SEC-05 | Cook/rider see incidents only where they are `fault_party_id` |
| CMP-SEC-04 | Decisions record `decided_by`; second approval is Q-55 (none) |

## 10. Acceptance Criteria → Tests

| AC | Test (`cmp.test.js`) |
|---|---|
| CMP-AC-01 | Rider `FAILED` → `MISSING` incident exists with `opened_by_type = SYSTEM` |
| CMP-AC-02 | Subscriber reports WRONG with photo → incident with photo |
| CMP-AC-03 | Timeline lists ready, arrived, pickup, delivery with device and server times |
| CMP-AC-04 | Auto decision → `fault_decision` with rule and inputs; ops decision → `decided_by` set |
| CMP-AC-05 | Cook-fault LATE → `COMPENSATION` 11000 to customer and `FAULT_DEDUCTION` 10000 on cook's next payout |
| CMP-AC-06 | DIET_VIOLATION report → HIGH alert |
| extra | Example in 5.3 → COOK; rider arriving 12:20 → RIDER |
| extra | System LATE then customer WRONG on same meal → one incident, type WRONG, one compensation |
| extra | Dispute CHANGED COOK→RIDER → deduction reversed, rider liability posted |

## 11. Open Items

Q-24a, Q-25a, Q-48, Q-49, Q-55 use defaults. The `cmp.cookDeductionBasis` choice and the "would it have been on time" rule are design proposals to confirm with the client.

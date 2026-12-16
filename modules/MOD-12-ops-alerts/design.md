# MOD-12 OPS — Ops Alerts & Console: Design

| Field | Value |
|---|---|
| Module | MOD-12 · Code `OPS` |
| Spec | [`spec.md`](spec.md) |
| Shared design | [`../DESIGN.md`](../DESIGN.md) (read first) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Summary

One alert service subscribes to events from the other modules. For each event it checks an `alert_rule` (on/off, severity, threshold), merges duplicates by a key, and pushes new or changed alerts to open Ops app screens over Server-Sent Events. Ops acknowledge, assign, act through links and resolve with a note; some alerts close themselves when the condition clears. A "today" overview shows meals, cooks, riders, incidents and boxes on one screen. Ops can also edit settings here.

## 2. Spec Deltas (v0.3)

| Spec item | v0.3 decision | Design |
|---|---|---|
| "Delivery late" (Q-20) | D-18: 12:30 deadline; D-17: late after 12:45 | `DELIVERY_LATE` fires from 12:45 for undelivered meals |
| "No backup found" | D-05, D-14 | `NO_BACKUP` is HIGH: the customer goes without lunch |

## 3. Interim Defaults

| Q | Default |
|---|---|
| Q-28 | Every candidate alert in the spec is on, with the severities in Section 4.1; all editable in settings |
| Channel (Section 8 of requirements) | In-app only, live over SSE; no SMS/WhatsApp |
| Q-30 | `FINANCE` users open the Ops app but see only finance screens and `PAYMENT_FAILED` / `RECON_MISMATCH` alerts |

## 4. Data Model

```sql
CREATE TABLE alert_rule (
  type            TEXT PRIMARY KEY,
  enabled         INTEGER NOT NULL DEFAULT 1,
  severity        TEXT NOT NULL CHECK (severity IN ('HIGH','MEDIUM','LOW')),
  threshold_json  TEXT,                       -- e.g. {"minutes":30}
  audience        TEXT NOT NULL DEFAULT 'OPS' CHECK (audience IN ('OPS','FINANCE','BOTH')),
  updated_at      TEXT NOT NULL,
  updated_by      INTEGER REFERENCES user(id)
);

CREATE TABLE alert (
  id              INTEGER PRIMARY KEY,
  type            TEXT NOT NULL REFERENCES alert_rule(type),
  severity        TEXT NOT NULL,
  merge_key       TEXT NOT NULL,              -- e.g. 'NO_BACKUP:cook12:2026-12-17'
  ref_type        TEXT NOT NULL,              -- MEAL | COOK | RIDER | INCIDENT | SUBSCRIBER | PURCHASE | RUN | MONTH
  ref_id          TEXT NOT NULL,
  title           TEXT NOT NULL,
  detail_json     TEXT NOT NULL,              -- counts, meal ids, links
  occurrences     INTEGER NOT NULL DEFAULT 1,
  status          TEXT NOT NULL CHECK (status IN ('OPEN','ACKNOWLEDGED','RESOLVED')),
  raised_at       TEXT NOT NULL,
  last_seen_at    TEXT NOT NULL,
  acknowledged_by INTEGER REFERENCES user(id), acknowledged_at TEXT,
  assigned_to     INTEGER REFERENCES user(id),
  resolved_by     INTEGER REFERENCES user(id), resolved_at TEXT,
  resolution_note TEXT,
  auto_resolved   INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX alert_open_key ON alert(merge_key) WHERE status <> 'RESOLVED';
CREATE INDEX alert_status ON alert(status, severity, raised_at);

CREATE TABLE alert_note (                     -- who did what on an alert
  id INTEGER PRIMARY KEY, alert_id INTEGER NOT NULL REFERENCES alert(id),
  user_id INTEGER, action TEXT NOT NULL, note TEXT, at TEXT NOT NULL
);
```

### 4.1 Alert catalogue (seeded into `alert_rule`)

| Type | Event (module) | Severity | Merge key | Auto-resolves when |
|---|---|---|---|---|
| `COOK_DROPOUT` | `cook.unavailable` (BKP) | MEDIUM | cook + date | — |
| `NO_BACKUP` | `meal.unfulfilled` (BKP) | HIGH | original cook + date | every merged meal is `LOCKED` again (ops assigned) |
| `RIDER_NOT_CHECKED_IN` | job `riderCheckIn` (DLV) | HIGH | rider + date | run `STARTED` |
| `DELIVERY_LATE` | job `lateSweep` (DLV) | HIGH | rider + date | all the rider's meals final |
| `RIDER_UNSYNCED` | job `syncStaleness` (DLV), threshold `{"minutes":30}` | MEDIUM | rider | `pending_count` = 0 (OPS-EC-03) |
| `RIDER_ACTION_REJECTED` | `rider.actionRejected` (DLV) | MEDIUM | rider + date | — |
| `BOX_NOT_RETURNED` | `box.overdue` (BOX) | LOW | subscriber | overdue count 0 |
| `BOX_MISMATCH` | `box.mismatch` (BOX) | LOW | subscriber | — |
| `INCIDENT_OPENED` | `incident.opened` (CMP); `DIET_VIOLATION` → HIGH | MEDIUM | `MISSING` from `FAILED`: rider + date (OPS-EC-01); else incident | incident `DECIDED` |
| `INCIDENT_NEEDS_REVIEW` | CMP status `NEEDS_REVIEW` / `DISPUTED` | MEDIUM | incident | incident `DECIDED` / `CLOSED` |
| `PAYMENT_FAILED` | `subscription.paymentFailed` (FIN) | LOW | purchase | — |
| `MENU_MISSING` | `menu.missing` (COOK) | MEDIUM | cook + week | menu published |
| `MEAL_GAP` | job `mealIntegrityCheck` (ORD) | HIGH | subscription | — |
| `RECON_MISMATCH` | job `monthEnd` (FIN), audience FINANCE | HIGH | month | — |

## 5. Logic

### 5.1 Raise (OPS-WF-01)
```
onEvent(evt):
  type, key, ref, severity, detail = map(evt)          // from the catalogue
  rule = alert_rule[type]; if !rule.enabled: return    // OPS-AC-03
  BEGIN IMMEDIATE
    a = SELECT … WHERE merge_key=key AND status<>'RESOLVED'
    if a: occurrences+1, last_seen_at=now, merge detail (add meal id, bump counts),
          severity = max(a.severity, severity)
    else: INSERT alert (status OPEN)
  COMMIT
  sse.broadcast('alert', alertView)                    // appears at once
```
Auto-resolve: the same listener receives the "clear" events (run started, rider synced, menu published, meal reassigned, incident decided) and resolves the matching open alert with `auto_resolved = 1` and a system note (OPS-EC-03).

### 5.2 Handle (OPS-WF-02)
- `POST /ops/alerts/:id/ack` → `ACKNOWLEDGED`, sets `acknowledged_by`. If someone else already acknowledged it → `409` with their name; the app shows "Priya is handling this — take over?" and re-sends with `{ takeOver: true }` (OPS-EC-02).
- `POST /ops/alerts/:id/assign { userId }` (any OPS user).
- Act through links in `detail_json` (for example `NO_BACKUP` opens BKP-S05 "Assign by hand", which is still refused above capacity, OPS-RL-03, OPS-AC-05; `INCIDENT_NEEDS_REVIEW` opens CMP-S05).
- `POST /ops/alerts/:id/resolve { note }` → note required (OPS-AC-02).
Each step writes an `alert_note` with the user.

### 5.3 Today's overview (OPS-WF-03)
`GET /ops/overview?date=` (default today), computed by grouped queries:
```json
{ "meals": { "SCHEDULED": 0, "LOCKED": 120, "READY": 300, "OUT_FOR_DELIVERY": 950,
             "DELIVERED": 512, "FAILED": 3, "UNFULFILLED": 2, "SKIPPED": 61, "PAUSED": 40, "CANCELLED_LATE": 4 },
  "cooks":   [{ "cookId": 12, "name": "…", "capacity": 140, "committed": 132, "unavailable": false, "readyCount": 120 }],
  "dropouts":[{ "cookId": 7, "reason": "SICK", "moved": 18, "unfulfilled": 2 }],
  "riders":  [{ "riderId": 3, "runStatus": "STARTED", "done": 41, "total": 60, "pendingSync": 4, "lastSeenAt": "…" }],
  "incidents": { "open": 5, "needsReview": 1, "dietViolations": 0 },
  "boxes": { "overdueSubscribers": 37, "heldByRiders": 18 },
  "deadline": { "deliverBy": "12:30", "lateAfter": "12:45" } }
```
The screen refreshes on SSE `overview` pings (sent after any `meal.statusChanged`, at most every 5 s) (OPS-AC-04).

### 5.4 Settings
`GET /ops/settings` lists every key from all modules with value, description and allowed range; `PUT /ops/settings/:key` validates against a schema in `core/settings.js` and writes `setting_history`. `alert_rule` rows are edited on the same screen.

## 6. API

| Method & path | Roles | Body / query | Result |
|---|---|---|---|
| `GET /ops/stream` | OPS, FINANCE | — | SSE: `alert`, `overview` |
| `GET /ops/alerts` | OPS, FINANCE (finance audience only) | `status, severity, type, assignedTo` | list, HIGH first |
| `POST /ops/alerts/:id/ack` | OPS | `{ takeOver? }` | alert / 409 |
| `POST /ops/alerts/:id/assign` | OPS | `{ userId }` | alert |
| `POST /ops/alerts/:id/resolve` | OPS, FINANCE | `{ note }` | alert |
| `GET /ops/alerts/:id/notes` | OPS | — | history |
| `GET /ops/overview` | OPS | `date` | 5.3 |
| `GET /ops/alert-rules` · `PUT /ops/alert-rules/:type` | OPS | `{ enabled, severity, threshold }` | rule |
| `GET /ops/settings` · `PUT /ops/settings/:key` | OPS | `{ value }` | setting |

## 7. Events and Jobs

Listens to every event in the catalogue (4.1) and its clear events. No jobs of its own; time-based alerts come from the owning modules' jobs.

## 8. Screens

| ID | App | Screen | Contents |
|---|---|---|---|
| OPS-S01 | Ops | Today | Clock with 12:30 / 12:45 markers, meal status bar, riders table, drop-outs, incidents, boxes; alert sidebar |
| OPS-S02 | Ops | Alerts | Tabs Open / Mine / Resolved; HIGH in red; who acknowledged; actions Ack, Assign, Open, Resolve |
| OPS-S03 | Ops | Alert detail | Detail, merged items (e.g. 6 meals), action links, notes |
| OPS-S04 | Ops | Alert rules | On/off, severity, threshold per type |
| OPS-S05 | Ops | Navigation | Today, Alerts, Meals, Cooks, Riders, Incidents, Boxes, Subscriptions, Users, Settings; finance users see Finance only |
| OPS-S06 | Ops | Settings | All settings by module with descriptions; change history |

## 9. Security

| Spec control | Design |
|---|---|
| OPS-SEC-01 | Every `/ops/*` route guarded for `OPS` (finance routes for `FINANCE`) |
| OPS-SEC-02 | `alert_note` records each alert action; meal assignment and fault decisions are recorded in their own modules' tables with the user |
| OPS-SEC-03 | Out of this design (essentials only) |
| OPS-SEC-04 | No outside channel in v1 |

## 10. Acceptance Criteria → Tests

| AC | Test (`ops.test.js`) |
|---|---|
| OPS-AC-01 | Meal → `UNFULFILLED` → open `NO_BACKUP` alert; SSE client receives it |
| OPS-AC-02 | Ack, assign, resolve without note → 400; with note → `RESOLVED` with `resolved_by` |
| OPS-AC-03 | Disable `COOK_DROPOUT` → new drop-out creates no alert |
| OPS-AC-04 | Overview counts match seeded meals by status |
| OPS-AC-05 | Assign-by-hand link on a full cook → 409 |
| extra | 6 failed meals from one rider → one alert with `occurrences = 6` |
| extra | Rider syncs → `RIDER_UNSYNCED` auto-resolved |
| extra | Second user ack → 409 naming the first |

## 11. Open Items

Q-28 uses the default catalogue. An outside notification channel to ops is not designed.

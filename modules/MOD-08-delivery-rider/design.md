# MOD-08 DLV — Delivery & Rider (offline-first): Design

| Field | Value |
|---|---|
| Module | MOD-08 · Code `DLV` |
| Spec | [`spec.md`](spec.md) |
| Shared design | [`../DESIGN.md`](../DESIGN.md) (read first) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Summary

Ops gives each rider a set of kitchens. Each morning the rider app downloads the day's run (kitchens and drops) while online. Every tap (arrived, picked up, delivered, reception, failed, box) is written to the phone first and the screen returns at once. A sync worker sends saved actions in order to an idempotent batch endpoint whenever there is network. Each delivery always shows **Saved on phone**, **Recorded**, or **Not recorded**. Device time and server time are both kept as evidence for fault decisions.

## 2. Spec Deltas (v0.3)

| Spec item | v0.3 decision | Design |
|---|---|---|
| DLV-WF-01 step 3 (Q-20 part) | D-18: deliver **by 12:30 PM** | `dlv.deliverBy = 12:30`; app shows a countdown |
| (new) | D-17: late = more than 15 min after 12:30 | Delivery after 12:45 publishes `delivery.late` (MOD-10) |
| DLV-WF-05 step 6 (Q-25) | D-21: fault decided from app timestamps (cook ready, rider picked up and delivered) | `ready_at`, `rider_arrived_at`, `picked_up_at`, `delivered_at` written onto the meal; device time used, server time kept, odd values flagged |

## 3. Interim Defaults

| Q | Default |
|---|---|
| Q-20 | Ops keeps a standing kitchen → rider list, editable per day. A run = all meals of that rider's kitchens for the day, including backup meals moved onto those kitchens |
| Q-22 | Reception drop needs the receptionist's name; photo optional. Subscriber gets an in-app notice |
| Q-23 | Person drop needs no proof beyond the timestamp. No hard offline limit; ops alerted after 30 min unsynced |
| Q-46 | Server wins: an action on a meal no longer on the rider's run, or already cancelled, is refused and shown as "Not recorded" with the reason; ops alerted |
| Q-59 | Ops can end a rider's sessions (MOD-01); unsynced actions on a lost phone are lost; ops sees meals with no final status |

## 4. Data Model

```sql
CREATE TABLE rider_kitchen (                      -- standing assignment (Q-20)
  cook_id     INTEGER PRIMARY KEY REFERENCES cook_profile(user_id),
  rider_id    INTEGER NOT NULL REFERENCES user(id),
  updated_at  TEXT NOT NULL, updated_by INTEGER REFERENCES user(id)
);

CREATE TABLE delivery_run (
  id           INTEGER PRIMARY KEY,
  rider_id     INTEGER NOT NULL REFERENCES user(id),
  date         TEXT NOT NULL,
  status       TEXT NOT NULL CHECK (status IN ('NOT_STARTED','STARTED','COMPLETED')),
  started_at   TEXT, completed_at TEXT,
  version      INTEGER NOT NULL DEFAULT 1,         -- bumped when its meals change
  UNIQUE (rider_id, date)
);
CREATE TABLE run_kitchen (
  run_id   INTEGER NOT NULL REFERENCES delivery_run(id),
  cook_id  INTEGER NOT NULL REFERENCES cook_profile(user_id),
  seq      INTEGER NOT NULL,
  PRIMARY KEY (run_id, cook_id)
);
CREATE UNIQUE INDEX run_kitchen_once ON run_kitchen(cook_id, run_id);

CREATE TABLE rider_action (                       -- insert only
  id              TEXT PRIMARY KEY,               -- UUID made on the phone (idempotency)
  rider_id        INTEGER NOT NULL REFERENCES user(id),
  run_id          INTEGER NOT NULL REFERENCES delivery_run(id),
  type            TEXT NOT NULL CHECK (type IN ('START_RUN','ARRIVED_AT_KITCHEN','PICKUP','DELIVERED',
                     'DELIVERED_RECEPTION','FAILED','BOX_COLLECTED','BOX_RETURNED','END_RUN')),
  cook_id         INTEGER,                        -- kitchen actions
  meal_ids_json   TEXT,                           -- PICKUP: several meals; drop actions: one
  device_time     TEXT NOT NULL,
  server_time     TEXT NOT NULL,
  payload_json    TEXT,                           -- receptionistName, failReason, box count, note
  photo_path      TEXT,                           -- set when the photo upload arrives
  result          TEXT NOT NULL CHECK (result IN ('ACCEPTED','REJECTED')),
  reject_reason   TEXT,                           -- NOT_ON_RUN | MEAL_CANCELLED | MEAL_MOVED | INVALID_STATE
  time_flags      TEXT                            -- FUTURE, BEFORE_PICKUP, WRONG_DAY, LARGE_SKEW
);
CREATE INDEX rider_action_run ON rider_action(run_id);

CREATE TABLE rider_device_status (
  rider_id        INTEGER PRIMARY KEY REFERENCES user(id),
  last_seen_at    TEXT NOT NULL,
  pending_count   INTEGER NOT NULL,
  oldest_pending_device_time TEXT,
  app_version     TEXT
);
```

**Phone side (IndexedDB `dabba-rider`, keyed by rider id):**

| Store | Contents |
|---|---|
| `run` | Last downloaded run snapshot and its `version` |
| `actions` | `{ id, type, mealIds, cookId, deviceTime, payload, syncState, attempts, lastError, createdSeq }` |
| `photos` | `{ actionId, blob, uploaded }` |

`syncState` is `SAVED_ON_PHONE`, `SYNCED` or `SYNC_FAILED` (spec DLV-WF-05 step 3).

## 5. Logic

### 5.1 Build runs (DLV-WF-01)
Job `buildRuns` at 06:00 (and on demand from ops): for each rider in `rider_kitchen`, create today's `delivery_run` and `run_kitchen` rows (kitchens ordered by ops' `seq`). Ops can move a kitchen to another rider for one day (`PUT /ops/runs/:date/kitchens`), which bumps both runs' `version`.

A run's meals are not stored on the run: they are **all of today's meals whose current `cook_id` is one of its kitchens**, in status `LOCKED`, `READY`, `OUT_FOR_DELIVERY`, `DELIVERED` or `FAILED`. So backup moves and late cancels change the run automatically; ORD bumps `version` of the affected runs on any such change.

### 5.2 Download (DLV-WF-01 step 2)
`GET /rider/run/today` → `{ runId, date, version, deliverBy, kitchens: [{ cookId, name, address, lat, lng, phone, mealCodes[] }], drops: [{ mealId, code, cookId, name, phone, address, lat, lng, dropNote, receptionOnly, status, boxes: 1 }] }`.
Drops are ordered nearest-neighbour from the last kitchen (simple heuristic; route optimisation out of scope). The app stores it in `run`. While online it re-fetches every 2 minutes with `If-None-Match: <version>` (304 when unchanged), so late cancels and backup moves reach the rider.

### 5.3 Record an action on the phone (DLV-WF-05 steps 1–3)
```
onTap(type, data):
  action = { id: uuid(), type, ..., deviceTime: Date.now(), syncState: 'SAVED_ON_PHONE' }
  await idb.put('actions', action)          // local only, a few ms
  apply action to local run view            // e.g. drop shows "Delivered · Saved on phone"
  syncWorker.kick()                         // no await: the UI never waits for network
```
The UI never shows a spinner for an action. If the IndexedDB write itself fails (storage full), the app shows a blocking error, because then the action is truly not saved.
`navigator.storage.persist()` is requested at first login so the browser does not evict the queue. The service worker caches the app shell so the app opens with no network (DLV-EC-02).

### 5.4 Sync worker (DLV-WF-05 steps 4–5)
- Triggers: `online` event, app focus, every 30 s, after each tap.
- Sends `SAVED_ON_PHONE` actions in `createdSeq` order, up to 20 per batch, 10-second timeout: `POST /rider/actions/batch`.
- Per action result: `ACCEPTED` or `DUPLICATE` → `SYNCED` ("Recorded"); `REJECTED` → `SYNC_FAILED` with the server's reason ("Not recorded: customer cancelled this lunch"). Network error or timeout → stays `SAVED_ON_PHONE`, retry with backoff (5 s → 2 min).
- `SYNC_FAILED` rows offer "Retry" (re-sends; useful after ops fixes the run) and "Details".
- Photos upload after their action is `SYNCED`: `PUT /rider/actions/:id/photo`.
- Every sync also posts the queue state: `POST /rider/heartbeat { pendingCount, oldestPendingDeviceTime, appVersion }`.
- Logout never clears `actions` (DLV-RL-03, IAM-WF-04).

### 5.5 Server processing (`POST /rider/actions/batch`)
Each action in its own `BEGIN IMMEDIATE`, in the order received:
1. `id` already stored → return the stored result with `duplicate: true` (DLV-RL-04, DLV-EC-03).
2. Run belongs to the caller and is for the action's day; each meal's current `cook_id` is on the run, else `REJECTED NOT_ON_RUN` / `MEAL_MOVED`.
3. Apply:

| Type | Meal effect (via `ord.transition`) | Times written to meal |
|---|---|---|
| `START_RUN` | run `STARTED` | — |
| `ARRIVED_AT_KITCHEN` | none | `rider_arrived_at` on that kitchen's undelivered meals, if empty |
| `PICKUP` | `LOCKED`/`READY` → `OUT_FOR_DELIVERY`; `rider_id` | `picked_up_at` |
| `DELIVERED` / `DELIVERED_RECEPTION` | `OUT_FOR_DELIVERY` → `DELIVERED` (if the pickup action was lost, `LOCKED`/`READY` → `OUT_FOR_DELIVERY` → `DELIVERED` with flag `MISSING_PICKUP`) | `delivered_at`, `delivered_to` |
| `FAILED` | `OUT_FOR_DELIVERY` → `FAILED`; `payload.failReason` ∈ `ADDRESS_CLOSED`, `RECEPTION_REFUSED`, `SUBSCRIBER_UNREACHABLE`, `FOOD_NOT_READY`, `DAMAGED_IN_TRANSIT`, `OTHER` | — |
| `BOX_*` | none (MOD-09) | — |
| `END_RUN` | run `COMPLETED` | — |

   A meal in `CANCELLED_LATE`, `UNFULFILLED` or on another cook → `REJECTED` with the reason, and `rider.actionRejected` is published (Q-46, DLV-EC-04).
   `DELIVERED_RECEPTION` without `receptionistName` → `REJECTED INVALID_PROOF` (the app enforces it first).
4. Time checks (DLV-SEC-04), recorded in `time_flags`, never refusing the action: `FUTURE` (device time > server time + 2 min), `BEFORE_PICKUP` (delivered before picked up), `WRONG_DAY`, `LARGE_SKEW` (server − device > 6 h).
5. Insert `rider_action` with `server_time = now`. Commit. Publish `meal.statusChanged`; if `delivered_at > date 12:45` publish `delivery.late`; for `FAILED` MOD-10 opens a `MISSING` incident (DLV-AC-07).

Response: `{ results: [{ id, result, reason?, serverTime, duplicate? }] }`.

### 5.6 Reception drop (DLV-WF-03, FR-42)
Addresses marked `reception_only` show "Reception only" on the drop and preselect the reception button. On sync the subscriber gets: "Your lunch is at reception, left with <name> at 12:14." (DLV-AC-05). The box is recorded as held by the subscriber (BOX-EC-02).

## 6. API

| Method & path | Roles | Body | Result |
|---|---|---|---|
| `GET /rider/run/today` | RIDER | `If-None-Match` | run (5.2) or 304 |
| `POST /rider/actions/batch` | RIDER | `{ actions: [{ id, type, runId, cookId?, mealIds?, deviceTime, payload? }] }` | results (5.5) |
| `PUT /rider/actions/:id/photo` | RIDER | JPEG/PNG ≤ 5 MB | 204 |
| `POST /rider/heartbeat` | RIDER | queue state | 204 |
| `GET /ops/runs` | OPS | `date` | runs with kitchens, counts by status, last seen, pending |
| `PUT /ops/runs/:date/kitchens` | OPS | `{ cookId, riderId }` | runs |
| `PUT /ops/rider-kitchens` | OPS | `{ cookId, riderId }` | standing list |
| `GET /ops/rider-actions` | OPS | `date, riderId?, result?` | actions |

## 7. Events and Jobs

| Item | Detail |
|---|---|
| `rider.actionRejected` | Ops alert |
| `delivery.late` | `{ mealId, deliveredAt, minutesLate }` → CMP |
| Job `buildRuns` | 06:00 |
| Job `riderCheckIn` | At `dlv.riderCheckInBy` (11:00): runs `NOT_STARTED` with meals → alert `RIDER_NOT_CHECKED_IN` |
| Job `lateSweep` | Every tick from 12:45: meals of today not `DELIVERED`/`FAILED` → alert `DELIVERY_LATE`, one per rider |
| Job `syncStaleness` | Every 5 min: `oldest_pending_device_time` older than `dlv.syncStaleMinutes`, or no heartbeat for that long while meals are `OUT_FOR_DELIVERY` → alert `RIDER_UNSYNCED`; closes itself when cleared |

Settings: `dlv.deliverBy = "12:30"`, `dlv.lateGraceMinutes = 15`, `dlv.readyByTime = "11:45"`, `dlv.riderCheckInBy = "11:00"`, `dlv.syncStaleMinutes = 30`, `dlv.receptionProof = ["NAME"]`.

## 8. Screens

| ID | App | Screen | Contents |
|---|---|---|---|
| DLV-S01 | Rider | Today | Countdown to 12:30, sync banner ("All recorded" / "3 saved on phone, sending when online"), kitchens then drops |
| DLV-S02 | Rider | Kitchen | Meal codes to collect, "I've arrived" (waiting), "Picked up N" |
| DLV-S03 | Rider | Drop | Name, address, drop note, call; buttons **Delivered to person**, **Left at reception** (name field, optional photo), **Couldn't deliver** (reason) |
| DLV-S04 | Rider | Sync status chip (on every drop) | Grey clock "Saved on phone, not yet sent" · green tick "Recorded" · red "Not recorded – tap to retry" + reason |
| DLV-S05 | Rider | Outbox | All actions with state, retry, details |
| DLV-S06 | Customer | Meal status | Out for delivery / Delivered / At reception with name and time |
| DLV-S07 | Ops | Riders today | Run status, done/total, last seen, pending sync, rejected actions |
| DLV-S08 | Ops | Kitchen → rider | Standing list and today's overrides |

## 9. Security

| Spec control | Design |
|---|---|
| DLV-SEC-01 | `/rider/run/today` only returns the caller's run for today |
| DLV-SEC-02 | Run data stays in the app's IndexedDB and is cleared when the run is `COMPLETED` and the outbox is empty. Encryption on the phone is out of this design (essentials only) |
| DLV-SEC-03 | Server checks run ownership and meal-on-run; `id` primary key makes each action count once |
| DLV-SEC-04 | `time_flags` (5.5 step 4) |
| DLV-SEC-05 | Photos stored outside the web root, served only to ops and the meal's subscriber |
| DLV-SEC-06 | Session revoke (MOD-01) |

## 10. Acceptance Criteria → Tests

| AC | Test |
|---|---|
| DLV-AC-01 | Playwright, network offline: tap Delivered → chip "Saved on phone" within 200 ms |
| DLV-AC-02 | Bring network back → chip becomes "Recorded" with no tap; meal `DELIVERED` on server |
| DLV-AC-03 | Offline: record 3 actions, reload page → 3 actions still `SAVED_ON_PHONE`, then sync |
| DLV-AC-04 | `dlv.test.js`: same batch posted twice → one `rider_action`, second reply `duplicate: true` |
| DLV-AC-05 | Reception drop with name → subscriber `GET /meals` shows `deliveredTo: RECEPTION`, name, time |
| DLV-AC-06 | Delivered meal has `picked_up_at` and `delivered_at` |
| DLV-AC-07 | `FAILED` → `chg.billable` false and a `MISSING` incident exists |
| extra | Customer late-cancels at 11:00 while rider offline; rider's later PICKUP for it → `REJECTED MEAL_CANCELLED`, alert raised |
| extra | Delivered at 12:50 → `delivery.late` published |

## 11. Open Items

Q-20, Q-22, Q-23, Q-46, Q-59 use defaults. Q-25a disputes are in MOD-10.

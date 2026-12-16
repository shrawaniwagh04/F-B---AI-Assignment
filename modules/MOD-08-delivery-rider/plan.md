# MOD-08 DLV — Delivery & Rider (offline-first): Build Plan

| Field | Value |
|---|---|
| Module | MOD-08 · Code `DLV` |
| Spec | [`spec.md`](spec.md) |
| Design | [`design.md`](design.md) |
| Shared plan | [`../PLAN.md`](../PLAN.md) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Goal

Each rider gets a daily run (their kitchens' meals). The rider PWA records every action to IndexedDB first and shows its sync state in plain words; a sync worker sends actions in order with phone-made UUIDs so retries count once. The server checks each action against the run, moves the meal through ORD, stores device and server times as evidence, flags odd times, and raises late, unsynced and rejected-action alerts.

Follows v0.3: deliver by 12:30 (D-18); late after 12:45 (D-17); fault from app timestamps (D-21), so `ready_at`, `rider_arrived_at`, `picked_up_at`, `delivered_at` are written onto the meal.

## 2. Prerequisites

| Needs | Why |
|---|---|
| MOD-06 ORD | `transition`, meal times, status machine |
| MOD-03 SUB | Saved address with drop note and `reception_only` |
| MOD-01 IAM | Rider sessions, session revoke, logout rule |
| CORE-T-12 | Photo upload helper (JPEG/PNG ≤ 5 MB, outside web root) |
| CORE-T-14 | Web build with service worker support |

## 3. Build Order

1. Schema → 2. Runs and download → 3. Server action processing → 4. Phone queue and sync worker → 5. Rider screens → 6. Jobs and alerts → 7. Ops screens.

## 4. Tasks

### 4.1 Server

| ID | Task | Files | Traces | Depends on |
|---|---|---|---|---|
| DLV-T-01 | Migration `008_dlv.sql`: `rider_kitchen`, `delivery_run`, `run_kitchen`, `rider_action` (TEXT UUID key, insert-only triggers), `rider_device_status` | `server/migrations/008_dlv.sql` | design 4 | ORD-T-01 |
| DLV-T-02 | Settings `dlv.deliverBy = 12:30`, `dlv.lateGraceMinutes = 15`, `dlv.readyByTime = 11:45`, `dlv.riderCheckInBy = 11:00`, `dlv.syncStaleMinutes = 30`, `dlv.receptionProof = ["NAME"]` | `server/seed/settings.js` | D-17, D-18, Q-22, Q-23 defaults | CORE-T-04 |
| DLV-T-03 | Ops kitchen → rider list: `PUT /ops/rider-kitchens`; per-day override `PUT /ops/runs/:date/kitchens` (bumps both runs' `version`) | `modules/dlv/routes.js`, `runs.js` | Q-20 default | DLV-T-01 |
| DLV-T-04 | Job `buildRuns` (06:00, and on demand): today's `delivery_run` and `run_kitchen` per rider | `modules/dlv/jobs.js` | DLV-WF-01 | DLV-T-03, CORE-T-07 |
| DLV-T-05 | Run membership = today's meals whose current `cook_id` is on the run, status `LOCKED` to `FAILED`; listener on `meal.statusChanged` / `meal.reassigned` bumps affected run `version` | `runs.js` | design 5.1 | DLV-T-04 |
| DLV-T-06 | `GET /rider/run/today` with `If-None-Match` (304 when unchanged): kitchens and drops (name, phone, address, drop note, reception flag, boxes); drops ordered nearest-neighbour; caller's run only | `routes.js` | DLV-WF-01 step 2, DLV-SEC-01, Q-57 default | DLV-T-05 |
| DLV-T-07 | `POST /rider/actions/batch`: per action its own `BEGIN IMMEDIATE`; stored `id` → same result with `duplicate: true`; run ownership and meal-on-run checks; apply per type (design 5.5 table) through `ord.transition` incl. `MISSING_PICKUP` path; reception drop needs `receptionistName`; reject `CANCELLED_LATE`/`UNFULFILLED`/moved meals with a reason and publish `rider.actionRejected` | `modules/dlv/actions.js` | DLV-WF-02 – 05, DLV-RL-04, -05, DLV-EC-03, -04, Q-46 default, DLV-SEC-03 | DLV-T-05, ORD-T-02 |
| DLV-T-08 | Time checks into `time_flags` (`FUTURE`, `BEFORE_PICKUP`, `WRONG_DAY`, `LARGE_SKEW`), never refusing; `server_time = now` always stored | `actions.js` | DLV-SEC-04, D-21 | DLV-T-07 |
| DLV-T-09 | After commit: `meal.statusChanged`; `delivery.late` when `delivered_at` > date 12:45 (with `minutesLate`); `FAILED` triggers CMP `MISSING` incident; reception drop sends the subscriber "at reception, left with <name> at <time>" | `actions.js` | DLV-WF-03, -04, DLV-AC-05, -07, FR-42 | DLV-T-07 |
| DLV-T-10 | `PUT /rider/actions/:id/photo` (JPEG/PNG ≤ 5 MB, served to ops and the meal's subscriber only); `POST /rider/heartbeat` updates `rider_device_status` | `routes.js` | DLV-SEC-05, Q-22 default | CORE-T-12 |
| DLV-T-11 | Jobs: `riderCheckIn` (11:00, run `NOT_STARTED` with meals → `RIDER_NOT_CHECKED_IN`), `lateSweep` (every tick from 12:45, undelivered → `DELIVERY_LATE` per rider), `syncStaleness` (every 5 min, stale queue or no heartbeat → `RIDER_UNSYNCED`, clear event when fixed) | `jobs.js` | design 7, Q-23 default | DLV-T-10 |
| DLV-T-12 | Ops reads: `GET /ops/runs?date` (status, done/total, last seen, pending, rejected), `GET /ops/rider-actions` | `routes.js` | design 6, Q-59 default (meals with no final status) | DLV-T-07 |

### 4.2 Rider PWA (offline)

| ID | Task | Files | Traces | Depends on |
|---|---|---|---|---|
| DLV-T-13 | Service worker caches the app shell; request `navigator.storage.persist()` at first login | `web/src/rider/sw.js` | DLV-EC-02 | CORE-T-14 |
| DLV-T-14 | IndexedDB `dabba-rider` (per rider id): stores `run`, `actions`, `photos`; blocking error only if the local write fails | `web/src/rider/offline/db.js` | DLV-RL-01, -03 | DLV-T-13 |
| DLV-T-15 | `onTap`: create UUID action with device time, save locally, update the local run view, kick sync without waiting; the UI never shows a network spinner for an action | `web/src/rider/offline/record.js` | DLV-WF-05 steps 1–3, DLV-RL-01 | DLV-T-14 |
| DLV-T-16 | Sync worker: triggers (online, focus, 30 s, after tap); batches of 20 in order, 10 s timeout, backoff 5 s → 2 min; `ACCEPTED`/`DUPLICATE` → `SYNCED`, `REJECTED` → `SYNC_FAILED` with reason and Retry; photos after their action syncs; heartbeat each sync; run re-fetch every 2 min with `If-None-Match` | `web/src/rider/offline/sync.js` | DLV-WF-05 steps 4–5, DLV-RL-02 | DLV-T-15, DLV-T-07 |
| DLV-T-17 | Logout never clears `actions`; queue count feeds the IAM-S07 warning; run data cleared only when run `COMPLETED` and outbox empty | `web/src/rider/offline/` | DLV-RL-03, IAM-WF-04, DLV-SEC-02 | DLV-T-14 |
| DLV-T-18 | Rider screens DLV-S01 (today, 12:30 countdown, sync banner), S02 (kitchen: arrived, picked up N), S03 (drop: person / reception with name and optional photo / couldn't deliver with reason), S04 (sync chip on every drop), S05 (outbox) | `web/src/rider/` | DLV-WF-01 – 05, DLV-RL-02 | DLV-T-16 |

### 4.3 Customer and Ops screens, tests

| ID | Task | Files | Traces | Depends on |
|---|---|---|---|---|
| DLV-T-19 | Customer DLV-S06 meal status (out for delivery / delivered / at reception with name and time) | `web/src/customer/meals/` | DLV-AC-05 | DLV-T-09 |
| DLV-T-20 | Ops DLV-S07 (riders today) and DLV-S08 (kitchen → rider list and today's overrides) | `web/src/ops/riders/` | design 8 | DLV-T-12 |
| DLV-T-21 | Server tests `dlv.test.js` and browser tests (Playwright, network off) (Section 5) | `modules/dlv/dlv.test.js`, `web/e2e/rider.spec.js` | DLV-AC-01 – 07 | all above |

## 5. Tests

| AC | Test | Task |
|---|---|---|
| DLV-AC-01 | Playwright offline: tap Delivered → chip "Saved on phone" within 200 ms | DLV-T-15, T-18 |
| DLV-AC-02 | Network back → "Recorded" with no tap; meal `DELIVERED` on server | DLV-T-16 |
| DLV-AC-03 | Offline: 3 actions, reload → still `SAVED_ON_PHONE`, then sync | DLV-T-14 |
| DLV-AC-04 | Same batch twice → one `rider_action`; second reply `duplicate: true` | DLV-T-07 |
| DLV-AC-05 | Reception drop with name → subscriber sees `RECEPTION`, name, time | DLV-T-09 |
| DLV-AC-06 | Delivered meal has `picked_up_at` and `delivered_at` | DLV-T-07 |
| DLV-AC-07 | `FAILED` → not billable and a `MISSING` incident exists | DLV-T-09, CMP-T-04 |
| extra | Late cancel at 11:00 while the rider is offline; later PICKUP → `REJECTED MEAL_CANCELLED`, alert raised | DLV-T-07 |
| extra | Delivered at 12:50 → `delivery.late` | DLV-T-09 |
| extra | Device time 3 h ahead → action accepted with `FUTURE` flag | DLV-T-08 |

## 6. Settings

| Key | Default |
|---|---|
| `dlv.deliverBy` | `12:30` |
| `dlv.lateGraceMinutes` | 15 |
| `dlv.readyByTime` | `11:45` |
| `dlv.riderCheckInBy` | `11:00` |
| `dlv.syncStaleMinutes` | 30 |
| `dlv.receptionProof` | `["NAME"]` |

## 7. Open Items Affecting the Build

| Q | Built as |
|---|---|
| Q-20 | Ops assigns kitchens to riders; run = all meals of those kitchens |
| Q-22 | Receptionist name required, photo optional |
| Q-23 | No hard offline limit; alert after 30 min unsynced |
| Q-46 | Server wins; rejected actions shown "Not recorded" with reason |
| Q-59 | Ops ends sessions; lost-phone actions are lost; ops sees meals with no final status |
| DLV-SEC-02 | Encryption of data on the phone is out of this design |

## 8. Done When

- All DLV-AC tests pass, including the offline browser tests.
- Killing the app or logging out never loses a saved action.
- Every accepted action stores device time, server time and any time flags.

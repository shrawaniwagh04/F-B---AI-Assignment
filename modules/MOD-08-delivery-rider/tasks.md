# MOD-08 DLV — Delivery & Rider (offline-first): Task List

| Field | Value |
|---|---|
| Module | MOD-08 · Code `DLV` |
| Plan | [`plan.md`](plan.md) (files, traces and full task wording) |
| Spec / Design | [`spec.md`](spec.md) · [`design.md`](design.md) |
| Build slot | 8 (see [`../PLAN.md`](../PLAN.md) Section 2) |
| Size | 21 build tasks · 10 acceptance tests |
| Status | Not started |

Tick a box when the task is merged and its tests pass. This list adds no requirements; each item is a task from `plan.md` with the same ID. Generated from `plan.md`: if the plan changes, update this list to match.

## 1. Build Order

1. Schema → 2. Runs and download → 3. Server action processing → 4. Phone queue and sync worker → 5. Rider screens → 6. Jobs and alerts → 7. Ops screens.

## 2. Tasks

### Server

- [ ] **DLV-T-01** Migration `008_dlv.sql`: `rider_kitchen`, `delivery_run`, `run_kitchen`, `rider_action` (TEXT UUID key, insert-only triggers), `rider_device_status` — needs ORD-T-01
- [ ] **DLV-T-02** Settings `dlv.deliverBy = 12:30`, `dlv.lateGraceMinutes = 15`, `dlv.readyByTime = 11:45`, `dlv.riderCheckInBy = 11:00`, `dlv.syncStaleMinutes = 30`, `dlv.receptionProof = ["NAME"]` — needs CORE-T-04
- [ ] **DLV-T-03** Ops kitchen → rider list: `PUT /ops/rider-kitchens`; per-day override `PUT /ops/runs/:date/kitchens` (bumps both runs' `version`) — needs DLV-T-01
- [ ] **DLV-T-04** Job `buildRuns` (06:00, and on demand): today's `delivery_run` and `run_kitchen` per rider — needs DLV-T-03, CORE-T-07
- [ ] **DLV-T-05** Run membership = today's meals whose current `cook_id` is on the run, status `LOCKED` to `FAILED`; listener on `meal.statusChanged` / `meal.reassigned` bumps affected run `version` — needs DLV-T-04
- [ ] **DLV-T-06** `GET /rider/run/today` with `If-None-Match` (304 when unchanged): kitchens and drops (name, phone, address, drop note, reception flag, boxes); drops ordered nearest-neighbour; caller's run only — needs DLV-T-05
- [ ] **DLV-T-07** `POST /rider/actions/batch`: per action its own `BEGIN IMMEDIATE`; stored `id` → same result with `duplicate: true`; run ownership and meal-on-run checks; apply per type (design 5.5 table) through `ord.transition` incl. `MISSING_PICKUP` path; reception drop needs `receptionistName`; reject `CANCELLED_LATE`/`UNFULFILLED`/moved meals with a reason and publish `rider.actionRejected` — needs DLV-T-05, ORD-T-02
- [ ] **DLV-T-08** Time checks into `time_flags` (`FUTURE`, `BEFORE_PICKUP`, `WRONG_DAY`, `LARGE_SKEW`), never refusing; `server_time = now` always stored — needs DLV-T-07
- [ ] **DLV-T-09** After commit: `meal.statusChanged`; `delivery.late` when `delivered_at` > date 12:45 (with `minutesLate`); `FAILED` triggers CMP `MISSING` incident; reception drop sends the subscriber "at reception, left with <name> at <time>" — needs DLV-T-07
- [ ] **DLV-T-10** `PUT /rider/actions/:id/photo` (JPEG/PNG ≤ 5 MB, served to ops and the meal's subscriber only); `POST /rider/heartbeat` updates `rider_device_status` — needs CORE-T-12
- [ ] **DLV-T-11** Jobs: `riderCheckIn` (11:00, run `NOT_STARTED` with meals → `RIDER_NOT_CHECKED_IN`), `lateSweep` (every tick from 12:45, undelivered → `DELIVERY_LATE` per rider), `syncStaleness` (every 5 min, stale queue or no heartbeat → `RIDER_UNSYNCED`, clear event when fixed) — needs DLV-T-10
- [ ] **DLV-T-12** Ops reads: `GET /ops/runs?date` (status, done/total, last seen, pending, rejected), `GET /ops/rider-actions` — needs DLV-T-07

### Rider PWA (offline)

- [ ] **DLV-T-13** Service worker caches the app shell; request `navigator.storage.persist()` at first login — needs CORE-T-14
- [ ] **DLV-T-14** IndexedDB `dabba-rider` (per rider id): stores `run`, `actions`, `photos`; blocking error only if the local write fails — needs DLV-T-13
- [ ] **DLV-T-15** `onTap`: create UUID action with device time, save locally, update the local run view, kick sync without waiting; the UI never shows a network spinner for an action — needs DLV-T-14
- [ ] **DLV-T-16** Sync worker: triggers (online, focus, 30 s, after tap); batches of 20 in order, 10 s timeout, backoff 5 s → 2 min; `ACCEPTED`/`DUPLICATE` → `SYNCED`, `REJECTED` → `SYNC_FAILED` with reason and Retry; photos after their action syncs; heartbeat each sync; run re-fetch every 2 min with `If-None-Match` — needs DLV-T-15, DLV-T-07
- [ ] **DLV-T-17** Logout never clears `actions`; queue count feeds the IAM-S07 warning; run data cleared only when run `COMPLETED` and outbox empty — needs DLV-T-14
- [ ] **DLV-T-18** Rider screens DLV-S01 (today, 12:30 countdown, sync banner), S02 (kitchen: arrived, picked up N), S03 (drop: person / reception with name and optional photo / couldn't deliver with reason), S04 (sync chip on every drop), S05 (outbox) — needs DLV-T-16

### Customer and Ops screens, tests

- [ ] **DLV-T-19** Customer DLV-S06 meal status (out for delivery / delivered / at reception with name and time) — needs DLV-T-09
- [ ] **DLV-T-20** Ops DLV-S07 (riders today) and DLV-S08 (kitchen → rider list and today's overrides) — needs DLV-T-12
- [ ] **DLV-T-21** Server tests `dlv.test.js` and browser tests (Playwright, network off) (Section 5) — needs all above

### Pulled forward into this slot

Built now because this module calls them. They are ticked in their own module's list.

- IAM-T-19 ([IAM tasks](../MOD-01-identity-accounts/tasks.md)): Screen IAM-S07

## 3. Acceptance Tests

One test per row, in `server/src/modules/dlv/dlv.test.js` unless the task says otherwise.

- [ ] **DLV-AC-01** Playwright offline: tap Delivered → chip "Saved on phone" within 200 ms (DLV-T-15, T-18)
- [ ] **DLV-AC-02** Network back → "Recorded" with no tap; meal `DELIVERED` on server (DLV-T-16)
- [ ] **DLV-AC-03** Offline: 3 actions, reload → still `SAVED_ON_PHONE`, then sync (DLV-T-14)
- [ ] **DLV-AC-04** Same batch twice → one `rider_action`; second reply `duplicate: true` (DLV-T-07)
- [ ] **DLV-AC-05** Reception drop with name → subscriber sees `RECEPTION`, name, time (DLV-T-09)
- [ ] **DLV-AC-06** Delivered meal has `picked_up_at` and `delivered_at` (DLV-T-07)
- [ ] **DLV-AC-07** `FAILED` → not billable and a `MISSING` incident exists (DLV-T-09, CMP-T-04)
- [ ] **Extra** Late cancel at 11:00 while the rider is offline; later PICKUP → `REJECTED MEAL_CANCELLED`, alert raised (DLV-T-07)
- [ ] **Extra** Delivered at 12:50 → `delivery.late` (DLV-T-09)
- [ ] **Extra** Device time 3 h ahead → action accepted with `FUTURE` flag (DLV-T-08)

## 4. Done When

- [ ] All DLV-AC tests pass, including the offline browser tests.
- [ ] Killing the app or logging out never loses a saved action.
- [ ] Every accepted action stores device time, server time and any time flags.

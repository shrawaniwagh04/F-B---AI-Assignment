# MOD-08 DLV — Delivery & Rider: Test Cases

| Field | Value |
|---|---|
| Module | MOD-08 · Code `DLV` |
| Sources | [`spec.md`](spec.md) Sections 4, 6, 7, 8, 11 · [`design.md`](design.md) Sections 2, 3, 6, 10 · [`plan.md`](plan.md) Section 5 |
| Test files | `server/src/modules/dlv/dlv.test.js` (API); Playwright tests for the rider PWA (offline cases) |
| Harness | CORE-T-13: fresh database per file, fake clock, HTTP helper, factories, login helper. Web: Playwright with network offline switch and IndexedDB inspection |
| Status | Draft, written before code |

## 1. Conventions

Same as [`MOD-01 test-cases.md`](../MOD-01-identity-accounts/test-cases.md) Section 1: `DLV-TC-nn`; types `API`, `Unit`, `Web`, `Conc`; P1 = AC, P2 = rule / edge case / security / v0.3 decision, P3 = interim default (**Until Q-xx**). Times on the fake clock, IST. Rider action ids are UUIDs made on the phone.

## 2. Test Data

| Name | Setup |
|---|---|
| `rider1` | Assigned kitchens `cook1`, `cook2` (standing list) |
| `rider2` | Assigned kitchen `cook3` |
| `cook1` | 4 locked meals today (`m1`–`m4`), marked `READY` at 11:40 |
| `cook3` | 2 locked meals today (`m5`, `m6`) |
| `sub1` | Owner of `m1`, office address with reception |
| Clock | Wednesday 2026-12-16 11:00 IST unless stated |

## 3. Test Cases

### 3.1 Acceptance criteria

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| DLV-TC-01 | Offline delivery saves at once | DLV-AC-01, DLV-WF-05 steps 1–3, DLV-RL-01, DLV-EC-01 | Web | P1 | Run downloaded; network offline; `m1` picked up | Tap Delivered on `m1` | Screen returns within 200 ms; chip "Saved on phone, not yet sent"; action in IndexedDB |
| DLV-TC-02 | Sync on reconnect, no tap | DLV-AC-02, DLV-WF-05 step 4 | Web | P1 | After DLV-TC-01 | Turn network on; wait | Chip becomes "Recorded"; server meal `m1` `DELIVERED` |
| DLV-TC-03 | Unsynced actions survive reload | DLV-AC-03, DLV-RL-03, DLV-EC-02 | Web | P1 | Offline | Record pickup, delivered, failed (3 actions); reload the page | All 3 still `SAVED_ON_PHONE`; after network on, all sync in order |
| DLV-TC-04 | Duplicate send recorded once | DLV-AC-04, DLV-RL-04, DLV-EC-03 | API | P1 | — | `POST /rider/actions/batch` with action id X; post the same batch again | One `rider_action` row; second reply for X has `duplicate: true`; meal state unchanged by the second call |
| DLV-TC-05 | Reception drop seen by subscriber | DLV-AC-05, DLV-WF-03, Until Q-22 | API | P1 | `m1` picked up | Batch: DELIVERED `m1` `{to: RECEPTION, receptionistName: "Asha"}`; `sub1`: `GET /meals` | Meal shows `deliveredTo: RECEPTION`, name "Asha", time; in-app notice for `sub1` |
| DLV-TC-06 | Reception drop without name refused | DLV-WF-03 step 2, Until Q-22 | API | P3 | — | DELIVERED to RECEPTION with no name | Action `REJECTED` with reason; shown as "Not recorded" |
| DLV-TC-07 | Times stored for every delivered meal | DLV-AC-06, DLV-RL-05, D-21 | API | P1 | — | PICKUP at device time 11:50, DELIVERED at 12:10 | Meal has `picked_up_at` 11:50, `delivered_at` 12:10 (device times) and server receive times |
| DLV-TC-08 | Failed delivery not billable, incident opened | DLV-AC-07, DLV-WF-04, DLV-EC-05 | API | P1 | `m2` picked up | FAILED `m2 {reason: RECEPTION_REFUSED}` | Meal `FAILED`, `billable` false; `MISSING` incident exists (MOD-10) |

### 3.2 Rules, decisions and edge cases

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| DLV-TC-09 | Run has all meals of the rider's kitchens | DLV-WF-01, Until Q-20 | API | P3 | — | `rider1`: `GET /rider/run/today` | `m1`–`m4` and `cook2`'s meals; not `m5`, `m6`; addresses and drop notes included |
| DLV-TC-10 | Backup meal joins the run | Until Q-20 | API | P3 | A meal moved by backup to `cook1` | Fetch run | Moved meal included |
| DLV-TC-11 | Per-day kitchen override | Until Q-20 | API | P3 | — | Ops `PUT /ops/runs/2026-12-16/kitchens {cookId: cook2, riderId: rider2}` | `rider1` run no longer has `cook2`; `rider2` has it; standing list unchanged for tomorrow |
| DLV-TC-12 | Run unchanged returns 304 | design Section 6 | API | P2 | Run fetched with ETag | Fetch with `If-None-Match` | 304 |
| DLV-TC-13 | Waiting at kitchen recorded | DLV-WF-02 step 3 | API | P2 | — | WAITING action at 11:55 for `cook1` | `rider_arrived_at` 11:55 on the kitchen's meals |
| DLV-TC-14 | Pickup moves meals to out for delivery | DLV-WF-02 step 2 | API | P2 | — | PICKUP for `m1`–`m4` | All `OUT_FOR_DELIVERY` |
| DLV-TC-15 | Deliver by 12:30, late after 12:45 | D-18, D-17 | API | P2 | — | DELIVERED `m3` at 12:44; DELIVERED `m4` at 12:50 | `m3` no event; `m4` publishes `delivery.late` |
| DLV-TC-16 | Server wins on a cancelled meal | DLV-EC-04, Until Q-46 | API | P3 | Rider offline; `sub1` late-cancels `m1` at 11:00 | Rider's PICKUP for `m1` syncs at 11:50 | Result `REJECTED` `MEAL_CANCELLED`; app shows "Not recorded" with reason; ops alert |
| DLV-TC-17 | Action on a meal not on the run refused | DLV-EC-04, DLV-SEC-03 | API | P2 | — | `rider1` posts DELIVERED for `m5` | `REJECTED`; `m5` unchanged |
| DLV-TC-18 | Retry from "Not recorded" | DLV-WF-05 step 3 | Web | P2 | Action shown `SYNC_FAILED` due to a 500 | Tap retry after server recovers | Chip "Recorded" |
| DLV-TC-19 | Future device time flagged | DLV-SEC-04 | API | P2 | — | Action with device time 3 h ahead of server | Accepted with `FUTURE` flag |
| DLV-TC-20 | Delivered before pickup flagged | DLV-SEC-04 | API | P2 | — | DELIVERED device time earlier than PICKUP | Accepted with an order flag; fault logic told |
| DLV-TC-21 | Stale queue alerts ops | Until Q-23 (`dlv.syncStaleMinutes`) | API | P3 | Heartbeat reports oldest unsynced at 11:00 | Clock 11:31; run job | `SYNC_STALE` alert for `rider1` |
| DLV-TC-22 | Actions applied in order | DLV-WF-05 step 4 | API | P2 | — | One batch: PICKUP then DELIVERED for `m1` | Both accepted; final `DELIVERED` |

### 3.3 Security

| ID | Title | Traces | Type | Pri | Steps | Expected |
|---|---|---|---|---|---|---|
| DLV-TC-23 | Rider sees only own run, today only | DLV-SEC-01, Until Q-57 | API | P2 | `rider2` fetches run; try a date param for yesterday | Only `cook3` meals; no other dates |
| DLV-TC-24 | Run data removed after finish and sync | DLV-SEC-02 | Web | P2 | Finish all meals and sync | Names, addresses, notes gone from IndexedDB |
| DLV-TC-25 | Proof photo seen only by ops and the subscriber | DLV-SEC-05 | API | P2 | `PUT /rider/actions/:id/photo`; fetch as `sub1`, other subscriber, cook | `sub1` and ops 200; others 403/404 |
| DLV-TC-26 | Photo size and type checked | design Section 6 | API | P2 | Upload 6 MB; upload a PDF | 413; 415 |
| DLV-TC-27 | Lost phone: sessions ended | DLV-SEC-06, Until Q-59 | API | P3 | Ops revokes `rider1` sessions; old phone posts a batch | 401; ops view lists `rider1` meals with no final status |

## 4. Coverage

| AC | Test cases |
|---|---|
| DLV-AC-01 | DLV-TC-01 |
| DLV-AC-02 | DLV-TC-02 |
| DLV-AC-03 | DLV-TC-03 |
| DLV-AC-04 | DLV-TC-04 |
| DLV-AC-05 | DLV-TC-05 |
| DLV-AC-06 | DLV-TC-07 |
| DLV-AC-07 | DLV-TC-08 |

## 5. Not Tested

| Item | Why |
|---|---|
| Encryption of phone storage (DLV-SEC-02, encryption part) | Encryption at rest is out of scope (DESIGN.md Section 8); removal is tested |
| Delivery OTP (DLV-SEC-07) | Not chosen (Q-22 / Q-23 default has no OTP) |
| Photo retention (Q-53) | Not designed |

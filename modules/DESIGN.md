# Dabba — Shared Design Conventions

| Field | Value |
|---|---|
| Document | Shared design for all modules |
| Parent | [`MODULES.md`](MODULES.md), [`../requirement.md`](../requirement.md) **v0.3** |
| Date | 2026-12-16 |
| Status | Draft. Interim defaults in Section 9 need client confirmation |

Each module's `design.md` covers that module's data model, APIs, logic and screens. This file holds what they all share. Read it first.

**Design inputs (agreed 2026-12-16):**

1. **Stack:** Node.js + Express REST API, SQLite (`node:sqlite`), React + Vite web apps.
2. **Requirements baseline:** `requirement.md` **v0.3**. The specs were written against v0.2. Where a spec still says "TBD" but a decision (D-08 to D-22) settles it, the design follows the decision, and each module's design lists these changes under "Spec deltas".
3. **Open questions:** each one still open gets an **interim default**. Where the default is cheap to change, it is a **setting**, not code. All defaults are listed in Section 9.
4. **Security:** essentials only (Section 8). Encryption at rest, two-factor login, rate limiting and a separate audit-log store are out of this design.

---

## 1. Architecture

```
┌──────────────────────── web/ (one React + Vite build) ─────────────────────────┐
│  /customer/*  A1     /cook/*  A2     /rider/*  A3 (PWA, offline)     /ops/*  A4│
└───────────────────────────────┬────────────────────────────────────────────────┘
                                │ HTTPS, JSON, Bearer session token
┌───────────────────────────────▼────────────────────────────────────────────────┐
│ server/  Express                                                                │
│   middleware: auth → role guard → validation → handler → error mapper           │
│   modules/iam  cook  sub  prm  chg  ord  bkp  dlv  box  cmp  rat  ops  fin      │
│   core/ db.js (node:sqlite)  bus.js (events)  jobs.js (scheduler)  clock.js     │
│         settings.js  money.js  calendar.js  geo.js  payments/ (gateway adapter) │
└───────────────────────────────┬────────────────────────────────────────────────┘
                                │
                         data/dabba.sqlite
```

- **One server process.** At launch scale (15 cooks, 2,000 subscribers, about 2,000 meals a day) one Node process with SQLite is enough (NFR-04).
- **Modules talk through code, not HTTP.** Each module exports a service object (for example `ord.capacity.tryAssign(...)`). Routes are thin.
- **One web build, four route areas.** `/customer`, `/cook`, `/rider`, `/ops`. After login the user is sent to their role's area; other areas are refused by the server (IAM-RL-01). The rider area is a PWA with a service worker and IndexedDB (MOD-08).
- **Platforms (Q-32):** all four apps are responsive web apps; the rider app is installable as a PWA. Native apps are not in this design.

### 1.1 Folder layout

```
server/
  src/
    app.js                 Express app, route mounting
    core/                  db, bus, jobs, clock, settings, money, calendar, geo, errors, auth
    modules/<code>/        routes.js, service.js, repo.js, jobs.js (if any), <code>.test.js
  migrations/              001_iam.sql … 013_fin.sql (run in order at start-up)
  seed/                    dev seed: 1 ops, 1 finance, 3 cooks, 2 riders, 10 subscribers
web/
  src/
    shared/                api client, auth context, money/date formatting, components
    customer/  cook/  rider/  ops/
    rider/offline/         IndexedDB queue, sync worker
```

---

## 2. Time and Calendar

| Item | Rule | Ref |
|---|---|---|
| Time zone | All business times are **Asia/Kolkata (IST)**. Timestamps are stored as ISO-8601 UTC text; dates as `YYYY-MM-DD` in IST. | |
| Server time | Every rule uses server time from `core/clock.js` (`now()`), never the phone's clock. Tests replace the clock. | CHG-RL-02 |
| Working day | Monday to Friday. Public holidays are **not** excluded. | D-16 |
| Month | Calendar month (Q-41 default, Section 9). | |

**Daily timeline (defaults, all settings):**

| Time (IST) | Event | Setting | Ref |
|---|---|---|---|
| Cook's start − 15 min | Cut-off; that cook's meals are locked | `cook.cookingStartTime` (per cook, default `09:00`), `cutoff.minutesBeforeCooking = 15` | D-02, D-10 |
| 11:00 | Rider should have started the run | `dlv.riderCheckInBy = 11:00` | Q-28 |
| 11:45 | Meals should be ready at kitchens | `dlv.readyByTime = 11:45` | D-21 (fault rule) |
| 12:30 | Delivery deadline | `dlv.deliverBy = 12:30` | D-18 |
| 12:45 | Late after this | `dlv.lateGraceMinutes = 15` | D-17 |
| 18:00 | Day's meals settled to the ledger | `fin.dailySettlementTime = 18:00` | |
| Monday 10:00 | Weekly cook payouts calculated | `fin.payoutDay = MON`, `fin.payoutTime = 10:00` | FR-24 |

**Cut-off rule:** `cutoffAt = date + cookingStartTime − 15 min`. A request received **at or after** `cutoffAt` is after the cut-off.

---

## 3. Data Conventions

| Topic | Rule |
|---|---|
| Table names | `snake_case`, singular (`meal`, `ledger_entry`) |
| Primary keys | `id INTEGER PRIMARY KEY` for server-created rows. **Phone-created** rows (rider actions, box movements) use a `TEXT` UUID made on the phone, so retries are idempotent. |
| Money | `INTEGER` **paise**, column suffix `_paise`. Never floating point (FIN-RL-04). |
| Cook price | Entered in whole rupees, stored in paise. 10% of a whole-rupee price is always a whole number of paise, so no rounding is needed for D-09. `core/money.js` still rounds half-up to the paisa for any other split (Q-51 default). |
| Booleans | `INTEGER` 0/1 |
| Enums | `TEXT` with a `CHECK (col IN (...))` |
| Audit columns | `created_at`, `updated_at` (UTC text); `created_by` user id where a person acts |
| Immutable tables | `ledger_entry`, `meal_change`, `rider_action`, `box_movement`, `meal_event`, `fault_decision`: insert only. Triggers block `UPDATE` and `DELETE`. |
| Foreign keys | `PRAGMA foreign_keys = ON` |
| Concurrency | `node:sqlite` is synchronous. Every write that checks and then changes (capacity, payment, idempotent action) runs inside `BEGIN IMMEDIATE … COMMIT`, which takes the write lock first. Combined with one process, two requests cannot both take the last slot (ORD-AC-03). |

### 3.1 Cross-module entity map

```
user ─┬─ cook_profile ─┬─ weekly_menu ─ menu_day
      │                ├─ capacity_version         price_version
      │                ├─ cook_unavailability
      │                └─ rating_summary
      ├─ dietary_profile
      ├─ subscriber_balance
      └─ subscription ─┬─ subscription_member (group)
                       └─ meal ─┬─ meal_change          (MOD-05)
                                ├─ meal_event           (status history, MOD-06)
                                ├─ backup_assignment    (MOD-07)
                                ├─ rider_action         (MOD-08)
                                ├─ box_movement         (MOD-09)
                                ├─ incident ─ fault_decision (MOD-10)
                                ├─ rating               (MOD-11)
                                └─ ledger_entry         (MOD-13)
trial ─ meal                    referral ─ ledger_entry
delivery_run ─ run_kitchen ─ cook_profile          alert ─ alert_rule   setting
```

`meal` (owned by MOD-06) is the centre of the model: one lunch, for one person, on one working day.

---

## 4. API Conventions

| Topic | Rule |
|---|---|
| Base path | `/api/v1` |
| Format | JSON in and out. Field names `camelCase`. Money fields end in `Paise`. |
| Auth | `Authorization: Bearer <sessionToken>` (MOD-01). All routes except `POST /auth/*` need it. |
| Role guard | Each route declares its roles: `guard('COOK')`. Ownership is checked in the service (for example, a cook may read only meals where `cook_id = me`). |
| Errors | `{ "error": { "code": "CAPACITY_FULL", "message": "…", "details": { … } } }` with HTTP 400 (validation), 401, 403, 404, 409 (rule conflict: capacity, cut-off, duplicate), 422 (business refusal). |
| Idempotency | Payment, refund, payout and every rider action carry an `idempotencyKey` (or phone-made `id`). A repeat returns the first result. |
| Lists | `?limit=50&cursor=<id>`; response `{ items, nextCursor }` |
| Time in responses | ISO UTC plus, for display, `…Local` fields in IST where useful |

Common error codes used across modules: `VALIDATION`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `CAPACITY_FULL`, `AFTER_CUTOFF`, `NOT_WORKING_DAY`, `TRIAL_NOT_ELIGIBLE`, `DIET_MISMATCH`, `INVALID_STATE`, `DUPLICATE`.

---

## 5. Settings

One table, read through `core/settings.js` (cached, refreshed on change). Ops can edit settings in the Ops app (MOD-12 screen `OPS-S06`). Each change writes the old and new value to `setting_history`.

```sql
CREATE TABLE setting (
  key         TEXT PRIMARY KEY,
  value_json  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  updated_by  INTEGER REFERENCES user(id)
);
CREATE TABLE setting_history (
  id INTEGER PRIMARY KEY, key TEXT NOT NULL, old_json TEXT, new_json TEXT NOT NULL,
  changed_at TEXT NOT NULL, changed_by INTEGER REFERENCES user(id)
);
```

Each module's design lists its own settings. Keys are `<module>.<name>`.

---

## 6. Events and Jobs

### 6.1 Event bus

`core/bus.js` is an in-process publish/subscribe. A module publishes **after** its transaction commits. Handlers run in the same process; a failing handler is logged and does not undo the publisher's work. Events are also written to `domain_event` (id, type, payload_json, created_at) so ops can trace what happened.

| Event | Published by | Consumed by |
|---|---|---|
| `subscription.activated` | SUB | ORD (create meals), PRM (referral qualifies), FIN |
| `subscription.paymentFailed` | FIN | SUB (release), OPS |
| `meal.statusChanged` | ORD (all status writes go through ORD) | FIN, CMP, RAT, OPS, BOX |
| `meal.reassigned` | BKP | OPS, customer notification feed |
| `rider.actionRejected` | DLV | OPS |
| `meal.locked` | ORD | OPS (overview) |
| `cook.unavailable` | BKP | OPS |
| `meal.unfulfilled` | BKP | OPS, FIN |
| `delivery.late` | DLV job | CMP, OPS |
| `incident.opened` / `incident.decided` | CMP | OPS, FIN |
| `box.overdue` | BOX job | OPS |
| `menu.missing` | COOK job | OPS |
| `rating.changed` | RAT | ORD (ranking cache) |
| `payout.created` | FIN | OPS |

### 6.2 Scheduler

`core/jobs.js` runs a tick every 60 seconds. Each job keeps its last run in `job_run(job, run_key, started_at, finished_at, status)`; `run_key` (for example `lock:2026-12-17:cook12`) makes a job run at most once per key, so a restart never repeats work (NFR-03).

| Job | When | Module |
|---|---|---|
| `lockMeals` | Every tick: lock meals whose cut-off has passed | ORD |
| `expireHolds` | Every tick: release unpaid capacity holds | SUB |
| `endSubscriptions` | 00:10 daily | SUB |
| `mealIntegrityCheck` | 00:05 daily: every active member has a meal per working day | ORD |
| `rebuildRanking` | 00:15 daily | ORD |
| `buildRuns` | 06:00 daily | DLV |
| `riderCheckIn` | At `dlv.riderCheckInBy` | DLV → OPS |
| `lateSweep` | Every tick after 12:45 | DLV → CMP, OPS |
| `syncStaleness` | Every 5 min | DLV → OPS |
| `settleDay` | At `fin.dailySettlementTime` | FIN |
| `weeklyPayout` | `fin.payoutDay` at `fin.payoutTime` | FIN |
| `boxOverdue` | 19:00 daily | BOX |
| `menuDeadline` | `cook.menuPublishDeadline` | COOK |
| `trialEnd` | 19:00 daily | PRM |
| `incidentStale` / `closeIncidents` | 17:00 daily / hourly | CMP |
| `monthEnd` | 1st of month 02:00 | FIN |

---

## 7. Notifications to users

The channel (push, SMS, WhatsApp) was not discussed (`requirement.md` Section 8). This design uses an **in-app notification feed** only: a `notification` table (user_id, kind, title, body, ref_type, ref_id, read_at). The Customer app shows it as a bell icon. A channel can be added later behind `core/notify.js` without changing modules.

---

## 8. Security Essentials

Only these controls from `MODULES.md` Section 6 are designed. The rest are out of this design.

| Control | Design |
|---|---|
| Authenticate every request (SEC-B01) | Session token middleware; tokens are random 32 bytes, stored as SHA-256 hash in `session`. |
| Authorise on the server (SEC-B02) | Role guard per route plus ownership checks in services. Hiding a button in the app is never the control. |
| Server-side money and time (SEC-B10) | Amounts are always calculated on the server; amounts sent by the app are ignored. Cut-off uses server time. Payment success only from the gateway's signed callback. Card and UPI data never touch Dabba. |
| Idempotency (SEC-B11) | Unique keys on payments, refunds, payouts, rider actions and box movements. |
| Append-only records (SEC-B07, part) | Ledger, meal changes, rider actions, box movements, status history and fault decisions cannot be updated or deleted. Corrections are new rows. Ops actions on these record `created_by`. |
| Least data per role (SEC-B03, part) | Cooks see dish counts and dietary notes, not subscriber names, phones or addresses. Riders see only today's run. |
| Output encoding (SEC-B09, part) | React escapes text by default; no `dangerouslySetInnerHTML`. Uploads (photos) are limited to JPEG/PNG, 5 MB. |

---

## 9. Interim Defaults Register

Every open question that a design needed answered, with the default used. **All need client confirmation.** "Setting" means it can change without code.

| Q | Question (short) | Interim default | Setting? | Module |
|---|---|---|---|---|
| Q-01 | What is "near"? | Straight-line distance ≤ 5 km from the kitchen; one launch city | `sub.searchRadiusKm = 5` | SUB |
| Q-03 | Switch or cancel mid-month | Not available to subscribers in v1. Ops can end a subscription; future meals before their cut-off become not billable and are credited | — | SUB |
| Q-04 | Group subscription | One payer, one delivery address, one lunch per member per working day. Each member has their own dietary profile and can skip their own meal; the owner can skip any member's meal | — | SUB, CHG |
| Q-05 | Dietary needs | Fixed list: `JAIN`, `VEG` and allergens `PEANUT`, `TREE_NUT`, `DAIRY`, `GLUTEN`, `SOY`, `SESAME`, `EGG`, plus free-text note. Cooks declare which they can meet. Search shows a warning; subscribing to a non-matching cook needs the subscriber to tick "I understand". Backup is strict | list is a setting | COOK, SUB, BKP |
| Q-06 | Trial shape | 1 free lunch on the next working day whose cut-off has not passed; no payment details needed. Dabba pays the cook's price | `prm.trialMeals = 1` | PRM |
| Q-07 | "One person" for trial | Refuse if **any** key matches an earlier trial: phone number, device id (hashed). Address is **not** a key (flatmates) | `prm.trialKeys = ["PHONE","DEVICE"]` | IAM, PRM |
| Q-08 | Referral reward | ₹100 credit to the **referrer** when the friend's first paid subscription becomes active | `prm.referralRewardPaise = 10000`, `prm.referralRewardTo = "REFERRER"` | PRM |
| Q-09 | Pause length | 1 to 20 working days; pause creates credit (end date stays the month end) | `chg.pauseMaxWorkingDays = 20` | CHG |
| Q-10 | Address change | Any address within `sub.searchRadiusKm` of the meal's cook; no extra charge | — | CHG |
| Q-11b | Cooking start time | Each cook sets their own; default 09:00 | `cook.defaultCookingStartTime` | COOK, CHG |
| Q-13 | Money for meals not received | Credit to the subscriber's Dabba balance, used first on their next purchase. Finance can refund a balance to the original payment method on request | `fin.nonBillableMode = "CREDIT"` | FIN |
| Q-14 | Menu shape and deadline | One dish (with short description) per working day, same for all subscribers. Next week's menu due by Friday 18:00. A day's dish can be edited until that day's cut-off | `cook.menuPublishDeadline = "FRI 18:00"` | COOK |
| Q-15 | Capacity | **Per day**: one number for every working day, from an effective date. Lowering below meals already committed on any future day is refused | — | COOK, ORD |
| Q-17 | Payout | Weekly on Monday for meals settled Monday–Sunday of the week before. Fault deductions are posted only after the 48-hour dispute window, so no hold is needed. A negative week pays 0 and carries the rest forward | `fin.payoutDay`, `fin.payoutTime` | FIN |
| Q-18 | Cook drop-out notice | No minimum; same-day reports allowed. Ops sees each cook's drop-out count for the last 30 days | — | BKP |
| Q-19c | "Nearest" to what | Nearest to the **subscriber's delivery address** for that day | `bkp.distanceFrom = "DELIVERY_ADDRESS"` | BKP |
| Q-20 | Rider assignment | Ops assigns kitchens to riders (a standing list, editable per day). A rider's run is every meal from their kitchens for that day | — | DLV |
| Q-21 | Box tracking | **Per count** (no box IDs); one box per meal; collected empty with the next delivery; overdue after 3 working days; no charge to subscribers | `box.trackingMode = "COUNT"`, `box.overdueWorkingDays = 3` | BOX |
| Q-22 | Reception drop proof | Receptionist's name required; photo optional | `dlv.receptionProof = ["NAME"]` | DLV |
| Q-23 | Offline limits | No hard limit; ops alerted when an action has waited more than 30 min to sync | `dlv.syncStaleMinutes = 30` | DLV, OPS |
| Q-24a | What is "wrong" | `WRONG_DISH`, `DIET_VIOLATION`, `SPILLED_DAMAGED`; reported in the Customer app with optional photo | — | CMP |
| Q-25a | Disputes and missing times | Cook or rider may dispute within 48 hours; ops decides. Fault rules for missing timestamps in CMP design Section 5.2 | `cmp.disputeWindowHours = 48` | CMP |
| Q-26 | Rating | 1–5 stars, per delivered meal, optional comment; riders not rated | — | RAT |
| Q-27 | Ranking | Smoothed average plus a boost for cooks who joined in the last 30 days. Ranking orders search results; backup uses distance first (D-13), ranking breaks ties | `ord.rank.*` | ORD |
| Q-28 | Which alerts | All candidates in OPS spec Section 4 are on, with the severities in OPS design | `alert_rule` table | OPS |
| Q-29 | Finance reports | Month-end checks R-1 to R-6 on screen; ledger and payouts as CSV. No GST or invoices in v1 | — | FIN |
| Q-30 | Finance app | Finance uses the Ops app, finance screens only | — | IAM, FIN |
| Q-32 | Platforms | Responsive web apps; rider app is a PWA | — | all |
| Q-36 | Login method | Phone + one-time code (OTP). In development the code is printed to the server log. An SMS provider is not chosen | `iam.otpTtlSeconds = 300` | IAM |
| Q-37 | Who creates staff accounts | `OPS` users create cook, rider, ops and finance accounts. The first ops user comes from the seed script | — | IAM |
| Q-38 | More than one role | No: one role per account | — | IAM |
| Q-39 | Cook full | Refuse; no waitlist | — | SUB |
| Q-40 | Auto-renew | No. From the 25th the Customer app offers "Renew for next month" | `sub.renewOfferFromDay = 25` | SUB |
| Q-41 | Month | Calendar month. A mid-month start pays for the working days left in that month | — | SUB |
| Q-42 | Self-referral | Refuse a referral if the friend shares any trial identity key with the referrer | — | PRM |
| Q-43 | Undo a change | Allowed before the cut-off. Undoing a skip or pause needs capacity again | — | CHG |
| Q-44 | When cook sees the list | A live forecast at any time; final list at cut-off | — | ORD |
| Q-45 | Subscriber asked before backup? | No; told in the app. Cannot refuse in v1 | — | BKP |
| Q-46 | Offline conflicts | Server wins. An action on a meal that is no longer on the rider's run is refused, shown as "Not recorded" with the reason, and ops is alerted | — | DLV |
| Q-47 | Box owner | Dabba owns all boxes; a box can go back to any kitchen | — | BOX |
| Q-48 | Rider share of cost | Recorded as a rider liability for reporting; Dabba pays until rider pay is decided | — | CMP, FIN |
| Q-49 | Report window | Until 24 hours after the delivery deadline | `cmp.reportWindowHours = 24` | CMP |
| Q-50 | Who may rate | The person who received the meal (each group member rates their own meal) | — | RAT |
| Q-51 | Rounding | Round half-up to the paisa; any remainder goes to Dabba's commission line | — | FIN |
| Q-55 | Second approval | None in v1 | — | FIN |
| Q-57 | Who sees what | Cooks: no subscriber names, phones or addresses. Riders: name, address, drop note and phone for today's run only. Subscribers: cook's area and distance, not the street address | — | all |
| Q-59 | Lost rider phone | Ops can end all of a rider's sessions; unsynced actions on that phone are lost, and ops is shown which meals have no final status | — | IAM, DLV |
| Q-60 | Cook sees raters? | No; comments are shown without names | — | RAT |
| Q-61 | Withdrawn day-off | Reassignments stand; only dates with no meals reassigned yet are restored | — | BKP |

Not designed (need client input first): Q-29 GST and invoicing, Q-52 data-protection consent, Q-53 retention periods, Q-56 bank verification, payment gateway choice (a mock gateway is designed behind an adapter, MOD-13).

---

## 10. Module Design Files

| Module | Design |
|---|---|
| MOD-01 IAM | [`MOD-01-identity-accounts/design.md`](MOD-01-identity-accounts/design.md) |
| MOD-02 COOK | [`MOD-02-cook-profile-menu/design.md`](MOD-02-cook-profile-menu/design.md) |
| MOD-03 SUB | [`MOD-03-discovery-subscription/design.md`](MOD-03-discovery-subscription/design.md) |
| MOD-04 PRM | [`MOD-04-trial-referral/design.md`](MOD-04-trial-referral/design.md) |
| MOD-05 CHG | [`MOD-05-subscription-changes/design.md`](MOD-05-subscription-changes/design.md) |
| MOD-06 ORD | [`MOD-06-daily-orders-capacity/design.md`](MOD-06-daily-orders-capacity/design.md) |
| MOD-07 BKP | [`MOD-07-cook-unavailability-backup/design.md`](MOD-07-cook-unavailability-backup/design.md) |
| MOD-08 DLV | [`MOD-08-delivery-rider/design.md`](MOD-08-delivery-rider/design.md) |
| MOD-09 BOX | [`MOD-09-steel-box-tracking/design.md`](MOD-09-steel-box-tracking/design.md) |
| MOD-10 CMP | [`MOD-10-service-failures-compensation/design.md`](MOD-10-service-failures-compensation/design.md) |
| MOD-11 RAT | [`MOD-11-ratings/design.md`](MOD-11-ratings/design.md) |
| MOD-12 OPS | [`MOD-12-ops-alerts/design.md`](MOD-12-ops-alerts/design.md) |
| MOD-13 FIN | [`MOD-13-payments-payouts-reconciliation/design.md`](MOD-13-payments-payouts-reconciliation/design.md) |

Every module design uses the same sections: 1 Summary, 2 Spec deltas (v0.3), 3 Interim defaults, 4 Data model, 5 Logic, 6 API, 7 Events and jobs, 8 Screens, 9 Security, 10 Acceptance criteria → tests, 11 Open items.

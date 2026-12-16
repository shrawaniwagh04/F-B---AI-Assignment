# MOD-12 OPS — Ops Alerts & Console: Build Plan

| Field | Value |
|---|---|
| Module | MOD-12 · Code `OPS` |
| Spec | [`spec.md`](spec.md) |
| Design | [`design.md`](design.md) |
| Shared plan | [`../PLAN.md`](../PLAN.md) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Goal

Turn system events into alerts so ops hears about problems before the customer calls (FR-70). Alerts merge by key, respect on/off rules and severities kept as data, auto-resolve when their condition clears, and are handled (acknowledge, assign, resolve with a note) by ops. Also: today's overview, live updates over SSE, the settings screen for every module, and the Ops app shell and navigation (FINANCE sees finance screens only).

Follows v0.3: `DELIVERY_LATE` from 12:45 (D-17, D-18); `NO_BACKUP` is HIGH (D-05, D-14).

Built last, but the **Ops app shell (OPS-T-12)** and **settings API (OPS-T-10)** can be started early, since every module adds ops screens and settings.

## 2. Prerequisites

| Needs | Why |
|---|---|
| MOD-06 – MOD-10, MOD-13, MOD-02, MOD-03 | Events in the alert catalogue (design 4.1) and their clear events |
| MOD-07 BKP | Assign-by-hand screen (BKP-S05) linked from `NO_BACKUP` |
| CORE-T-04, CORE-T-06 | Settings with history; event bus |

## 3. Build Order

1. Schema and catalogue → 2. Raise, merge, auto-resolve → 3. Handle → 4. SSE → 5. Overview → 6. Rules and settings → 7. Screens.

## 4. Tasks

| ID | Task | Files | Traces | Depends on |
|---|---|---|---|---|
| OPS-T-01 | Migration `012_ops.sql`: `alert_rule`, `alert` (unique open `merge_key`), `alert_note` | `server/migrations/012_ops.sql` | design 4 | CORE-T-02 |
| OPS-T-02 | Seed the alert catalogue (14 types with severity, threshold, audience) | `server/seed/alert_rules.js` | design 4.1, Q-28 default, OPS-RL-02 | OPS-T-01 |
| OPS-T-03 | SSE helper and `GET /ops/stream` (OPS, FINANCE): events `alert`, `overview` | `server/src/core/sse.js`, `modules/ops/routes.js` | OPS-WF-01 | CORE-T-01 |
| OPS-T-04 | `raise(type, key, ref, severity, detail)`: skip when the rule is off; in `BEGIN IMMEDIATE` merge into an open alert (occurrences, `last_seen_at`, merged detail, max severity) or insert `OPEN`; broadcast over SSE | `modules/ops/alerts.js` | OPS-WF-01, OPS-RL-01, OPS-EC-01, OPS-AC-03 | OPS-T-01, OPS-T-03 |
| OPS-T-05 | Event → alert mapping for each catalogue type (`cook.unavailable`, `meal.unfulfilled`, rider jobs, `rider.actionRejected`, `box.*`, `incident.*`, `subscription.paymentFailed`, `menu.missing`, `MEAL_GAP`, `RECON_MISMATCH`), incl. merge keys (`MISSING` from `FAILED` per rider + date; diet violation HIGH) | `modules/ops/mapping.js` | design 4.1 | OPS-T-04 |
| OPS-T-06 | Auto-resolve on clear events (run started, rider synced, menu published, meal locked again, incident decided/closed, overdue 0) with `auto_resolved = 1` and a system note | `mapping.js` | OPS-EC-03 | OPS-T-05 |
| OPS-T-07 | Handle: `POST /ops/alerts/:id/ack { takeOver? }` (409 naming the current holder), `/assign { userId }`, `/resolve { note }` (note required), `GET /ops/alerts` (HIGH first; FINANCE sees finance-audience only), `GET /ops/alerts/:id/notes`; each step writes `alert_note` | `alerts.js`, `routes.js` | OPS-WF-02, OPS-EC-02, OPS-AC-02, OPS-SEC-02, Q-30 default | OPS-T-04 |
| OPS-T-08 | `GET /ops/overview?date`: grouped queries for meals by status, cooks (capacity, committed, ready), drop-outs, riders, incidents, boxes, deadline; SSE `overview` ping after `meal.statusChanged`, at most every 5 s | `modules/ops/overview.js` | OPS-WF-03, OPS-AC-04 | OPS-T-03 |
| OPS-T-09 | `GET /ops/alert-rules`, `PUT /ops/alert-rules/:type { enabled, severity, threshold }` | `routes.js` | OPS-RL-02, OPS-AC-03 | OPS-T-01 |
| OPS-T-10 | `GET /ops/settings` (every key with value, description, range) and `PUT /ops/settings/:key` validated by the schema in `core/settings.js`, writing `setting_history` | `routes.js`, `core/settings.js` | DESIGN.md Section 5 | CORE-T-04 |
| OPS-T-11 | Guards: every `/ops/*` route is `OPS`; finance routes `FINANCE`; FINANCE users see only finance screens and `PAYMENT_FAILED` / `RECON_MISMATCH` | `routes.js` | OPS-SEC-01, Q-30 default | IAM-T-07 |
| OPS-T-12 | Ops app shell and navigation OPS-S05 (Today, Alerts, Meals, Cooks, Riders, Incidents, Boxes, Subscriptions, Users, Settings; Finance for FINANCE) | `web/src/ops/` | design 8 | CORE-T-14 |
| OPS-T-13 | Screens OPS-S01 (today with 12:30/12:45 markers and alert sidebar), S02 (alerts tabs), S03 (alert detail with action links, e.g. BKP-S05, CMP-S05), S04 (alert rules), S06 (settings with history); live via SSE | `web/src/ops/` | design 8, OPS-AC-05 (link to assign-by-hand) | OPS-T-07 – T-10 |
| OPS-T-14 | Tests in `ops.test.js` (Section 5) | `modules/ops/ops.test.js` | OPS-AC-01 – 05 | all above |

## 5. Tests

| AC | Test | Task |
|---|---|---|
| OPS-AC-01 | Meal → `UNFULFILLED` → open `NO_BACKUP` alert; an SSE client receives it | OPS-T-04, T-05 |
| OPS-AC-02 | Ack, assign, resolve without note → 400; with note → `RESOLVED` with `resolved_by` | OPS-T-07 |
| OPS-AC-03 | Disable `COOK_DROPOUT` → a new drop-out creates no alert | OPS-T-04, T-09 |
| OPS-AC-04 | Overview counts match seeded meals by status | OPS-T-08 |
| OPS-AC-05 | Assign-by-hand from an alert to a full cook → 409 | BKP-T-07, OPS-T-13 |
| extra | 6 failed meals from one rider → one alert with `occurrences = 6` | OPS-T-05 |
| extra | Rider syncs → `RIDER_UNSYNCED` auto-resolved | OPS-T-06 |
| extra | Second user acknowledges → 409 naming the first | OPS-T-07 |

## 6. Settings

No settings of its own: alert rules live in `alert_rule` and are edited on OPS-S04. OPS-S06 edits every other module's settings.

## 7. Open Items Affecting the Build

| Q | Built as |
|---|---|
| Q-28 | Every candidate alert on, with the catalogue severities |
| Q-30 | Finance uses the Ops app with finance screens only |
| Channel | In-app over SSE only; no SMS or WhatsApp to ops |
| OPS-SEC-03 | Out of this design (essentials only) |

## 8. Done When

- All OPS-AC tests pass.
- Every event in the catalogue raises (or merges into) an alert, and each clear event resolves it.
- Every setting from every module is visible and editable on OPS-S06 with history.

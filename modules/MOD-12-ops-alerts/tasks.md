# MOD-12 OPS — Ops Alerts & Console: Task List

| Field | Value |
|---|---|
| Module | MOD-12 · Code `OPS` |
| Plan | [`plan.md`](plan.md) (files, traces and full task wording) |
| Spec / Design | [`spec.md`](spec.md) · [`design.md`](design.md) |
| Build slot | 13 (see [`../PLAN.md`](../PLAN.md) Section 2) |
| Size | 14 build tasks · 8 acceptance tests |
| Status | Not started |

Tick a box when the task is merged and its tests pass. This list adds no requirements; each item is a task from `plan.md` with the same ID. Generated from `plan.md`: if the plan changes, update this list to match.

## 1. Build Order

1. Schema and catalogue → 2. Raise, merge, auto-resolve → 3. Handle → 4. SSE → 5. Overview → 6. Rules and settings → 7. Screens.

## 2. Tasks

- [ ] **OPS-T-01** Migration `012_ops.sql`: `alert_rule`, `alert` (unique open `merge_key`), `alert_note` — needs CORE-T-02
- [ ] **OPS-T-02** Seed the alert catalogue (14 types with severity, threshold, audience) — needs OPS-T-01
- [ ] **OPS-T-03** SSE helper and `GET /ops/stream` (OPS, FINANCE): events `alert`, `overview` — needs CORE-T-01
- [ ] **OPS-T-04** `raise(type, key, ref, severity, detail)`: skip when the rule is off; in `BEGIN IMMEDIATE` merge into an open alert (occurrences, `last_seen_at`, merged detail, max severity) or insert `OPEN`; broadcast over SSE — needs OPS-T-01, OPS-T-03
- [ ] **OPS-T-05** Event → alert mapping for each catalogue type (`cook.unavailable`, `meal.unfulfilled`, rider jobs, `rider.actionRejected`, `box.*`, `incident.*`, `subscription.paymentFailed`, `menu.missing`, `MEAL_GAP`, `RECON_MISMATCH`), incl. merge keys (`MISSING` from `FAILED` per rider + date; diet violation HIGH) — needs OPS-T-04
- [ ] **OPS-T-06** Auto-resolve on clear events (run started, rider synced, menu published, meal locked again, incident decided/closed, overdue 0) with `auto_resolved = 1` and a system note — needs OPS-T-05
- [ ] **OPS-T-07** Handle: `POST /ops/alerts/:id/ack { takeOver? }` (409 naming the current holder), `/assign { userId }`, `/resolve { note }` (note required), `GET /ops/alerts` (HIGH first; FINANCE sees finance-audience only), `GET /ops/alerts/:id/notes`; each step writes `alert_note` — needs OPS-T-04
- [ ] **OPS-T-08** `GET /ops/overview?date`: grouped queries for meals by status, cooks (capacity, committed, ready), drop-outs, riders, incidents, boxes, deadline; SSE `overview` ping after `meal.statusChanged`, at most every 5 s — needs OPS-T-03
- [ ] **OPS-T-09** `GET /ops/alert-rules`, `PUT /ops/alert-rules/:type { enabled, severity, threshold }` — needs OPS-T-01
- [ ] **OPS-T-10** *(may start in slot 1 or 2)* `GET /ops/settings` (every key with value, description, range) and `PUT /ops/settings/:key` validated by the schema in `core/settings.js`, writing `setting_history` — needs CORE-T-04
- [ ] **OPS-T-11** Guards: every `/ops/*` route is `OPS`; finance routes `FINANCE`; FINANCE users see only finance screens and `PAYMENT_FAILED` / `RECON_MISMATCH` — needs IAM-T-07
- [ ] **OPS-T-12** *(may start in slot 1 or 2)* Ops app shell and navigation OPS-S05 (Today, Alerts, Meals, Cooks, Riders, Incidents, Boxes, Subscriptions, Users, Settings; Finance for FINANCE) — needs CORE-T-14
- [ ] **OPS-T-13** Screens OPS-S01 (today with 12:30/12:45 markers and alert sidebar), S02 (alerts tabs), S03 (alert detail with action links, e.g. BKP-S05, CMP-S05), S04 (alert rules), S06 (settings with history); live via SSE — needs OPS-T-07 – T-10
- [ ] **OPS-T-14** Tests in `ops.test.js` (Section 5) — needs all above

### Pulled forward into this slot

Built now because this module calls them. They are ticked in their own module's list.

- FIN-T-14 ([FIN tasks](../MOD-13-payments-payouts-reconciliation/tasks.md)): Reconciliation R-0 to R-8 (`GET /fin/reconciliation?month`), each failure listing its t…
- FIN-T-17 ([FIN tasks](../MOD-13-payments-payouts-reconciliation/tasks.md)): Tests in `fin.test.js` (Section 5), including the seeded month for FIN-AC-06

## 3. Acceptance Tests

One test per row, in `server/src/modules/ops/ops.test.js` unless the task says otherwise.

- [ ] **OPS-AC-01** Meal → `UNFULFILLED` → open `NO_BACKUP` alert; an SSE client receives it (OPS-T-04, T-05)
- [ ] **OPS-AC-02** Ack, assign, resolve without note → 400; with note → `RESOLVED` with `resolved_by` (OPS-T-07)
- [ ] **OPS-AC-03** Disable `COOK_DROPOUT` → a new drop-out creates no alert (OPS-T-04, T-09)
- [ ] **OPS-AC-04** Overview counts match seeded meals by status (OPS-T-08)
- [ ] **OPS-AC-05** Assign-by-hand from an alert to a full cook → 409 (BKP-T-07, OPS-T-13)
- [ ] **Extra** 6 failed meals from one rider → one alert with `occurrences = 6` (OPS-T-05)
- [ ] **Extra** Rider syncs → `RIDER_UNSYNCED` auto-resolved (OPS-T-06)
- [ ] **Extra** Second user acknowledges → 409 naming the first (OPS-T-07)

## 4. Done When

- [ ] All OPS-AC tests pass.
- [ ] Every event in the catalogue raises (or merges into) an alert, and each clear event resolves it.
- [ ] Every setting from every module is visible and editable on OPS-S06 with history.

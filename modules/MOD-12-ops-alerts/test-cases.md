# MOD-12 OPS — Ops Console & Alerts: Test Cases

| Field | Value |
|---|---|
| Module | MOD-12 · Code `OPS` |
| Sources | [`spec.md`](spec.md) Sections 4, 5, 7, 8, 9, 12 · [`design.md`](design.md) Sections 2, 3, 4.1, 6, 10 · [`plan.md`](plan.md) Section 5 |
| Test files | `server/src/modules/ops/ops.test.js`; web test for the live alert list |
| Harness | CORE-T-13: fresh database per file, fake clock, HTTP helper, factories, login helper; SSE test client |
| Status | Draft, written before code |

## 1. Conventions

Same as [`MOD-01 test-cases.md`](../MOD-01-identity-accounts/test-cases.md) Section 1: `OPS-TC-nn`; types `API`, `Unit`, `Web`, `Conc`; P1 = AC, P2 = rule / edge case / security / v0.3 decision, P3 = interim default (**Until Q-xx**). Times on the fake clock, IST. Alert types, severities and merge keys are those in design Section 4.1 (all **Until Q-28**).

## 2. Test Data

| Name | Setup |
|---|---|
| `ops1`, `ops2` | `OPS` users |
| `fin1` | `FINANCE` |
| `cook1` | Capacity 10, full today |
| `cook2` | Capacity 10, 4 meals today |
| `rider1` | Run with 6 meals today |
| Seeded day | Today: 5 `SCHEDULED`, 4 `LOCKED`, 3 `READY`, 6 `OUT_FOR_DELIVERY`, 10 `DELIVERED`, 2 `FAILED`, 1 `UNFULFILLED` |
| Clock | Wednesday 2026-12-16 10:00 IST unless stated |

## 3. Test Cases

### 3.1 Acceptance criteria

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| OPS-TC-01 | Unfulfilled meal raises an alert with no customer call | OPS-AC-01, OPS-WF-01, OPS-RL-01 | API | P1 | SSE client connected as `ops1` | A meal becomes `UNFULFILLED` (backup finds no cook) | Open `NO_BACKUP` alert, severity HIGH, link to the meal; SSE client receives an `alert` event |
| OPS-TC-02 | Acknowledge, assign, resolve | OPS-AC-02, OPS-WF-02 | API | P1 | Open alert | 1. `ops1` ack 2. assign to `ops2` 3. `ops2` resolve `{}` 4. resolve `{note: "Assigned to cook2"}` | 1 `ACKNOWLEDGED` by `ops1`. 2 assigned `ops2`. 3 400 (note required). 4 `RESOLVED` with `resolved_by = ops2`, note in history |
| OPS-TC-03 | Rule off stops new alerts | OPS-AC-03, OPS-RL-02 | API | P1 | — | `PUT /ops/alert-rules/COOK_DROPOUT {enabled: false}`; a cook reports a day off | No `COOK_DROPOUT` alert; other alert types still raised |
| OPS-TC-04 | Rule on again resumes alerts | OPS-AC-03 | API | P1 | After OPS-TC-03 | Enable; another drop-out | Alert raised |
| OPS-TC-05 | Overview counts by status | OPS-AC-04, OPS-WF-03 | API | P1 | Seeded day | `GET /ops/overview?date=today` | Counts equal the seeded numbers for each status |
| OPS-TC-06 | Manual assign from an alert respects capacity | OPS-AC-05, OPS-RL-03 | API | P1 | `NO_BACKUP` alert; `cook1` full | Follow alert link; assign to `cook1` | 409; alert stays open |
| OPS-TC-07 | Manual assign within capacity resolves the alert | OPS-AC-05, design 4.1 | API | P1 | As OPS-TC-06 | Assign to `cook2` | Meal assigned; `NO_BACKUP` auto-resolves when every merged meal is `LOCKED` |

### 3.2 Rules, edge cases and alert sources

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| OPS-TC-08 | Failures from one rider merged | OPS-EC-01, OPS-WF-01 step 3 | API | P2 | — | 6 meals of `rider1` go `FAILED` | One `INCIDENT_OPENED` alert for rider + date with `occurrences = 6` |
| OPS-TC-09 | Second ack warned with the first user's name | OPS-EC-02 | API | P2 | `ops1` acknowledged | `ops2` ack | 409 naming `ops1`; with `{takeOver: true}` 200 and owner `ops2` |
| OPS-TC-10 | Condition clears by itself | OPS-EC-03 | API | P2 | `RIDER_UNSYNCED` open for `rider1` | Heartbeat with `pending_count` 0 | Alert `RESOLVED` with an automatic note |
| OPS-TC-11 | Rider not checked in | design 4.1, `dlv.riderCheckInBy` | API | P2 | `rider1` run not started | Clock 11:00; run job | `RIDER_NOT_CHECKED_IN` HIGH; resolves when run `STARTED` |
| OPS-TC-12 | Delivery late from 12:45 | D-17, D-18 | API | P2 | `rider1` meals still out | Clock 12:44 job; 12:45 job | None at 12:44; `DELIVERY_LATE` HIGH at 12:45 |
| OPS-TC-13 | Unsynced after 30 min | Until Q-23 | API | P3 | Oldest pending action 10:00 | Job at 10:29 and 10:30 | None, then `RIDER_UNSYNCED` |
| OPS-TC-14 | Diet violation is HIGH | CMP-AC-06, design 4.1 | API | P2 | — | DIET_VIOLATION report | `INCIDENT_OPENED` HIGH |
| OPS-TC-15 | One alert per open record | OPS-WF-01 step 3 | API | P2 | `MENU_MISSING` open for `cook1` week | `menu.missing` fires again | Still one alert; `occurrences` 2 |
| OPS-TC-16 | New alert after resolve | OPS-WF-01 step 3 | API | P2 | `COOK_DROPOUT` for cook+date resolved | Same cook reports another date | New alert |
| OPS-TC-17 | Each source raises its alert | Spec Section 4, Until Q-28 | API | P3 | — | Fire each event: `cook.unavailable`, `meal.unfulfilled`, `rider.actionRejected`, `box.overdue`, `box.mismatch`, `incident.opened`, `subscription.paymentFailed`, `menu.missing` | One alert of the matching type and severity per event |
| OPS-TC-18 | Severity and threshold are settings | OPS-RL-02 | API | P2 | — | `PUT /ops/alert-rules/RIDER_UNSYNCED {threshold: {minutes: 10}, severity: HIGH}`; repeat OPS-TC-13 at 10:10 | Alert at 10:10 with HIGH |
| OPS-TC-19 | List sorted HIGH first | design Section 6 | API | P2 | Alerts LOW, HIGH, MEDIUM | `GET /ops/alerts` | HIGH, MEDIUM, LOW |
| OPS-TC-20 | Alert raised only after commit | DESIGN 6.1 | Unit | P2 | — | Force the source transaction to roll back | No alert |
| OPS-TC-21 | Ops edits another module's setting | design Section 6 | API | P2 | — | `PUT /ops/settings/cutoff.minutesBeforeCooking {value: 20}` | Saved; next cut-off uses 20 |
| OPS-TC-22 | Live update in the Ops app | OPS-WF-01 step 4 | Web | P2 | Ops alert page open | Raise an alert | Appears without reload |

### 3.3 Security

| ID | Title | Traces | Type | Pri | Steps | Expected |
|---|---|---|---|---|---|---|
| OPS-TC-23 | Only ops and finance open the Ops app | OPS-SEC-01 | API | P2 | Subscriber, cook, rider tokens on `/ops/*` | 403 |
| OPS-TC-24 | Finance sees only finance alerts | OPS-SEC-01, Until Q-30 | API | P3 | `fin1` `GET /ops/alerts`; `fin1` `GET /ops/overview`; `fin1` ack a `NO_BACKUP` alert | Only `PAYMENT_FAILED`, `RECON_MISMATCH`; overview 403; ack 403 |
| OPS-TC-25 | Ops actions record who | OPS-SEC-02 (essentials only) | Unit | P2 | After OPS-TC-02 | Alert note history has user and time for ack, assign, resolve |
| OPS-TC-26 | Settings changes record who | OPS-SEC-02 | Unit | P2 | After OPS-TC-21 | Settings row `updated_by = ops1` |

## 4. Coverage

| AC | Test cases |
|---|---|
| OPS-AC-01 | OPS-TC-01 |
| OPS-AC-02 | OPS-TC-02 |
| OPS-AC-03 | OPS-TC-03, OPS-TC-04 |
| OPS-AC-04 | OPS-TC-05 |
| OPS-AC-05 | OPS-TC-06, OPS-TC-07 |

## 5. Not Tested

| Item | Why |
|---|---|
| OPS-SEC-03 logging of contact views | Audit log out of scope (DESIGN.md Section 8) |
| OPS-SEC-04 alerts outside the app | Channel not chosen; in-app only |
| `MEAL_GAP`, `RECON_MISMATCH` sources | Tested with their jobs in MOD-06 and MOD-13 |

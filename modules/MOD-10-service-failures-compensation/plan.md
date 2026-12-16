# MOD-10 CMP — Service Failures & Compensation: Build Plan

| Field | Value |
|---|---|
| Module | MOD-10 · Code `CMP` |
| Spec | [`spec.md`](spec.md) |
| Design | [`design.md`](design.md) |
| Shared plan | [`../PLAN.md`](../PLAN.md) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Goal

Open one incident per failed meal (late, wrong or missing), from system events or a customer report. Build an evidence timeline, decide fault **automatically** from app timestamps, send undecidable cases to ops, compensate the customer with the full meal price, charge the party at fault, and allow a dispute within 48 hours. All money is posted by MOD-13.

Follows v0.3: late = delivered after 12:45 (D-17, D-18); full refund of that meal (D-20); fault from app timestamps (D-21).

## 2. Prerequisites

| Needs | Why |
|---|---|
| MOD-08 DLV | `FAILED` meals, `delivery.late`, `rider_action` times and flags, delivery proof |
| MOD-06 ORD | `meal_event`, `ready_at`, current `cook_id`, `rider_id` |
| MOD-07 BKP | `backup_assignment` for the timeline |
| MOD-13 FIN | Postings for `incident.decided`, `incident.faultChanged`, incident closed (FIN-T-08) |
| CORE-T-12 | Photo upload helper |

## 3. Build Order

1. Schema → 2. Open incidents → 3. Customer reports → 4. Timeline → 5. Fault rules → 6. Decision and money → 7. Disputes → 8. Jobs → 9. Screens.

## 4. Tasks

| ID | Task | Files | Traces | Depends on |
|---|---|---|---|---|
| CMP-T-01 | Migration `010_cmp.sql`: `incident` (one per meal), `incident_report`, `incident_photo`, `fault_decision`, `incident_dispute`; insert-only triggers on `fault_decision`, reports and photos | `server/migrations/010_cmp.sql` | design 4, CMP-SEC-03 | ORD-T-01 |
| CMP-T-02 | Settings `cmp.disputeWindowHours = 48`, `cmp.reportWindowHours = 24`, `cmp.cookDeductionBasis = COOK_PRICE` | `server/seed/settings.js` | Q-25a, Q-49 defaults | CORE-T-04 |
| CMP-T-03 | `openOrMerge(mealId, type, subType, by)`: one incident per meal; an extra report is added as `incident_report` and upgrades the type (`WRONG` > `MISSING` > `LATE`); severity (`DIET_VIOLATION` HIGH, `MISSING` MEDIUM, else LOW); publish `incident.opened` | `modules/cmp/service.js` | CMP-WF-01, CMP-AC-06 | CMP-T-01 |
| CMP-T-04 | Listeners: `meal.statusChanged` → `FAILED` opens `MISSING` (SYSTEM); `delivery.late` opens `LATE` with `minutes_late` | `service.js` | CMP-WF-01, CMP-AC-01, DLV-AC-07 | CMP-T-03 |
| CMP-T-05 | `POST /meals/:id/report { type, subType?, note? }` (own meal, `DELIVERED` or still out after 12:45, until 12:30 + 24 h) and `PUT /incidents/:id/photos` (JPEG/PNG ≤ 5 MB) | `routes.js` | CMP-WF-01, CMP-EC-04, CMP-SEC-01, -02, Q-24a, Q-49 defaults | CMP-T-03, CORE-T-12 |
| CMP-T-06 | Timeline `GET /ops/incidents/:id/timeline`: merge `meal_event`, `meal_change`, cut-off, `backup_assignment`, `ready_at`, rider actions (device + server time + flags), proof, reports, photos, decisions, disputes | `modules/cmp/timeline.js` | CMP-WF-02, CMP-RL-03, CMP-AC-03 | CMP-T-01 |
| CMP-T-07 | Fault engine: LATE (`kitchenWaitMin ≥ minutesLate` → COOK else RIDER), WRONG (dish/diet → COOK, spilled → RIDER), MISSING table by fail reason; customer "not received" on a delivered meal → `NEEDS_REVIEW`; flagged times → server time and `NEEDS_REVIEW`; `fault_party_id` = current cook or meal's rider; re-run on meal change until decided; write `fault_decision` with rule and inputs | `modules/cmp/rules.js` | CMP-WF-03, CMP-EC-01, -02, -05, D-21 | CMP-T-03 |
| CMP-T-08 | `POST /ops/incidents/:id/decide { fault, note }` for `NEEDS_REVIEW` (method `OPS`, `decided_by`) | `routes.js` | CMP-AC-04, CMP-SEC-04 | CMP-T-07 |
| CMP-T-09 | On decision: compensation = meal price for delivered meals (none extra for `FAILED`, already credited), deduction per `cmp.cookDeductionBasis` for cook fault; status `DECIDED`, `dispute_until`; publish `incident.decided { fault, faultPartyId, compensationPaise, deductionPaise }` | `service.js` | CMP-WF-04, -05, CMP-RL-01, -02, -04, -05, D-20 | CMP-T-07 |
| CMP-T-10 | Disputes: `POST /incidents/:id/dispute` by the party before `dispute_until` → `DISPUTED`; `POST /ops/incidents/:id/dispute/resolve { outcome, fault?, note }`; `CHANGED` writes a new decision and publishes `incident.faultChanged`; compensation never taken back | `modules/cmp/dispute.js` | CMP-WF-06, Q-25a default | CMP-T-09 |
| CMP-T-11 | Jobs `incidentStale` (17:00, undecidable → `NEEDS_REVIEW`) and `closeIncidents` (hourly, `DECIDED` past window → `CLOSED`, publish `incident.closed`) | `modules/cmp/jobs.js` | CMP-EC-02 | CMP-T-09, CORE-T-07 |
| CMP-T-12 | Reads: `GET /incidents/mine` (subscriber own; cook/rider where they are the party), `GET /incidents/:id`, `GET /ops/incidents?status&type&date` | `routes.js` | CMP-SEC-05 | CMP-T-03 |
| CMP-T-13 | Screens: customer CMP-S01 (report) and S02 (status); cook and rider CMP-S03 (my incidents, dispute); ops CMP-S04 (queue, diet violations pinned) and S05 (detail with timeline, decide, resolve) | `web/src/customer/`, `web/src/cook/`, `web/src/rider/`, `web/src/ops/incidents/` | design 8 | CMP-T-12 |
| CMP-T-14 | Tests in `cmp.test.js` (Section 5) | `modules/cmp/cmp.test.js` | CMP-AC-01 – 06 | all above |

## 5. Tests

| AC | Test | Task |
|---|---|---|
| CMP-AC-01 | Rider `FAILED` → `MISSING` incident, `opened_by_type = SYSTEM` | CMP-T-04 |
| CMP-AC-02 | Subscriber reports WRONG with photo → incident with photo | CMP-T-05 |
| CMP-AC-03 | Timeline lists ready, arrived, pickup, delivery with device and server times | CMP-T-06 |
| CMP-AC-04 | Auto decision → `fault_decision` with rule and inputs; ops decision → `decided_by` set | CMP-T-07, T-08 |
| CMP-AC-05 | Cook-fault LATE → `COMPENSATION` 11000 and `FAULT_DEDUCTION` 10000 on the next payout | CMP-T-09, FIN-T-08 |
| CMP-AC-06 | DIET_VIOLATION report → HIGH alert | CMP-T-03, OPS-T-05 |
| extra | Ready-by 11:45, arrived 11:40, ready 12:10, delivered 12:55 → COOK; arrived 12:20 → RIDER | CMP-T-07 |
| extra | System LATE then customer WRONG on the same meal → one incident, type WRONG, one compensation | CMP-T-03 |
| extra | Dispute CHANGED COOK → RIDER → deduction reversed, rider liability posted | CMP-T-10, FIN-T-08 |

## 6. Settings

| Key | Default |
|---|---|
| `cmp.disputeWindowHours` | 48 |
| `cmp.reportWindowHours` | 24 |
| `cmp.cookDeductionBasis` | `COOK_PRICE` |

## 7. Open Items Affecting the Build

| Q | Built as |
|---|---|
| Q-24a | `WRONG_DISH`, `DIET_VIOLATION`, `SPILLED_DAMAGED`; photo optional |
| Q-25a | Single party by the "would it have been on time" test; 48 h dispute |
| Q-48 | Rider fault is a memo liability; Dabba pays |
| Q-49 | Report until 24 h after 12:30 |
| Q-55 | No second approval |
| Proposals | `cmp.cookDeductionBasis` and the LATE rule are design proposals to confirm with the client |

## 8. Done When

- All CMP-AC tests pass.
- A customer is never compensated twice for one meal.
- Every decision has a `fault_decision` row with the rule, inputs and decider.

# MOD-10 CMP — Service Failures & Compensation: Task List

| Field | Value |
|---|---|
| Module | MOD-10 · Code `CMP` |
| Plan | [`plan.md`](plan.md) (files, traces and full task wording) |
| Spec / Design | [`spec.md`](spec.md) · [`design.md`](design.md) |
| Build slot | 10 (see [`../PLAN.md`](../PLAN.md) Section 2) |
| Size | 14 build tasks · 9 acceptance tests |
| Status | Not started |

Tick a box when the task is merged and its tests pass. This list adds no requirements; each item is a task from `plan.md` with the same ID. Generated from `plan.md`: if the plan changes, update this list to match.

## 1. Build Order

1. Schema → 2. Open incidents → 3. Customer reports → 4. Timeline → 5. Fault rules → 6. Decision and money → 7. Disputes → 8. Jobs → 9. Screens.

## 2. Tasks

- [ ] **CMP-T-01** Migration `010_cmp.sql`: `incident` (one per meal), `incident_report`, `incident_photo`, `fault_decision`, `incident_dispute`; insert-only triggers on `fault_decision`, reports and photos — needs ORD-T-01
- [ ] **CMP-T-02** Settings `cmp.disputeWindowHours = 48`, `cmp.reportWindowHours = 24`, `cmp.cookDeductionBasis = COOK_PRICE` — needs CORE-T-04
- [ ] **CMP-T-03** `openOrMerge(mealId, type, subType, by)`: one incident per meal; an extra report is added as `incident_report` and upgrades the type (`WRONG` > `MISSING` > `LATE`); severity (`DIET_VIOLATION` HIGH, `MISSING` MEDIUM, else LOW); publish `incident.opened` — needs CMP-T-01
- [ ] **CMP-T-04** Listeners: `meal.statusChanged` → `FAILED` opens `MISSING` (SYSTEM); `delivery.late` opens `LATE` with `minutes_late` — needs CMP-T-03
- [ ] **CMP-T-05** `POST /meals/:id/report { type, subType?, note? }` (own meal, `DELIVERED` or still out after 12:45, until 12:30 + 24 h) and `PUT /incidents/:id/photos` (JPEG/PNG ≤ 5 MB) — needs CMP-T-03, CORE-T-12
- [ ] **CMP-T-06** Timeline `GET /ops/incidents/:id/timeline`: merge `meal_event`, `meal_change`, cut-off, `backup_assignment`, `ready_at`, rider actions (device + server time + flags), proof, reports, photos, decisions, disputes — needs CMP-T-01
- [ ] **CMP-T-07** Fault engine: LATE (`kitchenWaitMin ≥ minutesLate` → COOK else RIDER), WRONG (dish/diet → COOK, spilled → RIDER), MISSING table by fail reason; customer "not received" on a delivered meal → `NEEDS_REVIEW`; flagged times → server time and `NEEDS_REVIEW`; `fault_party_id` = current cook or meal's rider; re-run on meal change until decided; write `fault_decision` with rule and inputs — needs CMP-T-03
- [ ] **CMP-T-08** `POST /ops/incidents/:id/decide { fault, note }` for `NEEDS_REVIEW` (method `OPS`, `decided_by`) — needs CMP-T-07
- [ ] **CMP-T-09** On decision: compensation = meal price for delivered meals (none extra for `FAILED`, already credited), deduction per `cmp.cookDeductionBasis` for cook fault; status `DECIDED`, `dispute_until`; publish `incident.decided { fault, faultPartyId, compensationPaise, deductionPaise }` — needs CMP-T-07
- [ ] **CMP-T-10** Disputes: `POST /incidents/:id/dispute` by the party before `dispute_until` → `DISPUTED`; `POST /ops/incidents/:id/dispute/resolve { outcome, fault?, note }`; `CHANGED` writes a new decision and publishes `incident.faultChanged`; compensation never taken back — needs CMP-T-09
- [ ] **CMP-T-11** Jobs `incidentStale` (17:00, undecidable → `NEEDS_REVIEW`) and `closeIncidents` (hourly, `DECIDED` past window → `CLOSED`, publish `incident.closed`) — needs CMP-T-09, CORE-T-07
- [ ] **CMP-T-12** Reads: `GET /incidents/mine` (subscriber own; cook/rider where they are the party), `GET /incidents/:id`, `GET /ops/incidents?status&type&date` — needs CMP-T-03
- [ ] **CMP-T-13** Screens: customer CMP-S01 (report) and S02 (status); cook and rider CMP-S03 (my incidents, dispute); ops CMP-S04 (queue, diet violations pinned) and S05 (detail with timeline, decide, resolve) — needs CMP-T-12
- [ ] **CMP-T-14** Tests in `cmp.test.js` (Section 5) — needs all above

### Pulled forward into this slot

Built now because this module calls them. They are ticked in their own module's list.

- FIN-T-08 ([FIN tasks](../MOD-13-payments-payouts-reconciliation/tasks.md)): Incident money

## 3. Acceptance Tests

One test per row, in `server/src/modules/cmp/cmp.test.js` unless the task says otherwise.

- [ ] **CMP-AC-01** Rider `FAILED` → `MISSING` incident, `opened_by_type = SYSTEM` (CMP-T-04)
- [ ] **CMP-AC-02** Subscriber reports WRONG with photo → incident with photo (CMP-T-05)
- [ ] **CMP-AC-03** Timeline lists ready, arrived, pickup, delivery with device and server times (CMP-T-06)
- [ ] **CMP-AC-04** Auto decision → `fault_decision` with rule and inputs; ops decision → `decided_by` set (CMP-T-07, T-08)
- [ ] **CMP-AC-05** Cook-fault LATE → `COMPENSATION` 11000 and `FAULT_DEDUCTION` 10000 on the next payout (CMP-T-09, FIN-T-08)
- [ ] **CMP-AC-06** DIET_VIOLATION report → HIGH alert (CMP-T-03, OPS-T-05)
- [ ] **Extra** Ready-by 11:45, arrived 11:40, ready 12:10, delivered 12:55 → COOK; arrived 12:20 → RIDER (CMP-T-07)
- [ ] **Extra** System LATE then customer WRONG on the same meal → one incident, type WRONG, one compensation (CMP-T-03)
- [ ] **Extra** Dispute CHANGED COOK → RIDER → deduction reversed, rider liability posted (CMP-T-10, FIN-T-08)

## 4. Done When

- [ ] All CMP-AC tests pass.
- [ ] A customer is never compensated twice for one meal.
- [ ] Every decision has a `fault_decision` row with the rule, inputs and decider.

# MOD-10 CMP — Service Failures & Compensation: Test Cases

| Field | Value |
|---|---|
| Module | MOD-10 · Code `CMP` |
| Sources | [`spec.md`](spec.md) Sections 5, 7, 8, 9, 12 · [`design.md`](design.md) Sections 2, 3, 5.2–5.5, 6, 10 · [`plan.md`](plan.md) Section 5 |
| Test file | `server/src/modules/cmp/cmp.test.js` |
| Harness | CORE-T-13: fresh database per file, fake clock, HTTP helper, factories, login helper |
| Status | Draft, written before code |

## 1. Conventions

Same as [`MOD-01 test-cases.md`](../MOD-01-identity-accounts/test-cases.md) Section 1: `CMP-TC-nn`; types `API`, `Unit`, `Web`, `Conc`; P1 = AC, P2 = rule / edge case / security / v0.3 decision, P3 = interim default (**Until Q-xx**). Money in integer paise. Times on the fake clock, IST.

**Key times (D-17, D-18, settings):** ready by 11:45, deliver by 12:30, late after 12:45.

## 2. Test Data

| Name | Setup |
|---|---|
| `cook1` | Price ₹100 → meal price 11000, cook earns 10000 |
| `cookB` | Backup cook, price ₹120 |
| `rider1` | Run with `cook1` |
| `sub1` | Meal `m1` from `cook1` today; `sub2` another subscriber |
| `ops1` | `OPS`; `fin1` `FINANCE` |
| Clock | Wednesday 2026-12-16; times as stated in each case |

## 3. Test Cases

### 3.1 Acceptance criteria

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| CMP-TC-01 | Failed delivery opens a missing incident | CMP-AC-01, CMP-WF-01 (system) | API | P1 | `m1` picked up | Rider sends FAILED `m1` `{reason: ADDRESS_CLOSED}` | One incident type `MISSING`, `opened_by_type = SYSTEM`; no customer action |
| CMP-TC-02 | Late delivery opens a late incident | CMP-WF-01, D-17 | API | P1 | — | DELIVERED `m1` at 12:50 | `LATE` incident, `minutesLate` 5 |
| CMP-TC-03 | Subscriber reports wrong lunch with photo | CMP-AC-02, CMP-WF-01 (customer), Until Q-24a | API | P1 | `m1` delivered 12:20 | 1. `POST /meals/m1/report {type: WRONG, subType: WRONG_DISH}` 2. `PUT /incidents/:id/photos` (JPEG 1 MB) | Incident `WRONG` with the photo attached |
| CMP-TC-04 | Ops sees the full timeline | CMP-AC-03, CMP-WF-02, CMP-RL-03 | API | P1 | `m1`: ready 12:10, rider arrived 11:40, pickup 12:12, delivered 12:55 | `GET /ops/incidents/:id/timeline` | In time order: cut-off, lock, arrived, ready, pickup, delivered; each rider item has device and server time |
| CMP-TC-05 | Automatic decision records rule and inputs | CMP-AC-04, D-21 | API | P1 | As CMP-TC-04 | Read `fault_decision` | Fault `COOK`, rule `LATE_KITCHEN_WAIT`, inputs (times, minutes), method `AUTO`, time |
| CMP-TC-06 | Ops decision records who, when, why | CMP-AC-04, CMP-WF-03 step 3 | API | P1 | Incident `NEEDS_REVIEW` | `POST /ops/incidents/:id/decide {fault: RIDER, note}` | `fault_decision` with `decided_by = ops1`, time, note |
| CMP-TC-07 | Compensation and cook deduction posted | CMP-AC-05, CMP-WF-04, CMP-WF-05, D-20, CMP-RL-05 | API | P1 | As CMP-TC-05 | Read ledger; run next weekly payout after the dispute window | `COMPENSATION` 11000 to `sub1`; `FAULT_DEDUCTION` 10000 on `cook1`'s next payout |
| CMP-TC-08 | Diet violation is high severity | CMP-AC-06 | API | P1 | — | Report `WRONG`/`DIET_VIOLATION` | Ops alert with severity `HIGH` |

### 3.2 Fault rules

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| CMP-TC-09 | Late, rider at fault | D-21, design 5.3 | Unit | P2 | Arrived 12:20, ready 12:10, delivered 12:55 | Run rules | `RIDER`, rule `LATE_RIDER` |
| CMP-TC-10 | Ready not marked = ready at pickup | design 5.3 | Unit | P2 | Arrived 11:40, no `ready_at`, pickup 12:15, delivered 12:55 | Run rules | Wait 30 ≥ 10 → `COOK` |
| CMP-TC-11 | Delivered at 12:45 is not late | D-17 | Unit | P2 | Delivered 12:45:00 | Check | No `LATE` incident |
| CMP-TC-12 | Wrong dish and diet violation → cook | design 5.3 | Unit | P2 | — | WRONG_DISH; DIET_VIOLATION | `COOK` both |
| CMP-TC-13 | Spilled → rider | design 5.3, Until Q-24a | Unit | P3 | — | SPILLED_DAMAGED | `RIDER` |
| CMP-TC-14 | Missing rules by fail reason | design 5.3 | Unit | P2 | `FAILED` with each reason | Run rules | `FOOD_NOT_READY` → COOK; `DAMAGED_IN_TRANSIT`, `OTHER` → RIDER; `ADDRESS_CLOSED`, `RECEPTION_REFUSED`, `SUBSCRIBER_UNREACHABLE` → OTHER |
| CMP-TC-15 | Delivered but reported not received | design 5.3 | API | P2 | `m1` `DELIVERED` | Subscriber reports `MISSING` | `NEEDS_REVIEW` |
| CMP-TC-16 | Flagged device time sent to review | DLV-SEC-04, design 5.3 | Unit | P2 | Pickup action flagged `FUTURE` | Run rules | Uses server time; result `NEEDS_REVIEW` |
| CMP-TC-17 | Both late picks one party | CMP-EC-01, Until Q-25a | Unit | P3 | Arrived 11:55, ready 12:05, delivered 12:50 | Run rules | Single party: wait 10 ≥ 5 → `COOK` |
| CMP-TC-18 | Unsynced rider: wait, then review | CMP-EC-02 | API | P2 | `m1` still `OUT_FOR_DELIVERY`; subscriber reports MISSING at 13:00 | 1. Read incident 2. Clock 17:00, run `incidentStale` | 1 open, no decision. 2 `NEEDS_REVIEW` |
| CMP-TC-19 | Sync after report re-runs rules | CMP-EC-02 | API | P2 | As CMP-TC-18 step 1 | Rider's FAILED `FOOD_NOT_READY` syncs | Decided `COOK` |
| CMP-TC-20 | Backup cook is at fault for own meal | CMP-EC-05 | API | P2 | `m1` moved to `cookB` by backup | WRONG_DISH report | `fault_party_id = cookB` |

### 3.3 Money, reports and disputes

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| CMP-TC-21 | Missing meal not billed and no double refund | CMP-RL-04, design 5.4 | API | P2 | After CMP-TC-01 (fault OTHER) | Read meal and ledger | `billable` false; one non-billable credit of 11000; no extra `COMPENSATION` |
| CMP-TC-22 | Missing, cook at fault: cook not paid | design 5.4 | API | P2 | FAILED `FOOD_NOT_READY` | Settle the day | `cook1` earns 0 for `m1` |
| CMP-TC-23 | Rider fault: liability recorded, Dabba pays | CMP-WF-05 step 2, Until Q-48 | API | P3 | Late, rider fault | Read ledger | `COMPENSATION` 11000 to `sub1`; `RIDER_LIABILITY` entry; cook earns full 10000 |
| CMP-TC-24 | Other fault: Dabba bears cost | CMP-WF-05 step 3 | API | P2 | MISSING, OTHER | Read ledger | Subscriber credited; cook paid; no deduction or liability |
| CMP-TC-25 | One incident per meal, one compensation | CMP-WF-01, plan extra | API | P2 | System `LATE` open on `m1` | Subscriber reports WRONG on `m1` | Still one incident, type `WRONG`; one `COMPENSATION` |
| CMP-TC-26 | Report window | CMP-EC-04, Until Q-49 | API | P3 | `m1` delivered Wed | Report at Thu 12:29; report at Thu 12:30 | First accepted; second 422 |
| CMP-TC-27 | Dispute within 48 h changes fault | CMP-WF-06, Until Q-25a | API | P3 | Decided COOK at T | 1. `cook1` disputes at T + 47 h 2. Ops resolves `CHANGED`, fault RIDER | Deduction reversed; `RIDER_LIABILITY` posted; customer compensation unchanged |
| CMP-TC-28 | Dispute after 48 h refused | Until Q-25a | API | P3 | Decided at T | Dispute at T + 48 h | 409 |
| CMP-TC-29 | Deduction not on payout before window ends | DESIGN Section 9 Q-17 | API | P3 | Decided COOK on Sun 20:00 | Run Monday payout at 06:00 | Deduction not in this payout; in the next one |
| CMP-TC-30 | Deduction basis setting | design 3 (`cmp.cookDeductionBasis`) | Unit | P3 | Set `MEAL_PRICE` | Cook-fault LATE | `FAULT_DEDUCTION` 11000 |

### 3.4 Security

| ID | Title | Traces | Type | Pri | Steps | Expected |
|---|---|---|---|---|---|---|
| CMP-TC-31 | Report only own meals | CMP-SEC-01 | API | P2 | `sub2` reports on `m1` | 403/404 |
| CMP-TC-32 | Photo type and size checked, stored privately | CMP-SEC-02 | API | P2 | Upload 6 MB; upload `.exe` renamed `.jpg`; fetch photo as `sub2` | 413; 415; 403 |
| CMP-TC-33 | Evidence cannot be edited | CMP-SEC-03 | Unit | P2 | `UPDATE`/`DELETE` on `fault_decision`, `rider_action`, `meal_event` | All fail |
| CMP-TC-34 | Party sees only own incidents | CMP-SEC-05 | API | P2 | Another cook `GET /incidents/:id` for `m1` | 403/404; `cook1` sees it |
| CMP-TC-35 | Only ops decides | CMP-SEC-04 | API | P2 | `fin1` and `cook1` call `/ops/incidents/:id/decide` | 403 |

## 4. Coverage

| AC | Test cases |
|---|---|
| CMP-AC-01 | CMP-TC-01 |
| CMP-AC-02 | CMP-TC-03 |
| CMP-AC-03 | CMP-TC-04 |
| CMP-AC-04 | CMP-TC-05, CMP-TC-06 |
| CMP-AC-05 | CMP-TC-07 |
| CMP-AC-06 | CMP-TC-08 |

## 5. Not Tested

| Item | Why |
|---|---|
| Second approval for large compensation (Q-55) | Default: none |
| Full audit log (CMP-SEC-04) | Out of scope; `fault_decision` holds who and why (CMP-TC-05, CMP-TC-06) |
| `UNFULFILLED` treatment (CMP-EC-03) | MOD-07 tests (BKP-TC-06, BKP-TC-07) |

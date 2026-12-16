# MOD-06 ORD — Daily Orders & Capacity: Test Cases

| Field | Value |
|---|---|
| Module | MOD-06 · Code `ORD` |
| Sources | [`spec.md`](spec.md) Sections 4, 5, 7, 8, 9, 12 · [`design.md`](design.md) Sections 2, 3, 6, 10 · [`plan.md`](plan.md) Section 5 |
| Test file | `server/src/modules/ord/ord.test.js` |
| Harness | CORE-T-13: fresh database per file, fake clock, HTTP helper, factories, login helper; scheduler tick helper |
| Status | Draft, written before code |

## 1. Conventions

Same as [`MOD-01 test-cases.md`](../MOD-01-identity-accounts/test-cases.md) Section 1: `ORD-TC-nn`; types `API`, `Unit`, `Web`, `Conc`; P1 = AC, P2 = rule / edge case / security / v0.3 decision, P3 = interim default (**Until Q-xx**). Times on the fake clock, IST.

**Committed** (spec ORD-WF-02, D-11): meals in `HELD`, `SCHEDULED`, `LOCKED`, `READY`, `OUT_FOR_DELIVERY`, `DELIVERED`, `CANCELLED_LATE`.

## 2. Test Data

| Name | Setup |
|---|---|
| `cook3` | Capacity 3 per day, start 09:00 |
| `cookA` | Rating 4.8 from 20 ratings, joined 1 year ago |
| `cookB` | Rating 3.9 from 20 ratings, joined 1 year ago |
| `cookC` | Joined 5 days ago, 0 ratings |
| `sub1`–`sub4` | Subscribers; `sub1` diet PEANUT, `sub2` diet JAIN |
| Clock | Thursday 2026-12-31 12:00 IST unless stated |

## 3. Test Cases

### 3.1 Acceptance criteria

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| ORD-TC-01 | One meal per working day on activation | ORD-AC-01, ORD-WF-01, D-16 | API | P1 | — | `sub1` subscribes to `cook3` for Jan 2027 from 1 Jan; pay | 21 meals, all Mon–Fri; none on 2, 3, 9, 10… |
| ORD-TC-02 | Meal copies its snapshot | ORD-WF-01 step 2 | API | P1 | After ORD-TC-01 | Read any meal | Has subscriber, cook, address, `diet_snapshot` [PEANUT], price snapshot, `cutoff_at` |
| ORD-TC-03 | Capacity never exceeded across all entry points | ORD-AC-02, ORD-RL-01, ORD-WF-02 step 4 | API | P1 | `cook3` has 3 meals on Mon 2027-01-04 (from `sub1`–`sub3`) | Into Mon: trial (`sub4`), undo-skip of a meal whose slot was taken, resume of a paused meal, backup from another cook | All refused with capacity error; committed for Mon stays 3 |
| ORD-TC-04 | Race for the last slot | ORD-AC-03, ORD-EC-01, ORD-SEC-02 | Conc | P1 | `cook3` has 2 meals on Mon | 10 parallel `tryAssign` on separate connections | Exactly 1 new meal; 9 refused; committed = 3 |
| ORD-TC-05 | Lock at cut-off | ORD-AC-04, ORD-WF-03, D-10 | Unit | P1 | 3 `SCHEDULED` meals on Mon; clock Mon 08:44 | Tick; move to 08:45; tick | After first tick still `SCHEDULED`; after second all `LOCKED` |
| ORD-TC-06 | Cook sees final list with diet notes | ORD-AC-04, ORD-WF-04 | API | P1 | After ORD-TC-05 | `cook3`: `GET /cook/days/2027-01-04` | `final: true`, count 3, dish from menu, diet groups (1 × PEANUT, 1 × JAIN, 1 × none) |
| ORD-TC-07 | Ready records handover time | ORD-AC-05, ORD-WF-05 | API | P1 | Locked meals; clock 12:10 | `POST /cook/days/2027-01-04/ready` | Each meal `READY`, `ready_at` = 12:10 IST; one `meal_event` per meal |
| ORD-TC-08 | Rating raises rank; new cook still listed | ORD-AC-06, ORD-RL-04, ORD-EC-05, Until Q-27 | Unit | P1 | `cookA`, `cookB`, `cookC` with equal spare capacity | Compute ranking | `cookA` above `cookB`; `cookC` present with score ≥ mean of all |

### 3.2 Rules, decisions and edge cases

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| ORD-TC-09 | Late-cancelled meal still counts as committed | D-11 | Unit | P2 | `cook3` Mon: 2 `LOCKED`, 1 `CANCELLED_LATE` | `committed(cook3, Mon)`; try assign one more | 3; refused |
| ORD-TC-10 | Skipped and paused meals free capacity | ORD-WF-02 step 1 | Unit | P2 | `cook3` Mon: 2 `SCHEDULED`, 1 `SKIPPED` | `committed`; assign one | 2; accepted |
| ORD-TC-11 | Ops cannot add to a full cook | ORD-EC-02, ORD-RL-01 | API | P2 | `cook3` full on Mon | Any ops tool that assigns a meal (e.g. ops reassign) | Refused; no override flag accepted |
| ORD-TC-12 | List does not grow after lock except by backup | ORD-RL-03 | API | P2 | Mon locked, 2 meals, capacity 3 | Subscribe a new person for a period including Mon; run backup into `cook3` for Mon | New subscription starts with next unlocked day; backup meal added (within capacity) |
| ORD-TC-13 | Capacity wins over the lunch guarantee | ORD-RL-02, D-05 | API | P2 | All nearby cooks full on Mon; `sub1`'s cook drops out | Run backup | `sub1` Mon meal `UNFULFILLED`; no cook over capacity |
| ORD-TC-14 | Public holidays still have meals | ORD-EC-04, D-16 | Unit | P2 | Period includes Tue 2027-01-26 | Activate | Meal created on 26 Jan |
| ORD-TC-15 | Illegal status change refused | design extra | Unit | P2 | Meal `DELIVERED` | Set `SKIPPED` | 409; status unchanged |
| ORD-TC-16 | Every status write goes through ORD | Spec Section 4 | Unit | P2 | — | Change status by each allowed transition | Each writes one `meal_event` with from, to, actor, time |
| ORD-TC-17 | Server down over cut-off | design extra | Unit | P2 | Clock jumps from Mon 08:00 to 10:00 with no tick | First tick | Mon meals `LOCKED`; job runs once (`job_run` key) |
| ORD-TC-18 | Job does not run twice | DESIGN 6 (`job_run`) | Unit | P2 | — | Run the lock job twice for the same minute | Second run is a no-op; no duplicate events |
| ORD-TC-19 | Start time change keeps today's cut-off | design extra | API | P2 | Clock Mon 07:00 | `cook3` sets start 10:00 | Mon `cutoff_at` still 08:45; Tue 09:45 |
| ORD-TC-20 | Live forecast before lock | Until Q-44 | API | P3 | Tue not locked | `GET /cook/days?from=Tue&to=Fri` | Counts per day; Tue `final: false` |
| ORD-TC-21 | Capacity is per day | Until Q-15 | Unit | P3 | Capacity 3 | Assign 3 meals on each of Mon–Fri | All accepted (15 meals in the week) |
| ORD-TC-22 | Ranking weights are settings | Until Q-27 | Unit | P3 | Set `ord.rank.newCookBoost = 0` | Recompute | `cookC` score falls to the prior mean; no code change |
| ORD-TC-23 | Backup ranks by distance first | D-13 | Unit | P2 | Two candidate cooks, nearer one rated lower | Get backup order | Nearer cook first; rating only breaks ties |

### 3.3 Security

| ID | Title | Traces | Type | Pri | Steps | Expected |
|---|---|---|---|---|---|---|
| ORD-TC-24 | Cook sees only own meals, no personal data | ORD-SEC-01, Until Q-57 | API | P2 | `cookA` asks for `cook3`'s day; `cook3` reads own day | 403/404 for the first; own rows have meal codes, diet, no name, phone or address |
| ORD-TC-25 | Subscriber sees only own (and group) meals | ORD-SEC-01 | API | P2 | `sub2` `GET /meals` | Only `sub2`'s meals |
| ORD-TC-26 | Capacity check inside the same transaction | ORD-SEC-02 | Unit | P2 | Inspect `tryAssign`: inject a delay between count and insert; run two in parallel | Still one wins (`BEGIN IMMEDIATE`) |
| ORD-TC-27 | Ranking setting changes record who | ORD-SEC-03 (essentials only) | Unit | P2 | Change `ord.rank.priorWeight` | Settings row has `updated_by`, `updated_at` |

## 4. Coverage

| AC | Test cases |
|---|---|
| ORD-AC-01 | ORD-TC-01, ORD-TC-02 |
| ORD-AC-02 | ORD-TC-03 |
| ORD-AC-03 | ORD-TC-04 |
| ORD-AC-04 | ORD-TC-05, ORD-TC-06 |
| ORD-AC-05 | ORD-TC-07 |
| ORD-AC-06 | ORD-TC-08 |

## 5. Not Tested

| Item | Why |
|---|---|
| ORD-EC-03 per-week capacity | Default is per day (Q-15) |
| Full audit log (ORD-SEC-03) | Out of scope (DESIGN.md Section 8) |

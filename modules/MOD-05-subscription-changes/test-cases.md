# MOD-05 CHG — Subscription Changes: Test Cases

| Field | Value |
|---|---|
| Module | MOD-05 · Code `CHG` |
| Sources | [`spec.md`](spec.md) Sections 4, 5, 6, 8, 9, 10, 13 · [`design.md`](design.md) Sections 2, 3, 6, 10 · [`plan.md`](plan.md) Section 5 |
| Test file | `server/src/modules/chg/chg.test.js` |
| Harness | CORE-T-13: fresh database per file, fake clock, HTTP helper, factories, login helper |
| Status | Draft, written before code |

## 1. Conventions

Same as [`MOD-01 test-cases.md`](../MOD-01-identity-accounts/test-cases.md) Section 1: `CHG-TC-nn`; types `API`, `Unit`, `Web`, `Conc`; P1 = AC, P2 = rule / edge case / security / v0.3 decision, P3 = interim default (**Until Q-xx**). Money in integer paise. Times on the fake clock, IST.

**Cut-off (D-10, D-02):** `cutoffAt = date + cook start time − 15 min`. A request at or after `cutoffAt` is late (design Section 2).

## 2. Test Data

| Name | Setup |
|---|---|
| `cook1` | Start 09:00 (cut-off 08:45), price ₹100 (meal 11000 paise), capacity 10 |
| `sub1` | Active subscription to `cook1` for the week Mon 2027-01-11 to Fri 2027-01-15, addresses A (default) and B (2 km from `cook1`), C (9 km from `cook1`) |
| `grp` | Group subscription: owner `own1`, members `m1`, `m2` |
| `sub2` | Another subscriber, not in `grp` |

## 3. Test Cases

### 3.1 Acceptance criteria

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| CHG-TC-01 | Skip before cut-off | CHG-AC-01, CHG-WF-01, CHG-RL-05 | API | P1 | Clock Mon 08:00 | `POST /meals/:mon/skip` | Meal `SKIPPED`; cook's Mon list count −1; `billable` false; `meal_change` accepted with `cutoffAt` 08:45 |
| CHG-TC-02 | Skip one second before cut-off | CHG-AC-01, CHG-RL-03 | API | P1 | Clock Mon 08:44:59 | Skip Mon | Accepted |
| CHG-TC-03 | Skip exactly at cut-off is late | CHG-AC-02, design Section 2 | API | P1 | Clock Mon 08:45:00 | Skip Mon | 409 `AFTER_CUTOFF` with `lateCancelAllowed: true`; meal unchanged |
| CHG-TC-04 | Late cancel needs confirmation | CHG-AC-03, CHG-WF-05 | API | P1 | Clock Mon 09:30 | `POST /meals/:mon/late-cancel {}` | 422 with `chargePaise: 11000`; meal unchanged |
| CHG-TC-05 | Confirmed late cancel is billed | CHG-AC-03, CHG-RL-04, D-03 | API | P1 | As CHG-TC-04 | Repeat with `{confirmCharge: true}` | Meal `CANCELLED_LATE`, `billable` true |
| CHG-TC-06 | Pause skips meals already past cut-off | CHG-AC-04, CHG-WF-02, CHG-EC-02 | API | P1 | Clock Mon 08:50 | `POST /pauses {fromDate: Mon, toDate: Fri}` | `notPaused` = [Mon]; Tue–Fri `PAUSED`; none of Tue–Fri billable; Mon still `SCHEDULED` |
| CHG-TC-07 | One-day address change | CHG-AC-05, CHG-WF-04 | API | P1 | Clock Tue 12:00 | `POST /meals/:wed/address {addressId: B}` | Wed meal address B; Thu meal and subscription default still A |
| CHG-TC-08 | Cook start time change moves the cut-off | CHG-AC-06, CHG-RL-01, D-10 | API | P1 | Clock Mon 08:50 | 1. Skip Mon (409) 2. `cook1` sets start 10:00 3. Skip Tue's check at Tue 09:30 | Step 3 accepted (new cut-off 09:45); no code change |
| CHG-TC-09 | Setting change moves the cut-off | CHG-AC-06 | API | P1 | Set `cutoff.minutesBeforeCooking = 30`; clock Mon 08:35 | Skip Mon | 409 (new cut-off 08:30) |
| CHG-TC-10 | Not-delivered meals not billed | CHG-AC-07, CHG-RL-05, D-05 | Unit | P1 | Meals ending `FAILED`, `UNFULFILLED`, `CANCELLED_BY_OPS` | Read `billable` for each | false for all three |

### 3.2 Rules, decisions and edge cases

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| CHG-TC-11 | Late-cancelled meal not delivered, cook paid | D-11 | API | P2 | After CHG-TC-05 | Read rider run for Mon; settle Mon | Meal not on the run; counts as committed for the cook; cook earning 10000 paise at settlement |
| CHG-TC-12 | Server time decides, not the phone | CHG-RL-02, CHG-EC-01, CHG-SEC-02 | API | P2 | Clock Mon 08:46 | Skip with header/body claiming client time 08:30 | 409 `AFTER_CUTOFF` |
| CHG-TC-13 | Refused change is recorded | CHG-RL-06, design extra | API | P2 | After CHG-TC-03 | `GET /meals/:mon/changes` | Row type `SKIP`, `accepted` 0, reason, `cutoffAt` |
| CHG-TC-14 | Change records cannot be edited | CHG-SEC-04 | Unit | P2 | A `meal_change` row | Run `UPDATE` and `DELETE` on it | Both fail (trigger) |
| CHG-TC-15 | Undo skip before cut-off | Until Q-43 | API | P3 | Tue skipped; clock Tue 08:00 | `POST /meals/:tue/unskip` | Meal `SCHEDULED`, billable again |
| CHG-TC-16 | Undo skip when slot was filled | CHG-EC-03, Until Q-43 | API | P3 | Tue skipped; another subscriber took the freed slot (cook at capacity) | Unskip Tue | 409 `CAPACITY_FULL`; meal stays `SKIPPED` |
| CHG-TC-17 | Resume pause, some days full | CHG-WF-03, CHG-EC-03 | API | P2 | Tue–Fri paused; Thu filled by others | `POST /pauses/:id/resume {fromDate: Wed}` (clock Tue 12:00) | `resumed` = [Wed, Fri]; `full` = [Thu]; Tue stays paused |
| CHG-TC-18 | Pause longer than 20 working days refused | Until Q-09 | API | P3 | — | Pause 21 working days | 400 |
| CHG-TC-19 | Paused meals are credited, end date unchanged | Until Q-09, Q-13 | API | P3 | After CHG-TC-06 | Read subscription and credit balance | End date same; credit +4 × 11000 = 44000 paise (posted by MOD-13) |
| CHG-TC-20 | Address outside range refused | CHG-EC-05, Until Q-10 | API | P3 | — | Change Wed to address C (9 km) | 422; Wed address still A |
| CHG-TC-21 | Undo address change | Until Q-43 | API | P3 | Wed address B; before cut-off | `DELETE /meals/:wed/address` | Wed back to A |
| CHG-TC-22 | Address change after cut-off refused | CHG-RL-03 | API | P2 | Clock Wed 08:45 | Change Wed to B | 409 `AFTER_CUTOFF` |
| CHG-TC-23 | Member skips own meal; owner skips any | CHG-EC-04, Until Q-04 | API | P3 | `grp` | `m1` skips own Mon; `own1` skips `m2` Mon; `m1` skips `m2` Tue | First two accepted; third 403 |
| CHG-TC-24 | Weekend dates ignored in pause | D-16 | Unit | P2 | — | Pause Fri to next Tue | Only Fri, Mon, Tue meals affected |

### 3.3 Security

| ID | Title | Traces | Type | Pri | Steps | Expected |
|---|---|---|---|---|---|---|
| CHG-TC-25 | Others cannot change a meal | CHG-SEC-01 | API | P2 | `sub2` skips `sub1`'s meal | 403 or 404; meal unchanged |
| CHG-TC-26 | One-day address visible only to that day's rider | CHG-SEC-03 | API | P2 | Rider of Wed vs rider of another kitchen read Wed run | Only the assigned rider sees address B |
| CHG-TC-27 | Cook does not see the address | CHG-SEC-03, Until Q-57 | API | P2 | `cook1` reads Wed list | No address on rows |

## 4. Coverage

| AC | Test cases |
|---|---|
| CHG-AC-01 | CHG-TC-01, CHG-TC-02 |
| CHG-AC-02 | CHG-TC-03 |
| CHG-AC-03 | CHG-TC-04, CHG-TC-05 |
| CHG-AC-04 | CHG-TC-06 |
| CHG-AC-05 | CHG-TC-07 |
| CHG-AC-06 | CHG-TC-08, CHG-TC-09 |
| CHG-AC-07 | CHG-TC-10 |

## 5. Not Tested

| Item | Why |
|---|---|
| Posting money for credits | MOD-13 tests; here only `billable` is checked |
| Compensation for late or wrong meals (D-20) | MOD-10 tests |

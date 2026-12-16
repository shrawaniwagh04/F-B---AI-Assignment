# MOD-03 SUB — Discovery & Subscription: Test Cases

| Field | Value |
|---|---|
| Module | MOD-03 · Code `SUB` |
| Sources | [`spec.md`](spec.md) Sections 4, 6, 7, 8, 11 · [`design.md`](design.md) Sections 2, 3, 6, 10 · [`plan.md`](plan.md) Section 5 |
| Test file | `server/src/modules/sub/sub.test.js` |
| Harness | CORE-T-13: fresh database per file, fake clock, HTTP helper, factories, login helper; mock payment gateway (MOD-13 adapter) |
| Status | Draft, written before code |

## 1. Conventions

Same as [`MOD-01 test-cases.md`](../MOD-01-identity-accounts/test-cases.md) Section 1: `SUB-TC-nn`; types `API`, `Unit`, `Web`, `Conc`; P1 = AC, P2 = rule / edge case / security / v0.3 decision, P3 = interim default (**Until Q-xx**). Money in integer paise. Times on the fake clock, IST.

## 2. Test Data

| Name | Setup |
|---|---|
| `sub1` | `SUBSCRIBER`, saved address A |
| `sub2`, `sub3` | Further subscribers (group members, racing buyers) |
| `cookNear` | `ACTIVE`, 3 km from A, price ₹100, capacity 10, menu published, rating 4.5 |
| `cookFar` | `ACTIVE`, 7 km from A |
| `cookOff` | `INACTIVE`, 1 km from A |
| `cookOne` | `ACTIVE`, 2 km from A, capacity 1 |
| Clock | Monday 2027-01-04 10:00 IST unless stated |

## 3. Test Cases

### 3.1 Acceptance criteria

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| SUB-TC-01 | Search returns only active cooks within range | SUB-AC-01, SUB-WF-01, Until Q-01 | API | P1 | Cooks as in Section 2 | `GET /cooks/search?addressId=A` | Contains `cookNear` and `cookOne`; not `cookFar` (7 km) nor `cookOff` (inactive) |
| SUB-TC-02 | Search result fields | SUB-WF-01 step 3 | API | P1 | — | Same search | Each row has name, `mealPricePaise`, rating, spare-capacity flag, diet-match flag |
| SUB-TC-03 | Cook detail shows menu, price and rating | SUB-AC-02, SUB-WF-02, D-09 | API | P1 | — | `GET /cooks/:cookNear` | Weekly menu, `mealPricePaise = 11000`, rating 4.5 |
| SUB-TC-04 | Diet needs copied to every meal | SUB-AC-03, SUB-RL-04, SUB-WF-03 | API | P1 | — | 1. `PUT /me/diet {codes:["PEANUT","JAIN"]}` 2. Subscribe to `cookNear` 3. Pay 4. List meals | Every meal's `diet_snapshot` has PEANUT and JAIN |
| SUB-TC-05 | Subscription active only after payment | SUB-AC-04, SUB-RL-03, SUB-WF-04 steps 4–5 | API | P1 | — | 1. `POST /subscriptions` 2. Read status 3. Signed gateway success callback 4. Read status | 2: `PENDING_PAYMENT`, meals `HELD`. 4: `ACTIVE`, meals `SCHEDULED`, price frozen |
| SUB-TC-06 | Failed payment releases capacity | SUB-AC-04, SUB-WF-04 step 6 | API | P1 | — | Subscribe, then gateway failure callback | Subscription `CANCELLED`; held meals deleted; committed count back to before |
| SUB-TC-07 | Full cook refused | SUB-AC-05, SUB-RL-02, SUB-EC-02, Until Q-39 | API | P1 | `cookOne` already has 1 meal on Wed 2027-01-13 | `sub1` subscribes to `cookOne` for January | 409 listing `2027-01-13`; no subscription and no meals created |
| SUB-TC-08 | Race for the last slot | SUB-AC-06, SUB-EC-01 | Conc | P1 | `cookOne` empty | 10 parallel `POST /subscriptions` to `cookOne` on separate connections | Exactly 1 subscription with meals; 9 get 409; committed count = 1 per day |
| SUB-TC-09 | Group: one lunch per member per day | SUB-AC-07, SUB-WF-05, Until Q-04 | API | P1 | `sub1` owns a subscription to `cookNear`; `sub2`, `sub3` accepted invites | Owner adds both members; pay | 3 meals per working day, same address, all counted in committed |
| SUB-TC-10 | Group member refused when cook would be over capacity | SUB-AC-07, SUB-RL-02 | API | P1 | `cookNear` capacity set so 1 slot left on one day | Owner adds 2 members | 409 listing the day; no member meals created |
| SUB-TC-11 | Lunch only | SUB-AC-08, SUB-RL-01, D-07 | Unit + Web | P1 | — | Inspect request and response schemas for all SUB routes; open subscribe screen | No meal-type field; UI shows "Lunch" only |

### 3.2 Rules, decisions and edge cases

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| SUB-TC-12 | Amount = members × working days × meal price | D-08, D-09, SUB-WF-04 step 2 | Unit | P2 | `cookNear` ₹100 | Quote for 2 members, Feb 2027 (20 working days) | 2 × 20 × 11000 = 440000 paise |
| SUB-TC-13 | Mid-month start pays days left | SUB-EC-05, Until Q-41 | Unit | P3 | — | Quote start 2027-01-18 | 10 working days × 11000 = 110000 paise |
| SUB-TC-14 | Working days are Mon–Fri, holidays included | D-16 | Unit | P2 | — | `workingDays(2027-01-25, 2027-01-29)` (26 Jan is a public holiday) | 5 days |
| SUB-TC-15 | Payment status comes from the gateway, not the app | SUB-EC-04 | API | P2 | Subscribe; app never calls confirm | Deliver signed success callback only | Subscription `ACTIVE` |
| SUB-TC-16 | Unsigned or forged callback ignored | SUB-EC-04, SUB-SEC-04 | API | P2 | Pending subscription | Callback with bad signature | Rejected; status stays `PENDING_PAYMENT` |
| SUB-TC-17 | Hold expires | design extra, `sub.paymentHoldMinutes` | API | P2 | Pending subscription created at T | Move clock to T + 15 min; run job | Meals deleted, subscription `CANCELLED`, capacity released |
| SUB-TC-18 | Credit covers the full amount | Until Q-13 | API | P3 | `sub1` credit ≥ amount | `POST /subscriptions` | `ACTIVE` without a checkout; credit reduced by the amount |
| SUB-TC-19 | Diet mismatch is a warning, tick required | SUB-EC-03, Until Q-05 | API | P3 | `sub1` diet JAIN; `cookNear` not JAIN | Search; then subscribe without tick; then with `acceptDietMismatch: true` | Search row flagged; first subscribe 400; second accepted |
| SUB-TC-20 | Price change applies from next month | D-12 | API | P2 | Active Jan subscription at ₹100; cook changes to ₹120 | Renew for Feb | Jan stays 11000/meal; Feb quoted at 13200/meal |
| SUB-TC-21 | Renew offered from the 25th | Until Q-40 | API | P3 | Active Jan subscription | Read subscription on Jan 24 and Jan 25 | `canRenew` false on 24th, true on 25th; no auto-renew happens on Feb 1 |
| SUB-TC-22 | Ops ends a subscription | Until Q-03 | API | P3 | Active subscription, clock mid-month | `POST /ops/subscriptions/:id/end` | Status `ENDED`; meals before their cut-off become not billable and credited; past meals unchanged |
| SUB-TC-23 | Subscriber cannot cancel mid-month | Until Q-03 | API | P3 | Active subscription | Look for a subscriber cancel route | None; 404 |
| SUB-TC-24 | Address in use cannot be deleted | design Section 6 | API | P2 | Address A on an active subscription | `DELETE /me/addresses/A` | 409 |

### 3.3 Security

| ID | Title | Traces | Type | Pri | Steps | Expected |
|---|---|---|---|---|---|---|
| SUB-TC-25 | Subscriber sees only own subscriptions | SUB-SEC-01 | API | P2 | `sub2` reads `sub1`'s subscription by id | 403 or 404 |
| SUB-TC-26 | Group member sees the group's subscription | SUB-SEC-01 | API | P2 | `sub2` (member) `GET /subscriptions` | Lists `sub1`'s group subscription |
| SUB-TC-27 | Amount from the app ignored | SUB-SEC-04 | API | P2 | `POST /subscriptions` with `amountPaise: 1` | Purchase amount is the server quote |
| SUB-TC-28 | Cook never sees subscriber location | SUB-SEC-03 | API | P2 | `cookNear` reads any of its routes | No subscriber lat/lng or address |
| SUB-TC-29 | Invite links expire and are not guessable | SUB-SEC-05 | API | P2 | Accept an expired invite; accept a random token | 410 or 404 for both; token is ≥ 128-bit random |
| SUB-TC-30 | Diet shown to the cook only for their meals | SUB-SEC-02 | API | P2 | `cookFar` reads meals | No diet of `sub1` (not their meal) |

## 4. Coverage

| AC | Test cases |
|---|---|
| SUB-AC-01 | SUB-TC-01, SUB-TC-02 |
| SUB-AC-02 | SUB-TC-03 |
| SUB-AC-03 | SUB-TC-04 |
| SUB-AC-04 | SUB-TC-05, SUB-TC-06 |
| SUB-AC-05 | SUB-TC-07 |
| SUB-AC-06 | SUB-TC-08 |
| SUB-AC-07 | SUB-TC-09, SUB-TC-10 |
| SUB-AC-08 | SUB-TC-11 |

## 5. Not Tested

| Item | Why |
|---|---|
| Consent for sensitive diet data (Q-52) | Not designed; needs client input |
| Ranking order of results | MOD-06 tests (Q-27) |

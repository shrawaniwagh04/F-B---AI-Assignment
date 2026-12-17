# Session 10 — Per-module test cases

**About:** Wrote a `test-cases.md` for each module: 358 test cases traced to ACs, rules, edge cases and security controls.

| | |
|---|---|
| Date (IST) | 2026-12-16 21:55 → 2026-12-16 22:10 (0h 14m) |
| Session ID | `5499dcf0-3f01-482f-8805-e864ab3e1cf8` |
| Git branch | main |
| User messages | 1 |
| Tool calls | 33 (Bash 19, Write 13, Edit 1) |

<details><summary>Files written or edited (14)</summary>

- `CLAUDE.md`
- `modules/MOD-01-identity-accounts/test-cases.md`
- `modules/MOD-02-cook-profile-menu/test-cases.md`
- `modules/MOD-03-discovery-subscription/test-cases.md`
- `modules/MOD-04-trial-referral/test-cases.md`
- `modules/MOD-05-subscription-changes/test-cases.md`
- `modules/MOD-06-daily-orders-capacity/test-cases.md`
- `modules/MOD-07-cook-unavailability-backup/test-cases.md`
- `modules/MOD-08-delivery-rider/test-cases.md`
- `modules/MOD-09-steel-box-tracking/test-cases.md`
- `modules/MOD-10-service-failures-compensation/test-cases.md`
- `modules/MOD-11-ratings/test-cases.md`
- `modules/MOD-12-ops-alerts/test-cases.md`
- `modules/MOD-13-payments-payouts-reconciliation/test-cases.md`

</details>

> Exported from the Claude Code transcript. Tool results are cut to 25 lines; Claude's hidden reasoning, system reminders and loaded skill instructions are left out.

---

### 👤 User · 21:55

Refering the each module create an test case for each one

**🤖 Claude:**

I'll start by looking at the module folders and what the specs and designs say about tests.

🔧 **Bash** — List module folders and file sizes

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1" && ls -R modules | head -80 && wc -l modules/*/spec.md modules/*/design.md && cat /Users/coditas/.claude/projects/-Users-coditas-Desktop-AI-Assignment/memory/dabba-design-decisions.md
```

<details><summary>Result</summary>

```
DESIGN.md
MOD-01-identity-accounts
MOD-02-cook-profile-menu
MOD-03-discovery-subscription
MOD-04-trial-referral
MOD-05-subscription-changes
MOD-06-daily-orders-capacity
MOD-07-cook-unavailability-backup
MOD-08-delivery-rider
MOD-09-steel-box-tracking
MOD-10-service-failures-compensation
MOD-11-ratings
MOD-12-ops-alerts
MOD-13-payments-payouts-reconciliation
MODULES.md
PLAN.md
TASKS.md

modules/MOD-01-identity-accounts:
design.md
plan.md
spec.md
tasks.md

modules/MOD-02-cook-profile-menu:
… (cut; 126 lines in full)
```

</details>

🔧 **Bash** — Read MOD-01 spec and test mapping

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && cat MOD-01-identity-accounts/spec.md && sed -n '/^## 10/,/^## 11/p' MOD-01-identity-accounts/design.md && grep -n -i "test" PLAN.md | head -30
```

<details><summary>Result</summary>

```
# MOD-01 IAM — Identity & Accounts: Specification

| Field | Value |
|---|---|
| Module | MOD-01 · Code `IAM` |
| Parent | [`../MODULES.md`](../MODULES.md), [`../../requirement.md`](../../requirement.md) v0.2 |
| Apps | A1 Customer, A2 Cook, A3 Rider, A4 Operations |
| Status | Draft |

## 1. Purpose

Give every person who uses Dabba an account with one role, and let each role into its own app only. This module also supplies the identity that MOD-04 uses to allow one free trial per person.

## 2. Scope

| In scope | Out of scope |
|---|---|
| Accounts for the five roles in `requirement.md` Section 3 | Cook onboarding, verification, hygiene checks (Section 8: not discussed) |
| Login and logout | Rider employment model (Section 8) |
| Role-based access to the four apps | Security design (NFRs not discussed, Section 7) |
| Deactivating an account | |

## 3. Traced Requirements

| Ref | What it means for this module |
… (cut; 161 lines in full)
```

</details>

🔧 **Bash** — Read MOD-01 design deltas, API, plan tests, defaults

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && sed -n '/^## 2/,/^## 4/p;/^## 6/,/^## 7/p' MOD-01-identity-accounts/design.md && sed -n '/^## 5/,$p' MOD-01-identity-accounts/plan.md && sed -n '/^## 9/,$p' DESIGN.md | head -80
```

<details><summary>Result</summary>

```
## 2. Spec Deltas (v0.3)

None of D-08 to D-22 changes this module. The spec's open questions are covered by interim defaults (Section 3).

## 3. Interim Defaults

| Q | Default |
|---|---|
| Q-36 | Phone number + 6-digit OTP. OTP valid 5 minutes, single use, 5 wrong tries ends it. Dev: OTP printed to the server log; an SMS sender plugs into `core/notify.js` later |
| Q-37 | `OPS` users create `COOK`, `RIDER`, `OPS` and `FINANCE` accounts and can deactivate any account. First ops user from the seed script |
| Q-38 | One role per account. The same phone number cannot hold two accounts |
| Q-30 | `FINANCE` uses the Ops app (`/ops`), finance screens only |
| Q-07 | Identity keys stored: phone (normalised E.164) and device id (SHA-256 hash). See MOD-04 |
| Q-59 | Ops can end all sessions of a user |
| Q-54 | No browsing without login |

## 4. Data Model
## 6. API

| Method & path | Roles | Body / query | Result |
|---|---|---|---|
| `POST /auth/otp` | public | `{ phone, purpose, app? }` | `{ challengeId }` |
| `POST /auth/signup` | public | `{ challengeId, code, name, deviceId }` | `{ token, user }` |
| `POST /auth/login` | public | `{ challengeId, code, app, deviceId }` | `{ token, user }` |
| `POST /auth/logout` | any | — | 204 |
… (cut; 146 lines in full)
```

</details>

**🤖 Claude:**

I have the format I need. I'll write MOD-01 now, then work through the other modules in order.

🔧 **Write** `modules/MOD-01-identity-accounts/test-cases.md` (90 lines)

🔧 **Bash** — Read MOD-02 spec, design and plan test sections

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && for m in MOD-02*; do sed -n '/^## 4. Workflows/,/^## 9/p;/^## 11/,/^## 12/p' $m/spec.md; sed -n '/^## 2/,/^## 4/p;/^## 6/,/^## 7/p;/^## 10/,/^## 11/p' $m/design.md; sed -n '/^## 5/,/^## 7/p' $m/plan.md; done
```

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-01-identity-accounts/test-cases.md (file state is current in your context — no need to Read it back)
```

</details>

<details><summary>Result</summary>

```
## 4. Workflows

### COOK-WF-01 Maintain profile
1. The cook enters their name and kitchen address.
2. The system stores the kitchen location for "near" search (definition of near: **Q-01**).
3. The system records `joinedAt`, used by MOD-06 to give new cooks a chance (FR-62).

### COOK-WF-02 Publish weekly menu
1. The cook enters the menu for each working day of the coming week (**working days: Q-34**).
2. The format of the menu (one dish per day for all, or choices) is **TBD Q-14**.
3. The cook publishes. The menu becomes visible to subscribers and prospects in the Customer app (FR-04).
4. The deadline for publishing next week's menu, and whether it can change mid-week, are **TBD Q-14**.

### COOK-WF-03 Declare capacity
1. The cook enters the number of meals they can make (**per day or per week: Q-15**).
2. Validation: a whole number, 0 or more.
3. If the new value is **lower** than the meals already committed for any future day, the system does not silently drop meals. What happens is **TBD Q-15**; until decided, the system refuses the reduction and shows how many meals are already committed.
4. The saved value is the hard limit used by MOD-06 and MOD-07 (BR-03).

### COOK-WF-04 Set or change price
1. The cook enters their price (**price basis, per meal or per month: Q-02**).
2. The system saves a new `PriceVersion` with an effective date. Old versions are kept.
3. Which subscribers the new price applies to (next month only, or immediately) is **TBD Q-16b** (conflict C-4).
4. The Customer app shows the price the subscriber will pay. Whether 10% commission is inside that price or added on top is **TBD Q-16a**.

… (cut; 183 lines in full)
```

</details>

🔧 **Write** `modules/MOD-02-cook-profile-menu/test-cases.md` (85 lines)

🔧 **Bash** — Read MOD-03 spec, design and plan test sections

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && for m in MOD-03*; do sed -n '/^## 4. Workflows/,/^## 9/p;/^## 11/,/^## 12/p' $m/spec.md; sed -n '/^## 2/,/^## 4/p;/^## 6/,/^## 7/p;/^## 10/,/^## 11/p' $m/design.md; sed -n '/^## 5/,/^## 7/p' $m/plan.md; done
```

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-02-cook-profile-menu/test-cases.md (file state is current in your context — no need to Read it back)
```

</details>

<details><summary>Result</summary>

```
## 4. Workflows

### SUB-WF-01 Find nearby cooks
1. The subscriber gives a location (current location or a saved address).
2. The system lists `ACTIVE` cooks within the "near" rule (**Q-01**).
3. Each result shows: name, price (MOD-02), rating (MOD-11), whether the cook can take more subscribers (spare capacity from MOD-06), and whether the cook can meet the subscriber's dietary needs (**Q-05**).
4. The order of results is part of allocation (FR-61, FR-62, **Q-27**). MOD-06 provides the ranking.

### SUB-WF-02 View cook detail
Shows the cook's profile, current weekly menu (FR-04), price and rating.

### SUB-WF-03 Record dietary needs
1. The subscriber records needs: allergies and Jain at minimum (FR-05).
2. Fixed list or free text is **TBD Q-05**.
3. Dietary needs are copied onto each daily meal (MOD-06), so a backup cook (MOD-07) can see them (FR-32).

### SUB-WF-04 Subscribe and pay in advance
1. The subscriber picks a cook and a start date.
2. The system works out the working days in the period (**"month" definition: Q-41; working days: Q-34**) and the amount (**price basis: Q-02**).
3. The system checks the cook has room for one more lunch on every working day in the period (SUB-RL-02). If not, the subscription is refused. Whether a waitlist is offered is **Q-39**.
4. The subscriber pays in advance through MOD-13. The subscription is `PENDING_PAYMENT` until payment succeeds.
5. On success the status becomes `ACTIVE`, the price is frozen on the subscription (see Q-16b), and MOD-06 creates the daily meals.
6. If payment fails, the reserved capacity is released.

### SUB-WF-05 Group subscription
… (cut; 197 lines in full)
```

</details>

🔧 **Write** `modules/MOD-03-discovery-subscription/test-cases.md` (92 lines)

🔧 **Bash** — Read MOD-04 spec, design and plan test sections

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && for m in MOD-04*; do sed -n '/^## 4. Workflows/,/^## 9/p;/^## 11/,/^## 12/p' $m/spec.md; sed -n '/^## 2/,/^## 4/p;/^## 6/,/^## 7/p;/^## 10/,/^## 11/p' $m/design.md; sed -n '/^## 5/,/^## 7/p' $m/plan.md; done
```

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-03-discovery-subscription/test-cases.md (file state is current in your context — no need to Read it back)
```

</details>

<details><summary>Result</summary>

```
## 4. Workflows

### PRM-WF-01 Start a free trial
1. A signed-in subscriber picks a cook and asks for a trial.
2. The system checks eligibility (PRM-RL-01). If the person has had a trial before, the request is refused with a clear message.
3. The trial length (days or meals) and whether payment details are needed upfront are **TBD Q-06**.
4. The trial uses the same daily meal flow as a paid subscription (MOD-06), so it counts against the cook's capacity (BR-03).
5. The system records a `TrialRecord` against the person's identity keys, at the moment the trial is granted (not when it ends).

### PRM-WF-02 Trial ends
1. On the last trial day the trial ends.
2. What follows (offer to subscribe, or auto-convert if payment details were taken) is **TBD Q-06**.

### PRM-WF-03 Referral
1. Each subscriber has a referral code or link.
2. A friend signs up using it. The system records a `Referral` with status `PENDING`.
3. When the qualifying event happens (**signup or first paid month: Q-08**), the reward is granted.
4. The reward (credit, free meals), who gets it (referrer, friend, or both) are **TBD Q-08**. The reward is posted in MOD-13.
5. Guarding against self-referral is **Q-42**.

## 5. Data

### TrialRecord
| Field | Notes |
|---|---|
… (cut; 144 lines in full)
```

</details>

🔧 **Write** `modules/MOD-04-trial-referral/test-cases.md` (83 lines)

🔧 **Bash** — Read MOD-05 spec, design and plan test sections

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && for m in MOD-05*; do sed -n '/^## 4. Workflows/,/^## 9/p;/^## 11/,/^## 12/p' $m/spec.md; sed -n '/^## 2/,/^## 4/p;/^## 6/,/^## 7/p;/^## 10/,/^## 11/p' $m/design.md; sed -n '/^## 5/,/^## 7/p' $m/plan.md; done
```

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-04-trial-referral/test-cases.md (file state is current in your context — no need to Read it back)
```

</details>

<details><summary>Result</summary>

```
## 11. Open Questions

| ID | Question |
|---|---|
| Q-04 | Per-member skips in a group |
| Q-09 | Pause length; extends end date or credit |
| Q-10 | Address change limits and charges |
| **Q-11a** (P1) | 15 minutes before what? Same for every change type? |
| Q-12a | Late-cancelled meal: still cooked or delivered? Cook paid in full? |
| Q-13 | Refund or credit for meals not received |
| **Q-43** (new) | Can a subscriber undo a skip, pause or address change before the cut-off? |

## 12. Dependencies
## 2. Spec Deltas (v0.3)

| Spec item | v0.3 decision | Design |
|---|---|---|
| Section 4, CHG-RL-01 (Q-11a, P1) | D-10: 15 minutes **before the cook starts cooking**; D-02: same 15 minutes for skip, pause and address change | `cutoffAt = date + cook.cooking_start_time − 15 min`, one cut-off for all change types. 15 is `cutoff.minutesBeforeCooking`; the start time is per cook (Q-11b default). CHG-AC-06 is met by both being data, not code |
| CHG-WF-05 step 4 (Q-12a) | D-11: late-cancelled meal **not delivered**; **cook paid in full** | `CANCELLED_LATE` is removed from the rider's run; it counts as committed for the cook and is billable; cook earns their full price |
| Section 6 "Late or wrong but delivered" (Q-24) | D-20: full refund of that meal | Billable, then compensated in full by MOD-10/13 |
| Spec "the cut-off instant" (part of Q-11a) | Not stated | A request received **at or after** `cutoffAt` is late |

## 3. Interim Defaults

| Q | Default |
… (cut; 88 lines in full)
```

</details>

🔧 **Bash** — Read MOD-05 spec body

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && grep -n "^## " MOD-05*/spec.md && sed -n '/^## 4/,/^## 11/p;/^## 13/,/^## 14/p' MOD-05*/spec.md
```

<details><summary>Result</summary>

```
10:## 1. Purpose
14:## 2. Scope
25:## 3. Traced Requirements
37:## 4. The Cut-off
45:## 5. Workflows
75:## 6. Billing Outcome per Meal
90:## 7. Data
103:## 8. Business Rules
114:## 9. Edge Cases
124:## 10. Acceptance Criteria
136:## 11. Open Questions
148:## 12. Dependencies
152:## 13. Security
163:## 14. Analyst Proposals (need confirmation)
## 4. The Cut-off

**CHG-RL-01:** Each meal has a cut-off time = **(reference time) − 15 minutes** (D-02).

The reference time is **not decided (Q-11a, P1)**. The options in the question are: cook's shopping or cooking start, rider pickup, or delivery time. Whether the same cut-off applies to skip, pause and address change is also Q-11a.

The design must keep the reference time as a setting, so the answer to Q-11a does not change code. Whether the cut-off instant itself counts as "before" or "after" is part of Q-11a.

## 5. Workflows

### CHG-WF-01 Skip a day
… (cut; 126 lines in full)
```

</details>

🔧 **Write** `modules/MOD-05-subscription-changes/test-cases.md` (87 lines)

🔧 **Bash** — Read MOD-06 spec, design and plan test sections

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && m=$(ls -d MOD-06*); grep -n "^## " $m/spec.md; awk '/^## [0-9]+\. (Workflows|Business Rules|Edge Cases|Acceptance Criteria|Security|Capacity|Ranking|Meal)/{p=1} /^## [0-9]+\. (Data|Open Questions|Dependencies|Analyst)/{p=0} p' $m/spec.md; sed -n '/^## 2/,/^## 4/p;/^## 6/,/^## 7/p;/^## 10/,/^## 11/p' $m/design.md; sed -n '/^## 5/,/^## 7/p' $m/plan.md
```

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-05-subscription-changes/test-cases.md (file state is current in your context — no need to Read it back)
```

</details>

<details><summary>Result</summary>

```
10:## 1. Purpose
16:## 2. Scope
26:## 3. Traced Requirements
38:## 4. Meal Status
61:## 5. Workflows
89:## 6. Data
107:## 7. Business Rules
116:## 8. Edge Cases
126:## 9. Acceptance Criteria
137:## 10. Open Questions
148:## 11. Dependencies
152:## 12. Security
162:## 13. Analyst Proposals (need confirmation)
## 4. Meal Status

| Status | Meaning | Set by |
|---|---|---|
| `SCHEDULED` | Expected lunch, changeable | ORD |
| `SKIPPED` | Skipped before cut-off | CHG |
| `PAUSED` | Paused before cut-off | CHG |
| `LOCKED` | Cut-off passed; on the cook's final list | ORD |
| `CANCELLED_LATE` | Cancelled after cut-off; billable | CHG |
| `READY` | Cook handed it to the rider (time recorded) | ORD / DLV |
| `OUT_FOR_DELIVERY` | Rider picked up | DLV |
| `DELIVERED` | Delivered (to person or reception) | DLV |
… (cut; 175 lines in full)
```

</details>

**🤖 Claude:**

Five of the 13 modules are done (MOD-01 to MOD-05). I'm writing MOD-06 next, then the remaining seven.

🔧 **Write** `modules/MOD-06-daily-orders-capacity/test-cases.md` (88 lines)

🔧 **Bash** — Read MOD-07 spec, design and plan test sections

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && m=$(ls -d MOD-07*); awk '/^## [0-9]+\. (Workflows|Business Rules|Edge Cases|Acceptance Criteria|Security)/{p=1} /^## [0-9]+\. (Data|Open Questions|Dependencies|Analyst)/{p=0} p' $m/spec.md; sed -n '/^## 2/,/^## 4/p;/^## 6/,/^## 7/p;/^## 10/,/^## 11/p' $m/design.md; sed -n '/^## 5/,/^## 7/p' $m/plan.md
```

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-06-daily-orders-capacity/test-cases.md (file state is current in your context — no need to Read it back)
```

</details>

<details><summary>Result</summary>

```
## 4. Workflows

### BKP-WF-01 Cook reports unavailability
1. In the Cook app, the cook picks one or more dates and a reason (sick, gas empty, festival, other).
2. Minimum notice is **TBD Q-18**. The app accepts reports for today as well, because a cook may fall sick in the morning.
3. The system records an `Unavailability` and starts BKP-WF-02 straight away for each affected date.

### BKP-WF-02 Automatic backup
For each affected meal on that date (statuses `SCHEDULED` or `LOCKED`):
1. Build the candidate list from MOD-06's ranking: active cooks, not unavailable that day.
2. Keep only cooks that can meet the meal's dietary needs (FR-32, **Q-05**).
3. Keep only cooks with spare capacity that day (FR-31, ORD-RL-01).
4. Further ordering (distance, rating, menu similarity) is **TBD Q-19a**.
5. Assign the meal to the first candidate in one atomic step with the capacity check. Set `cookId` to the backup cook and keep `originalCookId`.
6. If no candidate is left, mark the meal `UNFULFILLED` (BKP-WF-03).

### BKP-WF-03 No backup available
1. The meal becomes `UNFULFILLED` and **not billable** (FR-15, D-05).
2. An alert is raised to ops (MOD-12). "No backup found" is one of the example alerts in Q-28.
3. What the customer gets beyond not being charged (credit, extra compensation, ops arranging food by hand) is **TBD Q-19b (P1)**.
4. If ops finds food by hand, they can assign the meal to a cook, but **still only within capacity** (ORD-RL-01).

### BKP-WF-04 Subscriber is told
The subscriber sees in the Customer app that their lunch that day comes from a different cook, or that no lunch is available. The channel (push, SMS, WhatsApp) was not discussed (Section 8). Whether the subscriber can refuse a backup cook is **Q-45**.

… (cut; 141 lines in full)
```

</details>

🔧 **Write** `modules/MOD-07-cook-unavailability-backup/test-cases.md` (90 lines)

🔧 **Bash** — Read MOD-08 spec, design and plan test sections

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && m=$(ls -d MOD-08*); awk '/^## [0-9]+\. (Workflows|Business Rules|Edge Cases|Acceptance Criteria|Security)/{p=1} /^## [0-9]+\. (Data|Open Questions|Dependencies|Analyst)/{p=0} p' $m/spec.md; sed -n '/^## 2/,/^## 4/p;/^## 6/,/^## 7/p;/^## 10/,/^## 11/p' $m/design.md; sed -n '/^## 5/,/^## 7/p' $m/plan.md
```

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-07-cook-unavailability-backup/test-cases.md (file state is current in your context — no need to Read it back)
```

</details>

<details><summary>Result</summary>

```
## 4. Workflows

### DLV-WF-01 Get the day's run
1. Each rider is given a list of pickups (kitchens) and drops (addresses) for the day. How riders are assigned (ops by hand or automatic) is **TBD Q-20**.
2. The app downloads the whole list, with addresses and drop instructions, while it has network, so the run works offline afterwards.
3. The delivery deadline ("before lunch" = by what time) is **TBD Q-20**.

### DLV-WF-02 Pickup at kitchen
1. At each kitchen the rider marks the meals picked up.
2. The app records the pickup time on the phone straight away. Meals become `OUT_FOR_DELIVERY` (MOD-06).
3. If the food is not ready when the rider arrives, the rider can mark "waiting at kitchen", with the time. This is evidence for MOD-10 ("kitchen gave late" vs "rider came late", `[03:49]`).

### DLV-WF-03 Deliver
1. At the address the rider marks the meal delivered: to the person, or to reception (FR-42).
2. The proof captured (photo, receptionist name, OTP) is **TBD Q-22 / Q-23**.
3. For a reception drop, the subscriber is told the lunch is at reception (channel not discussed, Section 8).
4. The meal becomes `DELIVERED` with the delivery time.

### DLV-WF-04 Failed delivery
1. The rider marks the meal not delivered, with a reason (address closed, reception refused, subscriber unreachable, other).
2. The meal becomes `FAILED`. It is not billable (FR-15), and MOD-10 opens an incident.

### DLV-WF-05 Offline recording and sync
1. Every rider action (pickup, waiting, delivered, failed, box collected) is saved **on the phone first**, then sent to the server.
2. The app never blocks the rider while waiting for the network. The screen returns at once.
… (cut; 160 lines in full)
```

</details>

🔧 **Write** `modules/MOD-08-delivery-rider/test-cases.md` (88 lines)

🔧 **Bash** — Read MOD-09 spec, design and plan test sections

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && m=$(ls -d MOD-09*); awk '/^## [0-9]+\. (Workflows|Business Rules|Edge Cases|Acceptance Criteria|Security)/{p=1} /^## [0-9]+\. (Data|Open Questions|Dependencies|Analyst)/{p=0} p' $m/spec.md; sed -n '/^## 2/,/^## 4/p;/^## 6/,/^## 7/p;/^## 10/,/^## 11/p' $m/design.md; sed -n '/^## 5/,/^## 7/p' $m/plan.md
```

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-08-delivery-rider/test-cases.md (file state is current in your context — no need to Read it back)
```

</details>

<details><summary>Result</summary>

```
## 5. Workflows

### BOX-WF-01 Box goes out
1. At kitchen pickup (DLV-WF-02), the boxes for those meals move from kitchen to rider.
2. At delivery (DLV-WF-03), each box moves from rider to subscriber (or to reception for that subscriber).

### BOX-WF-02 Empty box collected
1. When the rider next visits the subscriber, they collect empty boxes (when: **Q-21**, for example with the next day's delivery).
2. The rider records how many (or which) boxes were collected. Boxes move subscriber → rider.
3. Recorded offline first, like any rider action (MOD-08).

### BOX-WF-03 Box returned to kitchen
1. The rider drops empty boxes at a kitchen. Boxes move rider → kitchen.
2. Whether boxes belong to Dabba (any kitchen) or to each cook (must go back to that cook) is **Q-47**.

### BOX-WF-04 Outstanding boxes
1. Ops sees, for each subscriber, rider and kitchen, how many boxes they hold and for how long.
2. A box held by a subscriber beyond a limit becomes "overdue". The limit, and what happens after it (deposit, charge), are **Q-21**.
3. Overdue boxes can raise an ops alert ("box not returned" is an example in Q-28).

### BOX-WF-05 Mark lost
Ops marks a box (or count) as lost, with a reason. Any charge to a subscriber is **Q-21** and would be posted in MOD-13.

## 7. Business Rules

… (cut; 118 lines in full)
```

</details>

🔧 **Write** `modules/MOD-09-steel-box-tracking/test-cases.md` (81 lines)

🔧 **Bash** — Read MOD-10 spec, design and plan test sections

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && m=$(ls -d MOD-10*); awk '/^## [0-9]+\. (Workflows|Business Rules|Edge Cases|Acceptance Criteria|Security|Fault)/{p=1} /^## [0-9]+\. (Data|Open Questions|Dependencies|Analyst)/{p=0} p' $m/spec.md; sed -n '/^## 2/,/^## 4/p;/^### 5.2/,/^### 5.3/p;/^## 6/,/^## 7/p;/^## 10/,/^## 11/p' $m/design.md; sed -n '/^## 5/,/^## 7/p' $m/plan.md
```

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-09-steel-box-tracking/test-cases.md (file state is current in your context — no need to Read it back)
```

</details>

<details><summary>Result</summary>

```
## 5. Workflows

### CMP-WF-01 Open an incident
An incident opens in one of two ways:
1. **System:** a meal is `FAILED` (MOD-08), or `DELIVERED` after the window (**Q-20**, **Q-24**). The system opens it without waiting for the customer (supports FR-70).
2. **Customer:** the subscriber reports late, wrong or missing in the Customer app, with an optional photo. How long after delivery a report is accepted is **Q-49**.

One meal has at most one open incident.

### CMP-WF-02 Build the evidence timeline
For the meal the system shows, in order:

| Evidence | Source |
|---|---|
| Cut-off and lock time | MOD-05, MOD-06 |
| Cook marked ready | ORD-WF-05 (`readyAt`) |
| Rider arrived / waiting at kitchen | DLV-WF-02 |
| Rider picked up | DLV-WF-02 (`pickedUpAt`) |
| Delivered / failed, with proof | DLV-WF-03, DLV-WF-04 |
| Phone time and server time for each rider action | MOD-08 |
| Customer's report and photo | CMP-WF-01 |

### CMP-WF-03 Decide fault
1. Fault is one of `COOK`, `RIDER`, `OTHER` (for example, platform, customer not present, cook unavailable with no backup).
2. Whether the system suggests fault from the timestamps, ops decides, or both is **TBD Q-25 (P1)**. Until decided, ops decides, and the system shows the timeline (CMP-WF-02).
… (cut; 173 lines in full)
```

</details>

🔧 **Bash** — Read MOD-10 fault rules

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && sed -n '/^### 5.3/,/^### 5.5/p' MOD-10*/design.md
```

<details><summary>Result</summary>

````
### 5.3 Automatic fault rules (CMP-WF-03, D-21)
Run when the incident opens and again whenever the meal changes, until decided. Times are **device times** (Q-25 default); an action with `FUTURE` or `LARGE_SKEW` flags uses its server time instead and the rule result is sent to `NEEDS_REVIEW`.

**LATE** (meal delivered, `minutesLate > 0`):
```
arrival   = rider_arrived_at ?? picked_up_at
ready     = ready_at ?? picked_up_at                  // not marking ready = ready at pickup
readyBy   = date + dlv.readyByTime (11:45)
kitchenWaitMin = max(0, ready − max(arrival, readyBy))   // rider kept waiting after food was due
if kitchenWaitMin ≥ minutesLate  → COOK   rule LATE_KITCHEN_WAIT   // on time if food had been ready
else                             → RIDER  rule LATE_RIDER
```
Example: ready-by 11:45, rider arrived 11:40, cook ready 12:10 → wait 25 min; delivered 12:55 → 10 min late → **COOK**. If the rider arrived at 12:20 instead, wait is 0 → **RIDER**.

**WRONG:** `WRONG_DISH`, `DIET_VIOLATION` → **COOK**; `SPILLED_DAMAGED` → **RIDER**.

**MISSING:**

| Situation | Fault | Rule |
|---|---|---|
| `FAILED`, reason `FOOD_NOT_READY` | COOK | `MISSING_KITCHEN` |
| `FAILED`, reason `DAMAGED_IN_TRANSIT` or `OTHER` | RIDER | `MISSING_RIDER` |
| `FAILED`, reason `ADDRESS_CLOSED`, `RECEPTION_REFUSED`, `SUBSCRIBER_UNREACHABLE` | OTHER | `MISSING_AT_ADDRESS` |
| `DELIVERED` but customer says not received | — | `NEEDS_REVIEW` (ops) |
| Meal still `OUT_FOR_DELIVERY` (rider unsynced) | wait | Re-run on sync; at 17:00 job `incidentStale` moves it to `NEEDS_REVIEW` (CMP-EC-02) |
… (cut; 42 lines in full)
````

</details>

🔧 **Write** `modules/MOD-10-service-failures-compensation/test-cases.md` (102 lines)

🔧 **Bash** — Read MOD-11 spec, design and plan test sections

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && m=$(ls -d MOD-11*); awk '/^## [0-9]+\. (Workflows|Business Rules|Edge Cases|Acceptance Criteria|Security)/{p=1} /^## [0-9]+\. (Data|Open Questions|Dependencies|Analyst)/{p=0} p' $m/spec.md; sed -n '/^## 2/,/^## 4/p;/^## 6/,/^## 7/p;/^## 10/,/^## 11/p' $m/design.md; sed -n '/^## 5/,/^## 7/p' $m/plan.md
```

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-10-service-failures-compensation/test-cases.md (file state is current in your context — no need to Read it back)
```

</details>

<details><summary>Result</summary>

```
## 4. Workflows

### RAT-WF-01 Rate a cook
1. After a lunch is delivered, the subscriber can rate the cook who made it (the current `cookId` on the meal, which may be a backup cook).
2. The scale, and whether rating is per meal or per week, are **TBD Q-26**.
3. An optional comment can be added.
4. Who may rate (only people who received meals from that cook; each group member or only the payer) is **Q-50**.

### RAT-WF-02 Calculate the cook's rating
1. The system keeps each cook's average rating and the number of ratings.
2. A cook with no ratings shows "New" instead of a number, so they are not shown as badly rated (supports FR-62).
3. MOD-06 reads the average and count for ranking.

### RAT-WF-03 View ratings
- Customer app: average and count on each cook in search and on the cook's page.
- Cook app: the cook sees their own average and comments.
- Ops app: all ratings, to spot problems.

## 6. Business Rules

| ID | Rule | Ref |
|---|---|---|
| RAT-RL-01 | A rating is for the cook who actually made that meal. | FR-60 |
| RAT-RL-02 | A subscriber gives at most one rating per meal (or per week, Q-26), and may change it. | Derived |
| RAT-RL-03 | A cook with no ratings is shown as "New", not as zero. | FR-62 |
… (cut; 111 lines in full)
```

</details>

**🤖 Claude:**

MOD-01 to MOD-10 are done. I'm writing MOD-11 (ratings) now, then MOD-12 and MOD-13.

🔧 **Write** `modules/MOD-11-ratings/test-cases.md` (80 lines)

🔧 **Bash** — Read MOD-12 spec, design and plan test sections

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && m=$(ls -d MOD-12*); grep -n "^## " $m/spec.md; awk '/^## [0-9]+\. (Workflows|Business Rules|Edge Cases|Acceptance Criteria|Security|Alert)/{p=1} /^## [0-9]+\. (Data|Open Questions|Dependencies|Analyst)/{p=0} p' $m/spec.md; sed -n '/^## 2/,/^## 4/p;/^## 6/,/^## 7/p;/^## 10/,/^## 11/p' $m/design.md; grep -n -A30 "alert_rule" $m/design.md | grep "^[0-9]*-|" | head -30; sed -n '/^## 5/,/^## 7/p' $m/plan.md
```

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-11-ratings/test-cases.md (file state is current in your context — no need to Read it back)
```

</details>

<details><summary>Result</summary>

```
10:## 1. Purpose
14:## 2. Scope
23:## 3. Traced Requirements
32:## 4. Alert Sources
50:## 5. Workflows
72:## 6. Data
93:## 7. Business Rules
101:## 8. Edge Cases
109:## 9. Acceptance Criteria
119:## 10. Open Questions
128:## 11. Dependencies
132:## 12. Security
143:## 13. Analyst Proposals (need confirmation)
## 4. Alert Sources

Which events must alert ops is **TBD Q-28**. The examples in Q-28, and where each comes from:

| Candidate alert | Source module | Event |
|---|---|---|
| Cook drop-out | MOD-07 | Unavailability reported |
| No backup found | MOD-07 | Meal `UNFULFILLED` |
| Rider not checked in | MOD-08 | Rider has not started their run by a set time |
| Delivery late | MOD-08 | Meal not delivered when the window ends (Q-20) |
| Riders with unsynced actions | MOD-08 | Actions stuck in `SAVED_ON_PHONE` / `SYNC_FAILED` too long |
| Box not returned | MOD-09 | Box overdue |
… (cut; 183 lines in full)
```

</details>

🔧 **Write** `modules/MOD-12-ops-alerts/test-cases.md` (86 lines)

🔧 **Bash** — Read MOD-13 spec, design and plan test sections

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && m=$(ls -d MOD-13*); grep -n "^## " $m/spec.md; awk '/^## [0-9]+\. (Workflows|Business Rules|Edge Cases|Acceptance Criteria|Security|Money|Reconcil)/{p=1} /^## [0-9]+\. (Data|Open Questions|Dependencies|Analyst)/{p=0} p' $m/spec.md; sed -n '/^## 2/,/^## 4/p;/^## 6/,/^## 7/p;/^## 10/,/^## 11/p' $m/design.md; sed -n '/^## 5/,/^## 7/p' $m/plan.md
```

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-12-ops-alerts/test-cases.md (file state is current in your context — no need to Read it back)
```

</details>

<details><summary>Result</summary>

```
10:## 1. Purpose
14:## 2. Scope
26:## 3. Traced Requirements
40:## 4. Money Flows
55:## 5. Workflows
95:## 6. Data
123:## 7. Business Rules
135:## 8. Edge Cases
145:## 9. Acceptance Criteria
157:## 10. Open Questions
176:## 11. Dependencies
180:## 12. Security
195:## 13. Analyst Proposals (need confirmation)
## 4. Money Flows

| Flow | Trigger | Direction |
|---|---|---|
| Advance payment | Subscription purchase (SUB-WF-04) | Subscriber → Dabba |
| Meal charge | Meal is billable (MOD-05 Section 6) | Subscriber's advance → earned |
| Cook earning | Billable meal | Dabba owes cook |
| Commission | Billable meal, 10% (D-04) | Dabba keeps |
| Credit or refund | Meal not billable (skipped, paused, failed, unfulfilled) | Dabba → subscriber (**Q-13**) |
| Compensation | Incident (MOD-10) | Dabba → subscriber (**Q-24**) |
| Fault deduction | Cook at fault (MOD-10) | Cook's payout reduced |
| Referral reward | MOD-04 | Dabba → subscriber (**Q-08**) |
… (cut; 202 lines in full)
```

</details>

🔧 **Bash** — Find reconciliation check definitions

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && grep -n "R-[0-8]" MOD-13*/design.md | head -30
```

<details><summary>Result</summary>

```
13:Every money movement is a **balanced double-entry transaction** in an append-only ledger, linked to its source (payment, meal, incident, referral, payout). Advance payments come in through a gateway adapter (a mock gateway until one is chosen). A daily job settles each meal's final outcome. A weekly job builds cook payouts from what each cook is owed, and finance marks them paid. A month-end report runs checks R-0 to R-8. They must all balance exactly.
156:- Meals not final by 18:00 (rider unsynced) stay unsettled and appear in R-8 until they are.
176:| R-0 | Every `ledger_txn` has lines summing to 0 |
177:| R-1 | Opening `SUB_ADVANCE` + advances in month = meal charges + non-billable credits + closing `SUB_ADVANCE` (unused advance) |
178:| R-2 | Meal charges (M) = cook earnings on billed meals (B) + commission (K) − backup difference (B − P) |
179:| R-3 | Opening owed to cooks + all cook earnings − fault deductions = payouts paid + closing owed to cooks |
180:| R-4 | Compensation + referral rewards + trial cost + failed-meal pay + backup difference − fault recovered = Dabba net cost line, and each cost line links to its source |
181:| R-5 | Every txn's `source_type/source_id` exists (no orphans) |
182:| R-6 | Opening credit + credits issued − credits used − refunds = closing `SUB_CREDIT` |
183:| R-7 | `CASH` movement = successful payments − refunds − payouts (matched against gateway records) |
184:| R-8 | Every meal of the month with a final status has exactly one settlement txn; unsettled meals are listed |
186:A failing check lists the transactions behind it. R-6 to R-8 are design additions to the spec's R-1 to R-5.
206:| `GET /fin/reconciliation` | FINANCE | `month` | checks R-0 to R-8; CSV |
230:| FIN-S06 | Ops (finance) | Month end | R-0 to R-8 with pass/fail and drill-down |
254:| FIN-AC-06 | Seeded month: deliveries, skips, late cancel, backup at ₹120, cook-fault late incident, failed meal (rider fault), trial, referral, payout, refund → R-0 to R-8 all pass to the paisa |
```

</details>

🔧 **Write** `modules/MOD-13-payments-payouts-reconciliation/test-cases.md` (103 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-13-payments-payouts-reconciliation/test-cases.md (file state is current in your context — no need to Read it back)
```

</details>

**🤖 Claude:**

All 13 files are written. I'll count the cases and check that every AC is covered.

🔧 **Bash** — Count test cases and AC coverage per module

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && for d in MOD-*/; do f=$d/test-cases.md; code=$(grep -o '^| [A-Z]*-TC-01' $f | head -1 | sed 's/| //;s/-TC-01//'); tc=$(grep -c "^| $code-TC-[0-9]* |" $f); ac_spec=$(grep -o "^| $code-AC-[0-9]*" $d/spec.md | sort -u | wc -l); ac_cov=$(sed -n '/^## 4. Coverage/,/^## 5/p' $f | grep -c "^| $code-AC"); echo "$d $code cases=$tc specAC=$ac_spec coveredAC=$ac_cov"; done
```

<details><summary>Result</summary>

```
MOD-01-identity-accounts/ IAM cases=23 specAC=       5 coveredAC=5
MOD-02-cook-profile-menu/ COOK cases=27 specAC=       5 coveredAC=5
MOD-03-discovery-subscription/ SUB cases=30 specAC=       8 coveredAC=8
MOD-04-trial-referral/ PRM cases=23 specAC=       5 coveredAC=5
MOD-05-subscription-changes/ CHG cases=27 specAC=       7 coveredAC=7
MOD-06-daily-orders-capacity/ ORD cases=27 specAC=       6 coveredAC=6
MOD-07-cook-unavailability-backup/ BKP cases=29 specAC=       6 coveredAC=6
MOD-08-delivery-rider/ DLV cases=27 specAC=       7 coveredAC=7
MOD-09-steel-box-tracking/ BOX cases=23 specAC=       4 coveredAC=4
MOD-10-service-failures-compensation/ CMP cases=35 specAC=       6 coveredAC=6
MOD-11-ratings/ RAT cases=22 specAC=       5 coveredAC=5
MOD-12-ops-alerts/ OPS cases=26 specAC=       5 coveredAC=5
MOD-13-payments-payouts-reconciliation/ FIN cases=39 specAC=       7 coveredAC=7
```

</details>

**🤖 Claude:**

All 76 acceptance criteria are covered. I'll add the new file to the document list in CLAUDE.md so later sessions know where test cases live.

🔧 **Edit** `CLAUDE.md`

<details><summary>Result</summary>

```
The file /Users/coditas/Desktop/AI Assignment/Assignment 1/CLAUDE.md has been updated successfully.

You may not have seen this part of the file. Its first lines and the lines around your edit:
1	# CLAUDE.md
2	
3	This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.
...
13	1. [requirement.md](requirement.md): the source of truth (Draft **v0.3**). Holds `FR-xx`, `BR-xx` and `NFR-xx` requirements traced to transcript timestamps like `[02:04]`, open questions `Q-xx` (Secti… [+84 chars]
14	2. [modules/MODULES.md](modules/MODULES.md): splits the product into 13 modules (MOD-01 IAM … MOD-13 FIN). Gives dependencies, requirement coverage, spec conventions, new questions Q-36–Q-61 and the s… [+37 chars]
15	3. [modules/DESIGN.md](modules/DESIGN.md): shared design for every module: architecture, time and calendar rules, data, API, settings, events and jobs, security essentials, and the **Interim Defaults … [+62 chars]
16	4. `modules/MOD-nn-<name>/spec.md`, `design.md`, `plan.md` and `tasks.md` (all 13 written). `tasks.md` is the tick-box checklist made from `plan.md` (same task IDs); change the plan first, then the li… [+202 chars]
17	5. [modules/PLAN.md](modules/PLAN.md) and [modules/TASKS.md](modules/TASKS.md) (progress tracker and core checklist): shared build plan: core foundation tasks `CORE-T-01`–`CORE-T-15`, build slots (inc… [+102 chars]
18	
19	## Rules for editing these documents
```

</details>

**🤖 Claude:**

I've written a `test-cases.md` for each of the 13 modules, 358 test cases in total. They're documents, not runnable tests, because the folder has no code yet. Each case is written so it can be turned into a test in that module's `<code>.test.js` once the code is built.

**How each file is built**
- Every case has an ID (`IAM-TC-01` and so on) and names what it checks: an acceptance criterion, rule, edge case, security control, v0.3 decision or interim default.
- Columns: type (API, Unit, Web or Conc), priority, preconditions, steps and expected result.
- Priority: P1 checks an acceptance criterion, P2 a rule, edge case, security control or decision, and P3 an interim default marked **Until Q-xx**. The P3 cases change if the client answers that question differently. No case adds a requirement.
- Each file ends with a table mapping every acceptance criterion to its test cases, and a "Not tested" list with reasons (for example, encryption at rest and the audit log are out of scope).

| Module | Cases | Module | Cases |
|---|---|---|---|
| [MOD-01 IAM](modules/MOD-01-identity-accounts/test-cases.md) | 23 | [MOD-08 DLV](modules/MOD-08-delivery-rider/test-cases.md) | 27 |
| [MOD-02 COOK](modules/MOD-02-cook-profile-menu/test-cases.md) | 27 | [MOD-09 BOX](modules/MOD-09-steel-box-tracking/test-cases.md) | 23 |
| [MOD-03 SUB](modules/MOD-03-discovery-subscription/test-cases.md) | 30 | [MOD-10 CMP](modules/MOD-10-service-failures-compensation/test-cases.md) | 35 |
| [MOD-04 PRM](modules/MOD-04-trial-referral/test-cases.md) | 23 | [MOD-11 RAT](modules/MOD-11-ratings/test-cases.md) | 22 |
| [MOD-05 CHG](modules/MOD-05-subscription-changes/test-cases.md) | 27 | [MOD-12 OPS](modules/MOD-12-ops-alerts/test-cases.md) | 26 |
| [MOD-06 ORD](modules/MOD-06-daily-orders-capacity/test-cases.md) | 27 | [MOD-13 FIN](modules/MOD-13-payments-payouts-reconciliation/test-cases.md) | 39 |
| [MOD-07 BKP](modules/MOD-07-cook-unavailability-backup/test-cases.md) | 29 | | |

A script check confirmed that all 76 acceptance criteria are covered. I also added one line to [CLAUDE.md](CLAUDE.md) saying where the test-case files live.

**Three places where the design documents disagree.** I picked one reading in each case and you should confirm it:
1. **When a cook's fault deduction is applied.** [MOD-10 design](modules/MOD-10-service-failures-compensation/design.md) says the deduction is held during the 48-hour dispute window. [DESIGN.md](modules/DESIGN.md) Section 9 (Q-17) says it is posted only after the window closes. I tested the DESIGN.md version (CMP-TC-29, FIN-TC-19).
2. **Sign of the backup price difference.** [MOD-13 plan](modules/MOD-13-payments-payouts-reconciliation/plan.md) shows it as "+2000". The design's formula (P − B) gives −2000 for a ₹120 backup cook on a ₹100 meal. FIN-TC-10 only checks that Dabba bears ₹20 (2000 paise) and the transaction sums to zero.
3. **The 8 km backup distance limit.** `bkp.maxDistanceKm` is marked "(new)" in the MOD-07 design, so it is an analyst addition rather than a client decision. I tested it as an interim default (BKP-TC-13), but it should probably be listed in [DESIGN.md](modules/DESIGN.md) Section 9 too.

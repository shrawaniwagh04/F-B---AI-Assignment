# MOD-05 CHG — Subscription Changes & Cut-off: Specification

| Field | Value |
|---|---|
| Module | MOD-05 · Code `CHG` |
| Parent | [`../MODULES.md`](../MODULES.md), [`../../requirement.md`](../../requirement.md) v0.2 |
| Apps | A1 Customer |
| Status | Draft |

## 1. Purpose

Let subscribers skip a day, pause, or send lunch to another address, before a cut-off that protects the cook's morning shopping. Make sure the customer pays only for meals they receive, except late cancellations, which they pay for.

## 2. Scope

| In scope | Out of scope |
|---|---|
| Skip a day | Building the daily meal list (MOD-06) |
| Pause and resume | Refund or credit posting (MOD-13) |
| One-day address change | Cancel whole subscription mid-month (Q-03, MOD-03) |
| Cut-off check | |
| Late cancellation after cut-off | |
| Billable / not-billable decision per meal | |

## 3. Traced Requirements

| Ref | Requirement |
|---|---|
| FR-10 | Skip a day `[00:44]` |
| FR-11 | Pause (for example, holidays) `[00:44]` |
| FR-12 | Change delivery address for a day `[00:44]` |
| FR-13, BR-09, D-02 | Changes before a **15-minute** cut-off, because cooks shop early `[01:06]` |
| FR-14, D-03 | Cancel after the cut-off is allowed; **the customer pays** for that meal `[01:09]` |
| FR-15, BR-02 | Pay only for meals received; skipped/paused before cut-off and undelivered meals are not charged |
| NFR-03 | Cut-off handling must be reliable in the early morning |

## 4. The Cut-off

**CHG-RL-01:** Each meal has a cut-off time = **(reference time) − 15 minutes** (D-02).

The reference time is **not decided (Q-11a, P1)**. The options in the question are: cook's shopping or cooking start, rider pickup, or delivery time. Whether the same cut-off applies to skip, pause and address change is also Q-11a.

The design must keep the reference time as a setting, so the answer to Q-11a does not change code. Whether the cut-off instant itself counts as "before" or "after" is part of Q-11a.

## 5. Workflows

### CHG-WF-01 Skip a day
1. The subscriber picks a working day with a lunch.
2. If now is before that meal's cut-off, the meal becomes `SKIPPED` and is **not billable** (FR-15). MOD-06 removes it from the cook's list, freeing capacity.
3. If now is after the cut-off, the subscriber is offered a late cancellation instead (CHG-WF-05).

### CHG-WF-02 Pause
1. The subscriber picks a date range (minimum and maximum length: **Q-09**).
2. Every meal in the range whose cut-off has not passed becomes `PAUSED`, **not billable**.
3. Meals in the range whose cut-off has passed stay as they are; the subscriber is told which.
4. Whether pause extends the end date or creates credit or a refund is **Q-09 / Q-13**.

### CHG-WF-03 Resume
The subscriber ends a pause early. Meals from the next day whose cut-off has not passed go back to `SCHEDULED`, **only if the cook has capacity** (BR-03). If not, the subscriber is told the cook is full for those days.

### CHG-WF-04 Change address for one day
1. The subscriber picks a day and a new address ("my other office today").
2. Allowed only before the cut-off. Any limits (same zone, extra charge) are **Q-10**.
3. The new address applies to that day's meal only; the default address is unchanged.

### CHG-WF-05 Late cancellation (after cut-off)
1. After the cut-off, the subscriber can still cancel that day's lunch (for example, woke up with a fever).
2. The app warns clearly: "You will be charged for this meal." The subscriber confirms.
3. The meal becomes `CANCELLED_LATE` and is **billable** (D-03).
4. Whether the meal is still cooked and delivered, and whether the cook is paid in full, is **Q-12a**. Until then, the cook is not told to stop (they have already bought ingredients) and the meal is not delivered.

### CHG-WF-06 Undo
Undoing a skip, pause or address change before the cut-off is **Q-43**.

## 6. Billing Outcome per Meal

This module decides whether a meal is billable. MOD-13 posts the money.

| Meal outcome | Billable to customer? | Ref |
|---|---|---|
| Delivered | Yes | FR-15 |
| Skipped before cut-off | No | FR-15 |
| Paused before cut-off | No | FR-15 |
| Cancelled after cut-off | **Yes** | FR-14, D-03 |
| Not delivered (cook unavailable and no backup, delivery failed) | No | FR-15, D-05 |
| Late or wrong but delivered | Yes, plus compensation from MOD-10 | FR-50 (amount Q-24) |

How money for non-billable meals comes back (refund or credit) is **Q-13**.

## 7. Data

### MealChange
| Field | Notes |
|---|---|
| changeId | |
| mealId | MOD-06 meal |
| type | `SKIP` \| `PAUSE` \| `RESUME` \| `ADDRESS_CHANGE` \| `LATE_CANCEL` |
| requestedBy, requestedAt | Server time is used for the cut-off check |
| cutoffAt | Cut-off in force when the change was made |
| accepted | Boolean, with reason if refused |
| newAddress | For `ADDRESS_CHANGE` |

## 8. Business Rules

| ID | Rule | Ref |
|---|---|---|
| CHG-RL-01 | Cut-off = reference time − 15 minutes; reference time is a setting (Q-11a). | D-02 |
| CHG-RL-02 | The cut-off check uses server time, not the phone's clock. | NFR-03 (derived) |
| CHG-RL-03 | Skip, pause and address change are refused after the cut-off. | FR-13 |
| CHG-RL-04 | Cancelling after the cut-off is allowed and is billable. | FR-14, D-03 |
| CHG-RL-05 | Meals not received are never billed, except late cancellations. | FR-15, BR-02 |
| CHG-RL-06 | Every change is recorded with the cut-off that applied, so finance and support can check it. | NFR-02 |

## 9. Edge Cases

| ID | Case | Handling |
|---|---|---|
| CHG-EC-01 | Request sent before the cut-off but received after it (slow network) | Server receive time decides (CHG-RL-02) |
| CHG-EC-02 | Pause range covers today, which is past cut-off | Today stays; the rest is paused (CHG-WF-02 step 3) |
| CHG-EC-03 | Resume when the cook has filled the freed slots | Resume refused for days with no capacity (CHG-WF-03) |
| CHG-EC-04 | Group member skips alone | **Q-04** |
| CHG-EC-05 | Address change to a place riders do not cover | **Q-10** |

## 10. Acceptance Criteria

| ID | Criterion |
|---|---|
| CHG-AC-01 | A skip made before the cut-off marks the meal `SKIPPED`, removes it from the cook's list, and it is not billed. |
| CHG-AC-02 | A skip attempted after the cut-off is refused and the late-cancel option is offered. |
| CHG-AC-03 | A late cancellation shows a charge warning, and the meal is billed after the subscriber confirms. |
| CHG-AC-04 | A pause marks all meals in range (before their cut-off) as `PAUSED` and none are billed. |
| CHG-AC-05 | An address change before the cut-off changes only that day's delivery address. |
| CHG-AC-06 | Changing the cut-off reference time in settings changes the cut-off for new checks without code changes. |
| CHG-AC-07 | A meal not delivered for any reason is not billed. |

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

Depends on MOD-03 (subscription), MOD-06 (meals, capacity). Used by MOD-13 (billable outcome).

## 13. Security

Applies the shared baseline in [`../MODULES.md`](../MODULES.md) Section 6.

| ID | Control | Ref |
|---|---|---|
| CHG-SEC-01 | Only the subscriber who owns a meal can change it (group rules: **Q-04**). The server checks ownership. | SEC-B02 |
| CHG-SEC-02 | The cut-off check uses server time only. Changing the phone's clock cannot turn a late cancellation into a free skip. | SEC-B10, CHG-RL-02 |
| CHG-SEC-03 | A one-day address is visible only to the rider assigned that day. | SEC-B03 |
| CHG-SEC-04 | Every change is kept as a `MealChange` record and is not edited later, so billing disputes can be checked. | SEC-B07 |

## 14. Analyst Proposals (need confirmation)

| Item | Proposal |
|---|---|
| CHG-WF-03 | Resume a pause early (implied by FR-11, not stated) |
| CHG-WF-05 step 2 | Show a charge warning before a late cancellation |
| CHG-WF-05 step 4 | Late-cancelled meal is not delivered and the cook is not told to stop (until Q-12a) |
| CHG-AC-06 | Cut-off reference time kept as a setting |
